import { useEffect, useMemo, useState } from 'react';
import { MiniGameShell, type ShellAction } from '@/components/MiniGameShell';
import { useGameLaunch } from '@/games/launch';
import { useGameSession } from '@/games/useGameSession';
import { useElementSize } from '@/hooks/useElementSize';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { feedback } from '@/utils/feedback';
import { cx, formatNumber } from '@/utils/format';
import {
  answerDrill,
  canNextHand,
  claim,
  concealedKongs,
  connected,
  declareKong,
  declareSelfDrawn,
  discard,
  drillCorrect,
  drillScore,
  DRILLS,
  DRILL_PASS,
  goalOf,
  matchPlace,
  MATCH_HANDS,
  nextHand,
  setGoal,
  mahjongEngine,
  nextDrill,
  pass,
  readyTiles,
  SEAT_NAMES,
  type Claim,
  type MahjongMode,
  type MahjongState,
  type TableEvent,
  type TableLevel,
} from './engine';
import { countsOf, isComplete, kindName, kindOf, multiplierOf, sortTiles } from './tiles';
import { MahjongTile } from './TileFace';
import { advise, bonusGoals, discardRole, followsCoach, planCheck, recap, suggestions, tableReport, type Move } from './coach';
import { goalName, type GoalId } from './goals';
import { MahjongMenu } from './Menu';
import { HandsPage, PlanBar, PlanPicker } from './Plan';
import { CoachCard, LearnSheet, type LearnTab } from './CoachPanel';

const WINDS = ['South', 'West', 'North', 'East'];
const STEP_MS = 260;

const claimLabel = (c: Claim) => (c.kind === 'chow' ? `CHOW` : c.kind === 'mahjong' ? 'MAHJONG!' : c.kind.toUpperCase());

function narrate(e: TableEvent): string {
  const who = SEAT_NAMES[e.seat];
  const tile = e.tile !== undefined ? kindName(kindOf(e.tile)) : '';
  switch (e.what) {
    case 'discard':
      return `${who} threw ${tile}`;
    case 'chow':
    case 'pong':
    case 'kong':
      return `${who} ${e.what === 'chow' ? 'chows' : e.what === 'pong' ? 'pongs' : 'kongs'} ${tile}!`;
    case 'flower':
      return `${who} drew a Flower ✿`;
    case 'mahjong':
      return `${who}: Mahjong!`;
    case 'self-drawn':
      return `${who}: Mahjong on their own draw!`;
    default:
      return '';
  }
}

/** One opponent: name, tiles in hand, called sets, and their discard pond. */
function Opponent({ s, seat, tile, active, fresh }: { s: MahjongState; seat: number; tile: number; active: boolean; fresh: Map<number, number> }) {
  const p = s.players[seat];
  const showHand = s.phase === 'over';
  return (
    <div className={cx('flex min-w-0 flex-col gap-1 rounded-xl bg-game-surface/80 p-1.5 ring-1 transition-shadow', active ? 'ring-2 ring-game-accent shadow-[0_0_10px_rgb(var(--g-accent)/0.4)]' : 'ring-game-line')}>
      <div className="flex items-center justify-between gap-1 text-[11px] font-bold leading-none">
        <span className="truncate">
          {SEAT_NAMES[seat]} <span className="font-normal text-game-muted">· {WINDS[seat]}</span>
        </span>
        <span className="shrink-0 tabular-nums text-game-muted">{p.hand.length}🀫{p.flowers.length ? ` ✿${p.flowers.length}` : ''}</span>
      </div>
      {showHand && (
        <div className="flex flex-wrap gap-px">
          {sortTiles(p.hand).map((id) => (
            <MahjongTile key={id} id={id} w={tile * 0.8} />
          ))}
        </div>
      )}
      {p.melds.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {p.melds.map((m, i) => (
            <span key={i} className="flex gap-px rounded bg-game-accent/10 p-px">
              {m.tiles.map((id) => (
                <MahjongTile key={id} id={id} w={tile * 0.8} />
              ))}
            </span>
          ))}
        </div>
      )}
      <div className="flex min-h-[18px] flex-wrap gap-px">
        {p.discards.map((id, i) => (
          <MahjongTile
            key={id}
            id={id}
            w={tile}
            className={cx(fresh.has(id) && 'animate-pop-in', s.lastDiscard?.tile === id && i === p.discards.length - 1 && 'ring-2 ring-game-accent2 rounded-[18%]')}
            style={fresh.has(id) ? { animationDelay: `${fresh.get(id)! * STEP_MS}ms` } : undefined}
          />
        ))}
      </div>
    </div>
  );
}

export default function PocketMahjong() {
  const session = useGameSession(mahjongEngine);
  const { intent } = useGameLaunch();
  const { state } = session;
  const reduced = useReducedMotion();
  const [ref, box] = useElementSize<HTMLDivElement>();
  const [hint, setHint] = useState<number | null>(null);
  const [learn, setLearn] = useState<LearnTab | null>(null);
  // The menu is the front door, except when a certain board was asked for (Daily, Triple Feature, a shared code).
  const [menu, setMenu] = useState(() => !session.daily && !session.circuit && !(intent.kind === 'new' && (intent.seedCode || intent.shareOpts !== undefined)));
  const quest = state.quest;
  const coach = state.mode === 'coach';
  const drills = state.mode === 'drills';

  useEffect(() => setHint(null), [state]);
  useEffect(() => setLearn(null), [session.dealKey]);

  const me = state.players[0];
  const myTurn = state.phase === 'discard' && state.turn === 0;
  const width = Math.min(box.width - 12, 720);
  const perRow = width < 560 ? 7 : 14;
  // Room for one row of tiles plus the fresh draw set apart on the right (and the rack's padding).
  const rackTile = Math.max(24, Math.min(56, Math.floor((width - 30 - perRow * 3) / (perRow + 1))));
  const pondTile = Math.max(12, Math.min(20, Math.floor((width / 3 - 16) / 6.4)));

  // The order AI discards happened this turn, for staggered animations.
  const shownEvents = useMemo(() => state.events.filter((e) => e.what !== 'draw'), [state.events]);
  const fresh = useMemo(() => {
    const m = new Map<number, number>();
    if (reduced) return m;
    shownEvents.forEach((e, i) => e.what === 'discard' && e.tile !== undefined && m.set(e.tile, i));
    return m;
  }, [shownEvents, reduced]);
  const settleMs = reduced ? 0 : shownEvents.length * STEP_MS;

  const advice = useMemo(() => (coach && !session.result ? advise(state) : null), [coach, state, session.result]);
  const report = useMemo(() => (coach ? tableReport(state) : null), [coach, state]);
  const goals = useMemo(() => (coach && learn ? bonusGoals(state) : []), [coach, learn, state]);
  // Suggested hands: how far your tiles are from each one, kept current all game.
  const guided = coach || Boolean(quest);
  const plan = useMemo(() => (guided && !session.result && state.phase !== 'over' ? suggestions(state) : null), [guided, state, session.result]);
  const check = useMemo(() => (plan ? planCheck(state, plan) : null), [plan, state]);
  const choosing = coach && state.goal === undefined && Boolean(plan?.fastest) && state.myTurns <= 1;
  const lesson = guided ? recap(state) : null;
  // The coach's throw (the fresh draw wins a tie between two copies), and every throw just as good.
  const pick = useMemo(() => {
    if (advice?.move.type !== 'discard') return null;
    const kind = advice.move.kind;
    return (state.drawn !== null && kindOf(state.drawn) === kind ? state.drawn : me.hand.find((id) => kindOf(id) === kind)) ?? null;
  }, [advice, state.drawn, me.hand]);
  const loners = useMemo(() => {
    if (advice?.move.type !== 'discard') return new Set<number>();
    const best = advice.choices.filter((c) => c.best).map((c) => c.tiles[0]);
    return new Set(me.hand.filter((id) => id !== pick && best.includes(kindOf(id))));
  }, [advice, me.hand, pick]);
  const linked = useMemo(() => (coach && myTurn ? connected(me.hand) : new Set<number>()), [coach, myTurn, me.hand]);
  const ready = useMemo(() => (coach || state.phase === 'claim' ? readyTiles(state) : []), [state, coach]);
  const canSelfDraw = myTurn && isComplete(countsOf(me.hand), me.melds.length);
  const kongs = myTurn ? concealedKongs(state) : [];

  /** Commit a move. On the Guided Table, `move` is tallied against the coach's advice (Coach match). */
  const act = (next: MahjongState | null, cue: Parameters<typeof feedback>[0] = 'move', move?: Move) => {
    if (!next) {
      feedback('invalid');
      return;
    }
    feedback(cue);
    if (move && advice) {
      const prev = state.coach ?? { asked: 0, matched: 0 };
      next = { ...next, coach: { asked: prev.asked + 1, matched: prev.matched + (followsCoach(advice, move) ? 1 : 0) } };
    }
    session.apply(next);
  };

  /** Picking a hand isn't a move: no Undo step, nothing added to the count. */
  const pickGoal = (g: GoalId) => {
    const next = setGoal(state, g);
    if (!next) return;
    feedback('select');
    session.apply(next, { countMove: false, snapshot: false });
    setLearn(null);
  };

  const play = (mode: MahjongMode, level: TableLevel) => {
    setMenu(false);
    if (mode === state.mode && !session.result && (session.moves > 0 || (state.level ?? level) === level)) {
      feedback('tap');
      return;
    }
    session.newGame({ options: { mode, level }, resumeIfSaved: true });
  };

  const onTile = (id: number) => {
    if (session.result) return;
    if (drills) {
      act(answerDrill(state, id), 'select');
      return;
    }
    if (!myTurn) return;
    act(discard(state, id), 'tap', { type: 'discard', kind: kindOf(id) });
  };

  const onHint = () => {
    if (drills || !myTurn) return;
    const move = advise(state)?.move;
    const best = move?.type === 'discard' ? me.hand.find((id) => kindOf(id) === move.kind) : undefined;
    if (best === undefined) return;
    session.noteHint();
    setHint(best);
    feedback('tap');
  };

  const actions: ShellAction[] = [
    { id: 'menu', label: 'Menu', icon: 'menu', onClick: () => setMenu((m) => !m), active: menu },
    { id: 'learn', label: 'Learn', icon: 'info', onClick: () => setLearn(coach && advice ? 'move' : quest ? 'hands' : 'tiles') },
  ];
  const sheet = (
    <>
    {menu && <MahjongMenu current={session.moves > 0 && !session.result ? state.mode : null} level={session.options.level} canClose={!session.result} onPlay={play} onClose={() => setMenu(false)} onLearn={() => setLearn('tiles')} />}
    <LearnSheet
      tab={learn}
      tabs={coach ? ['move', 'hands', 'table', 'tiles', 'basics'] : ['hands', 'tiles', 'basics']}
      handsPage={<HandsPage plan={plan} hand={me.hand} goal={quest ?? state.goal} onPick={coach && state.phase !== 'over' ? pickGoal : undefined} />}
      onTab={setLearn}
      onClose={() => setLearn(null)}
      advice={advice}
      report={report}
      goals={goals}
    />
    </>
  );
  const coachPicks = (c: Claim) => {
    const move = advice?.move;
    if (move?.type !== 'claim' || move.claim.kind !== c.kind) return false;
    return c.kind !== 'chow' || (move.claim.kind === 'chow' && move.claim.with[0] === c.with[0] && move.claim.with[1] === c.with[1]);
  };

  /* ---------------- Drills ---------------- */
  if (drills) {
    const drill = state.drills[state.drillIndex];
    const answered = state.drillPicks.length > state.drillIndex;
    const pick = answered ? state.drillPicks[state.drillIndex] : null;
    const right = drill && pick !== null && drillCorrect(drill, pick);
    const best = drill?.options[0];
    const picked = drill?.options.find((o) => o.kind === pick);
    const describe = (o: NonNullable<typeof best>) =>
      o.shanten === 0
        ? `leaves you Ready on ${o.waits.map((k) => kindName(k)).join(', ')} (${o.ukeire} tiles can win)`
        : `leaves you ${o.shanten} tile${o.shanten === 1 ? '' : 's'} away from Ready (${o.ukeire} tiles would help)`;
    return (
      <MiniGameShell session={session} actions={actions} hudChip={{ label: 'Drill', value: `${Math.min(state.drillIndex + 1, state.drills.length)}/${state.drills.length}` }} victoryDelay={0}>
        <div ref={ref} className="flex h-full flex-col items-center justify-center gap-3 px-2 pb-3">
          {box.width > 0 && drill && (
            <>
              <div className="w-full max-w-[640px] rounded-2xl bg-game-surface/90 p-3 text-center ring-1 ring-game-line">
                <div className="text-[11px] font-bold uppercase tracking-wider text-game-muted">
                  Strategy Drill {state.drillIndex + 1} of {state.drills.length} · {drillScore(state)} right so far
                </div>
                <div className="mt-1 font-serif text-xl">What would you discard?</div>
                <div className="text-xs text-game-muted">Keep the hand ready (or closest to ready) with the most tiles that help.</div>
              </div>
              <Rack hand={drill.hand} tile={rackTile} perRow={perRow} onTile={onTile} glow={answered ? new Set(drill.hand.filter((id) => kindOf(id) === best!.kind)) : undefined} dim={answered && !right ? new Set(drill.hand.filter((id) => kindOf(id) === pick)) : undefined} disabled={answered} />
              {answered && best && picked && (
                <div className={cx('w-full max-w-[640px] rounded-2xl p-3 text-sm ring-2 animate-pop-in', right ? 'bg-game-accent/15 ring-game-accent' : 'bg-game-accent2/10 ring-game-accent2')}>
                  <div className="font-serif text-lg">{right ? '✓ Nice discard!' : `Best: ${kindName(best.kind)}`}</div>
                  <p className="mt-1 leading-snug">
                    Throwing <b>{kindName(best.kind)}</b> {describe(best)}.
                    {!right && (
                      <>
                        {' '}
                        Your <b>{kindName(picked.kind)}</b> {describe(picked)}.
                      </>
                    )}
                  </p>
                  <p className="mt-1 leading-snug">
                    <b>Why:</b> {discardRole(countsOf(drill.hand), best.kind)}
                  </p>
                  <button type="button" onClick={() => act(nextDrill(state), 'select')} className="mt-2 h-11 w-full rounded-xl bg-game-accent font-bold text-game-onAccent shadow-key active:translate-y-px">
                    {state.drillIndex + 1 >= state.drills.length ? `Finish (${drillScore(state)}/${DRILLS}, ${DRILL_PASS} to pass)` : 'Next drill ▸'}
                  </button>
                </div>
              )}
            </>
          )}
        </div>
        {sheet}
      </MiniGameShell>
    );
  }

  /* ---------------- The table ---------------- */
  const last = shownEvents.slice(-3);
  const winner = state.phase === 'over' ? state.winner : null;
  const myScore = winner === 0 ? Math.round(600 * multiplierOf(state.patterns)) : 0;
  const match = state.match;
  const settled = match && state.phase === 'over' ? match.log[match.log.length - 1] : null;

  return (
    <MiniGameShell session={session} onHint={onHint} actions={actions} hudChip={{ label: 'Wall', value: state.wall.length }} movesChip={match ? { label: 'Hand', value: `${match.hand + 1}/${MATCH_HANDS}` } : undefined} victoryDelay={reduced ? 0 : 2400} suppressStuck>
      <div ref={ref} className="flex h-full flex-col gap-1.5 px-1.5 pb-2 pt-1">
        {box.width > 0 && (
          <>
            {/* Opponents: left, across, right */}
            <div className="grid grid-cols-3 gap-1">
              {[3, 2, 1].map((seat) => (
                <Opponent key={seat} s={state} seat={seat} tile={pondTile} active={state.turn === seat && state.phase !== 'over'} fresh={fresh} />
              ))}
            </div>

            {/* Center of the table */}
            <div className="flex min-h-0 flex-1 flex-col items-center overflow-y-auto overscroll-contain rounded-2xl bg-black/5 p-2 ring-1 ring-game-line/60">
              <div className="my-auto flex w-full flex-col items-center gap-1.5">
              {!guided && !match && (
                <div className="self-start text-[11px] font-bold text-game-muted">Free Play · {session.options.level} opponents</div>
              )}
              {match && <Standings s={state} />}
              {plan?.fastest && !choosing && <PlanBar goal={goalOf(state)} fastest={plan.fastest} hands={plan.hands} check={check} locked={Boolean(quest)} onOpen={() => setLearn('hands')} onSwitch={pickGoal} />}
              {/* The Guided Table keeps this to one line so the coach has room. */}
              <div className={cx('flex items-center justify-center gap-2', !coach && 'flex-col gap-1.5')}>
              {state.lastDiscard && state.phase !== 'over' && (
                <div className="flex items-center gap-2" key={state.lastDiscard.tile}>
                  <MahjongTile id={state.lastDiscard.tile} w={coach ? 28 : Math.min(52, rackTile * 1.1)} className="animate-pop-in" style={{ animationDelay: `${Math.max(0, settleMs - STEP_MS)}ms` }} />
                  {!coach && <span className="text-xs font-semibold text-game-muted">from {SEAT_NAMES[state.lastDiscard.from]}</span>}
                </div>
              )}
              <div className="min-h-[16px] text-center text-[12px] font-semibold">
                {(coach ? last.slice(-1) : last).map((e, i) => (
                  <span key={`${i}-${e.what}-${e.tile ?? ''}`} className="block animate-fade-up" style={{ animationDelay: `${i * STEP_MS}ms` }}>
                    {narrate(e)}
                  </span>
                ))}
              </div>
              </div>
              {winner !== null && (
                <div className="w-full max-w-[520px] rounded-xl bg-game-surface p-2 text-center ring-2 ring-game-accent animate-pop-in">
                  {winner === -1 ? (
                    <div className="font-serif text-lg">The wall ran out: a draw.</div>
                  ) : (
                    <>
                      <div className="font-serif text-lg">{winner === 0 ? 'Mahjong! 🀄' : `${SEAT_NAMES[winner]} went Mahjong`}</div>
                      {winner === 0 && !match && (
                        <div className="mt-1 flex flex-wrap justify-center gap-1">
                          {state.patterns.length ? (
                            state.patterns.map((p, i) => (
                              <span key={i} className="rounded-full bg-game-accent/15 px-2 py-0.5 text-[11px] font-bold text-game-accent">
                                {p.name} +{p.fan}
                              </span>
                            ))
                          ) : (
                            <span className="text-[11px] text-game-muted">A plain hand (no pattern): ×1</span>
                          )}
                          <span className="rounded-full bg-game-accent px-2 py-0.5 text-[11px] font-bold text-game-onAccent">
                            ×{multiplierOf(state.patterns)} = {formatNumber(myScore)}
                          </span>
                        </div>
                      )}
                    </>
                  )}
                </div>
              )}
              {settled && (
                <div className="w-full max-w-[520px] rounded-xl bg-game-surface p-2 ring-1 ring-game-line">
                  <div className="grid grid-cols-4 gap-1 text-center text-[12px]">
                    {[0, 1, 2, 3].map((seat) => (
                      <span key={seat}>
                        <span className="block font-bold">{SEAT_NAMES[seat]}</span>
                        <span className={cx('tabular-nums font-bold', settled.delta[seat] > 0 ? 'text-game-accent' : settled.delta[seat] < 0 ? 'text-game-accent2' : 'text-game-muted')}>
                          {settled.delta[seat] > 0 ? '+' : ''}
                          {formatNumber(settled.delta[seat])}
                        </span>
                      </span>
                    ))}
                  </div>
                  {settled.patterns.length > 0 && <p className="mt-1 text-center text-[12px] text-game-muted">{settled.patterns.join(' · ')}</p>}
                  {canNextHand(state) && (
                    <button type="button" onClick={() => act(nextHand(state), 'select')} className="mt-2 h-12 w-full rounded-xl bg-game-accent font-bold text-game-onAccent shadow-key active:translate-y-px">
                      Deal hand {match!.hand + 2} of {MATCH_HANDS}
                    </button>
                  )}
                </div>
              )}
              {/* Ready tracker (Coach) */}
              {ready.length > 0 && state.phase !== 'over' && (
                <div className="flex flex-wrap items-center justify-center gap-1 rounded-xl bg-game-accent/10 px-2 py-1 ring-1 ring-game-accent/50">
                  <span className="text-[11px] font-bold text-game-accent">Ready! Wins on:</span>
                  {ready.map((r) => (
                    <span key={r.kind} className="flex items-center gap-0.5 text-[10px] font-bold tabular-nums">
                      <MahjongTile id={r.kind * 4} w={18} />×{r.left}
                    </span>
                  ))}
                </div>
              )}
              {choosing && plan?.fastest && <PlanPicker fastest={plan.fastest} hands={plan.hands} hand={me.hand} onPick={pickGoal} onAll={() => setLearn('hands')} />}
              {quest && state.phase !== 'over' && state.myTurns <= 1 && <p className="max-w-[520px] text-center text-[13px] leading-snug">Win with <b>{goalName(quest)}</b> to clear the quest. Any other win still scores.</p>}
              {advice && report && !choosing && <CoachCard advice={advice} report={report} onOpen={setLearn} />}
              {lesson && (
                <div className="w-full max-w-[520px] rounded-xl bg-game-surface px-3 py-2 text-[13px] leading-snug ring-1 ring-game-line">
                  <b>{lesson.title}.</b> {lesson.body}
                </div>
              )}
              </div>
            </div>

            {/* Your called sets, flowers and discards */}
            <div className="flex flex-wrap items-center gap-1">
              {me.melds.map((m, i) => (
                <span key={i} className="flex gap-px rounded bg-game-accent/10 p-px">
                  {m.tiles.map((id) => (
                    <MahjongTile key={id} id={id} w={pondTile * 1.2} />
                  ))}
                </span>
              ))}
              {me.flowers.map((id) => (
                <MahjongTile key={id} id={id} w={pondTile * 1.2} />
              ))}
              <span className="flex flex-wrap gap-px">
                {me.discards.map((id) => (
                  <MahjongTile key={id} id={id} w={pondTile} dim />
                ))}
              </span>
            </div>

            {/* Claim / win pills */}
            <div className="flex min-h-[44px] flex-wrap items-center justify-center gap-1.5" style={{ animationDelay: `${settleMs}ms` }}>
              {state.phase === 'claim' &&
                state.claims.map((c, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => act(claim(state, c), c.kind === 'mahjong' ? 'win' : 'select', { type: 'claim', claim: c })}
                    className={cx('flex h-11 items-center gap-1 rounded-full px-4 font-display text-sm shadow-key animate-pop-in active:translate-y-px', c.kind === 'mahjong' ? 'bg-game-accent2 text-white' : 'bg-game-accent text-game-onAccent')}
                    style={{ animationDelay: `${settleMs}ms` }}
                  >
                    {coachPicks(c) && <span aria-label="Coach's pick">★</span>}
                    {claimLabel(c)}
                    {c.kind === 'chow' && (
                      <span className="flex gap-px">
                        {[c.with[0], kindOf(state.lastDiscard!.tile), c.with[1]]
                          .sort((a, b) => a - b)
                          .map((k, j) => (
                            <MahjongTile key={j} id={k * 4} w={14} />
                          ))}
                      </span>
                    )}
                  </button>
                ))}
              {state.phase === 'claim' && (
                <button type="button" onClick={() => act(pass(state), 'tap', { type: 'pass' })} className="h-11 rounded-full bg-game-surface px-4 font-display text-sm ring-1 ring-game-line animate-pop-in active:translate-y-px" style={{ animationDelay: `${settleMs}ms` }}>
                  {advice?.move.type === 'pass' ? '★ PASS' : 'PASS'}
                </button>
              )}
              {canSelfDraw && (
                <button type="button" onClick={() => act(declareSelfDrawn(state), 'win', { type: 'mahjong' })} className="h-11 rounded-full bg-game-accent2 px-5 font-display text-sm text-white shadow-key animate-pop-in active:translate-y-px">
                  MAHJONG!
                </button>
              )}
              {kongs.map((k) => (
                <button key={k} type="button" onClick={() => act(declareKong(state, k), 'select', { type: 'kong', kind: k })} className="flex h-11 items-center gap-1 rounded-full bg-game-accent px-4 font-display text-sm text-game-onAccent shadow-key active:translate-y-px">
                  KONG <MahjongTile id={k * 4} w={14} />
                </button>
              ))}
              {myTurn && !canSelfDraw && !kongs.length && <span className="text-[11px] font-semibold text-game-muted">{choosing ? 'Pick a hand above, or just throw a tile' : coach ? 'Raised = coach’s throw · glowing = works together' : 'Your turn: tap a tile to discard it'}</span>}
              {state.phase === 'claim' && <span className="sr-only">You can claim {kindName(kindOf(state.lastDiscard!.tile))}</span>}
            </div>

            {/* Your rack */}
            <Rack
              hand={sortTiles(me.hand.filter((id) => id !== state.drawn))}
              drawn={state.drawn}
              tile={rackTile}
              perRow={perRow}
              onTile={onTile}
              disabled={!myTurn || Boolean(session.result)}
              glow={coach && myTurn && !choosing ? linked : undefined}
              dim={coach && myTurn && !choosing ? loners : undefined}
              hint={hint}
              pick={choosing ? null : pick}
              drawnDelay={settleMs}
            />
          </>
        )}
      </div>
      {sheet}
    </MiniGameShell>
  );
}

/** East Round: everybody's points, the leader first in bold. */
function Standings({ s }: { s: MahjongState }) {
  const m = s.match!;
  const top = Math.max(...m.points);
  return (
    <div className="flex w-full max-w-[520px] items-center justify-between gap-1 rounded-xl bg-game-surface/80 px-2 py-1.5 text-[12px] ring-1 ring-game-line" aria-label={`You are in place ${matchPlace(m)}`}>
      {[0, 1, 2, 3].map((seat) => (
        <span key={seat} className={cx('flex min-w-0 flex-1 flex-col items-center leading-tight', seat === 0 && 'font-bold')}>
          <span className="truncate">
            {m.points[seat] === top && m.points.some((n) => n < top) && <span aria-label="Leading">👑</span>} {SEAT_NAMES[seat]}
          </span>
          <span className="tabular-nums">{formatNumber(m.points[seat])}</span>
        </span>
      ))}
    </div>
  );
}

/** Your tiles, sorted by suit, in one or two rows; the fresh draw sits apart on the right. */
function Rack({
  hand,
  drawn = null,
  tile,
  perRow,
  onTile,
  disabled,
  glow,
  dim,
  hint = null,
  pick = null,
  drawnDelay = 0,
}: {
  hand: number[];
  drawn?: number | null;
  tile: number;
  perRow: number;
  onTile: (id: number) => void;
  disabled?: boolean;
  glow?: Set<number>;
  dim?: Set<number>;
  hint?: number | null;
  /** The coach's throw: raised and ringed. */
  pick?: number | null;
  drawnDelay?: number;
}) {
  const rows: number[][] = [];
  for (let i = 0; i < hand.length; i += perRow) rows.push(hand.slice(i, i + perRow));
  const btn = (id: number, extra?: string, delay?: number) => (
    <button
      key={id}
      type="button"
      onClick={() => !disabled && onTile(id)}
      disabled={disabled}
      className={cx('rounded-[18%] transition-transform active:-translate-y-1', extra)}
      style={delay ? { animationDelay: `${delay}ms` } : undefined}
      aria-label={kindName(kindOf(id))}
    >
      <MahjongTile
        id={id}
        w={tile}
        glow={glow?.has(id) && !dim?.has(id) && pick !== id}
        dim={dim?.has(id)}
        hint={hint === id}
        lifted={pick === id}
        className={pick === id ? 'rounded-[18%] ring-[3px] ring-game-accent2' : undefined}
      />
    </button>
  );
  return (
    <div className="flex items-end justify-center gap-2 rounded-2xl bg-black/10 p-1.5">
      <div className="flex flex-col items-center gap-1.5">
        {rows.map((row, r) => (
          <div key={r} className="flex gap-[3px]">
            {row.map((id) => btn(id))}
          </div>
        ))}
      </div>
      {drawn !== null && <div className="flex flex-col items-center gap-0.5">{btn(drawn, 'animate-pop-in', drawnDelay)}<span className="text-[9px] font-bold uppercase text-game-muted">new</span></div>}
    </div>
  );
}
