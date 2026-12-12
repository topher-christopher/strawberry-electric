import { useEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from 'react';
import { MiniGameShell } from '@/components/MiniGameShell';
import { ArtSlot } from '@/components/ArtSlot';
import { EmblemGroup } from '@/components/fallbacks/Emblem';
import { artManifest } from '@/config/artManifest';
import { useGameSession } from '@/games/useGameSession';
import { useElementSize } from '@/hooks/useElementSize';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { feedback } from '@/utils/feedback';
import { cx } from '@/utils/format';
import { MOVIES, SHELVES } from '@/games/shared/movies';
import { LabelTitle } from '@/games/shared/LabelTitle';
import { EXIT_ROW, SIZE, slideRange, slideTape, solve, tapeReturnEngine, type Tape } from './engine';

const art = artManifest.games['tape-return'];

/** Rental shelves (see `shared/movies.ts`): label color, stripe, ink. */
const GENRES = [
  { label: '#ffd23f', stripe: '#ff7a1a', ink: '#3a2a00' },
  { label: '#e8384f', stripe: '#2b0a12', ink: '#fff2f2' },
  { label: '#f58bb5', stripe: '#8a1946', ink: '#3d0020' },
  { label: '#ff8c42', stripe: '#7a1f00', ink: '#2d0d00' },
  { label: '#5aa9e6', stripe: '#1d3c78', ink: '#08213f' },
  { label: '#7bd389', stripe: '#1f6b3a', ink: '#08301a' },
].map((g, i) => ({ ...g, word: SHELVES[i] }));

/** A cassette's face, drawn lying sideways in an L × 1 box. */
function CassetteFace({ len, label, hero, title }: { len: number; label: number; hero?: boolean; title?: number }) {
  const g = GENRES[label % GENRES.length];
  const mid = len / 2;
  const reels = [mid - 0.24, mid + 0.24];
  // The two reels hold different amounts of tape, like a half-watched rental.
  const wound = hero ? [0.13, 0.13] : [0.08 + (label % 3) * 0.025, 0.15 - (label % 3) * 0.025];
  return (
    <svg viewBox={`0 0 ${len} 1`} className="absolute inset-0 h-full w-full overflow-visible" aria-hidden="true">
      <rect x={0.05} y={0.06} width={len - 0.1} height={0.88} rx={0.1} fill={hero ? '#c2103f' : '#1b1b22'} stroke={hero ? '#5c0b26' : '#000'} strokeWidth={0.025} />
      <rect x={0.09} y={0.09} width={len - 0.18} height={0.08} rx={0.04} fill="#ffffff" opacity={hero ? 0.22 : 0.08} />
      {/* label */}
      <rect x={0.14} y={0.15} width={len - 0.28} height={0.36} rx={0.04} fill={hero ? '#fff4e6' : g.label} />
      {hero ? (
        <>
          <EmblemGroup transform="translate(0.16 0.14) scale(0.0038)" />
          <text x={0.58} y={0.3} fontSize={0.12} fontWeight={800} fill="#c2103f" fontFamily="Bungee, system-ui" letterSpacing={0.004}>
            STRAWBERRY
          </text>
          <text x={0.58} y={0.44} fontSize={0.12} fontWeight={800} fill="#c2103f" fontFamily="Bungee, system-ui" letterSpacing={0.004}>
            ELECTRIC
          </text>
        </>
      ) : (
        <>
          <rect x={0.14} y={0.47} width={len - 0.28} height={0.04} fill={g.stripe} opacity={0.85} />
          <text x={0.2} y={0.215} fontSize={0.065} fontWeight={800} fill={g.ink} opacity={0.7} fontFamily="Bungee, system-ui" letterSpacing={0.01}>
            {g.word}
          </text>
          <circle cx={len - 0.24} cy={0.21} r={0.045} fill="#fff" opacity={0.9} />
          <LabelTitle text={title !== undefined ? MOVIES[title]?.label ?? g.word : g.word} x={0.2} y={0.355} width={len - 0.4} size={0.13} color={g.ink} />
        </>
      )}
      {/* window + reels */}
      <rect x={mid - 0.44} y={0.57} width={0.88} height={0.28} rx={0.06} fill={hero ? '#4a0718' : '#30323d'} />
      {reels.map((cx_, i) => (
        <g key={i}>
          <circle cx={cx_} cy={0.71} r={wound[i]} fill="#3a2418" />
          <circle cx={cx_} cy={0.71} r={0.055} fill="#e9e6df" />
          <circle cx={cx_} cy={0.71} r={0.022} fill={hero ? '#4a0718' : '#30323d'} />
        </g>
      ))}
    </svg>
  );
}

/**
 * The Strawberry Electric tape drops into the return slot: the bin flashes, a
 * neon BE KIND · REWIND sign flickers on over the slot, a rewind arrow spins
 * and tape reels + sparkles burst out of the slot.
 */
function BeKindRewind({ x, y, cell, width }: { x: number; y: number; cell: number; width: number }) {
  const bits = Array.from({ length: 18 }, (_, i) => {
    const a = Math.PI * (0.55 + (i / 17) * 0.9) + (i % 2 ? 0.08 : -0.08);
    const d = cell * (1.2 + (i % 5) * 0.35);
    return { i, dx: Math.cos(a) * d * -1, dy: Math.sin(a) * d * -0.9 - cell * 0.3, rot: (i % 2 ? 1 : -1) * (180 + i * 40), reel: i % 3 === 0 };
  });
  return (
    <div className="pointer-events-none absolute inset-0 z-30" aria-hidden="true">
      {/* the whole bin flashes pink */}
      <div className="bkr-flash absolute rounded-2xl" style={{ left: 0, top: 0, width, height: width }} />
      {/* rewind arrow spinning in the slot */}
      <div className="bkr-spin absolute grid place-items-center rounded-full bg-[#ff3d6e] text-white shadow-[0_0_18px_#ff3d6e]" style={{ left: x - cell * 0.42, top: y - cell * 0.42, width: cell * 0.84, height: cell * 0.84, fontSize: cell * 0.42 }}>
        ⏪
      </div>
      {bits.map((b) => (
        <span
          key={b.i}
          className="absolute grid place-items-center"
          style={
            {
              left: x - 7,
              top: y - 7,
              width: 14,
              height: 14,
              ['--dx' as string]: `${b.dx}px`,
              ['--dy' as string]: `${b.dy}px`,
              ['--rot' as string]: `${b.rot}deg`,
              animation: `pop-bit 1.1s cubic-bezier(0.2, 0.7, 0.4, 1) ${120 + b.i * 25}ms both`,
            } as CSSProperties
          }
        >
          {b.reel ? (
            <svg viewBox="0 0 14 14" width={14} height={14}>
              <circle cx="7" cy="7" r="6.4" fill="#3a2418" stroke="#e9e6df" strokeWidth="1" />
              <circle cx="7" cy="7" r="2.2" fill="#e9e6df" />
            </svg>
          ) : (
            <span className="text-[13px] leading-none text-[#ffd23f]">★</span>
          )}
        </span>
      ))}
      {/* the neon sign */}
      <div className="absolute left-1/2 -translate-x-1/2 whitespace-nowrap" style={{ top: y - cell * 1.55 }}>
        <div className="bkr-sign rounded-xl border-2 border-[#ff3d6e] bg-[#12152f]/90 px-3 py-1.5 font-display text-[18px] leading-none tracking-wide text-[#ffd1dc]">
          BE KIND <span className="text-[#ffd23f]">⏪</span> REWIND
        </div>
      </div>
    </div>
  );
}

/** One tape, drawn sideways then turned upright for vertical tapes. */
function TapeArt({ tape, cell }: { tape: Tape; cell: number }) {
  const w = tape.len * cell;
  const inner: CSSProperties =
    tape.dir === 'h'
      ? { width: w, height: cell }
      : { width: w, height: cell, transform: 'rotate(90deg) translate(0, -100%)', transformOrigin: '0 0' };
  const labelBox: CSSProperties = { left: 0.14 * cell, top: 0.15 * cell, width: (tape.len - 0.28) * cell, height: 0.36 * cell, borderRadius: 0.04 * cell };
  return (
    <div className="absolute left-0 top-0" style={inner}>
      <CassetteFace len={tape.len} label={tape.label} hero={tape.hero} title={tape.title} />
      {/* Drop-in label art sits over the drawn label. */}
      <ArtSlot
        art={tape.hero ? art.heroLabel : art.tapeLabels[tape.label % art.tapeLabels.length]}
        fallback={null}
        fill
        badge={false}
        className="pointer-events-none"
        style={{ ...labelBox, position: 'absolute', inset: 'auto' }}
      />
    </div>
  );
}

interface Drag {
  id: number;
  startX: number;
  startY: number;
  range: [number, number];
  px: number;
  moved: boolean;
}

export default function TapeReturn() {
  const session = useGameSession(tapeReturnEngine);
  const { state } = session;
  const reduced = useReducedMotion();
  const [boardRef, board] = useElementSize<HTMLDivElement>();
  const [drag, setDrag] = useState<Drag | null>(null);
  const dragRef = useRef<Drag | null>(null);
  const [hint, setHint] = useState<{ id: number; delta: number } | null>(null);
  const [bump, setBump] = useState<{ id: number; n: number } | null>(null);

  useEffect(() => setHint(null), [state]);

  const frame = 14;
  const S = Math.max(180, Math.floor(Math.min(board.width - frame * 2 - 34, board.height - frame * 2 - 56, 600)));
  const cell = S / SIZE;

  const commit = (id: number, delta: number) => {
    const next = slideTape(state, id, delta);
    if (!next) return false;
    feedback(next.out ? 'clear' : 'move');
    session.apply(next);
    return true;
  };

  const blocked = (id: number) => {
    setBump((b) => ({ id, n: (b?.n ?? 0) + 1 }));
    feedback('invalid');
  };

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>, t: Tape) => {
    if (session.result || state.out) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const d: Drag = { id: t.id, startX: e.clientX, startY: e.clientY, range: slideRange(state.tapes, t.id), px: 0, moved: false };
    dragRef.current = d;
    setDrag(d);
  };

  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>, t: Tape) => {
    const d = dragRef.current;
    if (!d || d.id !== t.id) return;
    const raw = t.dir === 'h' ? e.clientX - d.startX : e.clientY - d.startY;
    const moved = d.moved || Math.abs(e.clientX - d.startX) + Math.abs(e.clientY - d.startY) > 8;
    const px = Math.max(d.range[0] * cell, Math.min(d.range[1] * cell, raw));
    const next = { ...d, px, moved };
    dragRef.current = next;
    setDrag(next);
  };

  const onPointerUp = (e: ReactPointerEvent<HTMLDivElement>, t: Tape) => {
    const d = dragRef.current;
    dragRef.current = null;
    setDrag(null);
    if (!d || d.id !== t.id) return;
    const [back, fwd] = d.range;
    if (d.moved) {
      const cells = Math.round(d.px / cell);
      if (cells !== 0) commit(t.id, cells);
      return;
    }
    // A tap slides the tape all the way toward the end you tapped (or the only way it can go).
    const rect = e.currentTarget.getBoundingClientRect();
    const along = t.dir === 'h' ? (e.clientX - rect.left) / rect.width : (e.clientY - rect.top) / rect.height;
    const want = along >= 0.5 ? fwd : back;
    const other = along >= 0.5 ? back : fwd;
    if (want !== 0) commit(t.id, want);
    else if (other !== 0) commit(t.id, other);
    else blocked(t.id);
  };

  const onHint = () => {
    const sol = solve(state.tapes);
    if (!sol?.first) return;
    session.noteHint();
    setHint(sol.first);
    feedback('tap');
  };

  const hero = state.tapes.find((t) => t.hero)!;

  return (
    <MiniGameShell session={session} onHint={onHint} hudChip={{ label: 'Par', value: state.par, highlight: session.moves > 0 && session.moves <= state.par }} victoryDelay={state.out && !reduced ? 2100 : 0}>
      <div ref={boardRef} className="flex h-full flex-col items-center justify-center gap-3 px-2 pb-2">
        {board.width > 0 && (
          <>
            <div className="text-center text-xs font-semibold text-game-muted">Tap an end to slide · drag to nudge</div>
            <div className="relative" style={{ paddingRight: 30 }}>
              {/* The return bin */}
              <div
                className="relative rounded-2xl"
                style={{
                  padding: frame,
                  background: 'linear-gradient(160deg, #3a4180, #20244a)',
                  boxShadow: '0 18px 40px -16px rgba(0,0,0,0.7), inset 0 1px 0 rgba(255,255,255,0.15)',
                }}
              >
                <div
                  className="relative rounded-lg"
                  style={{
                    width: S,
                    height: S,
                    background: `linear-gradient(90deg, #ffffff08 1px, transparent 1px) 0 0 / ${cell}px ${cell}px, linear-gradient(#ffffff08 1px, transparent 1px) 0 0 / ${cell}px ${cell}px, #12152f`,
                    boxShadow: 'inset 0 4px 14px rgba(0,0,0,0.6)',
                  }}
                >
                  {/* exit-row lane glow */}
                  <div className="pointer-events-none absolute left-0 right-0" style={{ top: EXIT_ROW * cell, height: cell, background: 'linear-gradient(90deg, transparent, rgb(var(--g-accent) / 0.12))' }} />
                  {/* hint ghost: where the hinted tape should go */}
                  {hint &&
                    (() => {
                      const t = state.tapes.find((x) => x.id === hint.id);
                      if (!t) return null;
                      const row = t.dir === 'v' ? t.row + hint.delta : t.row;
                      const col = t.dir === 'h' ? t.col + hint.delta : t.col;
                      return (
                        <div
                          className="pointer-events-none absolute rounded-lg border-2 border-dashed border-game-accent2/80 animate-pulse-soft"
                          style={{ left: col * cell + 3, top: row * cell + 3, width: (t.dir === 'h' ? t.len : 1) * cell - 6, height: (t.dir === 'v' ? t.len : 1) * cell - 6 }}
                        />
                      );
                    })()}
                  {state.tapes.map((t) => {
                    const dragging = drag?.id === t.id;
                    const offset = dragging ? drag.px : 0;
                    const exitShift = t.hero && state.out ? 3 * cell : 0;
                    const x = t.col * cell + (t.dir === 'h' ? offset : 0) + exitShift;
                    const y = t.row * cell + (t.dir === 'v' ? offset : 0);
                    const w = (t.dir === 'h' ? t.len : 1) * cell;
                    const h = (t.dir === 'v' ? t.len : 1) * cell;
                    return (
                      <div
                        key={t.id}
                        role="button"
                        aria-label={t.hero ? 'Strawberry Electric tape' : `${t.title !== undefined ? MOVIES[t.title]?.title : GENRES[t.label % GENRES.length].word.toLowerCase()}, ${t.dir === 'h' ? 'slides left and right' : 'slides up and down'}`}
                        className={cx('absolute left-0 top-0 touch-none select-none', t.hero && 'z-10')}
                        style={{
                          width: w,
                          height: h,
                          transform: `translate(${x}px, ${y}px)`,
                          transition: dragging || reduced ? 'none' : t.hero && state.out ? 'transform 0.55s cubic-bezier(0.5, 0, 0.9, 0.6), opacity 0.55s' : 'transform 0.18s cubic-bezier(0.2, 0.9, 0.3, 1)',
                          opacity: t.hero && state.out ? 0 : 1,
                          cursor: 'grab',
                        }}
                        onPointerDown={(e) => onPointerDown(e, t)}
                        onPointerMove={(e) => onPointerMove(e, t)}
                        onPointerUp={(e) => onPointerUp(e, t)}
                        onPointerCancel={() => {
                          dragRef.current = null;
                          setDrag(null);
                        }}
                      >
                        <div
                          key={bump?.id === t.id ? bump.n : 0}
                          className={cx('absolute inset-0', bump?.id === t.id && 'animate-shake', hint?.id === t.id && 'animate-hint rounded-lg')}
                          style={t.hero ? { filter: 'drop-shadow(0 0 6px rgb(255 61 110 / 0.85)) drop-shadow(0 0 14px rgb(255 61 110 / 0.45))' } : { filter: 'drop-shadow(0 3px 3px rgba(0,0,0,0.5))' }}
                        >
                          <TapeArt tape={t} cell={cell} />
                        </div>
                      </div>
                    );
                  })}
                </div>
                {/* the return slot cut into the right wall */}
                <div
                  className="pointer-events-none absolute"
                  style={{ right: 0, top: frame + EXIT_ROW * cell + cell * 0.08, width: frame + 2, height: cell * 0.84, background: '#12152f', boxShadow: 'inset 0 0 8px rgb(var(--g-accent) / 0.7)' }}
                />
              </div>
              <div
                className="pointer-events-none absolute flex flex-col items-center justify-center font-display text-[9px] leading-none text-game-accent"
                style={{ right: 0, top: frame + EXIT_ROW * cell, width: 28, height: cell, textShadow: '0 0 6px rgb(var(--g-accent) / 0.8)' }}
              >
                <span className="text-base leading-none">▸</span>
                <span className="mt-0.5 [writing-mode:vertical-rl]">RETURN</span>
              </div>
              {state.out && !reduced && <BeKindRewind x={S + frame - cell * 0.2} y={frame + EXIT_ROW * cell + cell / 2} cell={cell} width={S + frame * 2} />}
            </div>
            <p className="text-center text-[11px] font-semibold text-game-muted">
              {state.out ? 'Returned! Be kind, rewind.' : hero.col >= 2 ? 'Almost home…' : 'Get the glowing tape to the return slot.'}
            </p>
          </>
        )}
      </div>
    </MiniGameShell>
  );
}
