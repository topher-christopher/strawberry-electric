import { useEffect, useRef, useState, type CSSProperties, type PointerEvent as RPointerEvent, type ReactNode } from 'react';
import { MiniGameShell } from '@/components/MiniGameShell';
import { ArtSlot } from '@/components/ArtSlot';
import { EmblemGroup } from '@/components/fallbacks/Emblem';
import { artManifest } from '@/config/artManifest';
import { useGameSession } from '@/games/useGameSession';
import { useElementSize } from '@/hooks/useElementSize';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { feedback } from '@/utils/feedback';
import { cx, formatNumber } from '@/utils/format';
import { adjacent, bestMove, goalLeft, orderFilled, play, popThem2Engine, sheetsIn, type Booster, type Cell, type P2Goal, type P2Move, type P2Result, type P2State, type P2Step, type P2Tile } from './engine';

const stickers = artManifest.games['pop-them-2'].stamps;

/** The five sticker designs: color + built-in doodle (drop-in art replaces the doodle). */
const DESIGN_COLORS = ['#ff4fa3', '#7c5cff', '#1fb39f', '#ffa41b', '#2f8fff'];
const DESIGN_NAMES = ['heart', 'star', 'cloud', 'sun', 'drop'];

function Doodle({ design }: { design: number }) {
  const ink = '#ffffff';
  const shapes: ReactNode[] = [
    <path key="h" d="M20 33S7 25 7 16a6.5 6.5 0 0 1 13-3 6.5 6.5 0 0 1 13 3c0 9-13 17-13 17z" fill={ink} />,
    <path key="s" d="M20 5l4.4 9.2 10.1 1.2-7.5 6.9 2 10-9-5-9 5 2-10-7.5-6.9 10.1-1.2z" fill={ink} />,
    <path key="c" d="M12 29a6.5 6.5 0 0 1-.6-13 8.5 8.5 0 0 1 16.4-2.2A6.6 6.6 0 0 1 29 29z" fill={ink} />,
    <g key="u">
      <circle cx="20" cy="20" r="7" fill={ink} />
      {Array.from({ length: 8 }, (_, i) => (
        <rect key={i} x="18.6" y="4.5" width="2.8" height="6" rx="1.4" fill={ink} transform={`rotate(${i * 45} 20 20)`} />
      ))}
    </g>,
    <path key="d" d="M20 5c6 8.5 10 13.5 10 19a10 10 0 0 1-20 0c0-5.5 4-10.5 10-19z" fill={ink} />,
  ];
  return (
    <svg viewBox="0 0 40 40" className="h-full w-full" aria-hidden="true">
      <g opacity={0.95}>{shapes[design]}</g>
    </svg>
  );
}

function BoosterGlyph({ fx, color }: { fx: Booster; color: string }) {
  if (fx === 'bolt') {
    return (
      <svg viewBox="0 0 100 100" className="h-full w-full" aria-hidden="true">
        <circle cx="50" cy="56" r="44" fill={color} opacity={0.35} />
        <EmblemGroup />
      </svg>
    );
  }
  if (fx === 'bomb') {
    return (
      <svg viewBox="0 0 40 40" className="h-full w-full" aria-hidden="true">
        <circle cx="19" cy="23" r="11" fill="#2a2238" stroke="#fff" strokeWidth="2" />
        <circle cx="15" cy="19" r="3" fill="#fff" opacity="0.5" />
        <path d="M26 13l4-4" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" />
        <circle cx="31.5" cy="7.5" r="3" fill="#ffd23f" className="animate-pulse-soft" />
      </svg>
    );
  }
  const vertical = fx === 'zap-v';
  return (
    <svg viewBox="0 0 40 40" className="h-full w-full" aria-hidden="true" style={vertical ? { transform: 'rotate(90deg)' } : undefined}>
      <path d="M3 20l7-6v4h20v-4l7 6-7 6v-4H10v4z" fill="#fff" />
      <path d="M22 9l-6 11h5l-3 11 8-13h-5z" fill="#ffd23f" stroke="#2a2238" strokeWidth="1.2" strokeLinejoin="round" />
    </svg>
  );
}

/** One glossy die-cut vinyl sticker. */
function Sticker({ tile, design, morph }: { tile: P2Tile; design: number; morph?: boolean }) {
  const blank = tile.kind < 0 && !tile.fx;
  const color = blank ? '#ffffff' : DESIGN_COLORS[design];
  const style: CSSProperties = blank
    ? { background: 'conic-gradient(from 210deg, #ffd6ec, #d9ceff, #c4f5ee, #ffe9b8, #ffd6ec)' }
    : tile.fx === 'bolt'
      ? { background: `radial-gradient(circle at 50% 40%, #fff6c8 0%, ${color} 70%)`, boxShadow: `0 0 10px ${color}` }
      : tile.fx
        ? { background: `linear-gradient(145deg, ${color}, #2a2238 140%)` }
        : { background: `linear-gradient(160deg, ${color} 0%, ${color} 55%, #00000022 140%)` };
  return (
    <span
      className={cx('p2-sticker relative block h-full w-full overflow-hidden', morph && 'p2-morph', tile.fx && 'p2-booster')}
      style={{ ...style, borderRadius: '24%', border: '2.5px solid #fff', boxShadow: `${style.boxShadow ? `${style.boxShadow}, ` : ''}0 2px 0 rgba(0,0,0,0.22), inset 0 -3px 0 rgba(0,0,0,0.12)` }}
    >
      {/* gloss */}
      <span className="pointer-events-none absolute left-[12%] top-[7%] h-[16%] w-[40%] -rotate-12 rounded-full bg-white/35" />
      <span className="absolute inset-[16%]">
        {blank ? (
          <svg viewBox="0 0 40 40" className="h-full w-full" aria-hidden="true">
            <path d="M20 6l3 11 11 3-11 3-3 11-3-11-11-3 11-3z" fill="#ffffff" opacity="0.9" />
          </svg>
        ) : tile.fx ? (
          <BoosterGlyph fx={tile.fx} color={color} />
        ) : (
          <ArtSlot art={stickers[design]} fallback={<Doodle design={design} />} badge={false} fit="contain" className="h-full w-full" />
        )}
      </span>
    </span>
  );
}

interface Ghost {
  key: string;
  tile: P2Tile;
  x: number;
  y: number;
  delay: number;
}

interface Beam {
  key: string;
  fx: Booster;
  x: number;
  y: number;
  /** Bolt arcs: where the lightning reaches. */
  targets: { x: number; y: number }[];
  color: string;
  delay: number;
  /** Bombs: squares out from the middle. */
  reach?: number;
}

/** One confetti shard thrown by a pop (v1.10). */
interface Bit {
  key: string;
  x: number;
  y: number;
  dx: number;
  dy: number;
  rot: number;
  size: number;
  color: string;
  round: boolean;
  star: boolean;
  delay: number;
}

const BIT_CAP = 80;
/** One beat of a cascade: pop, then fall. */
const BEAT = 430;
const SWAP_MS = 190;

const BOOSTER_NAME: Record<Booster, string> = { 'zap-h': 'Row Zapper', 'zap-v': 'Column Zapper', bomb: 'Sticker Bomb', bolt: 'Electric Bolt' };
const BOOSTER_DOES: Record<Booster, string> = { 'zap-h': 'clears its row', 'zap-v': 'clears its column', bomb: 'clears 3×3', bolt: 'clears a whole pattern' };
const CHEER = ['', '', 'Sweet!', 'Peel-good!', 'Electric!', 'STRAWBERRY ELECTRIC!'];

/** What's on screen while a move plays out (the real state is already saved). */
interface Shown {
  cols: P2Tile[][];
  foil: number[][];
  goals: P2Goal[];
}

function FoilIcon() {
  return <span className="p2-foil block h-full w-full rounded-[24%]" />;
}

export default function PopThem2() {
  const session = useGameSession(popThem2Engine);
  const { state } = session;
  const reduced = useReducedMotion();
  const [boardRef, board] = useElementSize<HTMLDivElement>();
  const [shown, setShown] = useState<Shown | null>(null);
  const [picked, setPicked] = useState<Cell | null>(null);
  const [ghosts, setGhosts] = useState<Ghost[]>([]);
  const [beams, setBeams] = useState<Beam[]>([]);
  const [bits, setBits] = useState<Bit[]>([]);
  const [floater, setFloater] = useState<{ key: number; title: string; points: number; big: boolean } | null>(null);
  const [banner, setBanner] = useState<{ key: number; text: string } | null>(null);
  const [hint, setHint] = useState<P2Move | null>(null);
  const [nudge, setNudge] = useState<{ ids: number[]; n: number } | null>(null);
  const [freshFrom, setFreshFrom] = useState<number | null>(null);
  const [born, setBorn] = useState<Set<number>>(new Set());
  const [hold, setHold] = useState(0);
  const drag = useRef<{ cell: Cell; x: number; y: number; done: boolean } | null>(null);
  const timers = useRef<number[]>([]);
  const busy = useRef(false);

  const stopShow = () => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
    busy.current = false;
    setShown(null);
    setGhosts([]);
    setBeams([]);
    setBits([]);
  };
  // Undo, a new deal or a resumed board replaces the sheet: drop any animation still running.
  const expected = useRef<P2State | null>(null);
  useEffect(() => {
    setHint(null);
    setPicked(null);
    if (expected.current !== state) stopShow();
  }, [state]);
  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);
  const later = (ms: number, fn: () => void) => timers.current.push(window.setTimeout(fn, ms));

  const cols = shown?.cols ?? state.cols;
  const foil = shown?.foil ?? state.foil;
  const goals = shown?.goals ?? state.goals;

  const cell = Math.floor(Math.max(28, Math.min((board.width - 20) / state.width, (board.height - 20) / state.height, 84)));
  const W = cell * state.width;
  const H = cell * state.height;
  const ox = (board.width - W) / 2;
  const oy = Math.max(8, (board.height - H) / 2);
  const pos = (c: number, r: number) => ({ x: ox + c * cell, y: oy + (state.height - 1 - r) * cell });
  const design = (kind: number) => (kind < 0 ? 0 : state.palette[kind]);

  const move = (m: P2Move) => {
    if (session.result || busy.current) return;
    setPicked(null);
    const res = play(state, m);
    if (!res) {
      const ids = [m.from, m.to].flatMap((k) => (k ? [state.cols[k[0]][k[1]].id] : []));
      setNudge((n) => ({ ids, n: (n?.n ?? 0) + 1 }));
      feedback('invalid');
      return;
    }
    expected.current = res.next;
    // The recap waits for the last cascade to finish.
    const over = popThem2Engine.status(res.next) !== 'playing';
    setHold(over && !reduced ? SWAP_MS + res.steps.length * BEAT + 500 : 0);
    show(res, m);
    session.apply(res.next);
  };

  /** Play a move back beat by beat. */
  const show = (res: P2Result, m: P2Move) => {
    feedback('move');
    if (reduced) {
      cheer(res);
      return;
    }
    busy.current = true;
    setShown({ cols: res.start, foil: state.foil, goals: state.goals });
    res.steps.forEach((step, i) => {
      later((m.to ? SWAP_MS : 30) + i * BEAT, () => {
        beat(step, i, m.to ?? m.from);
        setShown({ cols: step.cols, foil: step.foil, goals: step.goals });
      });
    });
    later((m.to ? SWAP_MS : 30) + res.steps.length * BEAT, () => {
      busy.current = false;
      setShown(null);
      if (res.sheet || res.shuffled) setFreshFrom(null);
      cheer(res);
    });
    later((m.to ? SWAP_MS : 30) + res.steps.length * BEAT + 700, () => {
      setBits([]);
      setGhosts([]);
    });
  };

  const cheer = (res: P2Result) => {
    const key = Date.now();
    const total = res.steps.reduce((n, s) => n + s.points, 0);
    const title = CHEER[Math.min(CHEER.length - 1, Math.max(res.steps.length - 1, res.cleared >= 40 ? 5 : res.cleared >= 25 ? 4 : res.cleared >= 15 ? 3 : 0))];
    if (title) setFloater({ key, title: `${title} ${res.cleared} stickers`, points: total, big: true });
    if (res.sheet || res.shuffled) {
      setBanner({ key, text: res.sheet ? `Sheet ${res.sheet} of ${sheetsIn(state.mode)}` : 'No swaps left to make: shuffled!' });
      window.setTimeout(() => setBanner((b) => (b?.key === key ? null : b)), 1700);
    }
  };

  const beat = (step: P2Step, n: number, at: Cell) => {
    const now = Date.now();
    const heart = n === 0 ? pos(...at) : null;
    setFreshFrom(step.freshFrom);
    setGhosts(step.cleared.map(({ tile, c, r }) => ({ key: `${tile.id}-${now}`, tile, ...pos(c, r), delay: step.blasts.length ? Math.min(Math.abs(c - at[0]) + Math.abs(r - at[1]), 8) * 16 : 0 })));
    if (step.spawned.length) {
      const ids = step.spawned.map((x) => x.id);
      setBorn(new Set(ids));
      later(600, () => setBorn(new Set()));
    }
    const mean = step.cleared.reduce((m, { c, r }) => ({ x: m.x + pos(c, r).x / step.cleared.length, y: m.y + pos(c, r).y / step.cleared.length }), { x: 0, y: 0 });
    const from = heart ?? mean;
    const every = Math.max(1, Math.ceil((step.cleared.length * 2) / BIT_CAP));
    const out: Bit[] = [];
    step.cleared.forEach(({ tile, c, r }, i) => {
      if (i % every) return;
      const p = pos(c, r);
      const base = p.x === from.x && p.y === from.y ? Math.random() * Math.PI * 2 : Math.atan2(p.y - from.y, p.x - from.x);
      const color = tile.kind < 0 ? ['#ffd6ec', '#d9ceff', '#c4f5ee', '#ffe9b8'][i % 4] : DESIGN_COLORS[design(tile.kind)];
      for (let k = 0; k < 2; k++) {
        const a = base + (Math.random() - 0.5) * 1.6;
        const d = 26 + Math.random() * 46;
        out.push({ key: `${tile.id}-${k}-${now}`, x: p.x + cell / 2, y: p.y + cell / 2, dx: Math.cos(a) * d, dy: Math.sin(a) * d - 26 - Math.random() * 30, rot: (Math.random() - 0.5) * 900, size: 5 + Math.random() * 5, color, round: Math.random() < 0.4, star: step.blasts.length > 0 && k === 0 && i % 4 === 0, delay: Math.random() * 40 });
      }
    });
    setBits(out);
    if (step.blasts.length) {
      setBeams(
        step.blasts.slice(0, 24).map((b, i) => ({
          key: `${now}-${i}`,
          fx: b.fx,
          x: pos(b.c, b.r).x + cell / 2,
          y: pos(b.c, b.r).y + cell / 2,
          targets: b.fx === 'bolt' ? b.cells.slice(0, 40).map(([x, y]) => ({ x: pos(x, y).x + cell / 2, y: pos(x, y).y + cell / 2 })) : [],
          color: DESIGN_COLORS[design(b.kind)],
          delay: i * 30,
          reach: b.reach,
        })),
      );
      later(700, () => setBeams([]));
      if (step.cleared.length >= 9) {
        const a = step.cleared.length >= 20 ? 7 : 4;
        boardRef.current?.animate([{ transform: 'translate(0,0)' }, { transform: `translate(${a}px, ${-a}px)`, offset: 0.15 }, { transform: `translate(${-a}px, ${a * 0.6}px)`, offset: 0.4 }, { transform: 'translate(0,0)' }], { duration: 380, easing: 'ease-out' });
      }
    }
    feedback(step.blasts.length || step.cleared.length >= 9 ? 'clear' : 'pop');
  };

  /* Swipe a sticker, or tap it and then a neighbor. A picked power-up goes off on a second tap. */
  const down = (e: RPointerEvent, at: Cell) => {
    if (session.result || busy.current) return;
    drag.current = { cell: at, x: e.clientX, y: e.clientY, done: false };
  };
  const slide = (e: RPointerEvent) => {
    const d = drag.current;
    if (!d || d.done) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < cell * 0.4) return;
    d.done = true;
    const to: Cell = Math.abs(dx) > Math.abs(dy) ? [d.cell[0] + Math.sign(dx), d.cell[1]] : [d.cell[0], d.cell[1] - Math.sign(dy)];
    if (state.cols[to[0]]?.[to[1]]) move({ from: d.cell, to });
  };
  const click = (at: Cell) => {
    const swiped = drag.current?.done;
    drag.current = null;
    if (swiped || session.result || busy.current) return;
    if (picked && picked[0] === at[0] && picked[1] === at[1]) {
      if (state.cols[at[0]][at[1]].fx) move({ from: at });
      else setPicked(null);
      return;
    }
    if (picked && adjacent(picked, at)) {
      move({ from: picked, to: at });
      return;
    }
    setPicked(at);
    feedback('select');
  };

  const onHint = () => {
    if (busy.current) return;
    const m = bestMove(state);
    if (!m) return;
    setHint(m);
    session.noteHint();
    feedback('tap');
  };

  const run = state.mode === 'waves';
  const pickedTile = picked && !shown ? state.cols[picked[0]][picked[1]] : null;
  const isAt = (k: Cell | null | undefined, c: number, r: number) => Boolean(k && k[0] === c && k[1] === r);
  const tip = pickedTile?.fx
    ? `${BOOSTER_NAME[pickedTile.fx]}: ${BOOSTER_DOES[pickedTile.fx]}. Tap again to set it off, or swap it.`
    : pickedTile
      ? 'Now tap a neighbor to swap.'
      : 'Swipe a sticker to swap it with its neighbor.';

  return (
    <MiniGameShell
      session={session}
      onHint={onHint}
      victoryDelay={hold}
      movesChip={{ label: 'Swaps left', value: state.swaps, highlight: state.swaps <= 3 && !session.result }}
      hudChip={run ? { label: 'Sheet', value: `${state.wave}/${sheetsIn(state.mode)}` } : undefined}
    >
      <div className="flex h-full flex-col">
        {/* The order */}
        <div className="mx-3 mt-2 flex items-center justify-center gap-4 rounded-2xl bg-game-surface px-3 py-2 ring-1 ring-game-line" aria-label="This sheet's order">
          {goals.map((g) => {
            const left = goalLeft(g);
            return (
              <span key={g.kind} className="flex items-center gap-1.5" aria-label={g.kind === 'foil' ? `${left} foil squares to peel` : `${left} ${DESIGN_NAMES[design(g.kind)]} stickers to collect`}>
                <span className="block h-9 w-9">{g.kind === 'foil' ? <FoilIcon /> : <Sticker tile={{ id: -1, kind: g.kind }} design={design(g.kind)} />}</span>
                <span className="min-w-[1.4em] font-display text-xl tabular-nums text-game-ink">
                  <span key={left} className="inline-block animate-pop-in">{left || '✓'}</span>
                </span>
              </span>
            );
          })}
        </div>
        <div ref={boardRef} className="relative min-h-0 w-full flex-1 touch-none overflow-hidden" onPointerMove={slide}>
          {board.width > 0 && (
            <>
              <div className="absolute overflow-hidden rounded-2xl ring-1 ring-game-line" style={{ left: ox - 6, top: oy - 6, width: W + 12, height: H + 12, background: 'rgb(var(--g-surface))', boxShadow: '0 10px 24px -10px rgba(22,19,32,0.55)' }} />
              {foil.map((col, c) =>
                col.map((layers, r) => {
                  const p = pos(c, r);
                  return (
                    <span key={`${c}-${r}`} className="absolute" style={{ left: p.x, top: p.y, width: cell, height: cell, padding: 1 }}>
                      <span className={cx('block h-full w-full rounded-[7px] transition-all duration-300', layers ? 'p2-foil' : 'bg-game-bg/60')} style={layers > 1 ? { boxShadow: 'inset 0 0 0 3px #b8860b' } : undefined} />
                    </span>
                  );
                }),
              )}
              {cols.map((col, c) =>
                col.map((t, r) => {
                  const p = pos(c, r);
                  const shaking = nudge?.ids.includes(t.id);
                  const fresh = !reduced && freshFrom !== null && t.id >= freshFrom && !born.has(t.id) && shown;
                  const up = !shown && isAt(picked, c, r);
                  const near = !shown && picked && adjacent(picked, [c, r]);
                  const label = t.fx ? BOOSTER_NAME[t.fx] : t.kind < 0 ? 'wild sticker' : `${DESIGN_NAMES[design(t.kind)]} sticker`;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      aria-label={`${label}, column ${c + 1}, row ${state.height - r}`}
                      aria-pressed={up || undefined}
                      onClick={() => click([c, r])}
                      onPointerDown={(e) => down(e, [c, r])}
                      className="absolute left-0 top-0 touch-none transition-transform duration-[240ms] ease-[cubic-bezier(0.3,1.2,0.5,1)]"
                      style={{ transform: `translate(${p.x}px, ${p.y}px)`, width: cell, height: cell, padding: Math.max(3, cell * 0.085), zIndex: up ? 7 : t.fx ? 2 : 1 }}
                    >
                      <span
                        key={shaking ? `n${nudge?.n}` : 'n'}
                        className={cx('block h-full w-full rounded-[24%]', shaking && 'animate-shake', !shown && hint && (isAt(hint.from, c, r) || isAt(hint.to, c, r)) && 'animate-hint', born.has(t.id) && 'animate-pop-in', up && 'p2-lift p2-lift-big', near && 'ring-2 ring-game-accent/70')}
                        style={fresh ? ({ ['--drop' as string]: `${-(state.height - r + 1) * cell}px`, animation: `tile-drop 0.36s cubic-bezier(0.3, 1.2, 0.5, 1) ${c * 10}ms both` } as CSSProperties) : undefined}
                      >
                        <Sticker tile={t} design={design(t.kind)} />
                      </span>
                    </button>
                  );
                }),
              )}
            </>
          )}
          {ghosts.map((g) => (
            <span key={g.key} className="pointer-events-none absolute left-0 top-0 z-20 p-1" style={{ transform: `translate(${g.x}px, ${g.y}px)`, width: cell, height: cell }}>
              <span className="block h-full w-full" style={{ animation: `squish-pop 0.32s ease-in ${g.delay}ms both` }}>
                <Sticker tile={g.tile} design={design(g.tile.kind)} />
              </span>
            </span>
          ))}
          {beams.map((b) =>
            b.fx === 'zap-h' ? (
              <span key={b.key} className="p2-beam-h pointer-events-none absolute z-[24] rounded-full" style={{ left: ox - 4, width: W + 8, top: b.y - cell * 0.18, height: cell * 0.36, background: `linear-gradient(90deg, transparent, #fff 20%, ${b.color} 50%, #fff 80%, transparent)`, animationDelay: `${b.delay}ms` }} />
            ) : b.fx === 'zap-v' ? (
              <span key={b.key} className="p2-beam-v pointer-events-none absolute z-[24] rounded-full" style={{ top: oy - 4, height: H + 8, left: b.x - cell * 0.18, width: cell * 0.36, background: `linear-gradient(180deg, transparent, #fff 20%, ${b.color} 50%, #fff 80%, transparent)`, animationDelay: `${b.delay}ms` }} />
            ) : b.fx === 'bomb' ? (
              <span key={b.key} className="pointer-events-none absolute z-[24] rounded-full border-[4px]" style={{ left: b.x - cell * ((b.reach ?? 1) + 0.5), top: b.y - cell * ((b.reach ?? 1) + 0.5), width: cell * (2 * (b.reach ?? 1) + 1), height: cell * (2 * (b.reach ?? 1) + 1), borderColor: b.color, animation: `pop-shock 0.5s ease-out ${b.delay}ms both`, ['--grow' as string]: 1.25 } as CSSProperties} />
            ) : (
              <svg key={b.key} className="pointer-events-none absolute inset-0 z-[24] h-full w-full overflow-visible" aria-hidden="true">
                {b.targets.map((t, i) => {
                  const mx = (b.x + t.x) / 2 + ((i * 37) % 21) - 10;
                  const my = (b.y + t.y) / 2 + ((i * 53) % 21) - 10;
                  return <path key={i} d={`M${b.x} ${b.y} L${mx} ${my} L${t.x} ${t.y}`} className="p2-arc" stroke="#fff6c8" strokeWidth={2.4} fill="none" strokeLinejoin="round" style={{ animationDelay: `${b.delay + i * 12}ms`, filter: `drop-shadow(0 0 4px ${b.color})` }} />;
                })}
              </svg>
            ),
          )}
          {bits.map((b) => (
            <span
              key={b.key}
              className="pointer-events-none absolute z-[27] grid place-items-center leading-none"
              style={
                {
                  left: b.x - b.size / 2,
                  top: b.y - b.size / 2,
                  width: b.size,
                  height: b.star ? b.size : b.round ? b.size : b.size * 0.55,
                  background: b.star ? 'transparent' : b.color,
                  borderRadius: b.round ? '50%' : 2,
                  color: '#fff',
                  fontSize: b.size * 1.7,
                  boxShadow: b.star ? undefined : '0 0 0 1px rgba(255,255,255,0.8)',
                  textShadow: b.star ? `0 0 6px ${b.color}` : undefined,
                  ['--dx' as string]: `${b.dx}px`,
                  ['--dy' as string]: `${b.dy}px`,
                  ['--rot' as string]: `${b.rot}deg`,
                  animation: `pop-bit 0.9s cubic-bezier(0.2, 0.7, 0.4, 1) ${b.delay}ms both`,
                } as CSSProperties
              }
            >
              {b.star ? '★' : null}
            </span>
          ))}
          {floater && (
            <span key={floater.key} className="pointer-events-none absolute left-1/2 z-30" style={{ top: oy + H * 0.36 }}>
              <span className="p2-holo block whitespace-nowrap rounded-xl px-3 py-1.5 text-center font-display text-white shadow-lift animate-float-up-big">
                <span className="block text-[15px] leading-tight">{floater.title}</span>
                <span className="block text-2xl leading-none">+{formatNumber(floater.points)}</span>
              </span>
            </span>
          )}
          {banner && (
            <div key={banner.key} className="pointer-events-none absolute inset-x-0 top-[38%] z-40 flex justify-center">
              <span className="p2-holo rounded-2xl px-5 py-2 font-display text-2xl text-white shadow-lift animate-pop-in">{banner.text}</span>
            </div>
          )}
        </div>
        <p className="min-h-[2.6em] px-4 pb-1 text-center text-[13px] leading-tight text-game-muted" role="status">
          {orderFilled(state) ? 'Order filled!' : tip}
        </p>
      </div>
    </MiniGameShell>
  );
}
