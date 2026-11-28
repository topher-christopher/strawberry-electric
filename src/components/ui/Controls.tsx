import type { ReactNode } from 'react';
import { cx } from '@/utils/format';

export function Toggle({ checked, onChange, label, description }: { checked: boolean; onChange: (v: boolean) => void; label: ReactNode; description?: ReactNode }) {
  return (
    <label className="flex min-h-[52px] cursor-pointer items-center gap-3 py-2">
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-semibold leading-tight">{label}</span>
        {description && <span className="mt-0.5 block text-xs leading-snug opacity-65">{description}</span>}
      </span>
      <input type="checkbox" className="peer sr-only" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span
        aria-hidden="true"
        className={cx(
          'relative h-7 w-12 shrink-0 rounded-full transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-current',
          checked ? 'bg-emerald-500' : 'bg-current/25 bg-zinc-500/40',
        )}
      >
        <span className={cx('absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-transform', checked ? 'translate-x-[22px]' : 'translate-x-0.5')} />
      </span>
    </label>
  );
}

export function Segmented<T extends string>({
  value,
  options,
  onChange,
  className,
  size = 'md',
}: {
  value: T;
  options: { value: T; label: ReactNode }[];
  onChange: (v: T) => void;
  className?: string;
  size?: 'sm' | 'md';
}) {
  return (
    <div role="radiogroup" className={cx('flex rounded-xl bg-black/10 p-1', className)}>
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(o.value)}
            className={cx(
              'flex-1 rounded-lg font-semibold transition-all',
              size === 'sm' ? 'min-h-[34px] px-2 text-xs' : 'min-h-[42px] px-3 text-sm',
              active ? 'bg-white text-zinc-900 shadow' : 'opacity-70 hover:opacity-100',
            )}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
