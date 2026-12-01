/**
 * Time played is a secret: it reads "Don't worry about it" until tapped, shows
 * the real number for a few seconds, then covers itself again.
 */
import { useEffect, useState } from 'react';
import { formatDuration, cx } from '@/utils/format';
import { feedback } from '@/utils/feedback';

export const SECRET_TIME_LABEL = "Don't worry about it";
const PEEK_MS = 3500;

export function usePeek(): [boolean, () => void] {
  const [peek, setPeek] = useState(false);
  useEffect(() => {
    if (!peek) return;
    const t = window.setTimeout(() => setPeek(false), PEEK_MS);
    return () => window.clearTimeout(t);
  }, [peek]);
  return [
    peek,
    () => {
      feedback('tap');
      setPeek((v) => !v);
    },
  ];
}

/** A stat tile whose value stays hidden until tapped. */
export function SecretTimeTile({ label, seconds, size = 'sm', className }: { label: string; seconds: number; size?: 'sm' | 'lg'; className?: string }) {
  const [peek, toggle] = usePeek();
  const big = size === 'lg';
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={peek ? `${label}: ${formatDuration(seconds)}. Tap to hide` : `${label}: tap to reveal`}
      className={cx(big ? 'rounded-2xl px-1 py-2.5 ring-1 ring-room-line/60' : 'rounded-lg px-1 py-1.5', 'bg-room-ink/5 text-center active:scale-95', className)}
    >
      <span className={cx('block font-bold uppercase tracking-wider text-room-muted', big ? 'text-[10px]' : 'text-[9px]')}>{label}</span>
      <span className={cx('block tabular-nums', peek ? (big ? 'text-lg font-extrabold leading-tight' : 'text-xs font-bold') : big ? 'text-[10px] font-extrabold leading-[1.15] text-room-accent' : 'text-[10px] font-bold leading-[1.15] text-room-accent')}>
        {peek ? formatDuration(seconds) : SECRET_TIME_LABEL}
      </span>
    </button>
  );
}
