import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { MiniGameShell } from '@/components/MiniGameShell';
import { ArtSlot } from '@/components/ArtSlot';
import { artManifest } from '@/config/artManifest';
import { useGameSession } from '@/games/useGameSession';
import { useElementSize } from '@/hooks/useElementSize';
import { feedback } from '@/utils/feedback';
import { cx } from '@/utils/format';
import { DX, DY, alivePieces, arrowEngine, coveredCells, freePieces, tapCell, type ArrowPiece } from './engine';

const reveals = artManifest.games['arrow-tap-away'].reveals;

/** Built-in "secret" sketches with little notes, revealed under the arrows. */
export function RevealArt({ index }: { index: number }) {
  const notes = ["you're my favorite show", 'best couch buddy', 'sweet dreams, sweet pea'];
  return (
    <svg viewBox="0 0 200 200" className="h-full w-full" preserveAspectRatio="xMidYMid slice">
      <rect width="200" height="200" fill="#fff7fb" />
      <g opacity="0.25">
        {Array.from({ length: 10 }, (_, i) => (
          <line key={i} x1="0" x2="200" y1={20 + i * 19} y2={20 + i * 19} stroke="#c7b8e8" strokeWidth="1" />
        ))}
      </g>
      {index === 0 && (
        <g stroke="#3d3553" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
          <rect x="44" y="52" width="112" height="84" rx="16" fill="#ffd6e6" />
          <rect x="58" y="64" width="72" height="58" rx="10" fill="#fff" />
          <path d="M94 104s-16-9-16-19a8 8 0 0 1 16-3 8 8 0 0 1 16 3c0 10-16 19-16 19z" fill="#ff6fa5" />
          <circle cx="143" cy="80" r="5" fill="#a8e6da" />
          <circle cx="143" cy="100" r="5" fill="#ffe4a0" />
          <path d="M84 52l-14-20M116 52l14-20" fill="none" />
          <path d="M70 136l-6 12M130 136l6 12" fill="none" />
        </g>
      )}
      {index === 1 && (
        <g stroke="#3d3553" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
          <path d="M34 120c0-14 8-22 20-22h92c12 0 20 8 20 22v22H34z" fill="#cdbdf7" />
          <rect x="24" y="110" width="22" height="40" rx="10" fill="#b9a2ef" />
          <rect x="154" y="110" width="22" height="40" rx="10" fill="#b9a2ef" />
          <path d="M44 150v10M156 150v10" />
          <circle cx="78" cy="86" r="16" fill="#ffe4a0" />
          <circle cx="122" cy="86" r="16" fill="#ffb3d1" />
          <path d="M100 66s-10-6-10-12a5 5 0 0 1 10-2 5 5 0 0 1 10 2c0 6-10 12-10 12z" fill="#ff6fa5" />
          <circle cx="73" cy="84" r="1.5" fill="#3d3553" />
          <circle cx="83" cy="84" r="1.5" fill="#3d3553" />
          <circle cx="117" cy="84" r="1.5" fill="#3d3553" />
          <circle cx="127" cy="84" r="1.5" fill="#3d3553" />
          <path d="M74 92c3 3 6 3 8 0M118 92c3 3 6 3 8 0" fill="none" strokeWidth="2" />
        </g>
      )}
      {index === 2 && (
        <g stroke="#3d3553" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
          <path d="M100 50c34 0 48 18 42 44-6 28-26 46-42 50-16-4-36-22-42-50-6-26 8-44 42-44z" fill="#ff7aa2" />
          <path d="M74 50c8-14 18-16 26-8 8-8 18-6 26 8-12-2-18 2-26 8-8-6-14-10-26-8z" fill="#8fd3a3" />
          <circle cx="88" cy="88" r="3" fill="#3d3553" />
          <circle cx="112" cy="88" r="3" fill="#3d3553" />
          <path d="M92 102c5 5 11 5 16 0" fill="none" />
          <circle cx="80" cy="98" r="5" fill="#ffb3c9" stroke="none" />
          <circle cx="120" cy="98" r="5" fill="#ffb3c9" stroke="none" />
          <path d="M40 60l6 6M46 60l-6 6M156 44l6 6M162 44l-6 6M160 120l5 5M165 120l-5 5" strokeWidth="2.5" />
        </g>
      )}
      <text x="100" y="182" textAnchor="middle" fontSize="15" fontFamily="'DM Serif Display', Georgia, serif" fill="#3d3553">
        {notes[index % 3]}
      </text>
    </svg>
  );
}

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
