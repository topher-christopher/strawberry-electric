import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { MiniGameShell } from '@/components/MiniGameShell';
import { useGameDark } from '@/components/shell/theme';
import { ArtSlot } from '@/components/ArtSlot';
import { artManifest } from '@/config/artManifest';
import { RevealArt } from '@/games/shared/RevealArt';
import { useGameSession } from '@/games/useGameSession';
import { useElementSize } from '@/hooks/useElementSize';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { feedback } from '@/utils/feedback';
import { cx } from '@/utils/format';
import { largestGroup, popEngine, popGroup, popPoints, tilesToGo, type PopBackground, type PopTile } from './engine';

const stamps = artManifest.games['pop-them'].stamps;
const reveals = artManifest.games['arrow-tap-away'].reveals;
const SKETCH: Record<Exclude<PopBackground, 'plain' | 'random'>, number> = { tv: 0, couch: 1, berry: 2 };
const KIND_NAMES = ['black star', 'white ring', 'grey bolt', 'striped heart'];

const TILE_BG: CSSProperties[] = [
  { background: '#111111', color: '#ffffff' },
  { background: '#ffffff', color: '#111111', boxShadow: 'inset 0 0 0 3px #111' },
  { background: '#8f8c82', color: '#111111', boxShadow: 'inset 0 0 0 1.5px #111' },
  { background: 'repeating-linear-gradient(45deg, #111 0 2px, #f6f3ea 2px 6px)', color: '#111111', boxShadow: 'inset 0 0 0 1.5px #111' },
];

function StampFallback({ kind }: { kind: number }) {
  const shapes = [
    <path key="s" d="M20 6l4.2 9 9.8 1-7.4 6.6L28.8 33 20 28l-8.8 5 2.2-10.4L6 16l9.8-1z" fill="currentColor" />,
    <g key="r">
      <circle cx="20" cy="20" r="10" fill="none" stroke="currentColor" strokeWidth="4" />
      <circle cx="20" cy="20" r="3.5" fill="currentColor" />
    </g>,
    <path key="b" d="M23 5L11 22h8l-3 13 13-18h-8l2-12z" fill="#fff" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round" />,
    <path key="h" d="M20 33S7 25 7 16a6.5 6.5 0 0 1 13-3 6.5 6.5 0 0 1 13 3c0 9-13 17-13 17z" fill="#fff" stroke="currentColor" strokeWidth="2.8" />,
  ];
  return (
    <svg viewBox="0 0 40 40" className="h-full w-full">
      {shapes[kind]}
    </svg>
  );
}

interface Ghost {
  key: string;
  tile: PopTile;
  x: number;
  y: number;
  /** Ripples outward from the tapped stamp. */
  delay: number;
}

interface Bit {
  key: string;
  x: number;
  y: number;
  dx: number;
  dy: number;
  rot: number;
  size: number;
  star: boolean;
  dark: boolean;
  delay: number;
}

/** How big a pop feels: 0 small, 1 nice (6+), 2 big (10+), 3 huge (15+). */
const tierOf = (n: number) => (n >= 15 ? 3 : n >= 10 ? 2 : n >= 6 ? 1 : 0);
const TIER_WORD = ['', 'Nice!', 'BIG POP!', 'MEGA POP!'];

export default function PopThem() {
  const session = useGameSession(popEngine);
  const { state } = session;
  const [boardRef, board] = useElementSize<HTMLDivElement>();
  const dark = useGameDark();
  const [ghosts, setGhosts] = useState<Ghost[]>([]);
  const [floater, setFloater] = useState<{ key: number; text: string; points: number; x: number; y: number; tier: number } | null>(null);
  const [hint, setHint] = useState<Set<number> | null>(null);
  const [nudge, setNudge] = useState<{ id: number; n: number } | null>(null);
  /** Tiles with an id at or above this just dropped in from the top (refill modes). */
  const [freshFrom, setFreshFrom] = useState<number | null>(null);
  const [bits, setBits] = useState<Bit[]>([]);
  const [shock, setShock] = useState<{ key: number; x: number; y: number; tier: number } | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const bitsTimer = useRef<number | undefined>(undefined);
  const reduced = useReducedMotion();

  useEffect(() => setHint(null), [state]);
  useEffect(
    () => () => {
      window.clearTimeout(timer.current);
      window.clearTimeout(bitsTimer.current);
    },
    [],
  );

  const cell = Math.floor(Math.max(24, Math.min((board.width - 16) / state.width, (board.height - 40) / state.height)));
  const W = cell * state.width;
  const H = cell * state.height;
  const ox = (board.width - W) / 2;
  const oy = Math.max(8, (board.height - H) / 2 + 10);
  const pos = (c: number, r: number) => ({ x: ox + c * cell, y: oy + (state.height - 1 - r) * cell });

  const tap = (c: number, r: number) => {
    if (session.result) return;
    const res = popGroup(state, c, r);
    if (!res) {
      const t = state.cols[c][r];
      setNudge({ id: t.id, n: (nudge?.n ?? 0) + 1 });
      feedback('invalid');
      return;
    }
    const n = res.popped.length;
    const tier = tierOf(n);
    const idSet = new Set(res.popped.map((t) => t.id));
    const g: Ghost[] = [];
    state.cols.forEach((col, x) =>
      col.forEach((t, y) => idSet.has(t.id) && g.push({ key: `${t.id}-${Date.now()}`, tile: t, ...pos(x, y), delay: reduced ? 0 : Math.min(Math.abs(x - c) + Math.abs(y - r), 12) * 30 })),
    );
    setGhosts(g);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setGhosts([]), 400 + Math.max(...g.map((x) => x.delay)));
    // Where the pop "is": the middle of the cleared group.
    const mid = g.reduce((a, t) => ({ x: a.x + t.x / g.length, y: a.y + t.y / g.length }), { x: 0, y: 0 });
    const cx = mid.x + cell / 2;
    const cy = mid.y + cell / 2;
    setFloater({
      key: Date.now(),
      text: `+${popPoints(n)}`,
      points: popPoints(n),
      x: Math.min(Math.max(cx, 70), board.width - 70),
      y: tier ? cy - cell * 0.6 : pos(c, r).y,
      tier,
    });
    if (tier >= 1 && !reduced) {
      // Confetti of stamps + stars, a shock ring, and (for big pops) a thump of the whole sheet.
      const count = Math.min(10 + n * 2, 44);
      setBits(
        Array.from({ length: count }, (_, i) => {
          const a = Math.random() * Math.PI * 2;
          const d = cell * (1.2 + Math.random() * (1.6 + tier));
          return { key: `${Date.now()}-${i}`, x: cx, y: cy, dx: Math.cos(a) * d, dy: Math.sin(a) * d - cell * 0.6, rot: (Math.random() - 0.5) * 720, size: 6 + Math.random() * 7, star: i % 4 === 0, dark: i % 3 !== 0, delay: Math.random() * 80 };
        }),
      );
      window.clearTimeout(bitsTimer.current);
      bitsTimer.current = window.setTimeout(() => setBits([]), 1100);
      setShock({ key: Date.now(), x: cx, y: cy, tier });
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
          { duration: tier === 3 ? 520 : 380, easing: 'ease-out' },
        );
      }
    }
    feedback(tier >= 3 ? 'unlock' : n >= 8 ? 'clear' : 'pop');
    setFreshFrom(res.next.nextId > state.nextId ? state.nextId : null);
    session.apply(res.next);
  };

  const onHint = () => {
    const g = largestGroup(state);
    if (g.length) {
      setHint(new Set(g.map(([x, y]) => state.cols[x][y].id)));
      session.noteHint();
      feedback('tap');
    }
  };

  const left = tilesToGo(state);
  const reserve = state.reserve;
  const bg = session.options.background;
  const sketch = bg === 'plain' ? null : bg === 'random' ? state.reveal : SKETCH[bg];
  const sketchArt = sketch === null ? null : <ArtSlot art={reveals[sketch]} fallback={<RevealArt index={sketch} />} fill />;

  return (
    <MiniGameShell session={session} onHint={onHint} victoryArt={sketch === null ? undefined : <ArtSlot art={reveals[sketch]} fallback={<RevealArt index={sketch} />} />}>
      {/* Dark Mode: the monochrome sheet simply inverts (black ink on white → light ink on charcoal). */}
      <div ref={boardRef} className="relative h-full w-full overflow-hidden transition-[filter] duration-300" style={dark ? { filter: 'invert(0.9) hue-rotate(180deg)' } : undefined}>
        {board.width > 0 && (
          <>
            <div className="absolute flex items-center justify-between font-display text-[11px] uppercase tracking-wider text-game-muted" style={{ left: ox, width: W, top: oy - 22 }}>
              <span>{left} left</span>
              {state.mode !== 'classic' && <span>{reserve > 0 ? `↓ ${reserve} to drop` : 'last sheet!'}</span>}
              <span>Biggest ×{state.biggest}</span>
            </div>
            <div className="absolute overflow-hidden rounded-md bg-white shadow-[4px_4px_0_#111] ring-2 ring-[#111]" style={{ left: ox - 4, top: oy - 4, width: W + 8, height: H + 8 }}>
              {sketchArt}
            </div>
          </>
        )}
        {board.width > 0 &&
          state.cols.map((col, c) =>
            col.map((t, r) => {
              const p = pos(c, r);
              const isNudge = nudge?.id === t.id;
              const isFresh = freshFrom !== null && t.id >= freshFrom;
              return (
                <button
                  key={t.id}
                  type="button"
                  aria-label={KIND_NAMES[t.kind]}
                  onClick={() => tap(c, r)}
                  className="absolute left-0 top-0 p-[2px] transition-transform duration-[260ms] ease-[cubic-bezier(0.3,1.3,0.5,1)]"
                  style={{ transform: `translate(${p.x}px, ${p.y}px)`, width: cell, height: cell, ...(sketch === null ? null : { background: '#fff' }) }}
                >
                  <span
                    key={isNudge ? `n${nudge?.n}` : 'n'}
                    className={cx('relative block h-full w-full overflow-hidden rounded-[6px]', isNudge && 'animate-shake', hint?.has(t.id) && 'animate-hint')}
                    style={{
                      ...TILE_BG[t.kind],
                      ...(isFresh ? ({ ['--drop' as string]: `${-(state.height - r) * cell}px`, animation: `tile-drop 0.42s cubic-bezier(0.3, 1.2, 0.5, 1) ${c * 18}ms both` } as CSSProperties) : null),
                    }}
                  >
                    <span className="absolute inset-[16%]">
                      <ArtSlot art={stamps[t.kind]} fallback={<StampFallback kind={t.kind} />} badge={t.id < 4} fit="contain" className="h-full w-full" />
                    </span>
                  </span>
                </button>
              );
            }),
          )}
        {ghosts.map((g) => (
          <span key={g.key} className="pointer-events-none absolute left-0 top-0 z-20 p-[2px]" style={{ transform: `translate(${g.x}px, ${g.y}px)`, width: cell, height: cell }}>
            <span className="relative block h-full w-full overflow-hidden rounded-[6px]" style={{ ...TILE_BG[g.tile.kind], animation: `squish-pop 0.34s ease-in ${g.delay}ms both` }}>
              <span className="absolute inset-[16%]">
                <ArtSlot art={stamps[g.tile.kind]} fallback={<StampFallback kind={g.tile.kind} />} badge={false} fit="contain" className="h-full w-full" />
              </span>
            </span>
          </span>
        ))}
        {shock && (
          <span
            key={`shock${shock.key}`}
            className="pointer-events-none absolute z-[25] rounded-full border-[3px] border-[#111]"
            style={{ left: shock.x - cell, top: shock.y - cell, width: cell * 2, height: cell * 2, animation: `pop-shock ${shock.tier >= 2 ? 0.55 : 0.4}s ease-out forwards`, ['--grow' as string]: shock.tier >= 3 ? 4.2 : shock.tier === 2 ? 3.2 : 2.2 } as CSSProperties}
          />
        )}
        {bits.map((b) => (
          <span
            key={b.key}
            className="pointer-events-none absolute z-[28] grid place-items-center leading-none"
            style={
              {
                left: b.x - b.size / 2,
                top: b.y - b.size / 2,
                width: b.size,
                height: b.size,
                background: b.star ? 'transparent' : b.dark ? '#111' : '#fff',
                color: '#111',
                border: b.star ? undefined : '1.5px solid #111',
                fontSize: b.size * 1.6,
                ['--dx' as string]: `${b.dx}px`,
                ['--dy' as string]: `${b.dy}px`,
                ['--rot' as string]: `${b.rot}deg`,
                animation: `pop-bit 0.85s cubic-bezier(0.2, 0.7, 0.4, 1) ${b.delay}ms forwards`,
              } as CSSProperties
            }
          >
            {b.star ? '★' : null}
          </span>
        ))}
        {floater && (
          <span
            key={`pts${floater.key}`}
            className={cx('pointer-events-none absolute z-30 whitespace-nowrap font-display text-[#111]', floater.tier ? 'rounded-lg border-2 border-[#111] bg-white px-2.5 py-0.5 shadow-[3px_3px_0_#111] animate-float-up-big' : 'text-2xl [text-shadow:2px_2px_0_#fff] animate-float-up')}
            style={{ left: floater.x, top: floater.y }}
          >
            {floater.tier ? (
              <span className="flex flex-col items-center leading-none">
                <span className="text-[11px] uppercase tracking-wider" style={{ fontSize: 11 + floater.tier * 2 }}>
                  {TIER_WORD[floater.tier]}
                </span>
                <span style={{ fontSize: 20 + floater.tier * 5 }}>+{floater.points}</span>
              </span>
            ) : (
              floater.text
            )}
          </span>
        )}
      </div>
    </MiniGameShell>
  );
}
