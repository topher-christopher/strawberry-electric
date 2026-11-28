import { useEffect, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Icon } from './Icon';
import { cx } from '@/utils/format';

interface SheetProps {
  open: boolean;
  onClose: () => void;
  title?: ReactNode;
  children: ReactNode;
  /** `room` = hub styling, `game` = current game theme tokens, `plain` = neutral dark. */
  tone?: 'room' | 'game' | 'plain';
  /** Full-height sheet (Stats & Records). */
  tall?: boolean;
  className?: string;
  footer?: ReactNode;
  /** Hide the close button (e.g. victory overlay controls its own exits). */
  hideClose?: boolean;
  labelledBy?: string;
}

const TONES = {
  room: 'bg-room-panel text-room-ink ring-1 ring-room-line/60',
  game: 'bg-game-surface text-game-ink ring-1 ring-game-line',
  plain: 'bg-zinc-900 text-zinc-100 ring-1 ring-white/10',
};

/** Bottom sheet — slides up from the thumb zone, closes on backdrop tap / Escape. */
export function Sheet({ open, onClose, title, children, tone = 'room', tall, className, footer, hideClose }: SheetProps) {
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    const prevFocus = document.activeElement as HTMLElement | null;
    panelRef.current?.focus({ preventScroll: true });
    return () => {
      window.removeEventListener('keydown', onKey);
      prevFocus?.focus?.({ preventScroll: true });
    };
  }, [open, onClose]);

  if (!open) return null;

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center" role="presentation">
      <button type="button" aria-label="Close" className="absolute inset-0 cursor-default bg-black/55 backdrop-blur-[2px] animate-fade-up" onClick={onClose} tabIndex={-1} />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        tabIndex={-1}
        className={cx(
          'relative flex w-full max-w-[520px] flex-col rounded-t-3xl shadow-2xl outline-none animate-sheet-up',
          'pb-[max(env(safe-area-inset-bottom),12px)]',
          tall ? 'h-[92dvh]' : 'max-h-[86dvh]',
          TONES[tone],
          className,
        )}
      >
        <div className="mx-auto mt-2 h-1.5 w-10 shrink-0 rounded-full bg-current opacity-20" />
        {(title || !hideClose) && (
          <div className="flex shrink-0 items-center gap-2 px-5 pb-2 pt-3">
            <div className="min-w-0 flex-1 text-lg font-bold leading-tight">{title}</div>
            {!hideClose && (
              <button type="button" onClick={onClose} className="grid h-10 w-10 place-items-center rounded-full bg-current/10 hover:bg-black/10" aria-label="Close">
                <Icon name="close" size={20} />
              </button>
            )}
          </div>
        )}
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-3">{children}</div>
        {footer && <div className="shrink-0 px-5 pt-2">{footer}</div>}
      </div>
    </div>,
    document.body,
  );
}
