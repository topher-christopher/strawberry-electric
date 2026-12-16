import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { MiniGameShell } from '@/components/MiniGameShell';
import { ArtSlot } from '@/components/ArtSlot';
import { EmblemGroup } from '@/components/fallbacks/Emblem';
import { artManifest } from '@/config/artManifest';
import { useGameSession } from '@/games/useGameSession';
import { useElementSize } from '@/hooks/useElementSize';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { feedback } from '@/utils/feedback';
import { cx, formatNumber } from '@/utils/format';
import { bestTap, groupAt, groupsOf, hoardMultiplier, popPoints, popThem2Engine, tap, tilesToGo, WAVES, type Booster, type P2State, type P2Tile, type TapResult } from './engine';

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

/** Holding a sticker: its whole group lifts, with what the pop would score. */
interface Press {
  ids: Set<number>;
  c: number;
  r: number;
  label: string;
  sub: string;
  big: boolean;
}

/** Where each sticker sits, by id (to see which ones fell after a pop). */
function positions(s: P2State): Map<number, string> {
  const m = new Map<number, string>();
  s.cols.forEach((col, c) => col.forEach((t, r) => m.set(t.id, `${c},${r}`)));
  return m;
}

const BIT_CAP = 90;

const tierOf = (n: number) => (n >= 18 ? 3 : n >= 13 ? 2 : n >= 6 ? 1 : 0);
const TIER_WORD = ['', 'Nice!', 'BIG POP!', 'MEGA POP!'];
const BOOSTER_NAME: Record<Booster, string> = { 'zap-h': 'Row Zapper!', 'zap-v': 'Column Zapper!', bomb: 'Sticker Bomb!', bolt: 'Strawberry Electric Bolt!' };

export default function PopThem2() {
  const session = useGameSession(popThem2Engine);
  const { state } = session;
  const reduced = useReducedMotion();
  const [boardRef, board] = useElementSize<HTMLDivElement>();
  const [ghosts, setGhosts] = useState<Ghost[]>([]);
  const [beams, setBeams] = useState<Beam[]>([]);
  const [floater, setFloater] = useState<{ key: number; title: string; points: number; x: number; y: number; tier: number } | null>(null);
  const [banner, setBanner] = useState<{ key: number; text: string } | null>(null);
  const [hint, setHint] = useState<Set<number> | null>(null);
  const [nudge, setNudge] = useState<{ id: number; n: number } | null>(null);
  const [freshFrom, setFreshFrom] = useState<number | null>(null);
  const [morph, setMorph] = useState<Set<number>>(new Set());
  const [born, setBorn] = useState<number | null>(null);
  const [shock, setShock] = useState<{ key: number; x: number; y: number; tier: number } | null>(null);
  const [bits, setBits] = useState<Bit[]>([]);
  const [press, setPress] = useState<Press | null>(null);
  /** Stickers that just fell: id → landing squash delay (ms), keyed by the pop that moved them. */
  const [landed, setLanded] = useState<{ key: number; delays: Map<number, number> } | null>(null);
  const [flash, setFlash] = useState<{ key: number; x: number; y: number } | null>(null);
  const timers = useRef<number[]>([]);

  useEffect(() => {
    setHint(null);
    setPress(null);
  }, [state]);
  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);
  const later = (ms: number, fn: () => void) => timers.current.push(window.setTimeout(fn, ms));

  const cell = Math.floor(Math.max(24, Math.min((board.width - 20) / state.width, (board.height - 44) / state.height)));
  const W = cell * state.width;
  const H = cell * state.height;
  const ox = (board.width - W) / 2;
  const oy = Math.max(10, (board.height - H) / 2 + 12);
  const pos = (c: number, r: number) => ({ x: ox + c * cell, y: oy + (state.height - 1 - r) * cell });
  const design = (kind: number) => (kind < 0 ? 0 : state.palette[kind]);

  // Live hoard multipliers: a shimmering pill on every group of 6+.
  const pills = useMemo(() => {
    return groupsOf(state, 6).map((g) => {
      const top = Math.max(...g.map(([, y]) => y));
      const topCells = g.filter(([, y]) => y === top).map(([x]) => x);
      const c = topCells[Math.floor(topCells.length / 2)];
      const mult = hoardMultiplier(g.length);
      return { key: `${state.cols[c][top].id}`, c, r: top, mult, n: g.length };
    });
  }, [state]);

  /** Touch down: lift the group (or booster) and show what it's worth. */
  const onPress = (c: number, r: number) => {
    if (session.result) return;
    const t = state.cols[c]?.[r];
    if (!t) return;
    if (t.fx) {
      setPress({ ids: new Set([t.id]), c, r, label: BOOSTER_NAME[t.fx].replace('!', ''), sub: 'tap to set off', big: true });
      return;
    }
    const g = groupAt(state, c, r);
    if (g.length < 2) return;
    const mult = hoardMultiplier(g.length);
    // The bubble sits over the group's top row, so it never hides the stickers it's about.
    const top = Math.max(...g.map(([, y]) => y));
    const topCells = g.filter(([, y]) => y === top).map(([x]) => x).sort((a, b) => a - b);
    setPress({ ids: new Set(g.map(([x, y]) => state.cols[x][y].id)), c: topCells[Math.floor(topCells.length / 2)], r: top, label: `+${formatNumber(popPoints(g.length))}`, sub: `${g.length} stickers${mult > 1 ? ` · ${mult}×` : ''}`, big: g.length >= 6 });
  };

  const onTap = (c: number, r: number) => {
    if (session.result) return;
    setPress(null);
    const res = tap(state, c, r);
    if (!res) {
      const t = state.cols[c][r];
      setNudge({ id: t.id, n: (nudge?.n ?? 0) + 1 });
      feedback('invalid');
      return;
    }
    celebrate(res, c, r);
    settle(state, res.next);
    session.apply(res.next);
  };

  /** Stickers that fell (or slid over) squash a little when they land. */
  const settle = (before: P2State, after: P2State) => {
    if (reduced) return;
    const was = positions(before);
    const delays = new Map<number, number>();
    after.cols.forEach((col, c) =>
      col.forEach((t, r) => {
        const from = was.get(t.id);
        if (!from || from === `${c},${r}`) return;
        const [, fr] = from.split(',').map(Number);
        delays.set(t.id, 170 + Math.max(0, fr - r) * 22 + c * 6);
      }),
    );
    if (!delays.size) return;
    const key = Date.now();
    setLanded({ key, delays });
    later(900, () => setLanded((l) => (l?.key === key ? null : l)));
  };

  const celebrate = (res: TapResult, c: number, r: number) => {
    const now = Date.now();
    const origin = pos(c, r);
    const dist = (x: number, y: number) => Math.min(Math.abs(x - c) + Math.abs(y - r), 14);
    setGhosts(
      res.cleared.map(({ tile, c: x, r: y }) => ({ key: `${tile.id}-${now}`, tile, ...pos(x, y), delay: reduced ? 0 : dist(x, y) * (res.kind === 'blast' ? 22 : 30) })),
    );
    later(520 + res.cleared.length * 4, () => setGhosts([]));
    // Confetti in the stickers' own colors, flung away from where you tapped.
    if (!reduced) {
      const n0 = res.cleared.length;
      const tier0 = Math.max(tierOf(res.kind === 'pop' ? res.group : n0), res.blasts.length ? 1 : 0);
      const per = tier0 >= 2 ? 3 : 2;
      const every = Math.max(1, Math.ceil((n0 * per) / BIT_CAP));
      const cx0 = origin.x + cell / 2;
      const cy0 = origin.y + cell / 2;
      const out: Bit[] = [];
      res.cleared.forEach(({ tile, c: x, r: y }, i) => {
        if (i % every) return;
        const p = pos(x, y);
        const px = p.x + cell / 2;
        const py = p.y + cell / 2;
        const base = px === cx0 && py === cy0 ? Math.random() * Math.PI * 2 : Math.atan2(py - cy0, px - cx0);
        const color = tile.kind < 0 && !tile.fx ? ['#ffd6ec', '#d9ceff', '#c4f5ee', '#ffe9b8'][i % 4] : DESIGN_COLORS[design(tile.kind)];
        for (let k = 0; k < per; k++) {
          const a = base + (Math.random() - 0.5) * 1.6;
          const d = (26 + Math.random() * 46) * (1 + tier0 * 0.35);
          out.push({
            key: `${tile.id}-${k}-${now}`,
            x: px,
            y: py,
            dx: Math.cos(a) * d,
            dy: Math.sin(a) * d - 26 - Math.random() * 30,
            rot: (Math.random() - 0.5) * 900,
            size: 5 + Math.random() * 5 + tier0,
            color,
            round: Math.random() < 0.4,
            star: tier0 >= 2 && k === 0 && i % 3 === 0,
            delay: dist(x, y) * (res.kind === 'blast' ? 22 : 30) + Math.random() * 40,
          });
        }
      });
      setBits(out);
      later(1100 + Math.min(14, n0) * 30, () => setBits((b) => (b.length && b[0].key.endsWith(`-${now}`) ? [] : b)));
    }
    if (res.blasts.length && !reduced) {
      setBeams(
        res.blasts.map((b, i) => {
          const p = pos(b.c, b.r);
          return {
            key: `${now}-${i}`,
            fx: b.fx,
            x: p.x + cell / 2,
            y: p.y + cell / 2,
            targets: b.fx === 'bolt' ? b.cells.slice(0, 40).map(([x, y]) => ({ x: pos(x, y).x + cell / 2, y: pos(x, y).y + cell / 2 })) : [],
            color: DESIGN_COLORS[design(b.kind)],
            delay: i * 90,
          };
        }),
      );
      later(800 + res.blasts.length * 90, () => setBeams([]));
    }
    const n = res.cleared.length;
    const tier = Math.max(tierOf(res.kind === 'pop' ? res.group : n), res.blasts.length >= 3 ? 3 : res.blasts.length ? 1 : 0);
    const title = res.kind === 'blast' ? (res.blasts.length > 1 ? `CHAIN ×${res.blasts.length}!` : BOOSTER_NAME[res.blasts[0].fx]) : res.group >= 6 ? `${TIER_WORD[tier]} ${hoardMultiplier(res.group)}×` : '';
    setFloater({ key: now, title, points: res.points, x: Math.min(Math.max(origin.x + cell / 2, 80), board.width - 80), y: origin.y - cell * 0.3, tier });
    if (tier >= 3 && !reduced) {
      setFlash({ key: now, x: origin.x + cell / 2, y: origin.y + cell / 2 });
      later(700, () => setFlash((f) => (f?.key === now ? null : f)));
    }
    if (tier >= 1 && !reduced) {
      setShock({ key: now, x: origin.x + cell / 2, y: origin.y + cell / 2, tier });
      if (tier >= 2) {
        const a = tier === 3 ? 7 : 4;
        boardRef.current?.animate(
          [
            { transform: 'translate(0,0) scale(1)' },
            { transform: `translate(${a}px, ${-a}px) scale(${1 + a / 400})`, offset: 0.15 },
            { transform: `translate(${-a}px, ${a * 0.6}px)`, offset: 0.35 },
            { transform: `translate(${a * 0.5}px, ${-a * 0.3}px)`, offset: 0.6 },
            { transform: 'translate(0,0) scale(1)' },
          ],
          { duration: tier === 3 ? 540 : 380, easing: 'ease-out' },
        );
      }
    }
    if (res.transformed.length) {
      setMorph(new Set(res.transformed));
      later(700, () => setMorph(new Set()));
    }
    if (res.spawned) {
      setBorn(res.spawned.id);
      later(600, () => setBorn(null));
    }
    if (res.wave) {
      setFreshFrom(Math.min(res.wave.freshFrom, res.refilledFrom ?? Infinity));
      setBanner({ key: now, text: `WAVE ${res.wave.number} OF ${WAVES}!` });
      later(1600, () => setBanner(null));
    } else {
      setFreshFrom(res.refilledFrom);
    }
    feedback(tier >= 3 ? 'unlock' : res.blasts.length || n >= 9 ? 'clear' : 'pop');
  };

  const onHint = () => {
    const best = bestTap(state);
    if (!best) return;
    const t = state.cols[best.c][best.r];
    const ids = t.fx ? [t.id] : groupsOf(state, 2).find((g) => g.some(([x, y]) => x === best.c && y === best.r))?.map(([x, y]) => state.cols[x][y].id) ?? [t.id];
    setHint(new Set(ids));
    session.noteHint();
    feedback('tap');
  };

  const left = tilesToGo(state);
  const reserve = state.reserve ?? 0;
  const waves = state.mode === 'waves';

  return (
    <MiniGameShell session={session} onHint={onHint} hudChip={waves ? { label: 'Wave', value: `${state.wave}/${WAVES}`, highlight: state.wave === WAVES } : { label: 'Left', value: left }}>
      <div ref={boardRef} className="relative h-full w-full overflow-hidden" onPointerUp={() => setPress(null)} onPointerCancel={() => setPress(null)} onPointerLeave={() => setPress(null)}>
        {board.width > 0 && (
          <>
            <div className="absolute flex items-center justify-between font-display text-[11px] uppercase tracking-wider text-game-muted" style={{ left: ox, width: W, top: oy - 24 }}>
              <span>{left} left</span>
              <span className="truncate px-2">{reserve > 0 ? `↓ ${reserve} to drop` : waves && state.wave < WAVES ? `wave ${state.wave + 1} next` : 'last sheet!'}</span>
              <span>Biggest ×{state.biggest}</span>
            </div>
            {/* The sheet's backing card */}
            <div
              className="absolute overflow-hidden rounded-2xl ring-1 ring-game-line"
              style={{ left: ox - 6, top: oy - 6, width: W + 12, height: H + 12, background: 'rgb(var(--g-surface))', boxShadow: '0 10px 24px -10px rgba(22,19,32,0.55), inset 0 0 0 4px rgba(255,255,255,0.05)' }}
            >
              <div className="absolute inset-0 opacity-60" style={{ background: 'radial-gradient(rgb(var(--g-line)) 1px, transparent 1.4px) 0 0 / 10px 10px' }} />
            </div>
          </>
        )}
        {board.width > 0 &&
          state.cols.map((col, c) =>
            col.map((t, r) => {
              const p = pos(c, r);
              const isNudge = nudge?.id === t.id;
              const isFresh = freshFrom !== null && t.id >= freshFrom && t.id !== born;
              const label = t.fx ? BOOSTER_NAME[t.fx].replace('!', '') : t.kind < 0 ? 'blank chameleon sticker' : `${DESIGN_NAMES[design(t.kind)]} sticker`;
              const lifted = press?.ids.has(t.id);
              const land = landed?.delays.get(t.id);
              return (
                <button
                  key={t.id}
                  type="button"
                  aria-label={label}
                  onClick={() => onTap(c, r)}
                  onPointerDown={() => onPress(c, r)}
                  className="absolute left-0 top-0 p-[2px] transition-transform duration-[260ms] ease-[cubic-bezier(0.3,1.3,0.5,1)]"
                  style={{ transform: `translate(${p.x}px, ${p.y}px)`, width: cell, height: cell, zIndex: lifted ? 7 : t.fx ? 2 : 1 }}
                >
                  <span
                    key={isNudge ? `n${nudge?.n}` : 'n'}
                    className={cx('block h-full w-full', isNudge && 'animate-shake', hint?.has(t.id) && 'animate-hint', born === t.id && 'animate-pop-in', lifted && (press?.big ? 'p2-lift p2-lift-big' : 'p2-lift'))}
                    style={isFresh ? ({ ['--drop' as string]: `${-(state.height - r + 2) * cell}px`, animation: `tile-drop 0.5s cubic-bezier(0.3, 1.2, 0.5, 1) ${c * 22 + r * 8}ms both` } as CSSProperties) : undefined}
                  >
                    <span key={land !== undefined ? `l${landed?.key}` : 'l'} className="block h-full w-full" style={land !== undefined ? { animation: `p2-land 0.36s ease-out ${land}ms both`, transformOrigin: '50% 100%' } : undefined}>
                      <Sticker tile={t} design={design(t.kind)} morph={morph.has(t.id)} />
                    </span>
                  </span>
                </button>
              );
            }),
          )}
        {/* One holographic sweep across the whole sheet (cheaper than animating every sticker). */}
        {board.width > 0 && !reduced && <span className="p2-sweep pointer-events-none absolute z-[3] overflow-hidden rounded-xl" style={{ left: ox, top: oy, width: W, height: H }} />}
        {/* Live hoard multipliers */}
        {board.width > 0 &&
          pills.map((p) => {
            const at = pos(p.c, p.r);
            return (
              <span
                key={p.key}
                className={cx('p2-pill pointer-events-none absolute z-[6] -translate-x-1/2 whitespace-nowrap rounded-full px-1.5 font-display leading-none text-white', p.mult >= 12 && 'p2-pill-mega')}
                style={{ left: at.x + cell / 2, top: at.y - 7, fontSize: p.mult >= 12 ? 11 : 10, paddingTop: 3, paddingBottom: 3 }}
                aria-label={`A group of ${p.n} is worth ${p.mult} times`}
              >
                {p.mult}×{p.mult >= 12 ? ' MEGA' : ''}
              </span>
            );
          })}
        {ghosts.map((g) => (
          <span key={g.key} className="pointer-events-none absolute left-0 top-0 z-20 p-[2px]" style={{ transform: `translate(${g.x}px, ${g.y}px)`, width: cell, height: cell }}>
            <span className="block h-full w-full" style={{ animation: `squish-pop 0.36s ease-in ${g.delay}ms both` }}>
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
            <span key={b.key} className="pointer-events-none absolute z-[24] rounded-full border-[4px]" style={{ left: b.x - cell * 1.5, top: b.y - cell * 1.5, width: cell * 3, height: cell * 3, borderColor: b.color, animation: `pop-shock 0.5s ease-out ${b.delay}ms both`, ['--grow' as string]: 1.6 } as CSSProperties} />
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
        {flash && (
          <span
            key={`flash${flash.key}`}
            className="pointer-events-none absolute inset-0 z-[26]"
            style={{ background: `radial-gradient(circle at ${flash.x}px ${flash.y}px, rgba(255,255,255,0.9), rgba(255,214,236,0.45) 35%, transparent 70%)`, animation: 'screen-flash 0.65s ease-out forwards' }}
          />
        )}
        {press && board.width > 0 && (
          <span
            className="pointer-events-none absolute z-[29] -translate-x-1/2 -translate-y-full"
            style={{ left: Math.min(Math.max(pos(press.c, press.r).x + cell / 2, 50), board.width - 50), top: pos(press.c, press.r).y - 4 }}
          >
            <span className={cx('flex flex-col items-center whitespace-nowrap rounded-xl px-2.5 py-1 font-display leading-none text-white shadow-lift animate-pop-in', press.big ? 'p2-holo' : 'bg-game-ink')}>
              <span className="text-[15px]">{press.label}</span>
              <span className="mt-0.5 text-[9px] uppercase tracking-wider opacity-85">{press.sub}</span>
            </span>
          </span>
        )}
        {shock && <span key={`shock${shock.key}`} className="pointer-events-none absolute z-[25] rounded-full border-[3px] border-white" style={{ left: shock.x - cell, top: shock.y - cell, width: cell * 2, height: cell * 2, animation: `pop-shock ${shock.tier >= 2 ? 0.55 : 0.4}s ease-out forwards`, ['--grow' as string]: shock.tier >= 3 ? 4.4 : shock.tier === 2 ? 3.2 : 2.2 } as CSSProperties} />}
        {floater && (
          <span key={`pts${floater.key}`} className="pointer-events-none absolute z-30" style={{ left: floater.x, top: floater.y }}>
            <span className={cx('block whitespace-nowrap font-display', floater.title ? 'p2-holo rounded-xl px-2.5 py-1 text-white shadow-lift animate-float-up-big' : 'text-2xl text-game-ink animate-float-up')}>
              {floater.title ? (
                <span className="flex flex-col items-center leading-none">
                  <span style={{ fontSize: 11 + floater.tier * 2 }}>{floater.title}</span>
                  <span style={{ fontSize: 20 + floater.tier * 5 }}>+{formatNumber(floater.points)}</span>
                </span>
              ) : (
                `+${formatNumber(floater.points)}`
              )}
            </span>
          </span>
        )}
        {banner && (
          <div key={banner.key} className="pointer-events-none absolute inset-x-0 top-[38%] z-40 flex justify-center">
            <span className="p2-holo rounded-2xl px-5 py-2 font-display text-2xl text-white shadow-lift animate-pop-in">{banner.text}</span>
          </div>
        )}
      </div>
    </MiniGameShell>
  );
}
