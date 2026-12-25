/**
 * Screenshot-friendly "Couch Arcade Report" card, styled like a 90s video-store
 * receipt, plus Web Share / copy-as-text for sending it in a message.
 */
import { GAMES_BY_ID } from '@/config/gamesRegistry';
import { Sheet } from '@/components/ui/Sheet';
import { Icon } from '@/components/ui/Icon';
import { GameMotif } from '@/components/fallbacks/GameMotif';
import { useArcadeStore, rankGames, useProgress } from '@/store/useArcadeStore';
import { formatDuration, formatNumber } from '@/utils/format';
import { SECRET_TIME_LABEL, usePeek } from '@/components/ui/SecretTime';
import { useReceiptShare } from '@/hooks/useReceiptShare';
import type { ReceiptSpec } from '@/utils/receiptImage';
import { ReceiptCard, ReceiptRule, copyReceipt, useSigned } from './ReceiptCard';

export function ShareCardSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const stats = useArcadeStore((s) => s.stats);
  const days = useArcadeStore((s) => s.days);
  const newHighScoreCount = useArcadeStore((s) => s.newHighScoreCount);
  const ranked = rankGames(stats).filter((id) => stats[id].timesPlayed > 0);
  const top = ranked.slice(0, 3);
  const progress = useProgress();
  const who = useSigned();
  const [peek, togglePeek] = usePeek();
  const totalSeconds = Object.values(stats).reduce((s, g) => s + g.totalSecondsPlayed, 0);
  const totalHints = Object.values(stats).reduce((s, g) => s + g.totalHints, 0);
  const date = new Date().toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });

  const text = [
    `🍓⚡ Strawberry Electric — ${who.name}'s couch arcade`,
    ...top.map((id, i) => `${['🥇', '🥈', '🥉'][i]} ${GAMES_BY_ID[id].title} — ${stats[id].timesPlayed} games · HI ${formatNumber(stats[id].highScore)}`),
    `📼 ${progress.totalPlays} games · ✅ ${progress.totalWins} wins · ⏱ ${SECRET_TIME_LABEL.toLowerCase()}`,
    `💡 ${progress.hintFreeWins} no-hint wins · ${totalHints} hints used`,
    `🔥 ${days.streak}-day streak (best ${days.best})`,
  ].join('\n');
  const spec: ReceiptSpec = {
    title: 'COUCH ARCADE REPORT',
    date,
    who,
    lines: [
      ...(top.length === 0
        ? [{ kind: 'text' as const, text: 'NO TAPES RENTED YET', size: 19 }]
        : top.map((id, i) => ({
            kind: 'item' as const,
            lead: `${i + 1}.`,
            title: GAMES_BY_ID[id].title.toUpperCase(),
            subs: [`${stats[id].timesPlayed} GAMES · HI ${formatNumber(stats[id].highScore)}${stats[id].hintFreeClears > 0 ? ` · ${stats[id].hintFreeClears} NO-HINT` : ''}`],
            mark: i === 0 ? '♥ FAVE' : undefined,
            right: '',
          }))),
      { kind: 'rule' },
      { kind: 'pair', left: 'GAMES PLAYED', right: String(progress.totalPlays) },
      { kind: 'pair', left: 'GAMES WON', right: String(progress.totalWins) },
      { kind: 'pair', left: 'NO-HINT WINS', right: String(progress.hintFreeWins) },
      { kind: 'pair', left: 'HINTS USED', right: String(totalHints) },
      // Time on the couch stays a secret on the shared picture too.
      { kind: 'pair', left: 'TIME ON COUCH', right: peek ? formatDuration(totalSeconds) : SECRET_TIME_LABEL.toUpperCase() },
      { kind: 'pair', left: 'DAY STREAK', right: `${days.streak} (BEST ${days.best})` },
      { kind: 'pair', left: 'NEW HIGH SCORES', right: String(newHighScoreCount) },
    ],
  };
  const { share, ready } = useReceiptShare(spec, open, 'couch-arcade-report.png', text);

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Share card"
      footer={
        <div className="mb-1 flex gap-2">
          <button type="button" onClick={() => copyReceipt(text)} className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-room-ink/10 active:translate-y-px" aria-label="Copy as text">
            <Icon name="copy" />
          </button>
          <button type="button" onClick={share} className="flex h-14 flex-1 items-center justify-center gap-2 rounded-2xl bg-room-accent text-base font-bold text-white shadow-key active:translate-y-px">
            <Icon name="share" /> {ready ? 'Share picture' : 'Share'}
          </button>
        </div>
      }
    >
      <p className="mb-3 text-xs text-room-muted">Share sends this card as a picture. The copy button grabs it as text.</p>
      <ReceiptCard title="COUCH ARCADE REPORT" date={date} who={who}>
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
                      {stats[id].timesPlayed} GAMES · HI {formatNumber(stats[id].highScore)}
                      {stats[id].hintFreeClears > 0 && ` · ${stats[id].hintFreeClears} NO-HINT`}
                    </span>
                  </span>
                  {i === 0 && <span className="rounded bg-[#ffd166] px-1 text-[13px]">FAVE</span>}
                </li>
              );
            })}
          </ol>
        )}
        <ReceiptRule />
        <div className="grid grid-cols-2 gap-x-3 text-[16px] leading-snug">
          <span>GAMES PLAYED</span>
          <span className="text-right">{progress.totalPlays}</span>
          <span>GAMES WON</span>
          <span className="text-right">{progress.totalWins}</span>
          <span>NO-HINT WINS</span>
          <span className="text-right">{progress.hintFreeWins}</span>
          <span>HINTS USED</span>
          <span className="text-right">{totalHints}</span>
          <span>TIME ON COUCH</span>
          <button type="button" onClick={togglePeek} className="whitespace-nowrap text-right uppercase underline decoration-dotted underline-offset-2">
            {peek ? formatDuration(totalSeconds) : SECRET_TIME_LABEL}
          </button>
          <span>DAY STREAK</span>
          <span className="text-right">
            {days.streak} (BEST {days.best})
          </span>
          <span>NEW HIGH SCORES</span>
          <span className="text-right">{newHighScoreCount}</span>
        </div>
      </ReceiptCard>
    </Sheet>
  );
}
