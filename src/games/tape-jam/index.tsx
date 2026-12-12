import { useEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react';
import { MiniGameShell } from '@/components/MiniGameShell';
import { ArtSlot } from '@/components/ArtSlot';
import { artManifest } from '@/config/artManifest';
import { useGameSession } from '@/games/useGameSession';
import { useElementSize } from '@/hooks/useElementSize';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { feedback } from '@/utils/feedback';
import { cx } from '@/utils/format';
import { MOVIES, SHELVES } from '@/games/shared/movies';
import { LabelTitle } from '@/games/shared/LabelTitle';
import { exitSlot, tapeJamEngine, tapeJamHint, occupancy, relocate, sendHome, type NDMove, type Piece, type Side, type Slot } from './engine';

const art = artManifest.games['tape-jam'];

/** Shelves (see `shared/movies.ts`): neon color (slots and labels) and label ink. Each also has its own icon, so color is never the only cue. */
const GENRES = [
  { color: '#ffd23f', ink: '#3a2a00' },
  { color: '#3ee07a', ink: '#062b14' },
  { color: '#ff4fa3', ink: '#3d0020' },
  { color: '#38d6c4', ink: '#032b27' },
  { color: '#ff7a1a', ink: '#2d0d00' },
  { color: '#9a8cff', ink: '#160d3d' },
].map((g, i) => ({ ...g, word: SHELVES[i] }));

/** What the counter clerk calls out, return by return. */
const RETURN_WORDS = ['Returned!', 'Rewound!', 'Nice!', 'Late fee waived!', 'Back on the shelf!', 'Staff pick!', 'On a roll!', 'Rental royalty!', 'Speed rewind!', 'Shelf stocker!', 'Be kind!', 'Almost closing!'];

const titleOf = (p: Piece) => (p.title !== undefined ? MOVIES[p.title] : undefined);

/** Genre icon in a 20×20 box. */
function GenreIcon({ genre, ink }: { genre: number; ink: string }) {
  const icons: ReactNode[] = [
    <g key="c">
      <circle cx="10" cy="10" r="8" fill="none" stroke={ink} strokeWidth="2" />
      <circle cx="7" cy="8" r="1.4" fill={ink} />
      <circle cx="13" cy="8" r="1.4" fill={ink} />
      <path d="M5.8 11.5q4.2 5 8.4 0" stroke={ink} strokeWidth="2" fill="none" strokeLinecap="round" />
    </g>,
    <path key="h" d="M4 18V9a6 6 0 0 1 12 0v9l-2-2-2 2-2-2-2 2-2-2zM7.5 8.5h1.5M11 8.5h1.5" fill={ink} stroke={ink} strokeWidth="0.6" />,
    <path key="r" d="M10 17S3 12.5 3 7.6A3.6 3.6 0 0 1 10 6a3.6 3.6 0 0 1 7 1.6C17 12.5 10 17 10 17z" fill={ink} />,
    <g key="tv">
      <rect x="2.5" y="6" width="15" height="11" rx="2.4" fill="none" stroke={ink} strokeWidth="2" />
      <path d="M7 2.5l3 3.3 3-3.3" stroke={ink} strokeWidth="1.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M10 14.6s-3.4-2.1-3.4-4.3a1.7 1.7 0 0 1 3.4-.6 1.7 1.7 0 0 1 3.4.6c0 2.2-3.4 4.3-3.4 4.3z" fill={ink} />
    </g>,
    <g key="d">
      <rect x="2.5" y="8.5" width="15" height="9" rx="1.2" fill={ink} />
      <path d="M2.5 8.5l13.6-4.4.8 2.6L3.3 11z" fill={ink} />
      <path d="M6 6.9l1.6 2.7M10 5.6l1.6 2.7M14 4.3l1.5 2.6" stroke="#ffffff" strokeOpacity="0.85" strokeWidth="1.3" />
    </g>,
    <g key="f">
      <ellipse cx="10" cy="8" rx="5.6" ry="6.4" fill={ink} />
      <path d="M10 14.4l-1 1.6h2zM10 16q-1.5 2 0 3.5" stroke={ink} strokeWidth="1.2" fill={ink} />
    </g>,
  ];
  return (
    <svg viewBox="0 0 20 20" className="h-full w-full" aria-hidden="true">
      {icons[genre % icons.length]}
    </svg>
  );
}

function GenreBadge({ genre, ink }: { genre: number; ink?: string }) {
  return <ArtSlot art={art.genres[genre]} fallback={<GenreIcon genre={genre} ink={ink ?? GENRES[genre].ink} />} badge={false} fit="contain" className="h-full w-full" />;
}

/** A tape seen from above, drawn lying sideways in an L × 1 box. */
function TapeFace({ len, genre, title }: { len: number; genre: number; title?: string }) {
  const g = GENRES[genre];
  const mid = len / 2;
  const pack = len >= 3;
  return (
    <g>
      <rect x={0.05} y={0.06} width={len - 0.1} height={0.88} rx={0.12} fill="#1a1820" stroke="#000" strokeWidth={0.025} />
      <rect x={0.09} y={0.09} width={len - 0.18} height={0.07} rx={0.035} fill="#fff" opacity={0.1} />
      <rect x={0.14} y={0.15} width={len - 0.28} height={0.38} rx={0.05} fill={g.color} />
      <rect x={0.14} y={0.47} width={len - 0.28} height={0.04} fill={g.ink} opacity={0.35} />
      <text x={0.2} y={0.215} fontSize={0.065} fontWeight={800} fill={g.ink} opacity={0.7} fontFamily="Bungee, system-ui" letterSpacing={0.01}>
        {pack ? `${g.word} · DOUBLE FEATURE` : g.word}
      </text>
      <LabelTitle text={title ?? g.word} x={0.2} y={0.355} width={len - 0.85} size={0.14} color={g.ink} />
      {(pack ? [mid - 0.75, mid + 0.75] : [mid]).map((m, k) => (
        <g key={k}>
          <rect x={m - 0.42} y={0.6} width={0.84} height={0.26} rx={0.06} fill="#2f3140" />
          {[m - 0.22, m + 0.22].map((cx_, i) => (
            <g key={i}>
              <circle cx={cx_} cy={0.73} r={0.1 - i * 0.03} fill="#3a2418" />
              <circle cx={cx_} cy={0.73} r={0.05} fill="#e9e6df" />
            </g>
          ))}
        </g>
      ))}
    </g>
  );
}

/** A box set (2×2): a cardboard slipcase in the genre's color. */
function BoxFace({ genre, title }: { genre: number; title?: string }) {
  const g = GENRES[genre];
  return (
    <g>
      <rect x={0.06} y={0.06} width={1.88} height={1.88} rx={0.14} fill={g.color} stroke="#000" strokeOpacity={0.5} strokeWidth={0.03} />
      <rect x={0.06} y={0.06} width={1.88} height={0.42} rx={0.14} fill="#1a1820" />
      <text x={1} y={0.34} textAnchor="middle" fontSize={0.17} fontWeight={800} fill={g.color} fontFamily="Bungee, system-ui">
        BOX SET
      </text>
      <path d="M0.2 1.5h1.6" stroke={g.ink} strokeOpacity={0.35} strokeWidth={0.04} />
      <g transform="translate(0.18 0)">
        <LabelTitle text={title ?? g.word} x={0} y={1.72} width={1.64} size={0.17} color={g.ink} />
      </g>
    </g>
  );
}

function PieceArt({ p }: { p: Piece }) {
  const box = p.w === p.h;
  const len = Math.max(p.w, p.h);
  const vertical = p.h > p.w;
  return (
    <div className="absolute inset-0">
      <svg viewBox={`0 0 ${p.w} ${p.h}`} className="absolute inset-0 h-full w-full overflow-visible" aria-hidden="true" style={{ filter: 'drop-shadow(0 3px 2px rgba(0,0,0,0.45))' }}>
        {box ? <BoxFace genre={p.color} title={titleOf(p)?.label} /> : <g transform={vertical ? 'translate(1 0) rotate(90)' : undefined}>{<TapeFace len={len} genre={p.color} title={titleOf(p)?.label} />}</g>}
      </svg>
      {/* Genre sticker (drop-in art replaces the drawn icon) */}
      <span
        className="absolute grid place-items-center rounded-full"
        style={
          box
            ? { left: '30%', top: '30%', width: '40%', height: '40%' }
            : vertical
              ? { left: '22%', bottom: 6, width: '56%', aspectRatio: '1', background: '#ffffffd0' }
              : { right: 6, top: '18%', height: '40%', aspectRatio: '1', background: '#ffffffd0' }
        }
      >
        <span className="block h-[80%] w-[80%]">
          <GenreBadge genre={p.color} />
        </span>
      </span>
    </div>
  );
}

interface Drag {
  id: number;
  startX: number;
  startY: number;
  /** Where it started and where it is now (anchor = r * W + c). */
  from: number;
  at: number;
  grid: Int16Array;
  moved: boolean;
}

interface Ghost {
  key: number;
  piece: Piece;
  /** Anchors it drives through, then out of `side`. */
  path: number[];
  side: Side;
}

export default function TapeJam() {
  const session = useGameSession(tapeJamEngine);
  const { state } = session;
  const reduced = useReducedMotion();
  const [boardRef, board] = useElementSize<HTMLDivElement>();
  const [drag, setDrag] = useState<Drag | null>(null);
  const dragRef = useRef<Drag | null>(null);
  const [hint, setHint] = useState<NDMove | null>(null);
  const [bump, setBump] = useState<{ id: number; n: number } | null>(null);
  const [ghosts, setGhosts] = useState<Ghost[]>([]);
  const [glow, setGlow] = useState<{ slot: number; n: number } | null>(null);
  const [burst, setBurst] = useState<{ key: number; x: number; y: number; color: string; tier: number; n: number } | null>(null);
  const [callout, setCallout] = useState<{ key: number; x: number; y: number; tier: number; text: string; sub: string } | null>(null);

  useEffect(() => setHint(null), [state]);
  useEffect(() => {
    setGhosts([]);
    setDrag(null);
    dragRef.current = null;
  }, [session.dealKey]);

  const { W, H } = state;
  const frameF = 0.5; // frame thickness in cells
  const cell = Math.max(26, Math.floor(Math.min((board.width - 16) / (W + frameF * 2), (board.height - 40) / (H + frameF * 2), 76)));
  const F = cell * frameF;
  const roomW = W * cell;
  const roomH = H * cell;
  const ox = Math.max(0, (board.width - roomW) / 2);
  const oy = Math.max(F + 26, (board.height - roomH) / 2 + 8);
  const xy = (a: number) => ({ x: (a % W) * cell, y: Math.floor(a / W) * cell });

  const remainingOf = (color: number) => state.pieces.filter((p) => p.color === color).length;

  const exitTo = (piece: Piece, path: number[], slot: number) => {
    if (!reduced) setGhosts((g) => [...g, { key: Date.now() + piece.id, piece, path, side: state.slots[slot].side }]);
    setGlow({ slot, n: (glow?.n ?? 0) + 1 });
    // Every return is a little bigger than the last; the final one is the finale.
    const done = state.returned + 1;
    const share = done / state.total;
    const tier = done >= state.total ? 3 : share >= 0.67 ? 2 : share >= 0.34 ? 1 : 0;
    const r = slotRect(state.slots[slot]) as { left: number; top: number; width: number; height: number };
    const at = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    const now = Date.now();
    if (!reduced) {
      setBurst({ key: now, ...at, color: GENRES[piece.color].color, tier, n: 8 + Math.round(share * 18) });
      const words = RETURN_WORDS[Math.min(RETURN_WORDS.length - 1, done - 1)];
      setCallout({ key: now, x: at.x, y: at.y, tier, text: tier === 3 ? 'ALL RETURNED!' : words, sub: `${titleOf(piece)?.label ?? GENRES[piece.color].word} · ${done}/${state.total}` });
      if (tier >= 2) {
        const a = tier === 3 ? 7 : 3;
        boardRef.current?.animate(
          [{ transform: 'translate(0,0)' }, { transform: `translate(${a}px, ${-a}px)`, offset: 0.2 }, { transform: `translate(${-a}px, ${a * 0.6}px)`, offset: 0.45 }, { transform: 'translate(0,0)' }],
          { duration: tier === 3 ? 520 : 320, easing: 'ease-out' },
        );
      }
    }
    feedback(tier === 3 ? 'unlock' : tier === 2 ? 'win' : 'clear');
  };

  /* ---------------- dragging ---------------- */

  const step = (d: Drag, target: number, p: Piece): number => {
    let at = d.at;
    const tr = Math.floor(target / W);
    const tc = target % W;
    const free = (r: number, c: number) => {
      if (r < 0 || c < 0 || r + p.h > H || c + p.w > W) return false;
      for (let y = r; y < r + p.h; y++) for (let x = c; x < c + p.w; x++) if (d.grid[y * W + x] !== -1) return false;
      return true;
    };
    for (let guard = 0; guard < 24 && at !== target; guard++) {
      const r = Math.floor(at / W);
      const c = at % W;
      const dr = Math.sign(tr - r);
      const dc = Math.sign(tc - c);
      const firstRow = Math.abs(tr - r) >= Math.abs(tc - c);
      const tries: [number, number][] = firstRow ? [[dr, 0], [0, dc]] : [[0, dc], [dr, 0]];
      const ok = tries.find(([a, b]) => (a || b) && free(r + a, c + b));
      if (!ok) break;
      at = (r + ok[0]) * W + (c + ok[1]);
    }
    return at;
  };

  const onDown = (e: ReactPointerEvent, p: Piece) => {
    if (session.result || dragRef.current) return;
    e.preventDefault();
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
    const i = state.pieces.findIndex((x) => x.id === p.id);
    const anchor = p.r * W + p.c;
    const d: Drag = { id: p.id, startX: e.clientX, startY: e.clientY, from: anchor, at: anchor, grid: occupancy(state, i), moved: false };
    dragRef.current = d;
    setDrag(d);
  };

  const onMove = (e: ReactPointerEvent, p: Piece) => {
    const d = dragRef.current;
    if (!d || d.id !== p.id) return;
    const dx = e.clientX - d.startX;
    const dy = e.clientY - d.startY;
    const moved = d.moved || Math.hypot(dx, dy) > 8;
    const r0 = Math.floor(d.from / W);
    const c0 = d.from % W;
    const tr = Math.max(0, Math.min(H - p.h, r0 + Math.round(dy / cell)));
    const tc = Math.max(0, Math.min(W - p.w, c0 + Math.round(dx / cell)));
    const at = step(d, tr * W + tc, p);
    if (at !== d.at || moved !== d.moved) {
      if (at !== d.at) feedback('tap');
      const next = { ...d, at, moved };
      dragRef.current = next;
      setDrag(next);
    }
  };

  const onUp = (p: Piece) => {
    const d = dragRef.current;
    dragRef.current = null;
    setDrag(null);
    if (!d || d.id !== p.id) return;
    if (!d.moved) {
      // A tap: drive it home if the way is clear.
      const res = sendHome(state, p.id);
      if (!res) {
        setBump({ id: p.id, n: (bump?.n ?? 0) + 1 });
        feedback('invalid');
        return;
      }
      exitTo(p, res.path, res.slot);
      session.apply(res.next);
      return;
    }
    if (d.at === d.from) return;
    const next = relocate(state, p.id, d.at);
    if (!next) return;
    const slot = exitSlot(state, p, Math.floor(d.at / W), d.at % W);
    if (slot >= 0) exitTo(p, [d.at], slot);
    else feedback('move');
    session.apply(next);
  };

  const onHint = () => {
    const h = tapeJamHint(state);
    if (!h) return;
    session.noteHint();
    setHint(h);
    feedback('tap');
  };

  const dragging = drag ? state.pieces.find((p) => p.id === drag.id) : null;
  const dragSlot = drag && dragging ? exitSlot(state, dragging, Math.floor(drag.at / W), drag.at % W) : -1;
  const hintPiece = hint ? state.pieces.find((p) => p.id === hint.id) : null;

  /** Slot geometry, in board pixels (outside the room, in the frame). */
  const slotRect = (s: Slot): CSSProperties => {
    const thick = F * 0.62;
    if (s.side === 'n') return { left: ox + s.at * cell + 3, top: oy - thick, width: s.len * cell - 6, height: thick };
    if (s.side === 's') return { left: ox + s.at * cell + 3, top: oy + roomH, width: s.len * cell - 6, height: thick };
    if (s.side === 'w') return { left: ox - thick, top: oy + s.at * cell + 3, width: thick, height: s.len * cell - 6 };
    return { left: ox + roomW, top: oy + s.at * cell + 3, width: thick, height: s.len * cell - 6 };
  };

  return (
    <MiniGameShell session={session} onHint={onHint} hudChip={{ label: 'Par', value: state.par, highlight: session.moves > 0 && session.moves <= state.par }} victoryDelay={reduced ? 0 : 1700}>
      <div ref={boardRef} className="relative h-full w-full select-none overflow-hidden" style={{ touchAction: 'none' }}>
        {board.width > 0 && (
          <>
            <div className="absolute flex items-center justify-between gap-2 text-[11px] font-bold uppercase tracking-wider text-game-muted" style={{ left: ox - F, width: roomW + F * 2, top: Math.max(2, oy - F - 22) }}>
              <span className="flex items-center gap-[3px]" aria-label={`${state.returned} of ${state.total} returned`}>
                {/* the night drop meter: a little cassette lights up per return */}
                {Array.from({ length: state.total }, (_, i) => (
                  <span
                    key={i}
                    className={cx('h-[9px] w-[13px] rounded-[2px] ring-1 transition-colors duration-300', i < state.returned ? 'bg-game-accent ring-game-accent shadow-[0_0_6px_rgb(var(--g-accent))]' : 'ring-game-line')}
                  />
                ))}
              </span>
              <span className="truncate normal-case tracking-normal">Tap: send home · Drag: move</span>
            </div>
            {/* The return room: a wooden counter frame around the carpet */}
            <div
              className="absolute rounded-2xl"
              style={{
                left: ox - F,
                top: oy - F,
                width: roomW + F * 2,
                height: roomH + F * 2,
                background: 'linear-gradient(135deg, #5a3d2b, #3b281d)',
                boxShadow: '0 14px 30px -12px rgba(0,0,0,0.7), inset 0 2px 0 rgba(255,255,255,0.12), inset 0 -3px 0 rgba(0,0,0,0.35)',
              }}
            />
            <div
              className="absolute overflow-hidden rounded-md"
              style={{
                left: ox,
                top: oy,
                width: roomW,
                height: roomH,
                background: `linear-gradient(rgba(255,255,255,0.045) 1px, transparent 1px) 0 0 / ${cell}px ${cell}px, linear-gradient(90deg, rgba(255,255,255,0.045) 1px, transparent 1px) 0 0 / ${cell}px ${cell}px, radial-gradient(circle at 30% 30%, #2c2350 0 2px, transparent 2.5px) 0 0 / 14px 14px, #1b1530`,
                boxShadow: 'inset 0 4px 10px rgba(0,0,0,0.6)',
              }}
            />
            {/* Shelf posts */}
            {state.walls.map((wcell) => {
              const p = xy(wcell);
              return (
                <div key={`w${wcell}`} className="absolute rounded-md" style={{ left: ox + p.x + 3, top: oy + p.y + 3, width: cell - 6, height: cell - 6, background: 'linear-gradient(135deg, #8a8f99, #4a4e57)', boxShadow: 'inset 0 2px 0 rgba(255,255,255,0.35), 0 3px 4px rgba(0,0,0,0.5)' }}>
                  <div className="absolute inset-[30%] rounded-sm bg-black/30" />
                </div>
              );
            })}
            {/* Return slots */}
            {state.slots.map((s, i) => {
              const g = GENRES[s.color];
              const lit = dragSlot === i || (hint?.kind === 'exit' && hintPiece?.color === s.color);
              const left = remainingOf(s.color);
              const vertical = s.side === 'e' || s.side === 'w';
              return (
                <div
                  key={`s${i}-${glow?.slot === i ? glow.n : 0}`}
                  className={cx('absolute flex items-center justify-center overflow-hidden rounded-[5px]', glow?.slot === i && 'animate-pop-in')}
                  style={{ ...slotRect(s), background: '#07060b', boxShadow: `inset 0 0 0 2px ${g.color}, 0 0 ${lit ? 16 : 7}px ${g.color}${lit ? '' : 'aa'}`, flexDirection: vertical ? 'column' : 'row', gap: 2 }}
                  aria-label={`${g.word} return slot, ${s.len} wide, ${left} to go`}
                >
                  <span className="block shrink-0" style={{ width: F * 0.42, height: F * 0.42 }}>
                    <GenreBadge genre={s.color} ink={g.color} />
                  </span>
                  {left > 0 && s.len > 1 && (
                    <span className="font-display leading-none" style={{ color: g.color, fontSize: Math.max(9, F * 0.32) }}>
                      {left}
                    </span>
                  )}
                </div>
              );
            })}
            {/* Hint: where to slide a tape out of the way */}
            {hint?.kind === 'move' && hintPiece && (
              <div
                className="pointer-events-none absolute animate-pulse-soft rounded-lg border-2 border-dashed border-game-accent"
                style={{ left: ox + xy(hint.anchor).x + 2, top: oy + xy(hint.anchor).y + 2, width: hintPiece.w * cell - 4, height: hintPiece.h * cell - 4 }}
              />
            )}
            {/* Tapes */}
            {state.pieces.map((p) => {
              const isDrag = drag?.id === p.id;
              const at = isDrag ? xy(drag!.at) : { x: p.c * cell, y: p.r * cell };
              return (
                <button
                  key={`${p.id}-${bump?.id === p.id ? bump.n : 0}`}
                  type="button"
                  aria-label={`${titleOf(p)?.title ?? GENRES[p.color].word}, ${GENRES[p.color].word.toLowerCase()} ${p.w === p.h ? 'box set' : Math.max(p.w, p.h) >= 3 ? 'double feature' : 'tape'}`}
                  onPointerDown={(e) => onDown(e, p)}
                  onPointerMove={(e) => onMove(e, p)}
                  onPointerUp={() => onUp(p)}
                  onPointerCancel={() => onUp(p)}
                  className={cx('absolute rounded-lg outline-none', bump?.id === p.id && 'animate-shake', hint?.id === p.id && 'animate-hint')}
                  style={{
                    left: ox,
                    top: oy,
                    width: p.w * cell,
                    height: p.h * cell,
                    padding: 3,
                    transform: `translate(${at.x}px, ${at.y}px) scale(${isDrag ? 1.04 : 1})`,
                    transition: reduced ? 'none' : 'transform 90ms ease-out',
                    zIndex: isDrag ? 20 : 5,
                    touchAction: 'none',
                  }}
                >
                  <span className="relative block h-full w-full">
                    <PieceArt p={p} />
                  </span>
                  {isDrag && dragSlot >= 0 && <span className="pointer-events-none absolute inset-0 rounded-lg" style={{ boxShadow: `0 0 0 3px ${GENRES[p.color].color}, 0 0 18px ${GENRES[p.color].color}` }} />}
                </button>
              );
            })}
            {burst && (
              <span key={`b${burst.key}`} className="pointer-events-none absolute z-30" style={{ left: burst.x, top: burst.y }}>
                <span className="tj-slot-burst absolute rounded-full border-[3px]" style={{ left: -cell * 0.5, top: -cell * 0.5, width: cell, height: cell, borderColor: burst.color, ['--grow' as string]: 2 + burst.tier * 0.9 } as CSSProperties} />
                {Array.from({ length: burst.n }, (_, i) => {
                  const a = (i / burst.n) * Math.PI * 2;
                  const d = cell * (0.8 + burst.tier * 0.45 + (i % 3) * 0.25);
                  return (
                    <span
                      key={i}
                      className="absolute rounded-[2px]"
                      style={
                        {
                          left: -4,
                          top: -4,
                          width: i % 4 === 0 ? 10 : 7,
                          height: i % 4 === 0 ? 6 : 7,
                          background: i % 3 === 0 ? '#ffffff' : burst.color,
                          boxShadow: `0 0 6px ${burst.color}`,
                          ['--dx' as string]: `${Math.cos(a) * d}px`,
                          ['--dy' as string]: `${Math.sin(a) * d}px`,
                          ['--rot' as string]: `${(i % 2 ? 1 : -1) * 300}deg`,
                          animation: `pop-bit ${0.7 + burst.tier * 0.15}s cubic-bezier(0.2, 0.7, 0.4, 1) ${i * 8}ms both`,
                        } as CSSProperties
                      }
                    />
                  );
                })}
              </span>
            )}
            {callout && (
              <span
                key={`c${callout.key}`}
                className="tj-callout pointer-events-none absolute z-40 whitespace-nowrap text-center"
                style={{ left: Math.min(Math.max(callout.x, 90), board.width - 90), top: callout.tier === 3 ? oy + roomH / 2 - 30 : callout.y - 34, ['--pop' as string]: 1.1 + callout.tier * 0.12 } as CSSProperties}
              >
                <span
                  className="block rounded-xl border-2 border-game-accent bg-game-surface/95 px-2.5 py-1 font-display leading-none text-game-accent"
                  style={{ fontSize: 13 + callout.tier * 4, boxShadow: `0 0 ${6 + callout.tier * 6}px rgb(var(--g-accent))` }}
                >
                  {callout.text}
                </span>
                <span className="mt-0.5 block text-[10px] font-bold uppercase tracking-wider text-game-ink/80">{callout.sub}</span>
              </span>
            )}
            {ghosts.map((g) => (
              <ExitGhost key={g.key} ghost={g} cell={cell} W={W} ox={ox} oy={oy} onDone={() => setGhosts((all) => all.filter((x) => x.key !== g.key))} />
            ))}
          </>
        )}
      </div>
    </MiniGameShell>
  );
}

/** A tape driving along its way out and through its slot. */
function ExitGhost({ ghost, cell, W, ox, oy, onDone }: { ghost: Ghost; cell: number; W: number; ox: number; oy: number; onDone: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const done = useRef(onDone);
  done.current = onDone;
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const pts = ghost.path.map((a) => ({ x: (a % W) * cell, y: Math.floor(a / W) * cell }));
    const last = pts[pts.length - 1];
    const far = (Math.max(ghost.piece.w, ghost.piece.h) + 0.6) * cell;
    const out = { x: last.x + (ghost.side === 'e' ? far : ghost.side === 'w' ? -far : 0), y: last.y + (ghost.side === 's' ? far : ghost.side === 'n' ? -far : 0) };
    const frames = [...pts, out].map((p, i, all) => ({ transform: `translate(${p.x}px, ${p.y}px)`, opacity: i === all.length - 1 ? 0 : 1, offset: all.length > 1 ? i / (all.length - 1) : 1 }));
    const anim = el.animate(frames, { duration: Math.min(900, 70 * pts.length + 260), easing: 'ease-in', fill: 'forwards' });
    anim.onfinish = () => done.current();
    return () => anim.cancel();
  }, [ghost, cell, W]);
  return (
    <div className="pointer-events-none absolute z-30" style={{ left: ox, top: oy, width: ghost.piece.w * cell, height: ghost.piece.h * cell, padding: 3 }}>
      <div ref={ref} className="relative h-full w-full">
        <PieceArt p={ghost.piece} />
      </div>
    </div>
  );
}
