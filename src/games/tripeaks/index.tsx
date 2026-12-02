import { useEffect, useMemo, useState } from 'react';
import { MiniGameShell } from '@/components/MiniGameShell';
import { ArtSlot } from '@/components/ArtSlot';
import { UniversalCardBack } from '@/components/fallbacks/CardBackArt';
import { toast } from '@/components/ui/Toast';
import { artManifest } from '@/config/artManifest';
import { useGameSession } from '@/games/useGameSession';
import { PlayingCard } from '@/games/shared/PlayingCard';
import { cardLabel, RANK_LABEL, SUIT_GLYPH, type Card } from '@/games/shared/cards';
import { useElementSize } from '@/hooks/useElementSize';
import { feedback } from '@/utils/feedback';
import { cx } from '@/utils/format';
import { SLOTS, bestPlay, canPlay, cardsLeft, drawStock, isExposed, playCard, tripeaksEngine } from './engine';

const art = artManifest.games.tripeaks;
const short = (c: Pick<Card, 'rank' | 'suit'>) => `${RANK_LABEL[c.rank]}${SUIT_GLYPH[c.suit]}`;
const FACE = { bg: '#fffdf8', ink: '#2f2622', red: '#c8402f', font: '"DM Serif Display", Georgia, serif' };

/** Fine-line geometric mandala; the parent turns it once every 120s. */
function Mandala({ size }: { size: number }) {
  return (
    <svg viewBox="-100 -100 200 200" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="0.55" aria-hidden="true">
      {[18, 32, 50, 68, 86, 96].map((r) => (
        <circle key={r} r={r} />
      ))}
      {Array.from({ length: 12 }, (_, i) => (
        <ellipse key={`p${i}`} cx="0" cy="-41" rx="9" ry="23" transform={`rotate(${i * 30})`} />
      ))}
      {Array.from({ length: 12 }, (_, i) => (
        <ellipse key={`q${i}`} cx="0" cy="-41" rx="4" ry="14" transform={`rotate(${i * 30 + 15})`} />
      ))}
      {Array.from({ length: 24 }, (_, i) => (
        <ellipse key={`s${i}`} cx="0" cy="-77" rx="3.6" ry="9" transform={`rotate(${i * 15})`} />
      ))}
      <rect x="-48" y="-48" width="96" height="96" transform="rotate(22.5)" />
      <rect x="-48" y="-48" width="96" height="96" transform="rotate(67.5)" />
      {Array.from({ length: 16 }, (_, i) => (
        <line key={`l${i}`} x1="0" y1="-18" x2="0" y2="-32" transform={`rotate(${i * 22.5})`} />
      ))}
      {Array.from({ length: 36 }, (_, i) => (
        <circle key={`d${i}`} cx="0" cy="-91" r="1.1" transform={`rotate(${i * 10})`} />
      ))}
      <circle r="6" />
      {Array.from({ length: 8 }, (_, i) => (
        <path key={`k${i}`} d="M0 -6L3 -12L0 -18L-3 -12Z" transform={`rotate(${i * 45})`} />
      ))}
    </svg>
  );
}

function StreakFallback({ streak }: { streak: number }) {
  return (
    <div className="grid h-full w-full place-items-center rounded-full bg-gradient-to-b from-[#ffd166] to-[#ff5e7e] text-white shadow-lift ring-2 ring-white">
      <div className="text-center leading-none">
        <div className="font-display text-lg">×{streak}</div>
        <div className="text-[8px] font-bold uppercase tracking-wider">streak</div>
      </div>
    </div>
  );
}

interface Placed {
  card: Card;
  x: number;
  y: number;
  z: number;
  zone: 'tableau' | 'stock' | 'waste';
  slot: number;
  dim: boolean;
}

export default function TriPeaks() {
  const session = useGameSession(tripeaksEngine);
  const { state } = session;
  const [boardRef, board] = useElementSize<HTMLDivElement>();
  const [shake, setShake] = useState<{ id: number; n: number } | null>(null);
  const [hint, setHint] = useState<number | 'stock' | null>(null);
  const [pop, setPop] = useState<{ n: number; text: string } | null>(null);
  /** The card just dealt from the deck (rings the waste pile until the next play). */
  const [dealt, setDealt] = useState<{ n: number; id: number; text: string } | null>(null);

  useEffect(() => setHint(null), [state]);

  const cardW = Math.max(28, Math.min(70, Math.floor((board.width - 12) / 10)));
  const cardH = cardW * 1.4;
  const rowStep = cardH * 0.52;
  const tableauW = cardW * 10;
  const originX = (board.width - tableauW) / 2;
  const tableauH = rowStep * 3 + cardH;
  const pileW = Math.min(cardW * 1.5, 92);
  const pileH = pileW * 1.4;
  const bottomY = Math.max(tableauH + 30, board.height - pileH - 18);
  const wasteX = board.width / 2 - pileW / 2;
  const stockX = wasteX - pileW - 26;
  const tableauTop = Math.max(10, (bottomY - tableauH) / 2 - 12);
  const mandalaSize = Math.min(board.width * 1.05, board.height * 0.95, 640);

  const placed = useMemo<Placed[]>(() => {
    if (!board.width) return [];
    const out: Placed[] = [];
    state.tableau.forEach((card, slot) => {
      if (!card) return;
      const { pos } = SLOTS[slot];
      out.push({ card, x: originX + pos.x * cardW, y: tableauTop + pos.row * rowStep, z: 10 + pos.row * 10 + slot, zone: 'tableau', slot, dim: card.faceUp && !isExposed(state.tableau, slot) });
    });
    state.stock.forEach((card, i) => out.push({ card, x: stockX - Math.min(i, 8) * 0.6, y: bottomY - Math.min(i, 8) * 0.6, z: 100 + i, zone: 'stock', slot: -1, dim: false }));
    state.waste.forEach((card, i) => out.push({ card, x: wasteX, y: bottomY, z: 200 + i, zone: 'waste', slot: -1, dim: false }));
    return out.sort((a, b) => a.card.id - b.card.id);
  }, [state, board.width, cardW, rowStep, originX, stockX, wasteX, bottomY, tableauTop]);

  const draw = () => {
    const next = drawStock(state);
    if (!next) return;
    const card = state.stock[state.stock.length - 1];
    feedback('deal');
    setDealt({ n: (dealt?.n ?? 0) + 1, id: card.id, text: state.streak >= 2 ? `Dealt ${short(card)} · streak lost` : `Dealt ${short(card)}` });
    session.apply(next);
  };

  const onTap = (p: Placed) => {
    if (session.result) return;
    if (p.zone === 'stock') return draw();
    if (p.zone !== 'tableau') return;
    const next = playCard(state, p.slot);
    if (!next) {
      feedback('invalid');
      setShake({ id: p.card.id, n: (shake?.n ?? 0) + 1 });
      return;
    }
    setDealt(null);
    const gained = next.score - state.score;
    setPop({ n: (pop?.n ?? 0) + 1, text: `+${gained}` });
    if (next.peaksCleared > state.peaksCleared) toast(next.peaksCleared === 3 ? 'All three peaks!' : 'Peak cleared! +500', { icon: 'sparkle', tone: 'success' });
    feedback(next.streak >= 5 && next.streak % 5 === 0 ? 'clear' : 'move');
    session.apply(next);
  };

  const onHint = () => {
    const slot = bestPlay(state);
    const top = state.waste[state.waste.length - 1];
    if (slot !== null) {
      setHint(slot);
      toast(`Hint: play the ${short(state.tableau[slot]!)} on the ${short(top)}`, { icon: 'sparkle' });
    } else if (state.stock.length) {
      setHint('stock');
      toast('Hint: nothing plays — draw from the deck', { icon: 'sparkle' });
    } else return;
    session.noteHint();
    feedback('tap');
  };

  const streakVisible = state.streak >= 3;
  const multiplierScale = scaleFor(board.width, pileW);

  return (
    <MiniGameShell session={session} onHint={onHint} hudChip={{ label: 'Streak', value: `×${state.streak}`, highlight: state.streak >= 5 }}>
      <div ref={boardRef} className="relative h-full w-full overflow-hidden">
        {/* Calm stone backdrop: a fine-line mandala turning once every two minutes */}
        {board.width > 0 && (
          <div
            className="pointer-events-none absolute text-game-ink opacity-[0.11]"
            style={{ left: board.width / 2 - mandalaSize / 2, top: tableauTop + tableauH / 2 - mandalaSize / 2, width: mandalaSize, height: mandalaSize }}
          >
            <div className="mandala-spin h-full w-full">
              <Mandala size={mandalaSize} />
            </div>
          </div>
        )}

        {board.width > 0 && (
          <>
            <div className="absolute grid place-items-center rounded-lg border-2 border-dashed border-game-muted/50 font-crt text-sm text-game-muted" style={{ left: stockX, top: bottomY, width: pileW, height: pileH }}>
              {state.stock.length === 0 && 'empty'}
            </div>
            <div className="absolute text-center font-crt text-sm text-game-muted" style={{ left: wasteX, top: bottomY + pileH + 3, width: pileW }}>
              {cardsLeft(state)} to go
            </div>
            {state.stock.length > 0 && (
              <button
                type="button"
                onClick={draw}
                className="absolute z-[150] whitespace-nowrap rounded-full bg-game-ink px-2 py-0.5 font-crt text-[15px] leading-tight text-game-surface shadow-[0_2px_6px_rgba(0,0,0,0.35)] ring-2 ring-game-surface"
                style={{ left: stockX + pileW - 18, top: bottomY - 11 }}
                aria-label={`${state.stock.length} cards left in the deck. Tap to draw`}
              >
                {state.stock.length} left
              </button>
            )}
          </>
        )}

        {placed.map((p) => {
          const isShaking = shake?.id === p.card.id;
          const hinted = (hint === 'stock' && p.zone === 'stock' && p.card.id === state.stock[state.stock.length - 1]?.id) || (typeof hint === 'number' && p.slot === hint);
          const isPile = p.zone !== 'tableau';
          const isTopWaste = p.zone === 'waste' && p.card.id === state.waste[state.waste.length - 1]?.id;
          const wasteRing = isTopWaste && typeof hint === 'number';
          const justDealt = isTopWaste && dealt?.id === p.card.id;
          const playable = p.zone === 'tableau' && canPlay(state, p.slot);
          return (
            <button
              key={p.card.id}
              type="button"
              tabIndex={p.zone === 'tableau' && p.card.faceUp ? 0 : p.zone === 'stock' ? 0 : -1}
              aria-label={p.zone === 'stock' ? 'Draw a card' : p.card.faceUp ? cardLabel(p.card) : 'Face-down card'}
              onClick={() => onTap(p)}
              className="absolute left-0 top-0 transition-transform duration-[260ms] ease-out will-change-transform"
              style={{ transform: `translate(${p.x}px, ${p.y}px) scale(${isPile ? pileW / cardW : 1})`, transformOrigin: '0 0', zIndex: p.z }}
            >
              <div key={isShaking ? `s${shake?.n}` : 'n'} className={cx(isShaking && 'animate-shake', hinted && 'rounded-md ring-[5px] ring-game-accent animate-pulse-soft', wasteRing && 'rounded-md ring-2 ring-game-accent/70', justDealt && 'rounded-md animate-hint', playable && 'drop-shadow-[0_0_6px_rgba(255,255,255,0.85)]')}>
                <PlayingCard
                  card={p.card}
                  width={cardW}
                  face={FACE}
                  dimmed={p.dim}
                  back={<UniversalCardBack art={art.cardBack} badge={p.zone === 'stock' && p.card.id === state.stock[state.stock.length - 1]?.id} />}
                />
              </div>
            </button>
          );
        })}

        {pop && board.width > 0 && (
          <span key={pop.n} className="pointer-events-none absolute z-[400] font-display text-xl text-game-accent [text-shadow:0_2px_0_rgb(var(--g-surface))] animate-float-up" style={{ left: wasteX + pileW / 2, top: bottomY - 6 }}>
            {pop.text}
          </span>
        )}

        {dealt && board.width > 0 && (
          <span key={dealt.n} className="pointer-events-none absolute z-[400] whitespace-nowrap rounded-full bg-game-ink px-2.5 py-0.5 font-crt text-[15px] leading-tight text-game-surface shadow-[0_2px_6px_rgba(0,0,0,0.35)] animate-float-up" style={{ left: wasteX + pileW / 2, top: bottomY - 30 }}>
            {dealt.text}
          </span>
        )}

        {streakVisible && board.width > 0 && (
          <div key={state.streak} className="absolute z-[300] animate-pop-in" style={{ left: wasteX + pileW + 18, top: bottomY + pileH * 0.18, width: 62 * multiplierScale, height: 62 * multiplierScale }}>
            <ArtSlot art={art.streakBadge} fallback={<StreakFallback streak={state.streak} />} fit="contain" className="h-full w-full" />
            <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 rounded-full bg-[#3a1f3d] px-1.5 font-display text-xs text-white">×{state.streak}</span>
          </div>
        )}
      </div>
    </MiniGameShell>
  );
}

function scaleFor(width: number, pileW: number): number {
  return Math.max(0.8, Math.min(1.3, pileW / 60, width / 380));
}
