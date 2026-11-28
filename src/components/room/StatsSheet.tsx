/**
 * Stats & Records — the Trophy Shelf. Games ranked Most → Least played with a
 * #1 Favorite crown, personal bests, and a last-5-runs improvement trend.
 */
import { useState } from 'react';
import { GAMES_BY_ID } from '@/config/gamesRegistry';
import type { GameId } from '@/config/gameIds';
import { Sheet } from '@/components/ui/Sheet';
import { Icon } from '@/components/ui/Icon';
import { RunBars } from '@/components/ui/RunBars';
import { GameMotif } from '@/components/fallbacks/GameMotif';
import { useArcadeStore, rankGames, improvementTrend, useProgress, type GameStats } from '@/store/useArcadeStore';
import { hintCountLabel, HINT_RULE } from '@/games/hints';
import { formatDuration, formatMetric, formatNumber, formatTime, relativeTime, cx } from '@/utils/format';

interface Props {
  open: boolean;
  onClose: () => void;
  onPlay: (id: GameId) => void;
  onShare: () => void;
}

export function StatsSheet({ open, onClose, onPlay, onShare }: Props) {
  const stats = useArcadeStore((s) => s.stats);
  const days = useArcadeStore((s) => s.days);
  const [expanded, setExpanded] = useState<GameId | null>(null);
  const ranked = rankGames(stats);
  const progress = useProgress();
  const totalSeconds = ranked.reduce((sum, id) => sum + stats[id].totalSecondsPlayed, 0);
  const totalHints = ranked.reduce((sum, id) => sum + stats[id].totalHints, 0);
  const anyPlays = progress.totalPlays > 0;

  return (
    <Sheet
      open={open}
      onClose={onClose}
      tall
      title={
        <span className="flex items-center gap-2 font-display text-base tracking-wide">
          <Icon name="trophy" /> Stats &amp; Records
        </span>
      }
      footer={
        <button type="button" onClick={onShare} className="mb-1 flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-room-accent text-base font-bold text-white shadow-key active:translate-y-px">
          <Icon name="share" /> Share card
        </button>
      }
    >
      <div className="grid grid-cols-4 gap-2">
        <Summary label="Plays" value={formatNumber(progress.totalPlays)} />
        <Summary label="Clears" value={formatNumber(progress.totalClears)} />
        <Summary label="Time" value={formatDuration(totalSeconds)} />
        <Summary label="Streak" value={`${days.streak}d`} sub={`best ${days.best}d`} icon />
      </div>
      <div className="mt-2 flex items-center gap-2 rounded-2xl bg-room-ink/5 px-3 py-2 ring-1 ring-room-line/60">
        <span className="text-lg" aria-hidden="true">💡</span>
        <div className="min-w-0 flex-1 leading-tight">
          <div className="text-sm font-bold">
            {formatNumber(progress.hintFreeClears)} hint-free clear{progress.hintFreeClears === 1 ? '' : 's'}
            <span className="font-normal text-room-muted"> · {formatNumber(totalHints)} hints used</span>
          </div>
          <div className="truncate text-[11px] text-room-muted">{HINT_RULE}</div>
        </div>
      </div>

      <div className="mt-4 mb-2 flex items-baseline justify-between">
        <h3 className="text-xs font-bold uppercase tracking-[0.2em] text-room-muted">Most played</h3>
        <span className="text-[11px] text-room-muted">tap a tape for details</span>
      </div>

      {!anyPlays && (
        <div className="mb-3 rounded-2xl border border-dashed border-room-line p-4 text-center text-sm text-room-muted">
          No tapes played yet. Your favorites will rank themselves here — pop one in!
        </div>
      )}

      <ol className="space-y-2 pb-2">
        {ranked.map((id, i) => (
          <RankRow key={id} id={id} rank={i + 1} stats={stats[id]} favorite={i === 0 && stats[id].timesPlayed > 0} expanded={expanded === id} onToggle={() => setExpanded((e) => (e === id ? null : id))} onPlay={() => onPlay(id)} />
        ))}
      </ol>
    </Sheet>
  );
}

function Summary({ label, value, sub, icon }: { label: string; value: string; sub?: string; icon?: boolean }) {
  return (
    <div className="rounded-2xl bg-room-ink/5 px-2 py-2.5 text-center ring-1 ring-room-line/60">
      <div className="text-[10px] font-bold uppercase tracking-wider text-room-muted">{label}</div>
      <div className="flex items-center justify-center gap-0.5 text-lg font-extrabold leading-tight tabular-nums">
        {icon && <Icon name="flame" size={14} className="text-orange-400" />}
        {value}
      </div>
      {sub && <div className="text-[10px] text-room-muted">{sub}</div>}
    </div>
  );
}

function RankRow({ id, rank, stats, favorite, expanded, onToggle, onPlay }: { id: GameId; rank: number; stats: GameStats; favorite: boolean; expanded: boolean; onToggle: () => void; onPlay: () => void }) {
  const meta = GAMES_BY_ID[id];
  const trend = improvementTrend(stats.recentRuns);
  const metricKey = meta.metricOrder.find((k) => stats.bestMetrics[k]) ?? Object.keys(stats.bestMetrics)[0];
  const best = metricKey ? stats.bestMetrics[metricKey] : undefined;
  const clearRate = stats.timesPlayed ? Math.round((stats.timesCleared / stats.timesPlayed) * 100) : 0;
  const avgScore = stats.recentRuns.length ? stats.recentRuns.reduce((s, r) => s + r.score, 0) / stats.recentRuns.length : 0;
  const accent = meta.theme.accent === '#111111' ? '#d8d3c4' : meta.theme.accent;

  return (
    <li className={cx('overflow-hidden rounded-2xl ring-1 transition-colors', favorite ? 'bg-room-accent/10 ring-room-accent/50' : 'bg-room-ink/5 ring-room-line/60')}>
      <button type="button" onClick={onToggle} aria-expanded={expanded} className="flex w-full items-center gap-2.5 p-2.5 text-left">
        <div className="relative w-7 shrink-0 text-center">
          {favorite ? (
            <span className="flex flex-col items-center leading-none">
              <Icon name="crown" size={22} className="text-[#ffd166]" />
              <span className="mt-0.5 text-[8px] font-black uppercase tracking-wider text-[#ffd166]">Fave</span>
            </span>
          ) : (
            <span className="font-display text-sm text-room-muted">#{rank}</span>
          )}
        </div>
        <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl" style={{ background: meta.theme.bg }}>
          <GameMotif id={id} size={34} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="truncate text-[15px] font-bold">
            {meta.title}
            {favorite && <span className="sr-only"> — your #1 favorite</span>}
          </div>
          <div className="truncate text-xs text-room-muted">
            {stats.timesPlayed} plays · {stats.timesCleared} clears
            {stats.hintFreeClears > 0 && <span className="font-semibold text-emerald-500"> · {stats.hintFreeClears} no-hint</span>}
          </div>
          <div className="truncate text-xs">
            <span className="font-bold">HI {formatNumber(stats.highScore)}</span>
            {best && (
              <span className="text-room-muted">
                {' '}
                · {best.label} {formatMetric(best.value, best.format)}
              </span>
            )}
          </div>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1" style={{ color: accent }}>
          <RunBars runs={stats.recentRuns} height={26} />
          <TrendTag trend={trend} hasRuns={stats.recentRuns.length > 1} />
        </div>
      </button>

      {expanded && (
        <div className="border-t border-room-line/50 px-3 pb-3 pt-2 text-sm animate-fade-up">
          <div className="grid grid-cols-3 gap-2 text-center">
            <Mini label="Launches" value={formatNumber(stats.launches)} />
            <Mini label="Clear rate" value={`${clearRate}%`} />
            <Mini label="Avg score" value={formatNumber(avgScore)} />
            <Mini label="Moves" value={formatNumber(stats.totalMoves)} />
            <Mini label="Clear streak" value={`${stats.clearStreak} (best ${stats.bestClearStreak})`} />
            <Mini label="Last played" value={relativeTime(stats.lastPlayedAt)} />
            <Mini label="Time played" value={formatDuration(stats.totalSecondsPlayed)} />
            <Mini label="No-hint clears" value={`${stats.hintFreeClears} of ${stats.timesCleared}`} />
            <Mini label="Hints used" value={formatNumber(stats.totalHints)} />
          </div>
          {Object.keys(stats.bestMetrics).length > 0 && (
            <div className="mt-3">
              <div className="mb-1 text-[10px] font-bold uppercase tracking-wider text-room-muted">Personal bests</div>
              <ul className="space-y-1">
                {Object.entries(stats.bestMetrics).map(([k, m]) => (
                  <li key={k} className="flex justify-between rounded-lg bg-room-ink/5 px-2 py-1 text-xs">
                    <span>{m.label}</span>
                    <span className="font-bold tabular-nums">{formatMetric(m.value, m.format)}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {stats.recentRuns.length > 0 && (
            <div className="mt-3">
              <div className="mb-1 text-[10px] font-bold uppercase tracking-wider text-room-muted">Recent runs</div>
              <ul className="space-y-1">
                {stats.recentRuns.slice(0, 5).map((r, i) => (
                  <li key={i} className="flex items-center justify-between gap-2 text-xs">
                    <span className="w-14 text-room-muted">{relativeTime(r.at)}</span>
                    <span className="flex-1 truncate">
                      {r.cleared ? 'Cleared' : 'Ended'} · {formatTime(r.seconds)} · {r.moves} moves
                      {r.hints !== undefined && <span className={r.hints === 0 ? 'font-semibold text-emerald-500' : ''}> · {r.hints === 0 ? 'no hints ✓' : hintCountLabel(r.hints).toLowerCase()}</span>}
                      {r.daily && ' · Daily'}
                    </span>
                    <span className="font-bold tabular-nums">
                      {r.isNewHighScore && '★ '}
                      {formatNumber(r.score)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <button type="button" onClick={onPlay} className="mt-3 flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-room-ink font-bold text-room-panel active:translate-y-px">
            <Icon name="play" size={16} /> Play {meta.shortTitle}
          </button>
        </div>
      )}
    </li>
  );
}

function Mini({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-room-ink/5 px-1 py-1.5">
      <div className="text-[9px] font-bold uppercase tracking-wider text-room-muted">{label}</div>
      <div className="truncate text-xs font-bold">{value}</div>
    </div>
  );
}

function TrendTag({ trend, hasRuns }: { trend: number; hasRuns: boolean }) {
  if (!hasRuns) return <span className="text-[10px] text-room-muted">—</span>;
  const pct = Math.round(trend * 100);
  if (Math.abs(pct) < 3) return <span className="text-[10px] font-bold text-room-muted">steady</span>;
  return <span className={cx('text-[10px] font-bold', pct > 0 ? 'text-emerald-500' : 'text-orange-500')}>{pct > 0 ? `▲ ${pct}%` : `▼ ${Math.abs(pct)}%`}</span>;
}
