import { useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { MiniGameShell } from '@/components/MiniGameShell';
import { useGameSession } from '@/games/useGameSession';
import { useElementSize } from '@/hooks/useElementSize';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { feedback } from '@/utils/feedback';
import { cx } from '@/utils/format';
import { homeColor, fadeEngine, fadeHint, labToRgb, swapTiles } from './engine';

/** The finished blend is shown first, then the loose tiles vanish and come back mixed up. */
type Phase = 'show' | 'out' | 'play';
const SHOW_MS = 1500;
const OUT_MS = 420;
const WAVE_STEP = 42;

export default function StrawberryFade() {
  const session = useGameSession(fadeEngine);
  const { state } = session;
  const { w, h } = state;
  const reduced = useReducedMotion();
  const [areaRef, area] = useElementSize<HTMLDivElement>();
  const [phase, setPhase] = useState<Phase>(() => (session.moves === 0 ? 'show' : 'play'));
  /** Tiles slide between places only once the mix-up is over. */
  const [settled, setSettled] = useState(phase === 'play');
  const [picked, setPicked] = useState<number | null>(null);
  const [drag, setDrag] = useState<{ slot: number; dx: number; dy: number } | null>(null);
  const [hint, setHint] = useState<{ from: number; to: number } | null>(null);
  const press = useRef<{ id: number; slot: number; x: number; y: number; moved: boolean } | null>(null);

  const colors = useMemo(
    () => Array.from({ length: w * h }, (_, i) => homeColor(state, i)).map((lab) => ({ css: `rgb(${labToRgb(lab).join(',')})`, light: lab[0] > 0.62 })),
    // The blend never changes during a game.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [state.corners, w, h],
  );

  useEffect(() => setHint(null), [state]);
  useEffect(() => {
    setPicked(null);
    setDrag(null);
    press.current = null;
    const intro = session.moves === 0;
    setPhase(intro ? 'show' : 'play');
    setSettled(!intro);
    // Only a new deal starts over (not every move).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session.dealKey]);
  useEffect(() => {
    if (phase === 'play') {
      const t = window.setTimeout(() => setSettled(true), 60);
      return () => window.clearTimeout(t);
    }
    // The clock and the intro both wait while the Pause screen is up.
    if (session.paused) return;
    const t = window.setTimeout(() => setPhase(phase === 'show' ? 'out' : 'play'), phase === 'show' ? SHOW_MS : reduced ? 0 : OUT_MS);
    return () => window.clearTimeout(t);
  }, [phase, reduced, session.paused, session.dealKey]);

  const size = Math.max(24, Math.min((area.width - 16) / w, (area.height - 20) / h, 84));
  // Whole pixels, so no hairlines show between tiles.
  const tw = Math.floor(size);
  const th = Math.floor(Math.min((area.height - 20) / h, size * 1.22));
  const ox = Math.round((area.width - tw * w) / 2);
  const oy = Math.round((area.height - th * h) / 2);

  const slotAt = (e: ReactPointerEvent): number => {
    const box = areaRef.current!.getBoundingClientRect();
    const x = Math.floor((e.clientX - box.left - ox) / tw);
    const y = Math.floor((e.clientY - box.top - oy) / th);
    return x < 0 || y < 0 || x >= w || y >= h ? -1 : y * w + x;
  };

  const trade = (a: number, b: number) => {
    const next = swapTiles(state, a, b);
    if (!next) return false;
    setPicked(null);
    feedback(next.order[b] === b || next.order[a] === a ? 'select' : 'move');
    session.apply(next);
    return true;
  };

  const onDown = (e: ReactPointerEvent) => {
    if (session.result || press.current) return;
    if (phase !== 'play') {
      if (phase === 'show') setPhase('out');
      return;
    }
    const slot = slotAt(e);
    if (slot < 0) return;
    if (state.fixed[slot]) {
      setPicked(null);
      return;
    }
    e.preventDefault();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    press.current = { id: e.pointerId, slot, x: e.clientX, y: e.clientY, moved: false };
  };
  const onMove = (e: ReactPointerEvent) => {
    const p = press.current;
    if (!p || p.id !== e.pointerId) return;
    const dx = e.clientX - p.x;
    const dy = e.clientY - p.y;
    if (!p.moved && Math.hypot(dx, dy) < 9) return;
    if (!p.moved) {
      p.moved = true;
      setPicked(null);
      feedback('tap');
    }
    setDrag({ slot: p.slot, dx, dy });
  };
  const onUp = (e: ReactPointerEvent) => {
    const p = press.current;
    if (!p || p.id !== e.pointerId) return;
    press.current = null;
    setDrag(null);
    if (p.moved) {
      const to = slotAt(e);
      if (to >= 0) trade(p.slot, to);
      return;
    }
    if (picked === null) {
      setPicked(p.slot);
      feedback('tap');
    } else if (picked === p.slot) setPicked(null);
    else trade(picked, p.slot);
  };

  const onHint = () => {
    if (phase !== 'play') return;
    const found = fadeHint(state);
    if (!found) return;
    session.noteHint();
    setPicked(null);
    setHint(found);
    feedback('tap');
  };

  const solvedView = phase !== 'play';
  const won = Boolean(session.result?.cleared);

  return (
    <MiniGameShell session={session} onHint={onHint} movesChip={{ label: 'Swaps', value: session.moves }} hudChip={{ label: 'Fewest', value: state.best }} victoryDelay={reduced ? 0 : 900 + (w + h) * WAVE_STEP}>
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
        aria-label={`Color board, ${w} by ${h}. Swap tiles until every shade flows into the next.`}
      >
        {area.width > 0 &&
          state.order.map((_, tile) => {
            const slot = solvedView ? tile : state.order.indexOf(tile);
            const x = slot % w;
            const y = Math.floor(slot / w);
            const fixed = state.fixed[slot];
            const lifted = !solvedView && (picked === slot || drag?.slot === slot);
            const dragging = !solvedView && drag?.slot === slot;
            const ringed = !solvedView && (hint?.from === slot || hint?.to === slot);
            return (
              <div
                key={tile}
                className="pointer-events-none absolute left-0 top-0"
                style={{
                  width: tw,
                  height: th,
                  transform: `translate(${ox + x * tw + (dragging ? drag!.dx : 0)}px, ${oy + y * th + (dragging ? drag!.dy : 0)}px)`,
                  transition: dragging || !settled || reduced ? undefined : 'transform 260ms cubic-bezier(0.3, 1.1, 0.5, 1)',
                  zIndex: dragging ? 30 : lifted ? 20 : ringed ? 15 : 1,
                }}
              >
                <div
                  className="grid h-full w-full place-items-center"
                  style={{
                    background: colors[tile].css,
                    transform: phase === 'out' && !fixed ? 'scale(0)' : lifted ? 'scale(1.16)' : undefined,
                    transition: reduced ? undefined : `transform ${phase === 'out' || !settled ? 300 : 140}ms ease ${phase === 'out' || !settled ? ((x * 7 + y * 5) % 9) * 14 : 0}ms, box-shadow 140ms ease`,
                    borderRadius: lifted ? 6 : 0,
                    boxShadow: lifted ? '0 6px 18px rgba(0,0,0,0.35)' : undefined,
                    animation: won && !reduced ? `fade-wave 620ms ease-in-out ${280 + (x + y) * WAVE_STEP}ms both` : undefined,
                  }}
                >
                  {fixed && !won && <span className="rounded-full" style={{ width: Math.max(4, tw * 0.1), height: Math.max(4, tw * 0.1), background: colors[tile].light ? 'rgba(0,0,0,0.55)' : 'rgba(255,255,255,0.75)' }} />}
                  {ringed && <span className={cx('absolute inset-[3px] rounded-md border-[3px] animate-pulse', colors[tile].light ? 'border-black/75' : 'border-white')} />}
                </div>
              </div>
            );
          })}
      </div>
    </MiniGameShell>
  );
}
