import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { MiniGameShell } from '@/components/MiniGameShell';
import { ArtSlot } from '@/components/ArtSlot';
import { toast } from '@/components/ui/Toast';
import { artManifest } from '@/config/artManifest';
import { useGameSession } from '@/games/useGameSession';
import { Doodle, DOODLE_NAMES } from '@/games/shared/Doodles';
import { useElementSize } from '@/hooks/useElementSize';
import { feedback } from '@/utils/feedback';
import { cx } from '@/utils/format';
import { TRAY_SIZE, hintTile, isFree, layoutBounds, pickTile, zenEngine, type TrayTile } from './engine';

const tileArt = artManifest.games['zen-tile-match'].tiles;

function TileFace({ type, size, dim, badge }: { type: number; size: number; dim?: boolean; badge?: boolean }) {
  return (
    <div
      className={cx('relative overflow-hidden transition-[filter] duration-200', dim && 'brightness-[0.74] saturate-[0.75]')}
      style={{
        width: size,
        height: size * 1.1,
        borderRadius: size * 0.18,
        background: 'linear-gradient(160deg, #fffaf0 0%, #f6ead2 100%)',
        boxShadow: `0 ${size * 0.07}px 0 #b88654, 0 ${size * 0.1}px ${size * 0.14}px rgba(62,42,28,0.35), inset 0 1px 0 #fff`,
      }}
    >
      <div className="absolute inset-[12%]">
        <ArtSlot art={tileArt[type]} fallback={<Doodle kind={type} />} badge={badge} fit="contain" className="h-full w-full" />
      </div>
    </div>
  );
}

interface Ghost {
  key: string;
  type: number;
  style: CSSProperties;
}

export default function ZenTileMatch() {
  const session = useGameSession(zenEngine);
  const { state } = session;
  const [boardRef, board] = useElementSize<HTMLDivElement>();
  const [shake, setShake] = useState<{ id: number; n: number } | null>(null);
  const [hint, setHint] = useState<number | null>(null);
  const [ghosts, setGhosts] = useState<Ghost[]>([]);
  const ghostTimer = useRef<number | undefined>(undefined);

  useEffect(() => setHint(null), [state]);
  useEffect(() => () => window.clearTimeout(ghostTimer.current), []);

  // ── Geometry ────────────────────────────────────────────────
  const trayTile = Math.max(30, Math.min(54, Math.floor((board.width - 40) / (TRAY_SIZE + 0.6))));
  const trayH = trayTile * 1.1 + 30;
  const bounds = useMemo(() => layoutBounds(state.difficulty), [state.difficulty]);
  const availH = board.height - trayH - 40;
  const half = Math.max(10, Math.min(46, (board.width - 24) / (bounds.w + 0.6), availH / (bounds.h * 1.1 + 0.8)));
  const T = half * 2;
  const depth = T * 0.08;
  const boardPxW = bounds.w * half;
  const boardPxH = bounds.h * half * 1.1;
  const originX = (board.width - boardPxW) / 2 - bounds.x * half + (bounds.layers - 1) * depth * 0.5;
  const originY = Math.max(12, (availH - boardPxH) / 2 + 12) - bounds.y * half * 1.1 + (bounds.layers - 1) * depth * 0.5;
  const trayW = TRAY_SIZE * (trayTile + 4) + 12;
  const trayX = (board.width - trayW) / 2;
  const trayY = board.height - trayH + 10;

  const slotPos = (i: number) => ({ x: trayX + 8 + i * (trayTile + 4), y: trayY + 9 });
  const boardPos = (t: { x: number; y: number; z: number }) => ({ x: originX + t.x * half - t.z * depth, y: originY + t.y * half * 1.1 - t.z * depth });

  const freeIds = useMemo(() => new Set(state.tiles.filter((t) => isFree(state.tiles, t)).map((t) => t.id)), [state.tiles]);
  const counts = useMemo(() => {
    const m = new Map<number, number>();
    state.tray.forEach((t) => m.set(t.type, (m.get(t.type) ?? 0) + 1));
    return m;
  }, [state.tray]);

  const tap = (id: number) => {
    if (session.result) return;
    if (state.tray.length >= TRAY_SIZE) {
      feedback('invalid');
      toast("Tray's full — Undo to take tiles back", { icon: 'undo', tone: 'warn' });
      return;
    }
    const res = pickTile(state, id);
    if (!res) {
      feedback('invalid');
      setShake({ id, n: (shake?.n ?? 0) + 1 });
      return;
    }
    if (res.popped.length) {
      const tile = state.tiles.find((t) => t.id === id)!;
      const scale = trayTile / T;
      const g: Ghost[] = res.popped.map((p: TrayTile) => {
        const to = slotPos(res.trayBeforePop.findIndex((x) => x.id === p.id));
        const fromTray = state.tray.findIndex((x) => x.id === p.id);
        const from = p.id === id ? boardPos(tile) : slotPos(fromTray);
        return {
          key: `${p.id}-${Date.now()}`,
          type: p.type,
          style: {
            ['--fx' as string]: `${from.x}px`,
            ['--fy' as string]: `${from.y}px`,
            ['--tx' as string]: `${to.x}px`,
            ['--ty' as string]: `${to.y}px`,
            ['--fs' as string]: p.id === id ? 1 : scale,
            ['--ts' as string]: scale,
            animation: 'zen-pop 0.5s ease-in-out forwards',
          } as CSSProperties,
        };
      });
      setGhosts(g);
      window.clearTimeout(ghostTimer.current);
      ghostTimer.current = window.setTimeout(() => setGhosts([]), 520);
      feedback(res.next.combo > 1 ? 'clear' : 'pop');
    } else {
      feedback('move');
    }
    session.apply(res.next);
  };

  const onHint = () => {
    const id = hintTile(state);
    if (id !== null) {
      setHint(id);
      session.noteHint();
      feedback('tap');
    } else toast('Try Undo to free up the tray', { icon: 'bulb' });
  };

  const trayFill = state.tray.length / TRAY_SIZE;
  const progress = 1 - (state.tiles.length + state.tray.length) / state.total;

  return (
    <MiniGameShell session={session} onHint={onHint} stuckMessage="Tray's full — tap Undo to take tiles back.">
      <div ref={boardRef} className="relative h-full w-full overflow-hidden">
        {board.width > 0 && (
          <>
            {/* Tea tray */}
            <div
              className={cx('absolute rounded-2xl transition-shadow', trayFill >= 1 ? 'shadow-[0_0_0_3px_#d1734f,0_8px_18px_-6px_rgba(0,0,0,0.5)]' : 'shadow-[0_8px_18px_-6px_rgba(0,0,0,0.5)]')}
              style={{ left: trayX, top: trayY, width: trayW, height: trayTile * 1.1 + 18, background: 'linear-gradient(180deg, #a87443 0%, #8a5a31 100%)' }}
            >
              <div className="absolute inset-1 rounded-xl border border-black/20 bg-black/15" />
            </div>
            {Array.from({ length: TRAY_SIZE }, (_, i) => {
              const p = slotPos(i);
              return <div key={i} className={cx('absolute rounded-lg', i >= 5 && state.tray.length >= 5 ? 'bg-[#d1734f]/40' : 'bg-black/15')} style={{ left: p.x, top: p.y, width: trayTile, height: trayTile * 1.1 }} />;
            })}
            <div className="absolute flex items-center gap-2 text-[11px] font-semibold text-game-muted" style={{ left: trayX, top: trayY - 20, width: trayW }}>
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-game-line/50">
                <div className="h-full rounded-full bg-game-accent transition-[width] duration-300" style={{ width: `${progress * 100}%` }} />
              </div>
              {state.combo > 1 && state.tapsSincePop === 0 ? <span className="font-bold text-game-accent2 animate-pop-in">Combo ×{state.combo}</span> : <span>{state.tiles.length} left</span>}
            </div>
          </>
        )}

        {board.width > 0 &&
          state.tiles.map((t) => {
            const pos = boardPos(t);
            const free = freeIds.has(t.id);
            const isShaking = shake?.id === t.id;
            return (
              <button
                key={t.id}
                type="button"
                tabIndex={free ? 0 : -1}
                aria-label={`${DOODLE_NAMES[t.type]} tile${free ? '' : ' (covered)'}`}
                onClick={() => tap(t.id)}
                className="absolute left-0 top-0 transition-transform duration-300 ease-out"
                style={{ transform: `translate(${pos.x}px, ${pos.y}px)`, zIndex: 10 + t.z * 100 + t.y }}
              >
                <div key={isShaking ? `s${shake?.n}` : 'n'} className={cx(isShaking && 'animate-shake', hint === t.id && 'animate-hint rounded-lg')}>
                  <TileFace type={t.type} size={T} dim={!free} badge={t.id === 0} />
                </div>
              </button>
            );
          })}

        {board.width > 0 &&
          state.tray.map((t, i) => {
            const p = slotPos(i);
            const pairs = (counts.get(t.type) ?? 0) === 2;
            return (
              <div
                key={t.id}
                className="absolute left-0 top-0 z-[2000] transition-transform duration-300 ease-out"
                style={{ transform: `translate(${p.x}px, ${p.y}px) scale(${trayTile / T})`, transformOrigin: '0 0' }}
                aria-label={`${DOODLE_NAMES[t.type]} on tray`}
              >
                <div className={cx(pairs && 'animate-pulse-soft')}>
                  <TileFace type={t.type} size={T} />
                </div>
              </div>
            );
          })}

        {ghosts.map((g) => (
          <div key={g.key} className="pointer-events-none absolute left-0 top-0 z-[2100]" style={{ ...g.style, transformOrigin: '0 0' }}>
            <TileFace type={g.type} size={T} />
          </div>
        ))}
      </div>
    </MiniGameShell>
  );
}
