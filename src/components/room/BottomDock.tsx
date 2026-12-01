import { Icon, type IconName } from '@/components/ui/Icon';
import { feedback } from '@/utils/feedback';
import { cx } from '@/utils/format';

export type RoomTab = 'arcade' | 'decorate' | 'stats';

const TABS: { id: RoomTab; label: string; icon: IconName }[] = [
  { id: 'arcade', label: 'Arcade', icon: 'tv' },
  { id: 'decorate', label: 'Decorate', icon: 'paint' },
  { id: 'stats', label: 'Stats', icon: 'trophy' },
];

export function BottomDock({ tab, onChange, badge, inline }: { tab: RoomTab; onChange: (t: RoomTab) => void; badge?: Partial<Record<RoomTab, boolean>>; inline?: boolean }) {
  return (
    <nav
      className={cx(inline ? 'shrink-0 rounded-full bg-room-panel/90 px-1 ring-1 ring-room-line/70' : 'relative z-20 shrink-0 border-t border-room-line/60 bg-room-panel/95 pb-[max(env(safe-area-inset-bottom),6px)] backdrop-blur')}
      aria-label="Room"
    >
      <div className={cx('flex justify-around', inline ? 'gap-1' : 'mx-auto max-w-[520px] px-2 pt-1.5')}>
        {TABS.map((t) => {
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              aria-current={active ? 'page' : undefined}
              onClick={() => {
                feedback('tap');
                onChange(t.id);
              }}
              className={cx(
                'relative flex items-center justify-center font-bold uppercase tracking-wider transition-colors',
                inline ? 'h-11 gap-1.5 rounded-full px-4 text-[12px]' : 'min-h-[52px] flex-1 flex-col gap-0.5 rounded-2xl text-[11px]',
                active ? 'text-room-accent' : 'text-room-muted active:bg-room-ink/5',
                inline && active && 'bg-room-accent/15',
              )}
            >
              <span className={cx('grid place-items-center rounded-full transition-colors', !inline && 'h-8 w-14', !inline && active && 'bg-room-accent/15')}>
                <Icon name={t.icon} size={inline ? 19 : 22} />
              </span>
              {t.label}
              {badge?.[t.id] && <span className="absolute right-[30%] top-1.5 h-2 w-2 rounded-full bg-room-accent" />}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
