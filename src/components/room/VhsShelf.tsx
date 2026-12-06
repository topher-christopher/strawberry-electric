/**
 * Thumb-zone VHS shelf. Tapes lie flat in cubbies so every label is readable
 * at once (no sideways text). Tap = load it into the VCR and preview it on the
 * TV; while a tape is in the VCR its cubby shows an empty sleeve — tap the
 * sleeve (or PLAY on the TV) to start.
 *
 * Swipe sideways for the second shelf: the front shelf holds the nine
 * most-played tapes (`shelfPages()`), the rest live one swipe over. Tapes no one
 * has played yet wear a NEW sticker.
 *
 * Each tape button carries `data-tape="<id>"` so the room can fly it to the VCR.
 */
import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { getGame } from '@/config/gamesRegistry';
import type { GameId } from '@/config/gameIds';
import { SHELF_SIZE } from '@/config/shelf';
import { ArtSlot } from '@/components/ArtSlot';
import { SpineArt } from '@/components/fallbacks/ShelfArt';
import { Icon } from '@/components/ui/Icon';
import { feedback } from '@/utils/feedback';
import { cx } from '@/utils/format';

interface Props {
  /** Shelf pages (front first), from `shelfPages()`. */
  pages: GameId[][];
  /** Tape currently in the VCR. */
  selectedId: GameId | null;
  /** Tape flying into the VCR right now. */
  loadingId: GameId | null;
  savedIds: Set<GameId>;
  /** Tapes that have never been played (NEW sticker). */
  freshIds: Set<GameId>;
  onSelect: (id: GameId) => void;
  /** Tablet landscape: two rows of five beside the VCR. */
  wide?: boolean;
}

export interface VhsShelfHandle {
  /** Jump (without animation) to the shelf holding a tape, so it can fly from there. */
  reveal: (id: GameId) => void;
}

export const VhsShelf = forwardRef<VhsShelfHandle, Props>(function VhsShelf({ pages, selectedId, loadingId, savedIds, freshIds, onSelect, wide }, ref) {
  const scroller = useRef<HTMLDivElement>(null);
  const pageOf = (id: GameId | null) => Math.max(0, id ? pages.findIndex((p) => p.includes(id)) : 0);
  const [page, setPage] = useState(() => pageOf(selectedId));

  const goTo = (i: number, smooth = true) => {
    const el = scroller.current;
    if (!el) return;
    el.scrollTo({ left: i * el.clientWidth, behavior: smooth ? 'smooth' : 'auto' });
    setPage(i);
  };

  useImperativeHandle(ref, () => ({
    reveal: (id) => {
      const i = pageOf(id);
      if (i !== page) goTo(i, false);
    },
  }));

  // Open on the shelf with the loaded tape (e.g. coming back from a second-shelf game).
  useEffect(() => {
    goTo(page, false);
    // Only on mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onScroll = () => {
    const el = scroller.current;
    if (!el || el.clientWidth === 0) return;
    const i = Math.round(el.scrollLeft / el.clientWidth);
    if (i !== page) setPage(i);
  };

  const cols = wide ? 5 : 3;
  const slots = Math.ceil(SHELF_SIZE / cols) * cols;
  const freshElsewhere = pages.some((p, i) => i !== page && p.some((id) => freshIds.has(id)));

  return (
    <div className={cx('pb-2', wide ? 'pr-3' : 'px-3')}>
      <div className="relative rounded-xl bg-black/35 shadow-[inset_0_6px_14px_rgba(0,0,0,0.6)]">
        <div
          ref={scroller}
          onScroll={onScroll}
          className="flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain scrollbar-none"
          role="listbox"
          aria-label={`VHS tape shelf ${page + 1} of ${pages.length}`}
        >
          {pages.map((ids, p) => (
            <div key={p} className={cx('grid w-full shrink-0 snap-start gap-x-2 gap-y-1.5 p-2', pages.length > 1 && 'pb-3', wide ? 'grid-cols-5' : 'grid-cols-3')} aria-hidden={p !== page}>
              {Array.from({ length: slots }, (_, i) => {
                const id = ids[i];
                if (!id) return i < SHELF_SIZE || ids.length > 0 ? <EmptyCubby key={`e${i}`} /> : null;
                return <Tape key={id} id={id} selectedId={selectedId} loadingId={loadingId} saved={savedIds.has(id)} fresh={freshIds.has(id)} onSelect={onSelect} hidden={p !== page} />;
              })}
            </div>
          ))}
        </div>
        {pages.length > 1 && (
          <>
            <div className="pointer-events-none absolute inset-x-0 bottom-[3px] flex justify-center gap-1.5" aria-hidden="true">
              {pages.map((_, i) => (
                <span key={i} className={cx('h-[5px] rounded-full transition-all', i === page ? 'w-4 bg-white/80' : 'w-[5px] bg-white/30')} />
              ))}
            </div>
            <button
              type="button"
              onClick={() => {
                feedback('tap');
                goTo((page + 1) % pages.length);
              }}
              className="absolute -right-1.5 top-1/2 grid h-12 w-5 -translate-y-1/2 place-items-center rounded-l-md bg-black/55 text-white/80 ring-1 ring-white/15 active:bg-black/70"
              aria-label={page + 1 < pages.length ? 'Next shelf' : 'Back to the front shelf'}
            >
              <Icon name="back" size={14} strokeWidth={2.6} className={page + 1 < pages.length ? 'rotate-180' : ''} />
              {freshElsewhere && <span className="absolute -left-1 -top-1 h-2.5 w-2.5 rounded-full bg-[#ffd23f] shadow-[0_0_6px_#ffd23f]" />}
            </button>
          </>
        )}
      </div>
    </div>
  );
});

function Tape({ id, selectedId, loadingId, saved, fresh, hidden, onSelect }: { id: GameId; selectedId: GameId | null; loadingId: GameId | null; saved: boolean; fresh: boolean; hidden: boolean; onSelect: (id: GameId) => void }) {
  const g = getGame(id);
  const inVcr = id === selectedId || id === loadingId;
  const accent = g.theme.accent === '#111111' ? '#ffffff' : g.theme.accent;
  return (
    <button
      type="button"
      role="option"
      data-tape={id}
      tabIndex={hidden ? -1 : 0}
      aria-selected={id === selectedId}
      aria-label={`${g.title}${saved ? ', in progress' : ''}${fresh ? ', new' : ''}${id === selectedId ? '. In the VCR — tap to play' : ''}`}
      onClick={() => onSelect(id)}
      className={cx('relative rounded-[4px] transition-transform duration-150', inVcr ? '' : 'shadow-[0_2px_3px_rgba(0,0,0,0.5)] active:scale-[0.97]')}
    >
      <div className={cx('transition-opacity', inVcr ? 'opacity-[0.16] duration-150' : 'opacity-100 delay-300 duration-500')}>
        <ArtSlot art={g.art.spine} fallback={<SpineArt id={id} />} className="rounded-[4px]" badgePosition="tl" />
      </div>
      {inVcr && (
        <span
          className="absolute inset-0 flex items-center justify-center gap-1 rounded-[4px] border-2 border-dashed font-crt text-[13px] uppercase leading-none tracking-wider text-white animate-fade-up"
          style={{ borderColor: accent, background: 'rgb(0 0 0 / 0.35)' }}
        >
          {id === loadingId ? (
            'loading…'
          ) : (
            <>
              <Icon name="play" size={11} /> {saved ? 'resume' : 'play'}
            </>
          )}
        </span>
      )}
      {saved && <span className="absolute -left-0.5 -top-0.5 h-2 w-2 rounded-full bg-[#5dff8a] shadow-[0_0_6px_#5dff8a]" aria-hidden="true" />}
      {fresh && !inVcr && (
        <span className="absolute -right-1 -top-1.5 rotate-6 rounded-[3px] bg-[#ffd23f] px-1 font-display text-[8px] leading-[13px] text-[#3b2a00] shadow-[0_1px_2px_rgba(0,0,0,0.5)]" aria-hidden="true">
          NEW
        </span>
      )}
    </button>
  );
}

/** An empty cubby on a half-full shelf. */
function EmptyCubby() {
  return (
    <div className="relative rounded-[4px] border border-dashed border-white/10 bg-black/20" style={{ aspectRatio: '4 / 1' }} aria-hidden="true">
      <span className="absolute inset-0 grid place-items-center font-crt text-[10px] uppercase tracking-[0.2em] text-white/15">be kind · rewind</span>
    </div>
  );
}
