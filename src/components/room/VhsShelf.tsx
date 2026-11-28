/**
 * Thumb-zone VHS shelf. Tapes lie flat in cubbies so all nine labels are
 * readable at once (no sideways text). Tap = preview on the TV; tap the
 * selected tape again = play.
 */
import { GAMES } from '@/config/gamesRegistry';
import type { GameId } from '@/config/gameIds';
import { ArtSlot } from '@/components/ArtSlot';
import { SpineArt } from '@/components/fallbacks/ShelfArt';
import { useArcadeStore } from '@/store/useArcadeStore';
import { cx } from '@/utils/format';

interface Props {
  selectedId: GameId | null;
  savedIds: Set<GameId>;
  onSelect: (id: GameId) => void;
}

export function VhsShelf({ selectedId, savedIds, onSelect }: Props) {
  const stats = useArcadeStore((s) => s.stats);
  return (
    <div className="px-3 pb-2" role="listbox" aria-label="VHS tape shelf">
      <div className="grid grid-cols-3 gap-x-2 gap-y-1.5 rounded-xl bg-black/35 p-2 shadow-[inset_0_6px_14px_rgba(0,0,0,0.6)]">
        {GAMES.map((g) => {
          const selected = g.id === selectedId;
          const plays = stats[g.id].timesPlayed;
          return (
            <button
              key={g.id}
              type="button"
              role="option"
              aria-selected={selected}
              aria-label={`${g.title}${plays ? `, played ${plays} times` : ''}${savedIds.has(g.id) ? ', in progress' : ''}${selected ? '. Tap again to play' : ''}`}
              onClick={() => onSelect(g.id)}
              className={cx(
                'relative rounded-[4px] transition-all duration-150',
                selected ? '-translate-y-[3px] scale-[1.04] shadow-[0_6px_14px_-4px_rgba(0,0,0,0.8)]' : 'shadow-[0_2px_3px_rgba(0,0,0,0.5)] active:scale-[0.97]',
              )}
              style={selected ? { boxShadow: `0 0 0 2px ${g.theme.accent === '#111111' ? '#ffffff' : g.theme.accent}, 0 6px 14px -4px rgba(0,0,0,0.8)` } : undefined}
            >
              <ArtSlot art={g.art.spine} fallback={<SpineArt id={g.id} />} className="rounded-[4px]" badgePosition="tl" />
              {plays > 0 && (
                <span className="absolute -right-1 -top-1.5 rounded-full bg-room-panel px-1 font-crt text-[11px] leading-[14px] text-room-ink ring-1 ring-room-line">
                  ×{plays}
                </span>
              )}
              {savedIds.has(g.id) && <span className="absolute -left-0.5 -top-0.5 h-2 w-2 rounded-full bg-[#5dff8a] shadow-[0_0_6px_#5dff8a]" aria-hidden="true" />}
            </button>
          );
        })}
      </div>
    </div>
  );
}
