import { useEffect, useMemo, useState } from 'react';
import { MiniGameShell } from '@/components/MiniGameShell';
import { ArtSlot } from '@/components/ArtSlot';
import { toast } from '@/components/ui/Toast';
import { artManifest } from '@/config/artManifest';
import { useGameSession } from '@/games/useGameSession';
import { PlayingCard } from '@/games/shared/PlayingCard';
import { cardLabel, type Card } from '@/games/shared/cards';
import { useElementSize } from '@/hooks/useElementSize';
import { feedback } from '@/utils/feedback';
import { cx } from '@/utils/format';
import { SLOTS, canPlay, cardsLeft, drawStock, isExposed, playCard, playableSlots, tripeaksEngine } from './engine';

const art = artManifest.games.tripeaks;
const FACE = { bg: '#fff8ec', ink: '#3a1f3d', red: '#e0475b', font: '"DM Serif Display", Georgia, serif' };

function SunsetBack() {
  return (
    <div className="absolute inset-0" style={{ borderRadius: 'inherit', background: 'linear-gradient(180deg, #ffcf8b 0%, #ff8f78 45%, #d9638f 70%, #6d4c8f 100%)', boxShadow: 'inset 0 0 0 2px #fff8ec' }}>
      <div className="absolute left-1/2 top-[34%] h-[30%] w-[52%] -translate-x-1/2 rounded-t-full bg-[#ffe9a8]" />
      <div className="absolute inset-x-[14%] top-[64%] h-px bg-white/70" />
      <div className="absolute inset-x-[22%] top-[72%] h-px bg-white/50" />
    </div>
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
    feedback('deal');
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
    const gained = next.score - state.score;
    setPop({ n: (pop?.n ?? 0) + 1, text: `+${gained}` });
    if (next.peaksCleared > state.peaksCleared) toast(next.peaksCleared === 3 ? 'All three peaks!' : 'Peak cleared! +500', { icon: 'sparkle', tone: 'success' });
    feedback(next.streak >= 5 && next.streak % 5 === 0 ? 'clear' : 'move');
    session.apply(next);
  };

  const onHint = () => {
    const [slot] = playableSlots(state);
    if (slot !== undefined) setHint(slot);
    else if (state.stock.length) setHint('stock');
    feedback('tap');
  };

  const streakVisible = state.streak >= 3;
  const multiplierScale = scaleFor(board.width, pileW);

  return (
    <MiniGameShell
      session={session}
      onHint={onHint}
      hudChip={{ label: 'Streak', value: `×${state.streak}`, highlight: state.streak >= 5 }}
      actions={[{ id: 'draw', label: 'Draw', icon: 'stack', onClick: draw, disabled: state.stock.length === 0 || Boolean(session.result), badge: state.stock.length }]}
    >
      <div ref={boardRef} className="relative h-full w-full overflow-hidden">
        {/* Palm silhouettes for the postcard */}
        <svg className="pointer-events-none absolute bottom-0 left-0 h-[36%] w-full opacity-25" viewBox="0 0 400 140" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
          <path d="M0 140V110c40-10 80-6 120 4s90 12 140 0 100-14 140-4v30z" fill="#3a1f3d" />
          <path d="M60 140c4-30 6-55 2-80M62 60c-14-8-30-6-40 4M62 60c14-10 30-10 42-2M62 60c-6-12-18-18-30-16M62 60c8-12 20-16 32-12" stroke="#3a1f3d" strokeWidth="4" fill="none" strokeLinecap="round" />
          <path d="M330 140c-3-26-4-46 0-70M330 70c-12-6-26-4-34 4M330 70c12-8 26-8 36-1M330 70c-5-10-15-15-26-13" stroke="#3a1f3d" strokeWidth="3.5" fill="none" strokeLinecap="round" />
        </svg>

        {board.width > 0 && (
          <>
            <div className="absolute rounded-lg border-2 border-dashed border-white/50" style={{ left: stockX, top: bottomY, width: pileW, height: pileH }} />
            <div className="absolute text-center font-crt text-sm text-white/90 drop-shadow" style={{ left: stockX, top: bottomY + pileH + 2, width: pileW }}>
              {state.stock.length} left
            </div>
            <div className="absolute text-center font-crt text-sm text-white/90 drop-shadow" style={{ left: wasteX, top: bottomY + pileH + 2, width: pileW }}>
              {cardsLeft(state)} to go
            </div>
          </>
        )}

        {placed.map((p) => {
          const isShaking = shake?.id === p.card.id;
          const hinted = (hint === 'stock' && p.zone === 'stock' && p.card.id === state.stock[state.stock.length - 1]?.id) || (typeof hint === 'number' && p.slot === hint);
          const isPile = p.zone !== 'tableau';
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
              <div key={isShaking ? `s${shake?.n}` : 'n'} className={cx(isShaking && 'animate-shake', hinted && 'animate-hint rounded-md', playable && 'drop-shadow-[0_0_6px_rgba(255,255,255,0.85)]')}>
                <PlayingCard
                  card={p.card}
                  width={cardW}
                  face={FACE}
                  dimmed={p.dim}
                  back={<ArtSlot art={art.cardBack} fallback={<SunsetBack />} fill badge={p.zone === 'stock' && p.card.id === state.stock[state.stock.length - 1]?.id} badgePosition="tl" />}
                />
              </div>
            </button>
          );
        })}

        {pop && board.width > 0 && (
          <span key={pop.n} className="pointer-events-none absolute z-[400] font-display text-xl text-white drop-shadow-[0_2px_0_rgba(58,31,61,0.6)] animate-float-up" style={{ left: wasteX + pileW / 2, top: bottomY - 6 }}>
            {pop.text}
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
