import { create } from 'zustand';
import { useEffect } from 'react';
import { Icon, type IconName } from './Icon';

interface ToastItem {
  id: number;
  message: string;
  icon?: IconName;
  tone: 'info' | 'success' | 'warn';
}

interface ToastState {
  toasts: ToastItem[];
  push: (t: Omit<ToastItem, 'id'>) => void;
  dismiss: (id: number) => void;
}

let nextId = 1;

const useToastStore = create<ToastState>((set) => ({
  toasts: [],
  push: (t) => set((s) => ({ toasts: [...s.toasts.slice(-2), { ...t, id: nextId++ }] })),
  dismiss: (id) => set((s) => ({ toasts: s.toasts.filter((x) => x.id !== id) })),
}));

export function toast(message: string, opts: { icon?: IconName; tone?: ToastItem['tone'] } = {}) {
  useToastStore.getState().push({ message, icon: opts.icon, tone: opts.tone ?? 'info' });
}

function ToastRow({ item }: { item: ToastItem }) {
  const dismiss = useToastStore((s) => s.dismiss);
  useEffect(() => {
    const t = window.setTimeout(() => dismiss(item.id), 2600);
    return () => window.clearTimeout(t);
  }, [item.id, dismiss]);
  const tone = item.tone === 'success' ? 'bg-emerald-500 text-white' : item.tone === 'warn' ? 'bg-amber-400 text-black' : 'bg-zinc-900/95 text-white';
  return (
    <button
      type="button"
      onClick={() => dismiss(item.id)}
      className={`pointer-events-auto flex max-w-[92vw] items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold shadow-lift ring-1 ring-white/15 animate-pop-in ${tone}`}
    >
      {item.icon && <Icon name={item.icon} size={16} />}
      <span className="truncate">{item.message}</span>
    </button>
  );
}

export function Toaster() {
  const toasts = useToastStore((s) => s.toasts);
  return (
    <div className="pointer-events-none fixed inset-x-0 top-[max(env(safe-area-inset-top),8px)] z-[70] flex flex-col items-center gap-2 px-4 pt-2" aria-live="polite">
      {toasts.map((t) => (
        <ToastRow key={t.id} item={t} />
      ))}
    </div>
  );
}
