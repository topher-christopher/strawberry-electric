/**
 * Choosing a hand to go for (v1.11): the opening picker, the plan bar that
 * stays on the table, and the Hands page in Learn.
 */
import { cx } from '@/utils/format';
import type { PlanCheck } from './coach';
import { goalTile, HANDS, type GoalId, type Suggestion } from './goals';
import { countsOf, sortTiles } from './tiles';
import { MahjongTile } from './TileFace';

export const stepsText = (steps: number) => (steps < 0 ? 'Done' : steps === 0 ? 'Ready' : `${steps} step${steps === 1 ? '' : 's'}`);

const FIT = {
  great: ['Great fit', 'bg-game-accent text-game-onAccent'],
  possible: ['Possible', 'bg-game-accent/15 text-game-accent'],
  'long shot': ['Long shot', 'bg-game-bg text-game-muted ring-1 ring-game-line'],
} as const;

/** The finished hand, with the tiles you still need faded out. */
function Target({ s, hand, w }: { s: Suggestion; hand: readonly number[]; w: number }) {
  const have = countsOf(hand);
  return (
    <span className="flex flex-wrap gap-[2px]" aria-label={`${s.missing.length} tiles still needed`}>
      {s.target.map((k, i) => {
        const mine = have[k]-- > 0;
        return (
          <span key={i} className={cx('rounded-[18%]', !mine && 'opacity-35 grayscale')}>
            <MahjongTile id={k * 4} w={w} />
          </span>
        );
      })}
    </span>
  );
}

export function HandCard({ s, hand, picked, onPick, w = 19 }: { s: Suggestion; hand: readonly number[]; picked?: boolean; onPick?: (g: GoalId) => void; w?: number }) {
  const [label, tone] = FIT[s.fit];
  const any = s.goal === 'any';
  const body = (
    <>
      <span className="flex items-center justify-between gap-2">
        <span className="min-w-0 font-serif text-[17px] leading-tight">
          {picked && '★ '}
          {s.name}
        </span>
        <span className="flex shrink-0 items-center gap-1.5">
          <b className="text-[13px] tabular-nums">{stepsText(s.steps)}</b>
          {!any && <span className={cx('rounded-full px-2 py-0.5 text-[11px] font-bold', tone)}>{label}</span>}
        </span>
      </span>
      <span className="mt-0.5 block text-[13px] leading-snug text-game-muted">
        {!any && <b className="mr-1 text-game-accent">Pays ×{s.times}.</b>}
        {any ? 'Any 4 sets and a pair, as quickly as possible.' : s.why}
      </span>
      {!any && (
        <span className="mt-1.5 block">
          <Target s={s} hand={hand} w={w} />
        </span>
      )}
    </>
  );
  const box = cx('block w-full rounded-2xl p-2.5 text-left ring-1', picked ? 'bg-game-accent/10 ring-2 ring-game-accent' : 'bg-game-surface ring-game-line');
  return onPick ? (
    <button type="button" onClick={() => onPick(s.goal)} aria-pressed={picked} className={cx(box, 'shadow-key active:translate-y-px')}>
      {body}
    </button>
  ) : (
    <div className={box}>{body}</div>
  );
}

/** The first thing on a Guided Table: which hand do you want to go for? */
export function PlanPicker({ fastest, hands, hand, onPick, onAll }: { fastest: Suggestion; hands: Suggestion[]; hand: readonly number[]; onPick: (g: GoalId) => void; onAll: () => void }) {
  return (
    <div className="w-full max-w-[560px] space-y-2 text-left md:max-w-[660px]">
      <div>
        <h3 className="font-serif text-[20px] leading-tight">Which hand do you want to go for?</h3>
        <p className="text-[13px] leading-snug text-game-muted">Faded tiles are the ones you still need. You can switch any time.</p>
      </div>
      {hands.slice(0, 3).map((s) => (
        <HandCard key={s.goal} s={s} hand={hand} onPick={onPick} />
      ))}
      <HandCard s={fastest} hand={hand} onPick={onPick} />
      <button type="button" onClick={onAll} className="h-11 w-full rounded-xl text-[14px] font-bold text-game-accent ring-1 ring-game-line">
        See every hand
      </button>
    </div>
  );
}

/** Your plan and how far off the other hands are, always on the table. */
export function PlanBar({ goal, fastest, hands, check, locked, onOpen, onSwitch }: { goal: GoalId; fastest: Suggestion; hands: Suggestion[]; check: PlanCheck | null; locked?: boolean; onOpen: () => void; onSwitch: (g: GoalId) => void }) {
  const mine = goal === 'any' ? fastest : hands.find((h) => h.goal === goal);
  const others = [...(goal === 'any' ? [] : [fastest]), ...hands.filter((h) => h.goal !== goal)].sort((a, b) => a.steps - b.steps).slice(0, 3);
  return (
    <div className="w-full max-w-[560px] md:max-w-[660px]">
      <button type="button" onClick={onOpen} className="flex min-h-[44px] w-full items-center gap-2 rounded-2xl bg-game-accent/10 px-2.5 py-1.5 text-left ring-1 ring-game-accent/50 active:translate-y-px" aria-label="Your plan. Open every hand">
        <MahjongTile id={goalTile(goal) * 4} w={20} />
        <span className="min-w-0 flex-1 leading-tight">
          <span className="block truncate text-[14px] font-bold">
            {locked ? 'Quest: ' : 'Going for '}
            {mine?.name ?? 'a hand that is gone'} {mine && <span className="tabular-nums text-game-accent">· {stepsText(mine.steps)}</span>}
          </span>
          <span className="mt-0.5 flex flex-wrap gap-x-2.5 text-[12px] leading-[1.35] text-game-muted">
            {others.map((o) => (
              <span key={o.goal} className="whitespace-nowrap">
                {o.name} <b className="tabular-nums">{Math.max(0, o.steps) || 'Ready'}</b>
              </span>
            ))}
          </span>
        </span>
        <span className="shrink-0 rounded-xl bg-game-surface px-2.5 py-1.5 text-[12px] font-bold ring-1 ring-game-line">{locked ? 'Hands' : 'Change'}</span>
      </button>
      {check && !locked && (
        <div className="mt-1 flex items-center gap-2 rounded-xl bg-game-accent2/10 px-2.5 py-1.5 text-[13px] leading-snug ring-1 ring-game-accent2/40">
          <span className="min-w-0 flex-1">{check.text}</span>
          <button type="button" onClick={() => onSwitch(check.to.goal)} className="min-h-[40px] shrink-0 rounded-xl bg-game-accent2 px-3 text-[12px] font-bold text-white active:translate-y-px">
            Go for {check.to.name}
          </button>
        </div>
      )}
    </div>
  );
}

/** Learn → Hands: live distances while the coach is on, otherwise just the list. */
export function HandsPage({ plan, hand, goal, onPick }: { plan: { fastest: Suggestion | null; hands: Suggestion[] } | null; hand: readonly number[]; goal: GoalId | undefined; onPick?: (g: GoalId) => void }) {
  if (plan?.fastest)
    return (
      <div className="space-y-2">
        <p className="text-[13px] leading-snug text-game-muted">{onPick ? 'Tap a hand to go for it. ' : ''}Best ideas first. Steps are how many useful tiles you still need before you’re Ready.</p>
        {[...plan.hands, plan.fastest].map((s) => (
          <HandCard key={s.goal} s={s} hand={hand} picked={goal === s.goal} onPick={onPick} w={21} />
        ))}
        {plan.hands.length < HANDS.length && <p className="px-1 text-[13px] text-game-muted">Hands missing from this list can’t happen any more with the sets you’ve called and the tiles that are gone.</p>}
      </div>
    );
  return (
    <div className="space-y-2">
      <p className="text-[13px] leading-snug text-game-muted">Any 4 sets and a pair win. Land one of these and the win pays more. Bonuses add up.</p>
      {HANDS.map((h) => (
        <div key={h.family} className="rounded-2xl p-2.5 ring-1 ring-game-line">
          <div className="font-serif text-[17px]">
            {h.name} <span className="text-[13px] font-bold text-game-accent">pays ×{h.times}</span>
          </div>
          <p className="text-[13px] leading-snug">
            {h.what} <span className="text-game-muted">{h.how}</span>
          </p>
          <span className="mt-1.5 flex flex-wrap gap-[2px]">
            {sortTiles(h.example.map((k) => k * 4)).map((id, i) => (
              <MahjongTile key={i} id={id} w={21} />
            ))}
          </span>
        </div>
      ))}
    </div>
  );
}
