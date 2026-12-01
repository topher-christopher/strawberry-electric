import { cx } from '@/utils/format';

/** A thin milestone bar with an optional caption such as `3/10 games`. */
export function ProgressBar({ current, target, label, small, className }: { current: number; target: number; label?: string; small?: boolean; className?: string }) {
  const pct = Math.max(0, Math.min(100, (current / target) * 100));
  return (
    <span className={cx('block', className)}>
      <span className={cx('block overflow-hidden rounded-full bg-room-ink/15', small ? 'h-1' : 'h-1.5')} role="progressbar" aria-valuemin={0} aria-valuemax={target} aria-valuenow={Math.min(current, target)} aria-label={label}>
        <span className="block h-full rounded-full bg-room-accent" style={{ width: `${pct}%` }} />
      </span>
      {label && <span className={cx('mt-0.5 block font-bold tabular-nums leading-[1.15] text-room-muted', small ? 'text-[9px]' : 'text-[10px]')}>{label}</span>}
    </span>
  );
}
