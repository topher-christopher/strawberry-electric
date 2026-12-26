import { useCallback, useEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from 'react';
import { MiniGameShell } from '@/components/MiniGameShell';
import { useGameDark } from '@/components/shell/theme';
import { useGameSession } from '@/games/useGameSession';
import { useElementSize } from '@/hooks/useElementSize';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { feedback } from '@/utils/feedback';
import { formatNumber } from '@/utils/format';
import { N, cardPoints, highestCard, slide, swipe, tripleEngine, type Card, type Dir, type Slide } from './engine';

/** Tile height over width. */
const RATIO = 1.1;

/** A leaf green 1, a strawberry 2, then cream ripening through the pinks to blueberry, a shade per step. */
const RIPE: readonly [face: string, ink: string][] = [
  ['#fff1df', '#5a2338'],
  ['#fcd5cb', '#5a2338'],
  ['#f6adb8', '#4f1a30'],
  ['#e488b4', '#3d1230'],
  ['#ab55a2', '#ffffff'],
  ['#7f439c', '#ffffff'],
  ['#583694', '#ffffff'],
  ['#36317c', '#ffffff'],
  ['#1f2658', '#ffd97a'],
];
/** 3 is step 0, 6 is step 1, 12 is step 2, … */
const step = (v: number) => Math.round(Math.log2(v / 3));
function look(v: number): { face: string; ink: string } {
  if (v === 1) return { face: '#4f8445', ink: '#ffffff' };
  if (v === 2) return { face: '#d8385c', ink: '#ffffff' };
  const [face, ink] = RIPE[Math.min(RIPE.length - 1, step(v))];
  return { face, ink };
}

const VECTOR: Record<Dir, [number, number]> = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] };
const KEYS: Record<string, Dir> = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down' };
const SLIDE_MS = 150;

/** Under the number: a leaf, a strawberry, or one more berry for every step up from 3. */
function Sprig({ v, ink }: { v: number; ink: string }) {
  if (v === 1) return <path d="M12 5c4-5 12-5 16-1-3 5-11 6-16 1zM12 5h9" fill={ink} fillOpacity="0.85" stroke="#4f8445" strokeWidth="0.8" />;
  if (v === 2)
    return (
      <>
        <path d="M20 9.600c-3.400-1.800-4.800-4-4.200-6 1.200-1.300 2.800-1.300 4.200-.6 1.400-.7 3-.7 4.200.6.6 2-.8 4.200-4.200 6z" fill={ink} fillOpacity="0.9" />
        <path d="M17 2.400L20 .6l3 1.800-3 1.200z" fill="#8fd07c" />
      </>
    );
  const n = step(v) + 1;
  const gap = Math.min(5, 34 / n);
  return (
    <>
      {Array.from({ length: n }, (_, i) => (
        <circle key={i} cx={20 + (i - (n - 1) / 2) * gap} cy="5" r={Math.min(1.9, gap * 0.42)} fill={ink} fillOpacity="0.7" />
      ))}
    </>
  );
}

function CardFace({ v, top, w, h }: { v: number; top: boolean; w: number; h: number }) {
  const c = look(v);
  const digits = String(v).length;
  return (
    <span
      className="relative block h-full w-full overflow-hidden"
      style={{ background: c.face, color: c.ink, borderRadius: w * 0.24, boxShadow: `inset 0 ${-h * 0.035}px 0 rgba(50, 10, 40, 0.14)${top ? `, inset 0 0 0 ${Math.max(2, w * 0.035)}px #f0b13c` : ''}` }}
    >
      <span className="absolute inset-x-0 top-0 grid place-items-center font-bold leading-none tabular-nums" style={{ height: '80%', fontSize: Math.min(h * 0.46, (w * 1.22) / Math.max(2, digits)) }}>
        {v}
      </span>
      <svg viewBox="0 0 40 10" className="absolute inset-x-0 mx-auto w-[72%]" style={{ bottom: '11%' }} aria-hidden="true">
        <Sprig v={v} ink={c.ink} />
      </svg>
    </span>
  );
}

interface Drag {
  dir: Dir;
  /** 0–1: how far across the cards have been pulled. */
  far: number;
  slide: Slide | null;
}

export default function TripleBerry() {
  const session = useGameSession(tripleEngine);
  const { state } = session;
  const dark = useGameDark();
  const reduced = useReducedMotion();
  const [areaRef, area] = useElementSize<HTMLDivElement>();
  const [drag, setDrag] = useState<Drag | null>(null);
  const press = useRef<{ id: number; x: number; y: number; at: number; axis: 'x' | 'y' | null } | null>(null);
  /** The card that just came in, the pairs that just joined, and the cards they covered. */
  const [last, setLast] = useState<{ dealt: number; dir: Dir; joined: Set<number>; under: { at: number; card: Card }[] } | null>(null);
  const timer = useRef<number | undefined>(undefined);

  const w = Math.max(44, Math.min((area.width - 56) / N, (area.height - 150) / N / RATIO - 6, 118));
  const h = w * RATIO;
  const gap = Math.max(6, w * 0.1);
  const pw = w * N + gap * (N + 1);
  const ph = h * N + gap * (N + 1);
  const ox = (area.width - pw) / 2;
  const oy = Math.max(92, 84 + (area.height - 84 - ph) / 2);
  const xy = (i: number): [number, number] => [gap + (i % N) * (w + gap), gap + Math.floor(i / N) * (h + gap)];

  useEffect(() => {
    setLast(null);
    setDrag(null);
    press.current = null;
  }, [session.dealKey]);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const commit = useCallback(
    (dir: Dir) => {
      if (session.result) return;
      const res = swipe(state, dir);
      if (!res) {
        feedback('invalid');
        return;
      }
      setLast({ dealt: res.dealt.card.id, dir, joined: new Set(res.slide.joined.map((j) => j.over.id)), under: res.slide.joined.map((j) => ({ at: j.at, card: j.under })) });
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setLast((l) => (l ? { ...l, under: [] } : l)), SLIDE_MS);
      const best = Math.max(0, ...res.slide.joined.map((j) => j.v));
      feedback(best > highestCard(state) ? 'unlock' : best >= 48 ? 'clear' : best ? 'pop' : 'move');
      session.apply(res.next);
    },
    [session, state],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const dir = KEYS[e.key];
      if (!dir || session.paused || document.querySelector('[role="dialog"]')) return;
      e.preventDefault();
      commit(dir);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [commit, session.paused]);

  const onDown = (e: ReactPointerEvent) => {
    if (session.result || press.current) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    press.current = { id: e.pointerId, x: e.clientX, y: e.clientY, at: Date.now(), axis: null };
  };
  const onMove = (e: ReactPointerEvent) => {
    const p = press.current;
    if (!p || p.id !== e.pointerId) return;
    const dx = e.clientX - p.x;
    const dy = e.clientY - p.y;
    if (!p.axis) {
      if (Math.hypot(dx, dy) < 8) return;
      p.axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
    }
    const d = p.axis === 'x' ? dx : dy;
    const dir: Dir = p.axis === 'x' ? (d < 0 ? 'left' : 'right') : d < 0 ? 'up' : 'down';
    const step = (p.axis === 'x' ? w : h) + gap;
    setDrag((prev) => ({ dir, far: Math.min(1, Math.abs(d) / step), slide: prev?.dir === dir ? prev.slide : slide(state.cells, dir) }));
  };
  const onUp = (e: ReactPointerEvent) => {
    const p = press.current;
    if (!p || p.id !== e.pointerId) return;
    press.current = null;
    const d = drag;
    setDrag(null);
    if (!d) return;
    const flick = Date.now() - p.at < 260 && Math.hypot(e.clientX - p.x, e.clientY - p.y) > 22;
    if (d.far > 0.36 || flick) commit(d.dir);
  };

  const high = highestCard(state);
  const cards = state.cells.flatMap((card, i) => (card ? [{ card, i }] : []));
  const upNext = state.bonus ? { face: '#f0b13c', ink: '#47202f' } : look(state.next);

  return (
    <MiniGameShell session={session} noUndo victoryDelay={reduced ? 0 : 1900}>
      <div
        ref={areaRef}
        className="relative h-full w-full select-none overflow-hidden"
        style={{ touchAction: 'none' }}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={() => {
          press.current = null;
          setDrag(null);
        }}
        role="application"
        aria-label={`Board: ${Array.from({ length: N }, (_, r) => state.cells.slice(r * N, r * N + N).map((c) => c?.v ?? 'empty').join(' ')).join('; ')}. Next card: ${state.bonus ? 'bonus' : state.next}. Swipe or use the arrow keys.`}
      >
        {area.width > 0 && (
          <>
            <div className="absolute flex flex-col items-center gap-1" style={{ left: '50%', top: oy - 80, transform: 'translateX(-50%)' }}>
              <span
                key={`${session.moves}-${session.dealKey}`}
                className="grid h-[44px] w-[40px] place-items-center rounded-[10px] text-xl font-bold leading-none shadow-[0_2px_6px_rgba(60,10,40,0.2)] animate-pop-in"
                style={{ background: upNext.face, color: upNext.ink }}
              >
                {state.bonus ? '+' : state.next}
              </span>
              <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-game-muted">Next</span>
            </div>
            <div className="absolute" style={{ left: ox, top: oy, width: pw, height: ph, borderRadius: w * 0.3, background: dark ? '#2c2029' : '#ecd3cf' }}>
              {Array.from({ length: N * N }, (_, i) => {
                const [x, y] = xy(i);
                return <span key={i} className="absolute" style={{ left: x, top: y, width: w, height: h, borderRadius: w * 0.24, background: dark ? '#3b2c37' : '#dfbfbc' }} />;
              })}
              <div className="absolute inset-0 overflow-hidden" style={{ borderRadius: w * 0.3 }}>
                {last?.under.map((u) => {
                  const [x, y] = xy(u.at);
                  return (
                    <span key={`u${u.card.id}`} className="absolute" style={{ left: x, top: y, width: w, height: h }}>
                      <CardFace v={u.card.v} top={false} w={w} h={h} />
                    </span>
                  );
                })}
                {cards.map(({ card, i }) => {
                  const [x, y] = xy(i);
                  const [vx, vy] = drag ? VECTOR[drag.dir] : [0, 0];
                  // Nothing can go that way: the whole board just leans a little.
                  const pull = !drag ? 0 : drag.slide ? (drag.slide.moving.has(card.id) ? drag.far : 0) : drag.far * 0.07;
                  const dealt = last?.dealt === card.id;
                  const [ix, iy] = last ? VECTOR[last.dir] : [0, 0];
                  return (
                    <span
                      key={card.id}
                      className="absolute left-0 top-0"
                      style={{
                        width: w,
                        height: h,
                        transform: `translate(${x + vx * pull * (w + gap)}px, ${y + vy * pull * (h + gap)}px)`,
                        transition: drag || reduced ? undefined : `transform ${SLIDE_MS}ms ease-out`,
                        zIndex: drag?.slide?.moving.has(card.id) || last?.joined.has(card.id) ? 5 : 1,
                      }}
                    >
                      <span
                        key={`${card.v}`}
                        className="relative block h-full w-full"
                        style={
                          reduced
                            ? undefined
                            : dealt
                              ? ({ ['--in-x' as string]: `${-ix * (w + gap)}px`, ['--in-y' as string]: `${-iy * (h + gap)}px`, animation: `card-in ${SLIDE_MS + 60}ms ease-out both` } as CSSProperties)
                              : last?.joined.has(card.id)
                                ? { animation: 'card-join 260ms ease-out 60ms both' }
                                : undefined
                        }
                      >
                        <CardFace v={card.v} top={card.v === high && high > 3} w={w} h={h} />
                        {session.result && card.v >= 3 && (
                          <span className="absolute inset-x-0 top-[6%] text-center text-[11px] font-bold tabular-nums animate-pop-in" style={{ color: look(card.v).ink, animationDelay: `${i * 60}ms`, animationFillMode: 'both' }}>
                            +{formatNumber(cardPoints(card.v))}
                          </span>
                        )}
                      </span>
                    </span>
                  );
                })}
              </div>
            </div>
          </>
        )}
      </div>
    </MiniGameShell>
  );
}
