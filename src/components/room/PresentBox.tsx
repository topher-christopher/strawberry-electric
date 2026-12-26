/**
 * A wrapped present at the bottom of a letter (`Letter.present`). Tap to unwrap:
 * the vase and a first Christmas Rose are hers from then on, whatever happens to
 * the letter. The letter counts as new mail until this has been opened.
 */
import { useEffect, useRef, useState } from 'react';
import type { PresentId } from '@/config/letters';
import { FlowerArt, VaseArt } from '@/components/fallbacks/PlantsArt';
import { Confetti } from '@/components/ui/Confetti';
import { arcade, useArcadeStore } from '@/store/useArcadeStore';
import { feedback } from '@/utils/feedback';

interface Props {
  id: PresentId;
  /** The vase is already on the TV or the plant shelf. */
  vaseOut: boolean;
  onPlaceVase: () => void;
}

export function PresentBox({ id, vaseOut, onPlaceVase }: Props) {
  const opened = useArcadeStore((s) => s.presents.includes(id));
  const [party, setParty] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    ref.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [opened]);

  return (
    <div ref={ref} className="px-5 pb-4 pt-1 text-center">
      {party && <Confetti />}
      {!opened ? (
        <button
          type="button"
          onClick={() => {
            feedback('win');
            setParty(true);
            arcade().openPresent(id);
          }}
          className="heart-pop mx-auto flex flex-col items-center active:scale-95"
          aria-label="Open your present"
        >
          <span className="present-wiggle block h-[124px] w-[124px]">
            <GiftArt />
          </span>
          <span className="mt-1 rounded-full bg-[#d81e5b] px-5 py-2 font-hand text-[23px] font-bold leading-none text-white shadow-md">Tap to open!</span>
        </button>
      ) : (
        <div className="heart-pop rounded-xl bg-white/75 px-3 pb-3 pt-2 ring-1 ring-[#c8b79a]/70">
          <div className="relative mx-auto h-[128px] w-[128px]" aria-hidden="true">
            <div className="absolute inset-0">
              <FlowerArt id="christmas-rose" age={0.12} />
            </div>
            <div className="absolute inset-0">
              <VaseArt />
            </div>
          </div>
          <p className="font-hand text-[25px] font-bold leading-tight text-[#d81e5b]">A vase and a Christmas Rose!</p>
          <ul className="mx-auto mt-1.5 max-w-[290px] space-y-1 text-left font-hand text-[20px] font-medium leading-[1.1] text-[#2b3a67]">
            <li>💧 See the drop bouncing? Tap the vase to water it. Every drink makes the flower last longer.</li>
            <li>💐 When it wilts, play games to grow the next one. Find them in Decorate → Flowers.</li>
          </ul>
          {!vaseOut && (
            <button
              type="button"
              onClick={() => {
                feedback('select');
                onPlaceVase();
              }}
              className="mt-3 h-12 w-full rounded-full bg-[#d81e5b] font-hand text-[23px] font-bold text-white shadow-md active:scale-95"
            >
              Put it on my TV
            </button>
          )}
        </div>
      )}
    </div>
  );
}

function GiftArt() {
  return (
    <svg viewBox="0 0 100 100" width="100%" height="100%" aria-hidden="true">
      <ellipse cx="50" cy="94" rx="36" ry="4" fill="#000" opacity="0.18" />
      <rect x="18" y="46" width="64" height="47" rx="3" fill="#2f8f5b" />
      <rect x="18" y="46" width="64" height="8" fill="#000" opacity="0.14" />
      <rect x="13" y="34" width="74" height="16" rx="3" fill="#38a86c" />
      <rect x="43" y="34" width="14" height="59" fill="#ff4f7d" />
      <rect x="43" y="50" width="14" height="4" fill="#000" opacity="0.14" />
      <g fill="#ff4f7d" stroke="#c9285a" strokeWidth="1.5" strokeLinejoin="round">
        <path d="M50 33C38 34 24 28 27 18C30 9 45 16 50 33Z" />
        <path d="M50 33C62 34 76 28 73 18C70 9 55 16 50 33Z" />
        <rect x="44" y="25" width="12" height="11" rx="4" />
      </g>
      <g fill="#fff" opacity="0.75">
        <circle cx="29" cy="64" r="2.2" />
        <circle cx="35" cy="80" r="2.2" />
        <circle cx="68" cy="62" r="2.2" />
        <circle cx="74" cy="80" r="2.2" />
        <circle cx="25" cy="41" r="1.8" />
        <circle cx="72" cy="42" r="1.8" />
      </g>
    </svg>
  );
}
