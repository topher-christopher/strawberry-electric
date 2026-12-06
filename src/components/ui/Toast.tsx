import { create } from 'zustand';
import { useEffect, useRef, useState } from 'react';
import { Icon, type IconName } from './Icon';

interface ToastItem {
  id: number;
  message: string;
  icon?: IconName;
  tone: 'info' | 'success' | 'warn';
  /** Stays until she taps it, swipes it away or hits ✕ (used for unlocks). */
  sticky: boolean;
  /** What tapping the banner itself does (e.g. open that unlock in Decorate). Swipe / ✕ only dismiss. */
  onTap?: () => void;
  /** Short call to action shown on banners with `onTap`, e.g. "See it". */
  tapLabel?: string;
}

interface ToastState {
  toasts: ToastItem[];
  push: (t: Omit<ToastItem, 'id'>) => void;
  dismiss: (id: number) => void;
}

let nextId = 1;
/** Most toasts on screen at once; quick ones give way before sticky ones do. */
const MAX_TOASTS = 4;

const useToastStore = create<ToastState>((set) => ({
  toasts: [],
  push: (t) =>
    set((s) => {
      const all = [...s.toasts, { ...t, id: nextId++ }];
      while (all.length > MAX_TOASTS) {
        const quick = all.findIndex((x) => !x.sticky);
        all.splice(quick >= 0 ? quick : 0, 1);
      }
      return { toasts: all };
    }),
  dismiss: (id) => set((s) => ({ toasts: s.toasts.filter((x) => x.id !== id) })),
}));

export function toast(message: string, opts: { icon?: IconName; tone?: ToastItem['tone']; sticky?: boolean; onTap?: () => void; tapLabel?: string } = {}) {
  useToastStore.getState().push({ message, icon: opts.icon, tone: opts.tone ?? 'info', sticky: opts.sticky ?? false, onTap: opts.onTap, tapLabel: opts.tapLabel });
}

/** Put away every unlock banner (e.g. once she's jumped into Decorate from one). */
export function dismissStickyToasts(): void {
  useToastStore.setState((s) => ({ toasts: s.toasts.filter((t) => !t.sticky) }));
}

/** True while an unlock banner is waiting to be dismissed. */
export function useHasStickyToast(): boolean {
  return useToastStore((s) => s.toasts.some((t) => t.sticky));
}

const SWIPE_AWAY = 70;

function ToastRow({ item }: { item: ToastItem }) {
  const dismiss = useToastStore((s) => s.dismiss);
  const [dx, setDx] = useState(0);
  const drag = useRef<{ x: number; moved: boolean } | null>(null);

  useEffect(() => {
    if (item.sticky) return;
    const t = window.setTimeout(() => dismiss(item.id), 2600);
    return () => window.clearTimeout(t);
  }, [item.id, item.sticky, dismiss]);

  const tone = item.tone === 'success' ? 'bg-emerald-500 text-white' : item.tone === 'warn' ? 'bg-amber-400 text-black' : 'bg-zinc-900/95 text-white';

  if (!item.sticky) {
    return (
      <button type="button" onClick={() => dismiss(item.id)} className={`pointer-events-auto flex max-w-[92vw] items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold shadow-lift ring-1 ring-white/15 animate-pop-in ${tone}`}>
        {item.icon && <Icon name={item.icon} size={16} />}
        <span className="truncate">{item.message}</span>
      </button>
    );
  }

  // Unlock banner: stays put until dismissed. Tap it to jump to the item (or just dismiss), flick it sideways, or use the ✕.
  return (
    <div
      role="alert"
      className={`pointer-events-auto flex w-[min(92vw,420px)] touch-pan-y items-center gap-2 rounded-2xl py-2 pl-4 pr-1.5 text-sm font-bold shadow-lift ring-2 ring-white/40 animate-pop-in ${tone}`}
      style={{ transform: `translateX(${dx}px)`, opacity: 1 - Math.min(Math.abs(dx) / 220, 0.8), transition: drag.current ? 'none' : 'transform 0.2s, opacity 0.2s' }}
      onPointerDown={(e) => {
        drag.current = { x: e.clientX, moved: false };
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        if (!drag.current) return;
        const d = e.clientX - drag.current.x;
        if (Math.abs(d) > 6) drag.current.moved = true;
        setDx(d);
      }}
      onPointerUp={() => {
        const moved = drag.current?.moved ?? false;
        drag.current = null;
        if (Math.abs(dx) > SWIPE_AWAY) dismiss(item.id);
        else {
          setDx(0);
          if (!moved) {
            dismiss(item.id);
            item.onTap?.();
          }
        }
      }}
      onPointerCancel={() => {
        drag.current = null;
        setDx(0);
      }}
    >
      {item.icon && <Icon name={item.icon} size={18} />}
      <span className="min-w-0 flex-1 text-left leading-snug">{item.message}</span>
      {item.onTap && (
        <span className="flex shrink-0 items-center gap-0.5 rounded-full bg-white/25 px-2 py-1 text-[11px] font-black uppercase tracking-wide" aria-hidden="true">
          {item.tapLabel ?? 'See it'} <Icon name="back" size={12} strokeWidth={3} className="rotate-180" />
        </span>
      )}
      <button
        type="button"
        aria-label="Dismiss"
        onPointerDown={(e) => e.stopPropagation()}
        onClick={(e) => {
          e.stopPropagation();
          dismiss(item.id);
        }}
        className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-black/15 active:bg-black/30"
      >
        <Icon name="close" size={16} strokeWidth={3} />
      </button>
    </div>
  );
}

export function Toaster() {
  const toasts = useToastStore((s) => s.toasts);
  return (
    <>
      <div className="pointer-events-none fixed inset-x-0 top-[max(env(safe-area-inset-top),8px)] z-[70] flex flex-col items-center gap-2 px-4 pt-2" aria-live="polite">
        {toasts.filter((t) => !t.sticky).map((t) => (
          <ToastRow key={t.id} item={t} />
        ))}
      </div>
      {/* Unlock banners sit just under the room's top bar so the buttons stay reachable. */}
      <div className="pointer-events-none fixed inset-x-0 top-[calc(env(safe-area-inset-top)+64px)] z-[70] flex flex-col items-center gap-2 px-4">
        {toasts.filter((t) => t.sticky).map((t) => (
          <ToastRow key={t.id} item={t} />
        ))}
      </div>
    </>
  );
}
