/**
 * Bento Blocks view. One-tap smart placement (tap a piece, then tap the box —
 * it snaps into the smartest spot covering that cell; tap the piece again to
 * auto-place it) plus classic drag-and-drop for precise control.
 */
import { useEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from 'react';
import { MiniGameShell } from '@/components/MiniGameShell';
import { useGameDark } from '@/components/shell/theme';
import { ArtSlot } from '@/components/ArtSlot';
import { toast } from '@/components/ui/Toast';
import { artManifest } from '@/config/artManifest';
import { useGameSession, type GameSession } from '@/games/useGameSession';
import { useElementSize } from '@/hooks/useElementSize';
import { feedback } from '@/utils/feedback';
import { cx } from '@/utils/format';
import {
  SHAPES,
  bentoEngine,
  bestEndlessMove,
  bestEndlessSpot,
  bestPuzzleSpot,
  comboMultiplier,
  fitsAt,
  liftPuzzle,
  placeEndless,
  placePuzzle,
  previewClears,
  puzzleFits,
  puzzleHint,
  puzzleOccupancy,
  shapeSize,
  type BentoOptions,
  type BentoState,
  type EndlessState,
  type PuzzleState,
  type Shape,
} from './engine';

const garnishes = artManifest.games['bento-blocks'].garnishes;

const FOODS = [
  { name: 'Tamago', color: '#f7c948', shade: '#cf961a' },
  { name: 'Salmon', color: '#ff8a65', shade: '#d65f3a' },
  { name: 'Edamame', color: '#8bc34a', shade: '#5b9524' },
  { name: 'Sakura', color: '#ef6f8f', shade: '#c24467' },
];

/** Built-in garnish icons (replaced by garnish-1.png … garnish-4.png). */
function FoodIcon({ kind }: { kind: number }) {
  return (
    <svg viewBox="0 0 40 40" className="h-full w-full" aria-hidden="true">
      {kind === 0 && (
        <g>
          <rect x="7" y="11" width="26" height="18" rx="5" fill="#ffe58a" stroke="#b9800f" strokeWidth="2" />
          <path d="M13 20c0-3 3-5 7-5s7 2 7 5-3 4-6 4-4-1.5-4-3 1.5-2 3-2" fill="none" stroke="#b9800f" strokeWidth="2" strokeLinecap="round" />
        </g>
      )}
      {kind === 1 && (
        <g>
          <ellipse cx="20" cy="26" rx="13" ry="6" fill="#fffaf0" stroke="#d9c9b0" strokeWidth="1.5" />
          <path d="M7 22c3-8 23-10 26-2-3 5-23 7-26 2z" fill="#ff7a52" stroke="#b9472a" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M13 17l3 5M19 15.5l3 5.5M25 15.5l2.6 5" stroke="#ffd9c9" strokeWidth="1.8" strokeLinecap="round" />
        </g>
      )}
      {kind === 2 && (
        <g>
          <path d="M8 24c0-7 6-12 14-12h4c3 0 6 3 6 6 0 8-8 12-14 12h-4c-4 0-6-2-6-6z" fill="#7cb342" stroke="#3f6e17" strokeWidth="2" />
          {[14, 20, 26].map((x, i) => (
            <circle key={i} cx={x} cy={i === 1 ? 20 : 22 - (i === 2 ? 3 : 0)} r="3.6" fill="#b5e07a" stroke="#3f6e17" strokeWidth="1.2" />
          ))}
        </g>
      )}
      {kind === 3 && (
        <g transform="translate(20 20)">
          {[0, 72, 144, 216, 288].map((a) => (
            <path key={a} d="M0 -3C-6 -6 -6 -14 0 -15C6 -14 6 -6 0 -3Z" fill="#ffd1dc" stroke="#c24467" strokeWidth="1.4" transform={`rotate(${a})`} />
          ))}
          <circle r="3.4" fill="#ffd166" stroke="#c98a10" strokeWidth="1" />
        </g>
      )}
    </svg>
  );
}

function FoodBlock({ kind, size, ghost, style, className }: { kind: number; size: number; ghost?: boolean; style?: CSSProperties; className?: string }) {
  const f = FOODS[kind % FOODS.length];
  const pad = Math.max(1, size * 0.06);
  return (
    <div className={cx('absolute', className)} style={{ width: size, height: size, padding: pad, opacity: ghost ? 0.42 : 1, ...style }}>
      <div
        className="relative h-full w-full overflow-hidden"
        style={{
          borderRadius: size * 0.2,
          background: `linear-gradient(160deg, ${f.color} 0%, ${f.color} 55%, ${f.shade} 100%)`,
          boxShadow: `inset 0 ${size * 0.06}px 0 rgb(255 255 255 / 0.45), inset 0 -${size * 0.07}px 0 ${f.shade}, 0 ${size * 0.04}px ${size * 0.08}px rgb(0 0 0 / 0.25)`,
        }}
      >
        {size >= 14 && (
          <div className="absolute inset-[16%]">
            <ArtSlot art={garnishes[kind % garnishes.length]} fallback={<FoodIcon kind={kind} />} fit="contain" badge={false} className="h-full w-full" />
          </div>
        )}
      </div>
    </div>
  );
}

function PieceView({ shape, kind, cell, ghost }: { shape: Shape; kind: number; cell: number; ghost?: boolean }) {
  const { w, h } = shapeSize(shape);
  return (
    <div className="relative" style={{ width: w * cell, height: h * cell }}>
      {shape.map(([x, y], k) => (
        <FoodBlock key={k} kind={kind} size={cell} ghost={ghost} style={{ left: x * cell, top: y * cell }} />
      ))}
    </div>
  );
}

/** Thick wooden dividers wherever neighbouring cells belong to different compartments. */
function Dividers({ comp, w, h, cell }: { comp: number[]; w: number; h: number; cell: number }) {
  const lines: string[] = [];
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const c = comp[y * w + x];
      if (c < 0) continue;
      const right = x + 1 < w ? comp[y * w + x + 1] : -1;
      const down = y + 1 < h ? comp[(y + 1) * w + x] : -1;
      const left = x > 0 ? comp[y * w + x - 1] : -1;
      const up = y > 0 ? comp[(y - 1) * w + x] : -1;
      if (right !== c) lines.push(`M${x + 1} ${y}V${y + 1}`);
      if (down !== c) lines.push(`M${x} ${y + 1}H${x + 1}`);
      if (left < 0) lines.push(`M${x} ${y}V${y + 1}`);
      if (up < 0) lines.push(`M${x} ${y}H${x + 1}`);
    }
  return (
    <svg viewBox={`0 0 ${w} ${h}`} width={w * cell} height={h * cell} className="pointer-events-none absolute inset-0 overflow-visible" aria-hidden="true">
      <path d={lines.join('')} fill="none" stroke="var(--bento-wood)" strokeWidth={Math.max(0.08, 3 / cell)} strokeLinecap="round" />
    </svg>
  );
}

interface Drag {
  key: number | null; // endless slot or puzzle piece id
  pointerId: number;
  x0: number;
  y0: number;
  x: number;
  y: number;
  moved: boolean;
}

interface Pop {
  key: number;
  cells: { i: number; kind: number }[];
}

export default function BentoBlocks() {
  const session = useGameSession(bentoEngine);
  return session.state.mode === 'endless' ? <EndlessBoard session={session} state={session.state} /> : <PuzzleBoard session={session} state={session.state} />;
}

type Session = GameSession<BentoState, BentoOptions>;

/* ------------------------------------------------------------------ */
/* Drag helper                                                         */
/* ------------------------------------------------------------------ */

/**
 * Tap-or-drag for tray pieces. A press that moves < 8px is a tap; otherwise
 * the piece floats above the thumb and drops onto the cell under its top-left.
 * The live drag lives in a ref (no side effects inside state updaters).
 */
function useDrag(onDrop: (key: number, anchor: [number, number] | null) => void, onTap: (key: number) => void, cell: number, shapeOf: (key: number) => Shape | null, boardEl: () => HTMLElement | null) {
  const dragRef = useRef<Drag | null>(null);
  const [drag, setDrag] = useState<Drag | null>(null);
  const boardRect = useRef<DOMRect | null>(null);

  const geometry = (d: Drag) => {
    const shape = d.key === null ? null : shapeOf(d.key);
    if (!shape) return null;
    const { w, h } = shapeSize(shape);
    const left = d.x - (w * cell) / 2;
    const top = d.y - h * cell - cell * 0.9; // float above the thumb
    const r = boardRect.current;
    const anchor: [number, number] | null = r ? [Math.round((left - r.left) / cell), Math.round((top - r.top) / cell)] : null;
    return { shape, left, top, anchor };
  };

  const update = (d: Drag | null) => {
    dragRef.current = d;
    setDrag(d);
  };

  const bind = (key: number) => ({
    onPointerDown: (e: ReactPointerEvent<HTMLElement>) => {
      if (e.button !== 0) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      boardRect.current = boardEl()?.getBoundingClientRect() ?? null;
      update({ key, pointerId: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, moved: false });
    },
    onPointerMove: (e: ReactPointerEvent<HTMLElement>) => {
      const d = dragRef.current;
      if (!d || d.pointerId !== e.pointerId) return;
      update({ ...d, x: e.clientX, y: e.clientY, moved: d.moved || Math.hypot(e.clientX - d.x0, e.clientY - d.y0) > 8 });
    },
    onPointerUp: (e: ReactPointerEvent<HTMLElement>) => {
      const d = dragRef.current;
      update(null);
      if (!d || d.pointerId !== e.pointerId || d.key === null) return;
      if (!d.moved) onTap(d.key);
      else onDrop(d.key, geometry({ ...d, x: e.clientX, y: e.clientY })?.anchor ?? null);
    },
    onPointerCancel: () => update(null),
    // Keyboard (Enter/Space) activation; pointer taps are handled on pointer-up.
    onClick: (e: { detail: number }) => {
      if (e.detail === 0) onTap(key);
    },
  });

  const live = drag && drag.moved ? geometry(drag) : null;
  return { live, bind, dragKey: drag?.moved ? drag.key : null };
}

/* ------------------------------------------------------------------ */
/* Endless                                                             */
/* ------------------------------------------------------------------ */

function EndlessBoard({ session, state }: { session: Session; state: EndlessState }) {
  const dark = useGameDark();
  const [wrapRef, wrap] = useElementSize<HTMLDivElement>();
  const boardRef = useRef<HTMLDivElement>(null);
  const [selected, setSelected] = useState<number | null>(null);
  const [pops, setPops] = useState<Pop[]>([]);
  const [floater, setFloater] = useState<{ key: number; text: string; combo: number } | null>(null);
  const [shake, setShake] = useState(0);
  const [hinted, setHinted] = useState(false);

  useEffect(() => {
    setSelected(null);
    setPops([]);
  }, [session.dealKey]);
  // A slot emptied by a placement can't stay selected.
  useEffect(() => {
    if (selected !== null && !state.tray[selected]) setSelected(null);
  }, [state.tray, selected]);

  const n = state.size;
  const B = Math.max(200, Math.floor(Math.min(wrap.width - 28, (wrap.height - 72) / 1.36, 600)));
  const cell = B / n;
  const mini = Math.min(cell * 0.56, 30);
  const frame = Math.max(8, Math.round(cell * 0.24));

  const commit = (slot: number, x: number, y: number) => {
    const res = placeEndless(state, slot, x, y);
    if (!res) {
      feedback('invalid');
      setShake((s) => s + 1);
      return;
    }
    setSelected(null);
    setHinted(false);
    if (res.cleared.length) {
      const key = Date.now();
      setPops((p) => [...p, { key, cells: res.cleared.map((i, k) => ({ i, kind: res.clearedKinds[k] ?? 0 })) }]);
      window.setTimeout(() => setPops((p) => p.filter((x) => x.key !== key)), 420);
      setFloater({ key, text: `+${res.gained}`, combo: res.next.combo });
      feedback(res.groups > 1 || res.next.combo > 1 ? 'clear' : 'pop');
    } else feedback('move');
    session.apply(res.next);
  };

  const shapeOf = (slot: number) => {
    const p = state.tray[slot];
    return p ? SHAPES[p.shape] : null;
  };

  const tapTray = (slot: number) => {
    if (session.result || !state.tray[slot]) return;
    if (selected === slot) {
      const spot = bestEndlessSpot(state, slot);
      if (spot) commit(slot, spot.x, spot.y);
      else {
        feedback('invalid');
        toast("That piece doesn't fit anywhere — try another", { icon: 'info' });
      }
      return;
    }
    feedback('select');
    setSelected(slot);
  };

  const { live, bind, dragKey } = useDrag(
    (slot, anchor) => {
      if (anchor && state.tray[slot] && fitsAt(state.cells, n, SHAPES[state.tray[slot]!.shape], anchor[0], anchor[1])) commit(slot, anchor[0], anchor[1]);
      else feedback('invalid');
    },
    tapTray,
    cell,
    shapeOf,
    () => boardRef.current,
  );

  const tapCell = (i: number) => {
    if (session.result) return;
    const cover: [number, number] = [i % n, Math.floor(i / n)];
    if (selected !== null) {
      const spot = bestEndlessSpot(state, selected, cover);
      if (spot) commit(selected, spot.x, spot.y);
      else {
        feedback('invalid');
        setShake((s) => s + 1);
      }
      return;
    }
    const move = bestEndlessMove(state, cover);
    if (move) commit(move.slot, move.x, move.y);
    else {
      feedback('invalid');
      setShake((s) => s + 1);
    }
  };

  const onHint = () => {
    const move = bestEndlessMove(state);
    if (!move) return;
    setSelected(move.slot);
    setHinted(true);
    session.noteHint();
    feedback('tap');
  };

  // Preview: the drag position, else the selected piece's smartest spot.
  const preview = useMemo(() => {
    if (dragKey !== null && live?.anchor) {
      const p = state.tray[dragKey];
      if (p && fitsAt(state.cells, n, SHAPES[p.shape], live.anchor[0], live.anchor[1])) return { slot: dragKey, x: live.anchor[0], y: live.anchor[1] };
      return null;
    }
    if (selected === null) return null;
    const spot = bestEndlessSpot(state, selected);
    return spot ? { slot: selected, x: spot.x, y: spot.y } : null;
  }, [dragKey, live?.anchor?.[0], live?.anchor?.[1], selected, state]); // eslint-disable-line react-hooks/exhaustive-deps
  const glow = useMemo(() => new Set(preview ? previewClears(state, preview.slot, preview.x, preview.y) : []), [preview, state]);
  const previewPiece = preview ? state.tray[preview.slot] : null;

  return (
    <MiniGameShell session={session} onHint={onHint} hudChip={{ label: 'Combo', value: state.combo ? `×${comboMultiplier(state.combo)}` : '—', highlight: state.combo >= 2 }} stuckMessage="No piece fits — game over">
      <div ref={wrapRef} className="flex h-full flex-col items-center justify-center gap-3 px-3 pb-2" style={{ ['--bento-wood' as string]: dark ? '#7a5443' : '#b08457' }}>
        {wrap.width > 0 && (
          <>
            <div className="flex w-full items-center justify-between text-xs font-semibold text-game-muted" style={{ maxWidth: B + frame * 2 }}>
              <span>
                Clears <b className="text-game-ink tabular-nums">{state.clears}</b>
              </span>
              <span className="uppercase tracking-wider">Endless · {state.difficulty}</span>
              <span>
                Pieces <b className="text-game-ink tabular-nums">{state.placed}</b>
              </span>
            </div>

            {/* Lacquered bento box */}
            <div
              key={shake}
              className={cx('relative rounded-[18px]', shake > 0 && 'animate-shake')}
              style={{
                width: B + frame * 2,
                height: B + frame * 2,
                padding: frame,
                background: 'linear-gradient(160deg, #3a2420 0%, #22140f 100%)',
                boxShadow: '0 14px 30px -12px rgb(0 0 0 / 0.6), inset 0 2px 0 rgb(255 255 255 / 0.12), inset 0 0 0 2px rgb(217 73 58 / 0.35)',
              }}
            >
              <div ref={boardRef} className="relative overflow-hidden rounded-[6px]" style={{ width: B, height: B, background: 'rgb(var(--g-surface))' }}>
                {/* rice-paper grid */}
                <div className="absolute inset-0 opacity-60" style={{ backgroundImage: 'linear-gradient(rgb(var(--g-line) / 0.55) 1px, transparent 1px), linear-gradient(90deg, rgb(var(--g-line) / 0.55) 1px, transparent 1px)', backgroundSize: `${cell}px ${cell}px` }} />
                {state.cells.map((k, i) => (k === null ? null : <FoodBlock key={i} kind={k} size={cell} style={{ left: (i % n) * cell, top: Math.floor(i / n) * cell }} className={glow.has(i) ? 'brightness-125' : undefined} />))}
                {glow.size > 0 &&
                  [...glow].map((i) => (
                    <div key={`g${i}`} className="pointer-events-none absolute animate-pulse-soft rounded-md" style={{ left: (i % n) * cell, top: Math.floor(i / n) * cell, width: cell, height: cell, boxShadow: 'inset 0 0 0 2px rgb(var(--g-accent))', background: 'rgb(var(--g-accent) / 0.12)' }} />
                  ))}
                {preview && previewPiece && (
                  <div className={cx('pointer-events-none absolute', hinted && 'animate-pulse-soft')} style={{ left: preview.x * cell, top: preview.y * cell }}>
                    <PieceView shape={SHAPES[previewPiece.shape]} kind={previewPiece.kind} cell={cell} ghost />
                  </div>
                )}
                {pops.map((p) =>
                  p.cells.map(({ i, kind }) => (
                    <FoodBlock key={`${p.key}-${i}`} kind={kind} size={cell} style={{ left: (i % n) * cell, top: Math.floor(i / n) * cell, animation: 'squish-pop 0.4s ease-in forwards' }} className="pointer-events-none" />
                  )),
                )}
                <Dividers comp={state.comp} w={n} h={n} cell={cell} />
                {/* tap targets */}
                {state.cells.map((_, i) => (
                  <button key={`t${i}`} type="button" aria-label={`Row ${Math.floor(i / n) + 1}, column ${(i % n) + 1}`} onClick={() => tapCell(i)} className="absolute" style={{ left: (i % n) * cell, top: Math.floor(i / n) * cell, width: cell, height: cell }} />
                ))}
                {floater && (
                  <div key={floater.key} className="pointer-events-none absolute left-1/2 top-[38%] z-20 text-center animate-float-up">
                    <div className="font-display text-2xl text-game-accent [text-shadow:0_2px_0_rgb(var(--g-surface))]">{floater.text}</div>
                    {floater.combo > 1 && <div className="font-display text-sm text-game-ink">COMBO ×{comboMultiplier(floater.combo)}</div>}
                  </div>
                )}
              </div>
            </div>

            {/* Tray: the three queued pieces */}
            <div className="grid w-full grid-cols-3 gap-2" style={{ maxWidth: B + frame * 2 }}>
              {state.tray.map((p, slot) => {
                const fitsSomewhere = p ? bestEndlessSpot(state, slot) !== null : false;
                return (
                  <button
                    key={p?.id ?? `empty-${slot}`}
                    type="button"
                    disabled={!p}
                    {...(p ? bind(slot) : {})}
                    aria-label={p ? `Piece ${slot + 1}: ${SHAPES[p.shape].length} blocks${selected === slot ? ' (selected — tap again to auto-place)' : ''}` : 'Empty slot'}
                    className={cx(
                      'relative grid place-items-center rounded-2xl ring-1 transition',
                      selected === slot ? 'bg-game-accent/15 ring-2 ring-game-accent' : 'bg-game-surface/70 ring-game-line',
                      p && !fitsSomewhere && 'opacity-35',
                      dragKey === slot && 'opacity-30',
                    )}
                    style={{ height: mini * 5 + 16, touchAction: 'none' }}
                  >
                    {p && (
                      <span className={cx('transition-transform', selected === slot && 'scale-110')} style={{ animation: 'pop-in 0.28s ease-out both' }}>
                        <PieceView shape={SHAPES[p.shape]} kind={p.kind} cell={mini} />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
            <p className="text-center text-[11px] text-game-muted">Tap a piece, then tap the box — or drag it. Tap a piece twice to auto-place.</p>
          </>
        )}
      </div>
      {live && dragKey !== null && state.tray[dragKey] && (
        <div className="pointer-events-none fixed z-50 drop-shadow-[0_10px_14px_rgba(0,0,0,0.45)]" style={{ left: live.left, top: live.top }}>
          <PieceView shape={live.shape} kind={state.tray[dragKey]!.kind} cell={cell} />
        </div>
      )}
    </MiniGameShell>
  );
}

/* ------------------------------------------------------------------ */
/* Puzzle                                                              */
/* ------------------------------------------------------------------ */

function PuzzleBoard({ session, state }: { session: Session; state: PuzzleState }) {
  const dark = useGameDark();
  const [wrapRef, wrap] = useElementSize<HTMLDivElement>();
  const boardRef = useRef<HTMLDivElement>(null);
  const [selected, setSelected] = useState<number | null>(null);
  const [shake, setShake] = useState(0);
  const [flash, setFlash] = useState<number | null>(null);

  useEffect(() => setSelected(null), [session.dealKey]);

  const unplaced = state.pieces.filter((_, id) => !state.placed[id]);
  const occ = useMemo(() => puzzleOccupancy(state), [state]);
  const insideCount = state.inside.filter(Boolean).length;
  const filled = occ.filter((o) => o >= 0).length;
  const pct = Math.round((filled / insideCount) * 100);

  // Fit board + tray in the height: shrink the board until every tray row is visible.
  const span = Math.max(state.w, state.h);
  const layout = (b: number) => {
    const c = b / span;
    const m = Math.max(10, Math.min(c * 0.4, 20));
    const slot = Math.max(48, m * 3 + 12);
    const perRow = Math.max(1, Math.floor((wrap.width - 28 + 8) / (slot + 8)));
    const trayH = Math.ceil(Math.max(1, state.pieces.length) / perRow) * (slot + 8); // fixed per puzzle: no resizing as pieces leave the tray
    return { c, m, trayH, frame: Math.max(8, Math.round(c * 0.2)) };
  };
  let B = Math.max(170, Math.floor(Math.min(wrap.width - 28, 520)));
  for (let i = 0; i < 3; i++) {
    const l = layout(B);
    const fit = Math.floor(wrap.height - 84 - l.trayH - l.frame * 2);
    if (fit >= B) break;
    B = Math.max(170, fit);
  }
  const { c: cell, m: mini, frame } = layout(B);

  const apply = (next: PuzzleState | null, invalidMsg?: string) => {
    if (!next) {
      feedback('invalid');
      setShake((s) => s + 1);
      if (invalidMsg) toast(invalidMsg, { icon: 'info' });
      return false;
    }
    session.apply(next);
    return true;
  };

  const placeAt = (id: number, x: number, y: number) => {
    if (apply(placePuzzle(state, id, x, y))) {
      setSelected(null);
      feedback('move');
    }
  };

  const tapTray = (id: number) => {
    if (session.result) return;
    if (selected === id) {
      const spot = bestPuzzleSpot(state, id);
      if (spot) placeAt(id, spot.x, spot.y);
      else apply(null, 'No room for that piece — lift one first');
      return;
    }
    feedback('select');
    setSelected(id);
  };

  const { live, bind, dragKey } = useDrag(
    (id, anchor) => {
      if (anchor && puzzleFits(state, id, anchor[0], anchor[1])) placeAt(id, anchor[0], anchor[1]);
      else feedback('invalid');
    },
    tapTray,
    cell,
    (id) => state.pieces[id]?.cells ?? null,
    () => boardRef.current,
  );

  const tapCell = (i: number) => {
    if (session.result) return;
    const owner = occ[i];
    if (owner >= 0) {
      if (apply(liftPuzzle(state, owner))) {
        setSelected(owner);
        feedback('tap');
      }
      return;
    }
    if (owner === -2) return;
    if (selected === null) {
      toast('Pick a piece from the tray first', { icon: 'info' });
      return;
    }
    const spot = bestPuzzleSpot(state, selected, [i % state.w, Math.floor(i / state.w)]);
    if (spot) placeAt(selected, spot.x, spot.y);
    else apply(null);
  };

  const onHint = () => {
    const res = puzzleHint(state);
    if (!res) return;
    setFlash(res.id);
    window.setTimeout(() => setFlash(null), 900);
    feedback('select');
    session.noteHint();
    session.apply(res.next);
  };

  const ghost = dragKey !== null && live?.anchor && puzzleFits(state, dragKey, live.anchor[0], live.anchor[1]) ? { id: dragKey, x: live.anchor[0], y: live.anchor[1] } : null;

  return (
    <MiniGameShell session={session} onHint={onHint} hudChip={{ label: 'Packed', value: `${pct}%`, highlight: pct === 100 }}>
      <div ref={wrapRef} className="flex h-full flex-col items-center justify-center gap-3 px-3 pb-2" style={{ ['--bento-wood' as string]: dark ? '#7a5443' : '#b08457' }}>
        {wrap.width > 0 && (
          <>
            <div className="flex w-full items-center justify-between text-xs font-semibold text-game-muted" style={{ maxWidth: state.w * cell + frame * 2 }}>
              <span>
                Placed <b className="text-game-ink tabular-nums">{state.pieces.length - unplaced.length}</b>/{state.pieces.length}
              </span>
              <span className="uppercase tracking-wider">Puzzle · {state.difficulty}</span>
              <span>
                Hints <b className="text-game-ink tabular-nums">{state.hintsUsed}</b>
              </span>
            </div>
            <div
              key={shake}
              className={cx('relative rounded-[18px]', shake > 0 && 'animate-shake')}
              style={{
                width: state.w * cell + frame * 2,
                height: state.h * cell + frame * 2,
                padding: frame,
                background: 'linear-gradient(160deg, #3a2420 0%, #22140f 100%)',
                boxShadow: '0 14px 30px -12px rgb(0 0 0 / 0.6), inset 0 2px 0 rgb(255 255 255 / 0.12), inset 0 0 0 2px rgb(217 73 58 / 0.35)',
              }}
            >
              <div ref={boardRef} className="relative" style={{ width: state.w * cell, height: state.h * cell }}>
                {state.inside.map((inBox, i) =>
                  inBox ? (
                    <div
                      key={`c${i}`}
                      className="absolute"
                      style={{
                        left: (i % state.w) * cell,
                        top: Math.floor(i / state.w) * cell,
                        width: cell,
                        height: cell,
                        background: 'rgb(var(--g-surface))',
                        boxShadow: 'inset 0 0 0 0.5px rgb(var(--g-line) / 0.8)',
                      }}
                    />
                  ) : null,
                )}
                {state.placed.map((pos, id) =>
                  pos ? (
                    <div key={`p${id}`} className={cx('pointer-events-none absolute', flash === id && 'animate-pop-in')} style={{ left: pos[0] * cell, top: pos[1] * cell, animation: flash === id ? undefined : 'bento-settle 0.24s ease-out' }}>
                      <PieceView shape={state.pieces[id].cells} kind={state.pieces[id].kind} cell={cell} />
                    </div>
                  ) : null,
                )}
                {ghost && (
                  <div className="pointer-events-none absolute" style={{ left: ghost.x * cell, top: ghost.y * cell }}>
                    <PieceView shape={state.pieces[ghost.id].cells} kind={state.pieces[ghost.id].kind} cell={cell} ghost />
                  </div>
                )}
                <Dividers comp={state.comp} w={state.w} h={state.h} cell={cell} />
                {state.inside.map((inBox, i) =>
                  inBox ? (
                    <button
                      key={`t${i}`}
                      type="button"
                      onClick={() => tapCell(i)}
                      aria-label={occ[i] >= 0 ? 'Placed piece — tap to lift' : 'Empty spot'}
                      className="absolute"
                      style={{ left: (i % state.w) * cell, top: Math.floor(i / state.w) * cell, width: cell, height: cell }}
                    />
                  ) : null,
                )}
              </div>
            </div>

            <div className="flex w-full flex-wrap items-center justify-center gap-2 overflow-y-auto" style={{ maxWidth: Math.max(B, state.w * cell) + frame * 2, maxHeight: Math.max(120, wrap.height - state.h * cell - frame * 2 - 76) }}>
              {unplaced.length === 0 && <span className="py-3 text-sm italic text-game-muted">Every piece is packed!</span>}
              {unplaced.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  {...bind(p.id)}
                  aria-label={`Piece of ${p.cells.length} blocks${selected === p.id ? ' (selected — tap again to auto-place)' : ''}`}
                  className={cx('grid place-items-center rounded-xl p-1.5 ring-1 transition', selected === p.id ? 'bg-game-accent/15 ring-2 ring-game-accent' : 'bg-game-surface/70 ring-game-line', dragKey === p.id && 'opacity-30')}
                  style={{ minWidth: Math.max(48, mini * 3 + 12), minHeight: Math.max(48, mini * 3 + 12), touchAction: 'none' }}
                >
                  <PieceView shape={p.cells} kind={p.kind} cell={mini} />
                </button>
              ))}
            </div>
            <p className="text-center text-[11px] text-game-muted">Pick a piece, tap the box (or drag). Tap a packed piece to lift it.</p>
          </>
        )}
      </div>
      {live && dragKey !== null && (
        <div className="pointer-events-none fixed z-50 drop-shadow-[0_10px_14px_rgba(0,0,0,0.45)]" style={{ left: live.left, top: live.top }}>
          <PieceView shape={live.shape} kind={state.pieces[dragKey].kind} cell={cell} />
        </div>
      )}
    </MiniGameShell>
  );
}
