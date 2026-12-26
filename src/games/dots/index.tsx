import { useEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from 'react';
import { MiniGameShell } from '@/components/MiniGameShell';
import { ArtSlot } from '@/components/ArtSlot';
import { DOT_COLORS, DotGlyph } from '@/components/fallbacks/DotGlyph';
import { artManifest } from '@/config/artManifest';
import { useGameSession } from '@/games/useGameSession';
import { useElementSize } from '@/hooks/useElementSize';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { useArcadeStore } from '@/store/useArcadeStore';
import { feedback } from '@/utils/feedback';
import { cx } from '@/utils/format';
import { endLine, playChord, playDot, setPiano, wakePiano, warmPiano } from '@/utils/piano';
import { KIND_NAMES, SIZE, bestPath, clearedBy, connect, dotsEngine, extendPath, isLoop, type Dot } from './engine';

const icons = artManifest.games.dots.icons;
/** Cleared dots shrink away, then the new ones start to fall. */
const CLEAR_MS = 150;

function DotArt({ kind }: { kind: number }) {
  return (
    <ArtSlot
      art={icons[kind]}
      fallback={
        <svg viewBox="0 0 40 40" className="h-full w-full" aria-hidden="true">
          <DotGlyph kind={kind} />
        </svg>
      }
      badge={false}
      fit="contain"
      className="h-full w-full"
    />
  );
}

export default function BerryChords() {
  const session = useGameSession(dotsEngine);
  const { state } = session;
  const reduced = useReducedMotion();
  const piano = useArcadeStore((s) => s.settings.piano);
  const [boardRef, board] = useElementSize<HTMLDivElement>();
  const [path, setPath] = useState<number[]>([]);
  const pathRef = useRef<number[]>([]);
  const [tip, setTip] = useState<{ x: number; y: number } | null>(null);
  const tipRef = useRef<{ x: number; y: number } | null>(null);
  const pointer = useRef<number | null>(null);
  const [ghosts, setGhosts] = useState<{ key: string; dot: Dot; cell: number }[]>([]);
  const [freshFrom, setFreshFrom] = useState<number | null>(null);
  const [hint, setHint] = useState<number[] | null>(null);
  const ghostTimer = useRef<number | undefined>(undefined);
  /** Which chord the tune is on (just for the ear, so it isn't part of the board). */
  const harmony = useRef(0);

  useEffect(() => setHint(null), [state]);
  const dropLine = () => {
    pathRef.current = [];
    pointer.current = null;
    tipRef.current = null;
    setPath([]);
    setTip(null);
  };
  useEffect(() => {
    dropLine();
    setGhosts([]);
    setFreshFrom(null);
    harmony.current = 0;
  }, [session.dealKey]);

  // iPhone only lets sound start from a finished touch, so every one is a chance to wake it.
  useEffect(() => {
    if (!piano) return;
    const wake = () => void wakePiano();
    wake();
    const cool = warmPiano();
    const events = ['pointerdown', 'pointerup', 'touchend', 'click'] as const;
    events.forEach((e) => document.addEventListener(e, wake, true));
    return () => {
      cool();
      events.forEach((e) => document.removeEventListener(e, wake, true));
    };
  }, [piano]);
  useEffect(() => () => window.clearTimeout(ghostTimer.current), []);

  const cell = Math.max(36, Math.floor(Math.min((board.width - 24) / SIZE, (board.height - 92) / SIZE, 92)));
  const side = cell * SIZE;
  const ox = Math.round((board.width - side) / 2);
  const oy = Math.round(Math.max(76, 68 + (board.height - 68 - side) / 2));
  const center = (i: number) => ({ x: ((i % SIZE) + 0.5) * cell, y: (Math.floor(i / SIZE) + 0.5) * cell });

  const local = (e: ReactPointerEvent) => {
    const r = boardRef.current!.getBoundingClientRect();
    return { x: e.clientX - r.left - ox, y: e.clientY - r.top - oy };
  };
  const cellAt = (x: number, y: number, reach: number): number => {
    const c = Math.floor(x / cell);
    const r = Math.floor(y / cell);
    if (c < 0 || r < 0 || c >= SIZE || r >= SIZE) return -1;
    const i = r * SIZE + c;
    const m = center(i);
    return Math.hypot(m.x - x, m.y - y) <= cell * reach ? i : -1;
  };

  const onDown = (e: ReactPointerEvent) => {
    if (session.result || pointer.current !== null) return;
    const p = local(e);
    const i = cellAt(p.x, p.y, 0.72);
    if (i < 0) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    pointer.current = e.pointerId;
    pathRef.current = [i];
    tipRef.current = p;
    setPath([i]);
    setTip(p);
    setHint(null);
    playDot(harmony.current, 0);
    feedback('tap');
  };

  const onMove = (e: ReactPointerEvent) => {
    if (pointer.current !== e.pointerId || !pathRef.current.length) return;
    const p = local(e);
    const from = tipRef.current ?? p;
    // A fast finger skips cells: look at every point along the way.
    const steps = Math.max(1, Math.ceil(Math.hypot(p.x - from.x, p.y - from.y) / (cell / 5)));
    let line = pathRef.current;
    for (let n = 1; n <= steps; n++) {
      const i = cellAt(from.x + ((p.x - from.x) * n) / steps, from.y + ((p.y - from.y) * n) / steps, 0.44);
      if (i < 0) continue;
      const next = extendPath(state.cells, line, i);
      if (next === line) continue;
      line = next;
      playDot(harmony.current, line.length - 1);
      feedback(isLoop(line) ? 'clear' : 'tap');
    }
    tipRef.current = p;
    setTip(p);
    if (line !== pathRef.current) {
      pathRef.current = line;
      setPath(line);
    }
  };

  const onUp = (e: ReactPointerEvent) => {
    if (pointer.current !== e.pointerId) return;
    const line = pathRef.current;
    dropLine();
    const res = session.result ? null : connect(state, line);
    if (!res) {
      endLine(true);
      return;
    }
    const good = res.loop || line.length >= 3;
    endLine(!good);
    if (good) {
      void playChord(harmony.current, res.cleared.length, res.loop, (reduced ? 0 : CLEAR_MS + 60) / 1000);
      harmony.current += 1;
    }
    if (!reduced) {
      const now = Date.now();
      setGhosts(res.cleared.map((i) => ({ key: `${state.cells[i].id}-${now}`, dot: state.cells[i], cell: i })));
      window.clearTimeout(ghostTimer.current);
      ghostTimer.current = window.setTimeout(() => setGhosts([]), CLEAR_MS + 120);
    }
    setFreshFrom(state.nextId);
    feedback(res.loop ? 'unlock' : good ? 'clear' : 'pop');
    session.apply(res.next);
  };

  const onCancel = (e: ReactPointerEvent) => {
    if (pointer.current !== e.pointerId) return;
    endLine(true);
    dropLine();
  };

  const onHint = () => {
    const best = bestPath(state);
    if (!best.length) return;
    session.noteHint();
    setHint(best);
    feedback('tap');
  };

  const shown = path.length ? path : hint ?? [];
  const drawing = path.length > 0;
  const loop = isLoop(shown);
  const lit = new Set(shown.length > 1 ? clearedBy(state.cells, shown) : shown);
  const color = shown.length ? DOT_COLORS[state.cells[shown[0]].kind] : DOT_COLORS[0];
  // The board's edge fills with color as the line grows; a loop closes it.
  const glow = drawing ? (loop ? 1 : Math.min(1, Math.max(0, (path.length - 1) / 10))) : 0;
  const pts = shown.map(center);

  return (
    <MiniGameShell
      session={session}
      onHint={onHint}
      movesChip={{ label: 'Moves left', value: state.movesLeft, highlight: state.movesLeft <= 5 && !session.result }}
      actions={[{ id: 'piano', label: 'Piano', icon: piano ? 'sound' : 'muted', onClick: () => setPiano(!piano), active: piano }]}
      victoryDelay={reduced ? 0 : 1100}
    >
      <div
        ref={boardRef}
        className="relative h-full w-full select-none overflow-hidden"
        style={{ touchAction: 'none' }}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onCancel}
        role="application"
        aria-label={`Dots board. ${state.got.map((n, k) => `${KIND_NAMES[k]} ${Math.min(n, state.goal)} of ${state.goal}`).join(', ')}. ${state.movesLeft} moves left.`}
      >
        {board.width > 0 && (
          <>
            <div className="absolute inset-x-0 flex justify-center gap-2 px-3" style={{ top: Math.max(8, oy - 66) }}>
              {state.got.map((n, k) => {
                const done = n >= state.goal;
                return (
                  <div key={k} className={cx('flex h-[52px] flex-1 items-center justify-center gap-1.5 rounded-2xl ring-1 transition-colors duration-300', done ? 'bg-game-surface ring-2' : 'bg-game-surface/80 ring-game-line')} style={{ maxWidth: 108, ...(done ? ({ ['--tw-ring-color' as string]: DOT_COLORS[k] } as CSSProperties) : null) }}>
                    <span className="block h-6 w-6 shrink-0">
                      <DotArt kind={k} />
                    </span>
                    <span className="text-[13px] font-bold tabular-nums leading-none">
                      {done ? (
                        <span style={{ color: DOT_COLORS[k] }} className="text-lg">
                          ✓
                        </span>
                      ) : (
                        <>
                          {n}
                          <span className="text-game-muted">/{state.goal}</span>
                        </>
                      )}
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="absolute rounded-[26px] bg-game-surface/70 ring-1 ring-game-line" style={{ left: ox - 8, top: oy - 8, width: side + 16, height: side + 16 }}>
              <span className="absolute inset-0 rounded-[26px] transition-opacity duration-200" style={{ opacity: glow, boxShadow: `inset 0 0 0 4px ${color}, 0 0 24px ${color}55` }} />
              {loop && drawing && <span className="absolute inset-0 rounded-[26px]" style={{ background: `${color}1f` }} />}
            </div>

            <svg className="pointer-events-none absolute z-10 overflow-visible" style={{ left: ox, top: oy }} width={side} height={side} aria-hidden="true">
              {pts.length > 1 && <polyline points={pts.map((p) => `${p.x},${p.y}`).join(' ')} fill="none" stroke={color} strokeWidth={cell * 0.15} strokeLinecap="round" strokeLinejoin="round" opacity={drawing ? 0.9 : 0.45} strokeDasharray={drawing ? undefined : `${cell * 0.12} ${cell * 0.24}`} />}
              {drawing && tip && !loop && <line x1={pts[pts.length - 1].x} y1={pts[pts.length - 1].y} x2={tip.x} y2={tip.y} stroke={color} strokeWidth={cell * 0.12} strokeLinecap="round" opacity={0.55} />}
            </svg>

            {state.cells.map((d, i) => {
              const r = Math.floor(i / SIZE);
              const fresh = freshFrom !== null && d.id >= freshFrom && !reduced;
              return (
                <span
                  key={d.id}
                  className="pointer-events-none absolute z-20 ease-[cubic-bezier(0.34,1.35,0.6,1)]"
                  style={{
                    left: ox,
                    top: oy,
                    width: cell,
                    height: cell,
                    transform: `translate(${(i % SIZE) * cell}px, ${r * cell}px)`,
                    transition: reduced ? undefined : `transform 340ms cubic-bezier(0.34,1.35,0.6,1) ${freshFrom === null ? 0 : CLEAR_MS}ms`,
                  }}
                >
                  <span className="absolute inset-[17%]" style={fresh ? ({ ['--drop' as string]: `${-(r + 2) * cell}px`, animation: `dot-drop 0.44s cubic-bezier(0.34,1.3,0.6,1) ${CLEAR_MS + (SIZE - 1 - r) * 22}ms both` } as CSSProperties) : undefined}>
                    <span className={cx('block h-full w-full transition-transform duration-150', lit.has(i) && (drawing ? 'scale-[1.2]' : 'animate-hint'))}>
                      <DotArt kind={d.kind} />
                    </span>
                  </span>
                  {drawing && lit.has(i) && <span key={`p${path.length}`} className="absolute inset-[12%] rounded-full" style={{ border: `2.5px solid ${DOT_COLORS[d.kind]}`, animation: reduced ? undefined : 'dot-ping 0.5s ease-out both', opacity: reduced ? 0.6 : undefined }} />}
                </span>
              );
            })}

            {ghosts.map((g) => (
              <span key={g.key} className="pointer-events-none absolute z-20" style={{ left: ox + (g.cell % SIZE) * cell, top: oy + Math.floor(g.cell / SIZE) * cell, width: cell, height: cell }}>
                <span className="absolute inset-[17%]" style={{ animation: `dot-clear ${CLEAR_MS + 60}ms ease-in both` }}>
                  <DotArt kind={g.dot.kind} />
                </span>
              </span>
            ))}
          </>
        )}
      </div>
    </MiniGameShell>
  );
}
