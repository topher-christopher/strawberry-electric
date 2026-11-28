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
import { canMoveFrom, dealRow, smartMove, spiderEngine, usefulMoves } from './engine';

const PAD = 6;
const GAP = 3;
const FACE = { bg: '#fffdf6', ink: '#16251f', red: '#c8323f', font: '"DM Serif Display", Georgia, serif' };

function SpiderBack() {
  return (
    <div
      className="absolute inset-0"
      style={{
        background:
          'repeating-linear-gradient(45deg, rgb(242 193 78 / 0.28) 0 1.5px, transparent 1.5px 6px), repeating-linear-gradient(-45deg, rgb(242 193 78 / 0.28) 0 1.5px, transparent 1.5px 6px), linear-gradient(160deg, #237a58 0%, #0f3f2e 100%)',
        boxShadow: 'inset 0 0 0 2px #f4efe1, inset 0 0 0 3.5px #0f3f2e',
        borderRadius: 'inherit',
      }}
    />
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
  zone: 'tableau' | 'stock' | 'done';
}

export default function SpiderSolitaire() {
  const session = useGameSession(spiderEngine);
  const { state } = session;
  const [boardRef, board] = useElementSize<HTMLDivElement>();
  const [shake, setShake] = useState<{ id: number; n: number } | null>(null);
  const [hint, setHint] = useState<number[] | null>(null);

  useEffect(() => setHint(null), [state]);
  useEffect(() => {
    if (!hint) return;
    const t = window.setTimeout(() => setHint(null), 2600);
    return () => window.clearTimeout(t);
  }, [hint]);

  const cardW = Math.max(26, Math.min(64, Math.floor((board.width - PAD * 2 - GAP * 9) / 10)));
  const cardH = cardW * 1.4;
  const topH = Math.round(cardH * 0.75 + 10);

  const placed = useMemo<Placed[]>(() => {
    if (!board.width) return [];
    const out: Placed[] = [];
    const availH = board.height - topH - PAD;
    state.cols.forEach((col, c) => {
      const x = PAD + c * (cardW + GAP);
      let fd = cardH * 0.13;
      let fu = cardH * 0.3;
      const downs = col.slice(0, -1).filter((k) => !k.faceUp).length;
      const ups = Math.max(0, col.length - 1 - downs);
      const need = downs * fd + ups * fu + cardH;
      if (need > availH && col.length > 1) {
        const k = Math.max(0.2, (availH - cardH) / (downs * fd + ups * fu));
        fd = Math.max(3, fd * k);
        fu = Math.max(9, fu * k);
      }
      let y = topH;
      col.forEach((card, i) => {
        out.push({ card, x, y, z: 10 + i, scale: 1, col: c, index: i, zone: 'tableau' });
        y += card.faceUp ? fu : fd;
      });
    });
    const miniScale = 0.75;
    const miniW = cardW * miniScale;
    state.done.forEach((run, r) => {
      const x = PAD + r * (miniW + 3);
      run.forEach((card, i) => {
        out.push({ card: { ...card, faceUp: true }, x: x - (cardW - miniW) / 2, y: PAD - (cardH - cardH * miniScale) / 2, z: 300 + r * 13 + (12 - i), scale: miniScale, col: -1, index: i, zone: 'done' });
      });
    });
    const stockX = board.width - PAD - cardW;
    state.stock.forEach((card, i) => {
      const group = Math.floor(i / 10);
      out.push({ card, x: stockX - group * 5, y: PAD - (cardH - cardH * miniScale) / 2, z: 400 + i, scale: miniScale, col: -2, index: i, zone: 'stock' });
    });
    return out.sort((a, b) => a.card.id - b.card.id);
  }, [state, board.width, board.height, cardW, cardH, topH]);

  const deal = () => {
    const next = dealRow(state);
    if (!next) return;
    feedback('deal');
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
    session.apply(next);
  };

  const onHint = () => {
    const [best] = usefulMoves(state);
    if (best) {
      const ids = state.cols[best.from].slice(best.index).map((c) => c.id);
      const dest = state.cols[best.to];
      if (dest.length) ids.push(dest[dest.length - 1].id);
      setHint(ids);
      feedback('tap');
    } else if (state.stock.length) {
      setHint(state.stock.slice(-1).map((c) => c.id));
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
              <div key={c} className="absolute rounded-md border-2 border-dashed border-game-muted/30" style={{ left: PAD + c * (cardW + GAP), top: topH, width: cardW, height: cardH }} />
            ) : null,
          )}

        {placed.map((p) => {
          const isShaking = shake?.id === p.card.id;
          const hinted = hint?.includes(p.card.id);
          return (
            <button
              key={p.card.id}
              type="button"
              aria-label={p.zone === 'stock' ? 'Deal a new row' : p.card.faceUp ? cardLabel(p.card) : 'Face-down card'}
              tabIndex={p.zone === 'tableau' && p.card.faceUp ? 0 : -1}
              onClick={() => onCardTap(p)}
              className="absolute left-0 top-0 transition-transform duration-200 ease-out will-change-transform"
              style={{ transform: `translate(${p.x}px, ${p.y}px) scale(${p.scale})`, zIndex: p.z }}
            >
              <div key={isShaking ? `s${shake?.n}` : 'n'} className={cx(isShaking && 'animate-shake', hinted && 'rounded-md animate-hint')}>
                <PlayingCard
                  card={p.card}
                  width={cardW}
                  face={FACE}
                  back={<ArtSlot art={artManifest.games['spider-solitaire'].cardBack} fallback={<SpiderBack />} fill badge={p.card.id === topStockId} badgePosition="tl" />}
                />
              </div>
            </button>
          );
        })}
      </div>
    </MiniGameShell>
  );
}
