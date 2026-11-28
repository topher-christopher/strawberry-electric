import type { ReactNode } from 'react';
import { Icon } from '@/components/ui/Icon';
import { useArcadeStore } from '@/store/useArcadeStore';
import { dayKey } from '@/utils/seededRandom';
import { feedback } from '@/utils/feedback';
import { GAME_IDS } from '@/config/gameIds';

interface Props {
  totalClears: number;
  onTrophies: () => void;
  onDaily: () => void;
  onSettings: () => void;
}

export function RoomTopBar({ totalClears, onTrophies, onDaily, onSettings }: Props) {
  const lighting = useArcadeStore((s) => s.settings.lighting);
  const muted = useArcadeStore((s) => s.settings.muted);
  const streak = useArcadeStore((s) => s.days.streak);
  const dailyPlayed = useArcadeStore((s) => Object.keys(s.dailyScores[dayKey()] ?? {}).length);
  const setSetting = useArcadeStore((s) => s.setSetting);
  const night = lighting === 'late-night';

  return (
    <header className="relative z-20 shrink-0 pt-[env(safe-area-inset-top)]">
      <div className="mx-auto flex h-[60px] max-w-[520px] items-center gap-1.5 px-3 md:max-w-[680px]">
        <h1 className="mr-auto min-w-0 select-none leading-[0.9]" aria-label="Strawberry Electric">
          <span className={`block font-display text-[15px] min-[400px]:text-[17px] ${night ? 'text-[#ff4f8b] [text-shadow:0_0_10px_rgb(255_79_139/0.55)]' : 'text-[#d81e5b] [text-shadow:0_1px_0_rgb(255_255_255/0.6)]'}`}>Strawberry</span>
          <span className={`flex items-center gap-0.5 font-display text-[12px] min-[400px]:text-[13px] ${night ? 'text-[#5fe4ff] [text-shadow:0_0_10px_rgb(95_228_255/0.55)]' : 'text-[#1477a3] [text-shadow:0_1px_0_rgb(255_255_255/0.6)]'}`}>
            <span aria-hidden="true">⚡</span>Electric
          </span>
        </h1>
        <Pill
          label={`${totalClears} total clears — open Trophies`}
          onClick={() => {
            feedback('tap');
            onTrophies();
          }}
        >
          <Icon name="trophy" size={19} strokeWidth={2.3} className="text-[#ffd166]" />
          {totalClears}
        </Pill>
        <Pill
          label={`${streak} day streak — open Today's Daily Tapes (${dailyPlayed} of ${GAME_IDS.length} played)`}
          onClick={() => {
            feedback('tap');
            onDaily();
          }}
          dot={dailyPlayed < GAME_IDS.length}
        >
          <Icon name="flame" size={19} strokeWidth={2.3} className="text-orange-400" />
          {streak}
        </Pill>
        <RoundButton
          label={night ? 'Switch to 90s Afternoon lighting' : 'Switch to Late-Night CRT Glow'}
          onClick={() => {
            feedback('tap');
            setSetting('lighting', night ? 'afternoon' : 'late-night');
          }}
        >
          <Icon name={night ? 'moon' : 'sun'} size={18} />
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

function Pill({ children, label, onClick, dot }: { children: ReactNode; label: string; onClick: () => void; dot?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className="relative flex h-11 min-w-[54px] shrink-0 items-center justify-center gap-1 rounded-full bg-room-panel/85 px-3 font-crt text-[21px] leading-none text-room-ink shadow-[0_2px_0_rgb(0_0_0/0.25)] ring-1 ring-room-line/80 transition active:scale-95"
    >
      {children}
      {dot && <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-room-accent shadow-[0_0_6px_rgb(var(--room-accent))]" aria-hidden="true" />}
    </button>
  );
}

function RoundButton({ children, label, onClick, active }: { children: ReactNode; label: string; onClick: () => void; active?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className={`grid h-9 w-9 shrink-0 place-items-center rounded-full ring-1 transition active:scale-90 ${active ? 'bg-room-accent text-white ring-room-accent' : 'bg-room-panel/80 text-room-ink ring-room-line/70'}`}
    >
      {children}
    </button>
  );
}
