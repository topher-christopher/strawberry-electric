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
      <div className="mx-auto flex h-[60px] max-w-[520px] items-center gap-1 px-3 min-[400px]:gap-1.5 md:max-w-[680px]">
        <h1 className="mr-auto min-w-0 select-none leading-[0.9]" aria-label="Strawberry Electric">
          <span className={`block font-display text-[13px] min-[400px]:text-[17px] ${night ? 'text-[#ff4f8b] [text-shadow:0_0_10px_rgb(255_79_139/0.55)]' : 'text-[#d81e5b] [text-shadow:0_1px_0_rgb(255_255_255/0.6)]'}`}>Strawberry</span>
          <span className={`flex items-center gap-0.5 font-display text-[11px] min-[400px]:text-[13px] ${night ? 'text-[#5fe4ff] [text-shadow:0_0_10px_rgb(95_228_255/0.55)]' : 'text-[#1477a3] [text-shadow:0_1px_0_rgb(255_255_255/0.6)]'}`}>
            <span aria-hidden="true">⚡</span>Electric
          </span>
        </h1>
        <button
          type="button"
          onClick={() => {
            feedback('tap');
            onTrophies();
          }}
          aria-label={`Trophies (${totalClears} total clears)`}
          title="Trophies"
          className="grid h-11 w-[42px] shrink-0 place-items-center rounded-full bg-room-panel/85 text-room-ink shadow-[0_2px_0_rgb(0_0_0/0.25)] ring-1 ring-room-line/80 transition active:scale-95"
        >
          <Icon name="trophy" size={21} strokeWidth={2.3} className="text-[#ffd166]" />
        </button>
        <DailyPill
          streak={streak}
          remaining={GAME_IDS.length - dailyPlayed}
          onClick={() => {
            feedback('tap');
            onDaily();
          }}
        />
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

/** The 🔥 Daily pill — wider, warm and glowing while today's Daily Tapes are still waiting. */
function DailyPill({ streak, remaining, onClick }: { streak: number; remaining: number; onClick: () => void }) {
  const waiting = remaining > 0;
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`Daily Tapes — ${streak} day streak, ${waiting ? `${remaining} left to play today` : 'all played today'}`}
      title="Today's Daily Tapes"
      className={`relative flex h-11 shrink-0 items-center gap-1 rounded-full pl-2 pr-3 font-crt text-[20px] leading-none min-[400px]:pl-2.5 min-[400px]:pr-3.5 min-[400px]:text-[22px] text-room-ink shadow-[0_2px_0_rgb(0_0_0/0.25)] ring-1 transition active:scale-95 ${
        waiting ? 'daily-pill-glow bg-gradient-to-r from-orange-500/30 to-room-accent/25 ring-orange-400/80' : 'bg-room-panel/85 ring-room-line/80'
      }`}
    >
      <Icon name="flame" size={20} strokeWidth={2.3} className="text-orange-400" />
      Daily
      {streak > 0 && (
        <span className="absolute -right-1.5 -top-1.5 grid h-5 min-w-[20px] place-items-center rounded-full bg-orange-500 px-1 font-sans text-[11px] font-extrabold leading-none text-white shadow ring-2 ring-[rgb(var(--room-wall))]" aria-hidden="true">
          {streak}
        </span>
      )}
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
