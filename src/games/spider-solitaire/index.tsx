import { useEffect, useMemo, useRef, useState } from 'react';
import { MiniGameShell } from '@/components/MiniGameShell';
import { UniversalCardBack } from '@/components/fallbacks/CardBackArt';
import { BERRY_BODY, BOLT, EmblemLineArt } from '@/components/fallbacks/Emblem';
import { toast } from '@/components/ui/Toast';
import { artManifest } from '@/config/artManifest';
import { useGameSession } from '@/games/useGameSession';
import { PlayingCard } from '@/games/shared/PlayingCard';
import { cardLabel, type Card } from '@/games/shared/cards';
import { useElementSize } from '@/hooks/useElementSize';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { feedback } from '@/utils/feedback';
import { cx } from '@/utils/format';
import { canMoveFrom, dealRow, faceDownCount, smartMove, spiderCharge, spiderEngine, usefulMoves } from './engine';

/** Smallest gap between columns; wide boards spread it out (see `gap` below). */
const MIN_GAP = 3;
/** Small phones (ten columns on a 375px board): slimmer margins and gaps buy bigger cards. */
const NARROW_BOARD = 380;
const MAX_GAP = 10;
const FACE = { bg: '#fffdf6', ink: '#16251f', red: '#c8323f', font: '"DM Serif Display", Georgia, serif' };

/**
 * A strawberry-and-bolt stamped into the felt: the same line art drawn three
 * times — shadow edge up-left, highlight edge down-right, a faint base — reads
 * as a soft debossed indent without competing with the cards.
 */
function FeltWatermark({ size, charge, zap, calm }: { size: number; charge: number; zap: number; calm: boolean }) {
  const glow = Math.max(0, Math.min(1, charge));
  const boltLit = Math.max(0, (glow - 0.2) / 0.8);
  return (
    <svg viewBox="-12 -8 124 120" width={size} height={size} className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2" aria-hidden="true">
      <defs>
        <clipPath id="felt-berry-clip">
          <path d={BERRY_BODY} />
        </clipPath>
      </defs>
      <circle cx="50" cy="56" r="56" fill="rgb(0 0 0 / 0.045)" />
      <circle cx="50" cy="56" r="56" fill="none" stroke="rgb(0 0 0 / 0.18)" strokeWidth="1.5" transform="translate(-0.9 -0.9)" />
      <circle cx="50" cy="56" r="56" fill="none" stroke="rgb(255 255 255 / 0.06)" strokeWidth="1.5" transform="translate(0.9 0.9)" />
      <path d={BERRY_BODY} fill="rgb(0 0 0 / 0.05)" />
      <g transform="translate(-1.1 -1.1)">
        <EmblemLineArt stroke="rgb(0 0 0 / 0.24)" strokeWidth={2.3} />
      </g>
      <g transform="translate(1.1 1.1)">
        <EmblemLineArt stroke="rgb(255 255 255 / 0.085)" strokeWidth={2.3} />
      </g>
      <EmblemLineArt stroke="rgb(0 0 0 / 0.08)" strokeWidth={2.3} />

      {/* Charge: the berry fills from the bottom, the outline and bolt light up as it climbs. */}
      <g clipPath="url(#felt-berry-clip)">
        <rect x="0" width="100" height="70" y={97 - 66 * glow} fill="rgb(var(--g-accent))" style={{ opacity: 0.1 + glow * 0.3, transition: 'y 0.7s ease-out, opacity 0.7s ease-out' }} />
      </g>
      <g style={{ opacity: glow * 0.85, transition: 'opacity 0.7s ease-out', filter: `drop-shadow(0 0 ${1 + glow * 5}px rgb(var(--g-accent)))` }}>
        <EmblemLineArt stroke="rgb(var(--g-accent))" strokeWidth={2.4} />
      </g>
      <path
        d={BOLT}
        fill="#ffe14d"
        stroke="#ffb703"
        strokeWidth="1.6"
        strokeLinejoin="round"
        className={glow > 0.8 && !calm ? 'animate-pulse-soft' : undefined}
        style={{ opacity: boltLit * 0.95, transition: 'opacity 0.7s ease-out', filter: `drop-shadow(0 0 ${2 + glow * 6}px rgb(255 214 64 / ${0.3 + glow * 0.6}))` }}
      />
      {/* A flash on every good move (key restarts the animation). */}
      {zap > 0 && !calm && (
        <g key={zap} style={{ transformBox: 'fill-box', transformOrigin: 'center', animation: 'felt-zap 0.75s ease-out both' }}>
          <path d={BERRY_BODY} fill="rgb(255 225 77 / 0.35)" />
          <path d={BOLT} fill="#fff6b0" stroke="#ffd60a" strokeWidth="2" strokeLinejoin="round" style={{ filter: 'drop-shadow(0 0 8px #ffd60a)' }} />
        </g>
      )}
    </svg>
  );
}

interface Placed {
  card: Card;
  x: number;
  y: number;
  z: number;
  scale: number;
  col: number;
  index: number;
  /** Which finished run a `done` card belongs to. */
  run: number;
  zone: 'tableau' | 'stock' | 'done';
}

/** A finished run's flight to the foundation: one card every 55ms, King first, then a ring where it lands. */
const FLIGHT_MS = 620;
const STEP_MS = 55;
const RUN_GAP_MS = 320;

export default function SpiderSolitaire() {
  const session = useGameSession(spiderEngine);
  const { state } = session;
  const [boardRef, board] = useElementSize<HTMLDivElement>();
  const [shake, setShake] = useState<{ id: number; n: number } | null>(null);
  const [hint, setHint] = useState<number[] | null>(null);
  /** Runs from index `from` on just completed; they fly (and ring) instead of snapping into place. */
  const [fresh, setFresh] = useState<{ from: number; n: number } | null>(null);
  const freshTimer = useRef<number | undefined>(undefined);
  const reduced = useReducedMotion();
  /** Bumps on every good move so the felt logo flashes. */
  const [zap, setZap] = useState(0);
  const charge = useMemo(() => spiderCharge(state), [state]);

  useEffect(() => setHint(null), [state]);
  useEffect(() => () => window.clearTimeout(freshTimer.current), []);
  useEffect(() => {
    if (!hint) return;
    const t = window.setTimeout(() => setHint(null), 2600);
    return () => window.clearTimeout(t);
  }, [hint]);

  // Wide tablet boards get bigger cards (portrait phones and tablets stay at 64).
  const narrow = board.width <= NARROW_BOARD;
  const PAD = narrow ? 3 : 6;
  const minGap = narrow ? 2 : MIN_GAP;
  const cardW = Math.max(26, Math.min(board.width >= 840 ? 82 : 64, Math.floor((board.width - PAD * 2 - minGap * 9) / 10)));
  // Spare width goes into the gutters, so neighbouring columns are harder to hit by accident.
  const gap = Math.max(minGap, Math.min(MAX_GAP, Math.floor((board.width - PAD * 2 - cardW * 10) / 9)));
  const cardH = cardW * 1.4;
  const topH = Math.round(cardH * 0.75 + 10);

  const placed = useMemo<Placed[]>(() => {
    if (!board.width) return [];
    const out: Placed[] = [];
    const availH = board.height - topH - PAD;
    state.cols.forEach((col, c) => {
      const x = PAD + c * (cardW + gap);
      // Roomier overlap than before: each card shows a thicker strip, so a tap lands on the card you meant.
      let fd = cardH * 0.16;
      let fu = cardH * 0.4;
      const downs = col.slice(0, -1).filter((k) => !k.faceUp).length;
      const ups = Math.max(0, col.length - 1 - downs);
      const need = downs * fd + ups * fu + cardH;
      if (need > availH && col.length > 1) {
        const k = Math.max(0.2, (availH - cardH) / (downs * fd + ups * fu));
        fd = Math.max(3, fd * k);
        fu = Math.max(12, fu * k);
      }
      let y = topH;
      col.forEach((card, i) => {
        out.push({ card, x, y, z: 10 + i, scale: 1, col: c, index: i, run: -1, zone: 'tableau' });
        y += card.faceUp ? fu : fd;
      });
    });
    const miniScale = 0.75;
    const miniW = cardW * miniScale;
    state.done.forEach((run, r) => {
      const x = PAD + r * (miniW + 3);
      run.forEach((card, i) => {
        out.push({ card: { ...card, faceUp: true }, x: x - (cardW - miniW) / 2, y: PAD - (cardH - cardH * miniScale) / 2, z: 300 + r * 13 + (12 - i), scale: miniScale, col: -1, index: i, run: r, zone: 'done' });
      });
    });
    const stockX = board.width - PAD - cardW;
    state.stock.forEach((card, i) => {
      const group = Math.floor(i / 10);
      out.push({ card, x: stockX - group * 5, y: PAD - (cardH - cardH * miniScale) / 2, z: 400 + i, scale: miniScale, col: -2, index: i, run: -1, zone: 'stock' });
    });
    return out.sort((a, b) => a.card.id - b.card.id);
  }, [state, board.width, board.height, cardW, cardH, topH, gap]);

  /** Call alongside `session.apply` so the flight styles land in the same render as the new positions. */
  const noteRuns = (next: { done: unknown[] }) => {
    if (next.done.length <= state.done.length || reduced) return;
    setFresh({ from: state.done.length, n: (fresh?.n ?? 0) + 1 });
    window.clearTimeout(freshTimer.current);
    const runs = next.done.length - state.done.length;
    freshTimer.current = window.setTimeout(() => setFresh(null), FLIGHT_MS + 13 * STEP_MS + runs * RUN_GAP_MS + 1200);
  };

  /** A move is "good" when it builds a run, flips a card or finishes a run — the logo flashes. */
  const noteGood = (next: typeof state) => {
    if (spiderCharge(next) > charge + 0.001 || faceDownCount(next) < faceDownCount(state) || next.done.length > state.done.length) setZap((z) => z + 1);
  };

  const deal = () => {
    const next = dealRow(state);
    if (!next) return;
    feedback(next.done.length > state.done.length ? 'clear' : 'deal');
    noteRuns(next);
    noteGood(next);
    session.apply(next);
  };

  const onCardTap = (p: Placed) => {
    if (session.result) return;
    if (p.zone === 'stock') return deal();
    if (p.zone !== 'tableau') return;
    const col = state.cols[p.col];
    if (!canMoveFrom(col, p.index)) {
      feedback('invalid');
      setShake({ id: p.card.id, n: (shake?.n ?? 0) + 1 });
      return;
    }
    const next = smartMove(state, p.col, p.index);
    if (!next) {
      feedback('invalid');
      setShake({ id: p.card.id, n: (shake?.n ?? 0) + 1 });
      return;
    }
    feedback(next.done.length > state.done.length ? 'clear' : 'move');
    noteRuns(next);
    noteGood(next);
    session.apply(next);
  };

  const onHint = () => {
    const [best] = usefulMoves(state);
    if (best) {
      const ids = state.cols[best.from].slice(best.index).map((c) => c.id);
      const dest = state.cols[best.to];
      if (dest.length) ids.push(dest[dest.length - 1].id);
      setHint(ids);
      session.noteHint();
      feedback('tap');
    } else if (state.stock.length) {
      setHint(state.stock.slice(-1).map((c) => c.id));
      session.noteHint();
      toast('Nothing to build — deal a new row', { icon: 'bulb' });
    } else {
      toast('No helpful moves left — try Undo', { icon: 'bulb' });
    }
  };

  const dealsLeft = Math.ceil(state.stock.length / 10);
  const topStockId = state.stock.length ? state.stock[state.stock.length - 1].id : -1;

  return (
    <MiniGameShell
      session={session}
      onHint={onHint}
      actions={[{ id: 'deal', label: 'Deal', icon: 'stack', onClick: deal, disabled: dealsLeft === 0 || Boolean(session.result), badge: dealsLeft }]}
    >
      <div ref={boardRef} className="relative h-full w-full overflow-hidden">
        {board.width > 0 && (
          <div className="absolute inset-x-0 bottom-0" style={{ top: topH }}>
            <FeltWatermark size={Math.min(board.width * 0.74, (board.height - topH) * 0.7, 420)} charge={charge} zap={zap} calm={reduced} />
          </div>
        )}
        {/* Foundation & stock slots */}
        {board.width > 0 &&
          Array.from({ length: 8 }, (_, r) => (
            <div
              key={r}
              className="absolute rounded-md border border-dashed border-game-muted/40"
              style={{ left: PAD + r * (cardW * 0.75 + 3), top: PAD, width: cardW * 0.75, height: cardH * 0.75 }}
            />
          ))}
        {board.width > 0 && (
          <div className="absolute flex items-center justify-center font-crt text-xs text-game-muted" style={{ right: PAD, top: PAD + cardH * 0.75 + 1, width: cardW + 10 }}>
            {dealsLeft > 0 ? `${dealsLeft} deal${dealsLeft > 1 ? 's' : ''}` : 'no deals'}
          </div>
        )}
        {board.width > 0 &&
          state.cols.map((col, c) =>
            col.length === 0 ? (
              <div key={c} className="absolute rounded-md border-2 border-dashed border-game-muted/30" style={{ left: PAD + c * (cardW + gap), top: topH, width: cardW, height: cardH }} />
            ) : null,
          )}

        {/* Landing rings + score where each finished run settles */}
        {fresh !== null &&
          board.width > 0 &&
          state.done.slice(fresh.from).map((_, k) => {
            const r = fresh.from + k;
            const slotW = cardW * 0.75;
            const left = PAD + r * (slotW + 3);
            const at = (r - fresh.from) * RUN_GAP_MS + 12 * STEP_MS + FLIGHT_MS * 0.75;
            return (
              <div key={`land${fresh.n}-${r}`} className="pointer-events-none absolute z-[1000]" style={{ left, top: PAD, width: slotW, height: cardH * 0.75 }}>
                <div className="absolute inset-0 rounded-md border-[3px] border-game-accent" style={{ animation: `spider-ring 0.8s ease-out ${at}ms both` }} />
                <div className="absolute inset-0 rounded-md bg-game-accent/30" style={{ animation: `spider-flash 0.6s ease-out ${at}ms both` }} />
                <span className="absolute left-1/2 top-full font-display text-xl text-game-accent [text-shadow:0_2px_0_rgb(var(--g-surface))]" style={{ animation: `float-up 1s ease-out ${at}ms both` }}>
                  +100
                </span>
              </div>
            );
          })}

        {placed.map((p) => {
          const isShaking = shake?.id === p.card.id;
          const hinted = hint?.includes(p.card.id);
          const flying = fresh !== null && p.zone === 'done' && p.run >= fresh.from;
          const delay = flying ? (p.run - fresh.from) * RUN_GAP_MS + p.index * STEP_MS : 0;
          return (
            <button
              key={p.card.id}
              type="button"
              aria-label={p.zone === 'stock' ? 'Deal a new row' : p.card.faceUp ? cardLabel(p.card) : 'Face-down card'}
              tabIndex={p.zone === 'tableau' && p.card.faceUp ? 0 : -1}
              onClick={() => onCardTap(p)}
              className={cx('absolute left-0 top-0 will-change-transform', !flying && 'transition-transform duration-200 ease-out')}
              style={{
                transform: `translate(${p.x}px, ${p.y}px) scale(${p.scale})`,
                zIndex: flying ? 900 + p.run * 13 + (12 - p.index) : p.z,
                ...(flying ? { transition: `transform ${FLIGHT_MS}ms cubic-bezier(0.25, 0.8, 0.25, 1) ${delay}ms` } : null),
              }}
            >
              <div
                key={isShaking ? `s${shake?.n}` : flying ? `f${fresh.n}` : 'n'}
                className={cx(isShaking && 'animate-shake', hinted && 'rounded-md animate-hint')}
                style={flying ? { animation: `spider-tuck ${FLIGHT_MS}ms ease-out ${delay}ms both`, ['--tilt' as string]: `${(p.index % 2 ? 1 : -1) * (6 + (p.index % 4) * 3)}deg` } : undefined}
              >
                <PlayingCard
                  card={p.card}
                  width={cardW}
                  face={FACE}
                  back={<UniversalCardBack art={artManifest.games['spider-solitaire'].cardBack} badge={p.card.id === topStockId} />}
                />
              </div>
            </button>
          );
        })}
      </div>
    </MiniGameShell>
  );
}
