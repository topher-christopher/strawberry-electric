import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Icon } from '@/components/ui/Icon';
import { useArcadeStore } from '@/store/useArcadeStore';
import { dayKey } from '@/utils/seededRandom';
import { feedback } from '@/utils/feedback';
import { DAILY_TAPES, dailyLineup } from '@/utils/daily';
import { cx } from '@/utils/format';
import type { ProgressSummary } from '@/config/progress';
import { TrophyNudge } from './TrophyNudge';

interface Props {
  /** Milestones earned, for the 🏆 pill. */
  trophies: { done: number; total: number };
  /** A wallpaper is up: back the wordmark so it stays readable. */
  onPaper?: boolean;
  /** Tablet landscape: the room tabs sit in the middle of this bar. */
  wide?: boolean;
  nav?: ReactNode;
  /** Letters she has not opened yet (a dot on the mail icon). */
  unreadMail: number;
  /** Feeds the little "just 1 more win…" bubble under the trophy pill. */
  progress: ProgressSummary;
  nudgesPaused: boolean;
  onMail: () => void;
  onTrophies: () => void;
  onDaily: () => void;
  onSettings: () => void;
}

export function RoomTopBar({ trophies, onPaper, wide, nav, unreadMail, progress, nudgesPaused, onMail, onTrophies, onDaily, onSettings }: Props) {
  const trophyRef = useRef<HTMLDivElement>(null);
  const lighting = useArcadeStore((s) => s.settings.lighting);
  const muted = useArcadeStore((s) => s.settings.muted);
  const streak = useArcadeStore((s) => s.days.streak);
  const dailyPlayed = useArcadeStore((s) => dailyLineup(dayKey()).filter((id) => s.dailyScores[dayKey()]?.[id]).length);
  const setSetting = useArcadeStore((s) => s.setSetting);
  const night = lighting === 'late-night';
  const [note, setNote] = useState(false);

  return (
    <header className="relative z-20 shrink-0 pt-[env(safe-area-inset-top)]">
      <div className={cx('mx-auto flex h-[60px] items-center gap-1 px-2.5 min-[400px]:gap-1.5 min-[400px]:px-3', wide ? 'px-5' : 'max-w-[520px] md:max-w-[680px]')}>
        <h1 className={cx('min-w-0 select-none leading-[0.9]', onPaper && '-mx-1.5 shrink-0 rounded-xl bg-room-panel/85 px-1.5 py-1', !wide && 'mr-auto')} aria-label="Strawberry Electric">
          <button
            type="button"
            onClick={() => {
              feedback('pop');
              setNote((open) => !open);
            }}
            className="block text-left leading-[0.9] transition active:scale-95"
            aria-label="Strawberry Electric"
            aria-expanded={note}
          >
            <span className={`block font-display text-[12px] min-[400px]:text-[17px] ${night ? 'text-[#ff4f8b] [text-shadow:0_0_10px_rgb(255_79_139/0.55)]' : 'text-[#d81e5b] [text-shadow:0_1px_0_rgb(255_255_255/0.6)]'}`}>Strawberry</span>
            <span className={`flex items-center gap-0.5 font-display text-[10px] min-[400px]:text-[13px] ${night ? 'text-[#5fe4ff] [text-shadow:0_0_10px_rgb(95_228_255/0.55)]' : 'text-[#1477a3] [text-shadow:0_1px_0_rgb(255_255_255/0.6)]'}`}>
              <span aria-hidden="true">⚡</span>Electric
            </span>
          </button>
        </h1>
        {note && <LoveNote onClose={() => setNote(false)} />}
        {wide && <div className="flex flex-1 justify-center">{nav}</div>}
        <button
          type="button"
          onClick={() => {
            feedback('tap');
            onMail();
          }}
          aria-label={unreadMail > 0 ? `Mail — ${unreadMail} new ${unreadMail === 1 ? 'message' : 'messages'}` : 'Mail'}
          title="Mail"
          className={cx(
            'relative grid h-9 w-9 shrink-0 place-items-center rounded-full ring-1 transition active:scale-90 max-[399px]:h-8 max-[399px]:w-8',
            unreadMail > 0 ? 'mail-wiggle bg-[#ffe34a] text-[#3b2a4d] ring-[#e8c92a] shadow-[0_0_14px_rgb(255_227_74/0.55)]' : 'bg-room-panel/80 text-room-ink ring-room-line/70',
          )}
        >
          <Icon name="mail" size={18} strokeWidth={2.2} />
          {unreadMail > 0 && <span className="absolute -right-1 -top-1 h-3.5 w-3.5 rounded-full bg-[#ff2d6e] ring-2 ring-[rgb(var(--room-wall))]" aria-hidden="true" />}
        </button>
        <div ref={trophyRef} className="shrink-0">
          <button
            type="button"
            onClick={() => {
              feedback('tap');
              onTrophies();
            }}
            aria-label={`Trophies: ${trophies.done} of ${trophies.total} milestones`}
            title="Trophies"
            className="flex h-11 min-w-[40px] shrink-0 flex-col items-center justify-center rounded-full bg-room-panel/85 px-1.5 text-room-ink shadow-[0_2px_0_rgb(0_0_0/0.25)] ring-1 ring-room-line/80 transition active:scale-95"
          >
            <Icon name="trophy" size={18} strokeWidth={2.3} className="text-[#ffd166]" />
            <span className="font-crt text-[14px] leading-none tabular-nums">
              {trophies.done}/{trophies.total}
            </span>
          </button>
          <TrophyNudge
            anchorRef={trophyRef}
            progress={progress}
            paused={nudgesPaused}
            onOpen={(action) => (action === 'daily' ? onDaily() : onTrophies())}
          />
        </div>
        <DailyPill
          onPaper={onPaper}
          streak={streak}
          remaining={DAILY_TAPES - dailyPlayed}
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

/** The easter egg behind the logo: a taped-up note that goes away on its own or with a tap. */
function LoveNote({ onClose }: { onClose: () => void }) {
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    const timer = window.setTimeout(() => close.current(), 6000);
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close.current();
    window.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', onKey);
    };
  }, []);
  return createPortal(
    <button type="button" onClick={onClose} className="fixed inset-0 z-[60] cursor-pointer text-left" aria-label="Close the note">
      <span role="status" className="love-note absolute left-4 top-[calc(env(safe-area-inset-top)+66px)] block w-[min(260px,78vw)] rounded-[4px] bg-[#fff6e6] px-5 pb-4 pt-6 text-[#4a2233] shadow-[0_18px_34px_-10px_rgba(0,0,0,0.65)]">
        <span className="absolute -top-2.5 left-1/2 h-5 w-16 -translate-x-1/2 -rotate-3 bg-[#ffd9a0]/85 shadow-sm" aria-hidden="true" />
        <span className="block font-serif text-[22px] leading-snug">Hi! Have fun tapping, I love you.</span>
        <span className="mt-2 block text-right text-[22px] leading-none text-[#ff3d6e]" aria-hidden="true">
          ♥
        </span>
      </span>
    </button>,
    document.body,
  );
}

/** The 🔥 Daily pill — wider, warm and glowing while today's Daily Tapes are still waiting. */
function DailyPill({ streak, remaining, onClick, onPaper }: { streak: number; remaining: number; onClick: () => void; onPaper?: boolean }) {
  const waiting = remaining > 0;
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`Daily Tapes — ${streak} day streak, ${waiting ? `${remaining} left to play today` : 'all played today'}`}
      title="Today's Daily Tapes"
      className={`relative flex h-11 shrink-0 items-center gap-1 rounded-full pl-1.5 pr-2.5 font-crt text-[18px] leading-none min-[400px]:pl-2.5 min-[400px]:pr-3.5 min-[400px]:text-[22px] text-room-ink shadow-[0_2px_0_rgb(0_0_0/0.25)] ring-1 transition active:scale-95 ${
        waiting ? `daily-pill-glow bg-gradient-to-r from-orange-500/30 to-room-accent/25 ring-orange-400/80 ${onPaper ? 'bg-room-panel' : ''}` : 'bg-room-panel/85 ring-room-line/80'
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
      className={`grid h-9 w-9 shrink-0 place-items-center rounded-full ring-1 transition active:scale-90 max-[399px]:h-8 max-[399px]:w-8 ${active ? 'bg-room-accent text-white ring-room-accent' : 'bg-room-panel/80 text-room-ink ring-room-line/70'}`}
    >
      {children}
    </button>
  );
}
