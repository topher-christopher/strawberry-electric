import type { ReactNode } from 'react';
import { Icon } from '@/components/ui/Icon';
import { useArcadeStore } from '@/store/useArcadeStore';
import { feedback } from '@/utils/feedback';

export function RoomTopBar({ totalClears, onSettings }: { totalClears: number; onSettings: () => void }) {
  const lighting = useArcadeStore((s) => s.settings.lighting);
  const muted = useArcadeStore((s) => s.settings.muted);
  const streak = useArcadeStore((s) => s.days.streak);
  const setSetting = useArcadeStore((s) => s.setSetting);

  return (
    <header className="relative z-20 shrink-0 pt-[env(safe-area-inset-top)]">
      <div className="mx-auto flex h-14 max-w-[520px] items-center gap-1.5 px-3">
        <h1 className="mr-auto select-none leading-[0.9]" aria-label="Strawberry Electric">
          <span className={`block font-display text-[17px] ${lighting === 'late-night' ? 'text-[#ff4f8b] [text-shadow:0_0_10px_rgb(255_79_139/0.55)]' : 'text-[#d81e5b] [text-shadow:0_1px_0_rgb(255_255_255/0.6)]'}`}>Strawberry</span>
          <span className={`flex items-center gap-0.5 font-display text-[13px] ${lighting === 'late-night' ? 'text-[#5fe4ff] [text-shadow:0_0_10px_rgb(95_228_255/0.55)]' : 'text-[#1477a3] [text-shadow:0_1px_0_rgb(255_255_255/0.6)]'}`}>
            <span aria-hidden="true">⚡</span>Electric
          </span>
        </h1>
        <div className="flex h-9 items-center gap-2 rounded-full bg-room-panel/80 px-3 font-crt text-[17px] leading-none text-room-ink ring-1 ring-room-line/70" aria-label={`${totalClears} total clears, ${streak} day streak`}>
          <span className="flex items-center gap-1">
            <Icon name="trophy" size={14} className="text-[#ffd166]" />
            {totalClears}
          </span>
          <span className="flex items-center gap-1">
            <Icon name="flame" size={14} className="text-orange-400" />
            {streak}
          </span>
        </div>
        <RoundButton
          label={lighting === 'late-night' ? 'Switch to 90s Afternoon lighting' : 'Switch to Late-Night CRT Glow'}
          onClick={() => {
            feedback('tap');
            setSetting('lighting', lighting === 'late-night' ? 'afternoon' : 'late-night');
          }}
        >
          <Icon name={lighting === 'late-night' ? 'moon' : 'sun'} size={18} />
        </RoundButton>
        <RoundButton
          label={muted ? 'TV Mode on — sound effects muted. Tap to unmute' : 'Sound effects on. Tap for TV Mode (mute)'}
          onClick={() => {
            setSetting('muted', !muted);
            if (muted) setTimeout(() => feedback('select'), 0);
          }}
          active={!muted}
        >
          <Icon name={muted ? 'muted' : 'sound'} size={18} />
        </RoundButton>
        <RoundButton label="Settings" onClick={onSettings}>
          <Icon name="sliders" size={18} />
        </RoundButton>
      </div>
    </header>
  );
}

function RoundButton({ children, label, onClick, active }: { children: ReactNode; label: string; onClick: () => void; active?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className={`grid h-9 w-9 place-items-center rounded-full ring-1 transition active:scale-90 ${active ? 'bg-room-accent text-white ring-room-accent' : 'bg-room-panel/80 text-room-ink ring-room-line/70'}`}
    >
      {children}
    </button>
  );
}
