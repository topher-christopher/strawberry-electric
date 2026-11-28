import type { RunRecord } from '@/store/useArcadeStore';
import { cx } from '@/utils/format';

/**
 * Last-5-runs improvement bars (oldest → newest, left → right).
 * New high scores get a star cap; uncleared runs are drawn hollow.
 */
export function RunBars({ runs, className, height = 28, barClass = 'bg-current', showEmpty = true }: { runs: RunRecord[]; className?: string; height?: number; barClass?: string; showEmpty?: boolean }) {
  const last5 = runs.slice(0, 5).reverse();
  const max = Math.max(1, ...last5.map((r) => r.score));
  const slots = showEmpty ? Array.from({ length: 5 }, (_, i) => last5[i - (5 - last5.length)] ?? null) : last5;
  return (
    <div className={cx('flex items-end gap-[3px]', className)} style={{ height }} aria-label={`Last ${last5.length} runs`}>
      {slots.map((r, i) =>
        r ? (
          <div key={i} className="relative flex h-full w-2 flex-col justify-end" title={`${r.score.toLocaleString()} pts`}>
            {r.isNewHighScore && <span className="absolute -top-2 left-1/2 -translate-x-1/2 text-[8px] leading-none">★</span>}
            <div
              className={cx('w-full rounded-sm', r.cleared ? barClass : 'border border-current bg-transparent opacity-70')}
              style={{ height: `${Math.max(12, (r.score / max) * 100)}%` }}
            />
          </div>
        ) : (
          <div key={i} className="h-[12%] w-2 rounded-sm bg-current opacity-15" />
        ),
      )}
    </div>
  );
}
