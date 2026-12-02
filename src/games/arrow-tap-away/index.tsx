import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { MiniGameShell } from '@/components/MiniGameShell';
import { ArtSlot } from '@/components/ArtSlot';
import { artManifest } from '@/config/artManifest';
import { RevealArt } from '@/games/shared/RevealArt';
import { useGameSession } from '@/games/useGameSession';
import { useElementSize } from '@/hooks/useElementSize';
import { feedback } from '@/utils/feedback';
import { cx } from '@/utils/format';
import { DX, DY, alivePieces, arrowEngine, coveredCells, freePieces, tapCell, type ArrowPiece } from './engine';

const reveals = artManifest.games['arrow-tap-away'].reveals;

const INK = '#3d3553';
const DIR_NAMES = ['up', 'right', 'down', 'left'];

/** One arrow block: merged cells, a path line through them and an arrowhead on the lead tip. */
function PieceArt({ piece, size, cell, hinted }: { piece: ArrowPiece; size: number; cell: number; hinted?: boolean }) {
  const pts = piece.cells.map((c) => [(c % size) + 0.5, Math.floor(c / size) + 0.5] as const);
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  const minX = Math.min(...xs) - 0.5;
  const minY = Math.min(...ys) - 0.5;
  const w = Math.max(...xs) + 0.5 - minX;
  const h = Math.max(...ys) + 0.5 - minY;
  const color = PIECE_FILLS[piece.color % PIECE_FILLS.length];
  const shade = PIECE_SHADES[piece.color % PIECE_SHADES.length];
  const pad = 0.075;
  const [hx, hy] = pts[pts.length - 1];
  const dx = DX[piece.dir];
  const dy = DY[piece.dir];
  // Arrowhead: a chevron just inside the tip cell, pointing out along `dir`.
  const tipX = hx + dx * 0.3;
  const tipY = hy + dy * 0.3;
  const baseX = hx - dx * 0.02;
  const baseY = hy - dy * 0.02;
  const head = `M${baseX - dy * 0.24} ${baseY + dx * 0.24} L${tipX} ${tipY} L${baseX + dy * 0.24} ${baseY - dx * 0.24}`;
  const single = pts.length === 1;
  const tailX = single ? hx - dx * 0.3 : pts[0][0];
  const tailY = single ? hy - dy * 0.3 : pts[0][1];
  const line = single ? `M${tailX} ${tailY} L${tipX} ${tipY}` : `M${tailX} ${tailY} ${pts.map((p) => `L${p[0]} ${p[1]}`).join(' ')} L${tipX} ${tipY}`;

  return (
    <svg
      viewBox={`${minX} ${minY} ${w} ${h}`}
      width={w * cell}
      height={h * cell}
      className={cx('absolute overflow-visible', hinted && 'animate-pulse-soft')}
      style={{ left: minX * cell, top: minY * cell }}
      aria-hidden="true"
    >
      {/* joints merge neighbouring cells into one block */}
      {pts.slice(1).map((p, k) => (
        <line key={`j${k}`} x1={pts[k][0]} y1={pts[k][1]} x2={p[0]} y2={p[1]} stroke={color} strokeWidth={1 - pad * 2.6} />
      ))}
      {pts.map(([x, y], k) => (
        <g key={k}>
          <rect x={x - 0.5 + pad} y={y - 0.5 + pad} width={1 - pad * 2} height={1 - pad * 2} rx={0.2} fill={color} />
          <rect x={x - 0.5 + pad} y={y + 0.5 - pad - 0.1} width={1 - pad * 2} height={0.1} rx={0.05} fill={shade} opacity={0.55} />
        </g>
      ))}
      {hinted && pts.map(([x, y], k) => <rect key={`h${k}`} x={x - 0.5 + pad} y={y - 0.5 + pad} width={1 - pad * 2} height={1 - pad * 2} rx={0.2} fill="none" stroke="rgb(var(--g-accent))" strokeWidth={0.07} />)}
      <path d={line} fill="none" stroke={INK} strokeWidth={0.11} strokeLinecap="round" strokeLinejoin="round" />
      {!single && <circle cx={tailX} cy={tailY} r={0.1} fill={INK} />}
      <path d={head} fill="none" stroke={INK} strokeWidth={0.13} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

const PIECE_FILLS = ['#ffb3d1', '#a8e6da', '#ffe4a0', '#cdbdf7', '#ffc9a8', '#b8dcff'];
const PIECE_SHADES = ['#e88aae', '#7fc9ba', '#e6c66c', '#a995e6', '#eba27a', '#86b8e8'];

interface Zip {
  key: string;
  piece: ArrowPiece;
}

export default function ArrowTapAway() {
  const session = useGameSession(arrowEngine);
  const { state } = session;
  const [boardRef, board] = useElementSize<HTMLDivElement>();
  const [zips, setZips] = useState<Zip[]>([]);
  const [bump, setBump] = useState<{ id: number; n: number } | null>(null);
  const [hint, setHint] = useState<number | null>(null);
  const zipTimers = useRef<number[]>([]);

  useEffect(() => setHint(null), [state]);
  useEffect(() => () => zipTimers.current.forEach((t) => window.clearTimeout(t)), []);

  const S = Math.max(160, Math.floor(Math.min(board.width - 20, board.height - 44, 640)));
  const cell = S / state.size;
  const alive = useMemo(() => alivePieces(state), [state]);
  const revealedPct = Math.round(((state.totalCells - coveredCells(state)) / Math.max(1, state.totalCells)) * 100);
  const left = alive.length;

  const tap = (i: number) => {
    if (session.result) return;
    const res = tapCell(state, i);
    if (!res) return;
    if (res.exited) {
      const z = { key: `${res.piece.id}-${Date.now()}`, piece: res.piece };
      setZips((zs) => [...zs, z]);
      zipTimers.current.push(window.setTimeout(() => setZips((zs) => zs.filter((x) => x.key !== z.key)), 460));
      feedback(left === 1 ? 'clear' : 'pop');
    } else {
      setBump({ id: res.piece.id, n: (bump?.n ?? 0) + 1 });
      feedback('invalid');
    }
    session.apply(res.next);
  };

  const onHint = () => {
    const [best] = freePieces(state);
    if (best) {
      setHint(best.id);
      session.noteHint();
      feedback('tap');
    }
  };

  return (
    <MiniGameShell session={session} onHint={onHint} victoryArt={<ArtSlot art={reveals[state.reveal]} fallback={<RevealArt index={state.reveal} />} />}>
      <div ref={boardRef} className="flex h-full flex-col items-center justify-center gap-3 px-2.5 pb-2">
        {board.width > 0 && (
          <>
            <div className="flex w-full items-center gap-2 text-xs font-semibold text-game-muted" style={{ maxWidth: S }}>
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-game-line">
                <div className="h-full rounded-full bg-gradient-to-r from-game-accent to-game-accent2 transition-[width] duration-300" style={{ width: `${revealedPct}%` }} />
              </div>
              <span className="tabular-nums">{revealedPct}% revealed</span>
              <span className="text-game-muted/80">· {left} left</span>
            </div>
            <div className="relative rounded-2xl shadow-[0_10px_30px_-12px_rgba(61,53,83,0.5)] ring-4 ring-game-surface" style={{ width: S, height: S }}>
              <div className="absolute inset-0 overflow-hidden rounded-2xl">
                <ArtSlot art={reveals[state.reveal]} fallback={<RevealArt index={state.reveal} />} fill />
              </div>
              <div className="absolute inset-0 overflow-hidden rounded-2xl">
                {/* Opaque underlay so the sketch only shows where blocks have left */}
                <svg viewBox={`0 0 ${state.size} ${state.size}`} className="absolute inset-0 h-full w-full" aria-hidden="true" shapeRendering="crispEdges">
                  {state.grid.map((id, i) => (id === null ? null : <rect key={i} x={i % state.size} y={Math.floor(i / state.size)} width={1.02} height={1.02} style={{ fill: 'rgb(var(--g-bg))' }} />))}
                </svg>
                {alive.map((p) => (
                  <div
                    key={`${p.id}-${bump?.id === p.id ? bump.n : 0}`}
                    className="pointer-events-none absolute inset-0"
                    style={bump?.id === p.id ? ({ ['--bx' as string]: `${DX[p.dir] * 6}px`, ['--by' as string]: `${DY[p.dir] * 6}px`, animation: 'arrow-bump 0.28s ease-out' } as CSSProperties) : undefined}
                  >
                    <PieceArt piece={p} size={state.size} cell={cell} hinted={hint === p.id} />
                  </div>
                ))}
                {/* Hit targets: every covered cell taps its whole piece */}
                {state.grid.map((id, i) =>
                  id === null ? null : (
                    <button
                      key={i}
                      type="button"
                      onClick={() => tap(i)}
                      aria-label={`${state.pieces[id].cells.length}-block arrow pointing ${DIR_NAMES[state.pieces[id].dir]}`}
                      className="absolute"
                      style={{ left: (i % state.size) * cell, top: Math.floor(i / state.size) * cell, width: cell, height: cell }}
                    />
                  ),
                )}
              </div>
              {/* Pieces sliding off the board, all cells together */}
              {zips.map((z) => {
                const extent = z.piece.cells.length + 1;
                return (
                  <div
                    key={z.key}
                    className="pointer-events-none absolute inset-0 z-20"
                    style={{ ['--zx' as string]: `${DX[z.piece.dir] * (S + extent * cell)}px`, ['--zy' as string]: `${DY[z.piece.dir] * (S + extent * cell)}px`, animation: 'arrow-zip 0.44s cubic-bezier(0.5, 0, 0.9, 0.5) forwards' } as CSSProperties}
                  >
                    <PieceArt piece={z.piece} size={state.size} cell={cell} />
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>
    </MiniGameShell>
  );
}
