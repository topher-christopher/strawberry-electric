import { memo, type CSSProperties, type ReactNode } from 'react';
import { RANK_LABEL, SUIT_GLYPH, isRed, type Card } from './cards';
import { cx } from '@/utils/format';

interface PlayingCardProps {
  card: Pick<Card, 'rank' | 'suit' | 'faceUp'>;
  width: number;
  back: ReactNode;
  className?: string;
  style?: CSSProperties;
  /** Face styling. */
  face?: { bg: string; ink: string; red: string; font?: string };
  dimmed?: boolean;
}

const DEFAULT_FACE = { bg: '#fffdf8', ink: '#1d1d22', red: '#d1344b', font: '"DM Serif Display", Georgia, serif' };

/** Index-first card face designed to stay legible at 32px wide when fanned. */
export const PlayingCard = memo(function PlayingCard({ card, width, back, className, style, face = DEFAULT_FACE, dimmed }: PlayingCardProps) {
  const h = width * 1.4;
  const radius = Math.max(3, width * 0.1);
  if (!card.faceUp) {
    return (
      <div className={cx('relative overflow-hidden shadow-[0_1px_2px_rgba(0,0,0,0.4)]', className)} style={{ width, height: h, borderRadius: radius, ...style }}>
        {back}
      </div>
    );
  }
  const color = isRed(card.suit) ? face.red : face.ink;
  const rankSize = width * (card.rank === 10 ? 0.38 : 0.44);
  return (
    <div
      className={cx('relative overflow-hidden shadow-[0_1px_2px_rgba(0,0,0,0.35)] ring-1 ring-black/15', dimmed && 'brightness-[0.82]', className)}
      style={{ width, height: h, borderRadius: radius, background: face.bg, color, fontFamily: face.font, ...style }}
    >
      <span className="absolute font-bold leading-none tracking-tighter" style={{ left: width * 0.08, top: width * 0.07, fontSize: rankSize }}>
        {RANK_LABEL[card.rank]}
      </span>
      <span className="absolute leading-none" style={{ right: width * 0.07, top: width * 0.08, fontSize: width * 0.3 }}>
        {SUIT_GLYPH[card.suit]}
      </span>
      <span className="absolute left-1/2 -translate-x-1/2 leading-none" style={{ bottom: width * 0.1, fontSize: width * 0.62 }}>
        {SUIT_GLYPH[card.suit]}
      </span>
    </div>
  );
});
