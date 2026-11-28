import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { MiniGameShell } from '@/components/MiniGameShell';
import { ArtSlot } from '@/components/ArtSlot';
import { artManifest } from '@/config/artManifest';
import { useGameSession } from '@/games/useGameSession';
import { useElementSize } from '@/hooks/useElementSize';
import { feedback } from '@/utils/feedback';
import { cx } from '@/utils/format';
import { DX, DY, arrowEngine, freeArrows, remaining, tapArrow, type Dir } from './engine';

const reveals = artManifest.games['arrow-tap-away'].reveals;
const TILE_COLORS = ['#ffb3d1', '#a8e6da', '#ffe4a0', '#cdbdf7'];
const DIR_NAMES = ['up', 'right', 'down', 'left'];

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

function ArrowGlyph({ dir }: { dir: Dir }) {
  return (
    <svg viewBox="0 0 24 24" className="h-[58%] w-[58%]" style={{ transform: `rotate(${dir * 90}deg)` }} aria-hidden="true">
      <path d="M12 19V6M6.5 11L12 5.5 17.5 11" fill="none" stroke="#3d3553" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

interface Zip {
  key: string;
  index: number;
  dir: Dir;
}

export default function ArrowTapAway() {
  const session = useGameSession(arrowEngine);
  const { state } = session;
  const [boardRef, board] = useElementSize<HTMLDivElement>();
  const [zips, setZips] = useState<Zip[]>([]);
  const [bump, setBump] = useState<{ index: number; n: number } | null>(null);
  const [hint, setHint] = useState<number | null>(null);
  const zipTimers = useRef<number[]>([]);

  useEffect(() => setHint(null), [state]);
  useEffect(() => () => zipTimers.current.forEach((t) => window.clearTimeout(t)), []);

  const S = Math.max(160, Math.floor(Math.min(board.width - 20, board.height - 44)));
  const cell = S / state.size;
  const left = remaining(state);
  const revealedPct = Math.round(((state.total - left) / Math.max(1, state.total)) * 100);

  const tap = (i: number) => {
    if (session.result) return;
    const res = tapArrow(state, i);
    if (!res) return;
    if (res.exited) {
      const dir = state.cells[i] as Dir;
      const z = { key: `${i}-${Date.now()}`, index: i, dir };
      setZips((zs) => [...zs, z]);
      zipTimers.current.push(window.setTimeout(() => setZips((zs) => zs.filter((x) => x.key !== z.key)), 380));
      feedback(left === 1 ? 'clear' : 'pop');
    } else {
      setBump({ index: i, n: (bump?.n ?? 0) + 1 });
      feedback('invalid');
    }
    session.apply(res.next);
  };

  const onHint = () => {
    const free = freeArrows(state);
    if (free.length) {
      setHint(free[Math.floor(free.length / 2)]);
      feedback('tap');
    }
  };

  const tileStyle = (i: number): CSSProperties => ({
    left: (i % state.size) * cell,
    top: Math.floor(i / state.size) * cell,
    width: cell,
    height: cell,
  });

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
              {state.bumps > 0 && <span className="text-game-muted/80">· {state.bumps} bump{state.bumps > 1 ? 's' : ''}</span>}
            </div>
            <div className="relative rounded-2xl shadow-[0_10px_30px_-12px_rgba(61,53,83,0.5)] ring-4 ring-white" style={{ width: S, height: S }}>
              <div className="absolute inset-0 overflow-hidden rounded-2xl">
                <ArtSlot art={reveals[state.reveal]} fallback={<RevealArt index={state.reveal} />} fill />
              </div>
              <div className="absolute inset-0 overflow-hidden rounded-2xl">
                {state.cells.map((d, i) =>
                  d === null ? null : (
                    <button
                      key={i}
                      type="button"
                      onClick={() => tap(i)}
                      aria-label={`Arrow pointing ${DIR_NAMES[d]}`}
                      className="absolute bg-[#f3eefe] p-[3px]"
                      style={tileStyle(i)}
                    >
                      <span
                        key={bump?.index === i ? `b${bump.n}` : 'n'}
                        className={cx('grid h-full w-full place-items-center rounded-[22%] shadow-[inset_0_-3px_0_rgba(0,0,0,0.08),0_1px_2px_rgba(61,53,83,0.2)]', hint === i && 'animate-hint')}
                        style={{
                          background: TILE_COLORS[d],
                          ...(bump?.index === i
                            ? ({ ['--bx' as string]: `${DX[d] * 6}px`, ['--by' as string]: `${DY[d] * 6}px`, animation: 'arrow-bump 0.28s ease-out' } as CSSProperties)
                            : {}),
                        }}
                      >
                        <ArrowGlyph dir={d} />
                      </span>
                    </button>
                  ),
                )}
              </div>
              {/* Zipping arrows fly outside the board edge */}
              {zips.map((z) => (
                <span
                  key={z.key}
                  className="pointer-events-none absolute z-20 p-[3px]"
                  style={{ ...tileStyle(z.index), ['--zx' as string]: `${DX[z.dir] * (S + cell)}px`, ['--zy' as string]: `${DY[z.dir] * (S + cell)}px`, animation: 'arrow-zip 0.36s cubic-bezier(0.5, 0, 0.9, 0.5) forwards' } as CSSProperties}
                >
                  <span className="grid h-full w-full place-items-center rounded-[22%]" style={{ background: TILE_COLORS[z.dir] }}>
                    <ArrowGlyph dir={z.dir} />
                  </span>
                </span>
              ))}
            </div>
          </>
        )}
      </div>
    </MiniGameShell>
  );
}
