/**
 * Thumb-zone VHS shelf. Tapes lie flat in cubbies so all nine labels are
 * readable at once (no sideways text). Tap = load it into the VCR and preview
 * it on the TV; while a tape is in the VCR its cubby shows an empty sleeve —
 * tap the sleeve (or PLAY on the TV) to start.
 *
 * Each tape button carries `data-tape="<id>"` so the room can fly it to the VCR.
 */
import { GAMES } from '@/config/gamesRegistry';
import type { GameId } from '@/config/gameIds';
import { ArtSlot } from '@/components/ArtSlot';
import { SpineArt } from '@/components/fallbacks/ShelfArt';
import { Icon } from '@/components/ui/Icon';
import { cx } from '@/utils/format';

interface Props {
  /** Tape currently in the VCR. */
  selectedId: GameId | null;
  /** Tape flying into the VCR right now. */
  loadingId: GameId | null;
  savedIds: Set<GameId>;
  onSelect: (id: GameId) => void;
  /** Tablet landscape: two rows of five beside the VCR. */
  wide?: boolean;
}

export function VhsShelf({ selectedId, loadingId, savedIds, onSelect, wide }: Props) {
  return (
    <div className={cx('pb-2', wide ? 'pr-3' : 'px-3')} role="listbox" aria-label="VHS tape shelf">
      <div className={cx('grid gap-x-2 gap-y-1.5', wide ? 'grid-cols-5' : 'grid-cols-3', 'rounded-xl bg-black/35 p-2 shadow-[inset_0_6px_14px_rgba(0,0,0,0.6)]')}>
        {GAMES.map((g) => {
          const inVcr = g.id === selectedId || g.id === loadingId;
          const accent = g.theme.accent === '#111111' ? '#ffffff' : g.theme.accent;
          return (
            <button
              key={g.id}
              type="button"
              role="option"
              data-tape={g.id}
              aria-selected={g.id === selectedId}
              aria-label={`${g.title}${savedIds.has(g.id) ? ', in progress' : ''}${g.id === selectedId ? '. In the VCR — tap to play' : ''}`}
              onClick={() => onSelect(g.id)}
              className={cx('relative rounded-[4px] transition-transform duration-150', inVcr ? '' : 'shadow-[0_2px_3px_rgba(0,0,0,0.5)] active:scale-[0.97]')}
            >
              <div className={cx('transition-opacity', inVcr ? 'opacity-[0.16] duration-150' : 'opacity-100 delay-300 duration-500')}>
                <ArtSlot art={g.art.spine} fallback={<SpineArt id={g.id} />} className="rounded-[4px]" badgePosition="tl" />
              </div>
              {inVcr && (
                <span
                  className="absolute inset-0 flex items-center justify-center gap-1 rounded-[4px] border-2 border-dashed font-crt text-[13px] uppercase leading-none tracking-wider text-white animate-fade-up"
                  style={{ borderColor: accent, background: 'rgb(0 0 0 / 0.35)' }}
                >
                  {g.id === loadingId ? (
                    'loading…'
                  ) : (
                    <>
                      <Icon name="play" size={11} /> {savedIds.has(g.id) ? 'resume' : 'play'}
                    </>
                  )}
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
