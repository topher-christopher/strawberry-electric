/**
 * Screenshot-friendly "Couch Arcade Report" card, styled like a 90s video-store
 * receipt, plus Web Share / copy-as-text for sending it in a message.
 */
import { GAMES_BY_ID } from '@/config/gamesRegistry';
import { Sheet } from '@/components/ui/Sheet';
import { Icon } from '@/components/ui/Icon';
import { GameMotif } from '@/components/fallbacks/GameMotif';
import { toast } from '@/components/ui/Toast';
import { useArcadeStore, rankGames, selectProgress } from '@/store/useArcadeStore';
import { formatDuration, formatNumber } from '@/utils/format';

export function ShareCardSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const stats = useArcadeStore((s) => s.stats);
  const days = useArcadeStore((s) => s.days);
  const newHighScoreCount = useArcadeStore((s) => s.newHighScoreCount);
  const ranked = rankGames(stats).filter((id) => stats[id].timesPlayed > 0);
  const top = ranked.slice(0, 3);
  const progress = selectProgress({ stats, newHighScoreCount, days });
  const totalSeconds = Object.values(stats).reduce((s, g) => s + g.totalSecondsPlayed, 0);
  const date = new Date().toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });

  const text = [
    '🍓⚡ Strawberry Electric — my couch arcade',
    ...top.map((id, i) => `${['🥇', '🥈', '🥉'][i]} ${GAMES_BY_ID[id].title} — ${stats[id].timesPlayed} plays · HI ${formatNumber(stats[id].highScore)}`),
    `📼 ${progress.totalPlays} plays · ✅ ${progress.totalClears} clears · ⏱ ${formatDuration(totalSeconds)}`,
    `🔥 ${days.streak}-day streak (best ${days.best})`,
  ].join('\n');

  const share = async () => {
    try {
      if (navigator.share) {
        await navigator.share({ text });
        return;
      }
      await navigator.clipboard.writeText(text);
      toast('Copied — paste it anywhere', { icon: 'copy' });
    } catch {
      /* user cancelled */
    }
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Share card"
      footer={
        <div className="mb-1 flex gap-2">
          <button
            type="button"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(text);
                toast('Copied as text', { icon: 'copy' });
              } catch {
                toast('Copy not available here', { tone: 'warn' });
              }
            }}
            className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-room-ink/10 active:translate-y-px"
            aria-label="Copy as text"
          >
            <Icon name="copy" />
          </button>
          <button type="button" onClick={share} className="flex h-14 flex-1 items-center justify-center gap-2 rounded-2xl bg-room-accent text-base font-bold text-white shadow-key active:translate-y-px">
            <Icon name="share" /> Share
          </button>
        </div>
      }
    >
      <p className="mb-3 text-xs text-room-muted">Screenshot the card, or share it as text.</p>
      <div className="mx-auto max-w-[340px] rotate-[-0.6deg] rounded-md bg-[#fbf7ee] p-4 font-crt text-[#2b2233] shadow-[0_14px_30px_-10px_rgba(0,0,0,0.6)]">
        <div className="text-center">
          <div className="font-display text-[15px] leading-none text-[#ff3d6e]">STRAWBERRY</div>
          <div className="font-display text-[13px] leading-tight text-[#2f5d8a]">⚡ ELECTRIC ⚡</div>
          <div className="mt-1 text-[15px] tracking-[0.3em]">COUCH ARCADE REPORT</div>
          <div className="text-[14px] opacity-70">{date}</div>
        </div>
        <div className="my-2 border-t-2 border-dashed border-[#2b2233]/40" />
        {top.length === 0 ? (
          <div className="py-4 text-center text-[17px]">NO TAPES RENTED YET</div>
        ) : (
          <ol className="space-y-1.5">
            {top.map((id, i) => {
              const g = GAMES_BY_ID[id];
              return (
                <li key={id} className="flex items-center gap-2">
                  <span className="w-5 text-[18px]">{i + 1}.</span>
                  <span className="grid h-8 w-8 place-items-center rounded" style={{ background: g.theme.bg }}>
                    <GameMotif id={id} size={24} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[17px] leading-none">{g.title.toUpperCase()}</span>
                    <span className="text-[14px] leading-none opacity-70">
                      {stats[id].timesPlayed} PLAYS · HI {formatNumber(stats[id].highScore)}
                    </span>
                  </span>
                  {i === 0 && <span className="rounded bg-[#ffd166] px-1 text-[13px]">FAVE</span>}
                </li>
              );
            })}
          </ol>
        )}
        <div className="my-2 border-t-2 border-dashed border-[#2b2233]/40" />
        <div className="grid grid-cols-2 gap-x-3 text-[16px] leading-snug">
          <span>TOTAL PLAYS</span>
          <span className="text-right">{progress.totalPlays}</span>
          <span>TOTAL CLEARS</span>
          <span className="text-right">{progress.totalClears}</span>
          <span>TIME ON COUCH</span>
          <span className="text-right">{formatDuration(totalSeconds)}</span>
          <span>DAY STREAK</span>
          <span className="text-right">{days.streak} (BEST {days.best})</span>
          <span>NEW HIGH SCORES</span>
          <span className="text-right">{newHighScoreCount}</span>
        </div>
        <div className="mt-3 flex h-8 items-end justify-center gap-[2px]" aria-hidden="true">
          {Array.from({ length: 42 }, (_, i) => (
            <span key={i} className="bg-[#2b2233]" style={{ width: (i * 7) % 3 === 0 ? 3 : 1, height: (i * 13) % 5 === 0 ? '100%' : '80%' }} />
          ))}
        </div>
        <div className="mt-1 text-center text-[13px] tracking-[0.2em] opacity-70">BE KIND · REWIND</div>
      </div>
    </Sheet>
  );
}
