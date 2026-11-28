/**
 * The signature Strawberry Electric card back (Spider 03 + TriPeaks 06):
 * deep-plum field, berry-pink geometric lattice + frame, and a bold
 * strawberry-and-bolt emblem in the center. Pure CSS + one small SVG so a
 * 104-card Spider deal stays cheap to render.
 *
 * `<UniversalCardBack />` resolves custom art in this order:
 *   games/<game>/card-back.png → games/shared/card-back.png → this vector art.
 */
import type { ArtEntry } from '@/config/artManifest';
import { artManifest } from '@/config/artManifest';
import { ArtSlot } from '@/components/ArtSlot';
import { EmblemGroup } from './Emblem';

export function SECardBack() {
  return (
    <div
      className="absolute inset-0"
      style={{
        borderRadius: 'inherit',
        background:
          'repeating-linear-gradient(45deg, rgb(255 79 139 / 0.2) 0 1px, transparent 1px 7px), repeating-linear-gradient(-45deg, rgb(255 79 139 / 0.2) 0 1px, transparent 1px 7px), radial-gradient(circle at 50% 50%, #5c1a57 0%, #3b1238 72%)',
        boxShadow: 'inset 0 0 0 2px #fff1f6, inset 0 0 0 3.5px #ff4f8b',
      }}
    >
      <svg viewBox="0 0 50 70" preserveAspectRatio="xMidYMid meet" className="absolute inset-0 h-full w-full" aria-hidden="true">
        <rect x="6" y="6" width="38" height="58" rx="2.5" fill="none" stroke="#ff4f8b" strokeWidth="0.9" />
        {[
          [6, 6],
          [44, 6],
          [6, 64],
          [44, 64],
        ].map(([x, y], i) => (
          <path key={i} d={`M${x} ${y - 2.6}L${x + 2.6} ${y}L${x} ${y + 2.6}L${x - 2.6} ${y}Z`} fill="#ff4f8b" />
        ))}
        <path d="M25 13L29 17L25 21L21 17Z M25 49L29 53L25 57L21 53Z" fill="none" stroke="#ff8fb4" strokeWidth="0.8" />
        <circle cx="25" cy="35" r="12.5" fill="#3b1238" stroke="#ff4f8b" strokeWidth="1.5" />
        <circle cx="25" cy="35" r="10.4" fill="none" stroke="#ff8fb4" strokeWidth="0.5" strokeDasharray="1.2 1.2" />
        <EmblemGroup transform="translate(14.6 24.4) scale(0.2)" outline="#3b1238" />
      </svg>
    </div>
  );
}

export function UniversalCardBack({ art, badge }: { art: ArtEntry; badge?: boolean }) {
  return (
    <ArtSlot
      art={art}
      fill
      badge={badge}
      badgePosition="bl"
      fallback={<ArtSlot art={artManifest.shared.cardBack} fallback={<SECardBack />} fill badge={badge} badgePosition="tl" />}
    />
  );
}
