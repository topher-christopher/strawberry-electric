/**
 * Stats & Records — the Trophy Shelf. Games ranked Most → Least played with a
 * #1 Favorite crown, personal bests, and a last-5-runs improvement trend.
 */
import { useMemo, useState } from 'react';
import { GAMES_BY_ID } from '@/config/gamesRegistry';
import { GAME_IDS, PLAYABLE_IDS, type GameId } from '@/config/gameIds';
import { GAME_MODES, WARMUP_RUNS } from '@/config/gameModes';
import type { ProgressSummary } from '@/config/progress';
import { seasonDay } from '@/config/seasons';
import { DAILY_TAPES } from '@/utils/daily';
import { SecretTimeTile } from '@/components/ui/SecretTime';
import { Sheet } from '@/components/ui/Sheet';
import { Icon } from '@/components/ui/Icon';
import { RunBars } from '@/components/ui/RunBars';
import { GameMotif } from '@/components/fallbacks/GameMotif';
import { useArcadeStore, rankGames, improvementTrend, useProgress, dailyRecords, type GameStats } from '@/store/useArcadeStore';
import { hintCountLabel, HINT_RULE } from '@/games/hints';
import { formatMetric, formatNumber, formatTime, relativeTime, cx } from '@/utils/format';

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
  const [allOpen, setAllOpen] = useState(false);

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
        <Summary label="Games" value={formatNumber(progress.totalPlays)} />
        <Summary label="Wins" value={formatNumber(progress.totalWins)} />
        <SecretTimeTile label="Time" seconds={totalSeconds} size="lg" />
        <Summary label="Streak" value={`${days.streak}d`} sub={`best ${days.best}d`} icon />
      </div>
      <div className="mt-2 flex items-center gap-2 rounded-2xl bg-room-ink/5 px-3 py-2 ring-1 ring-room-line/60">
        <span className="text-lg" aria-hidden="true">💡</span>
        <div className="min-w-0 flex-1 leading-tight">
          <div className="text-sm font-bold">
            {formatNumber(progress.hintFreeWins)} no-hint win{progress.hintFreeWins === 1 ? '' : 's'}
            <span className="font-normal text-room-muted"> · {formatNumber(totalHints)} hints used</span>
          </div>
          <div className="truncate text-[11px] text-room-muted">{HINT_RULE}</div>
        </div>
      </div>
      <DailyRecordRow />

      <div className="mt-2 overflow-hidden rounded-2xl bg-room-ink/5 ring-1 ring-room-line/60">
        <button type="button" onClick={() => setAllOpen((o) => !o)} aria-expanded={allOpen} className="flex w-full items-center gap-2.5 p-2.5 text-left">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-room-accent/20 text-[22px]" aria-hidden="true">
            📊
          </span>
          <span className="min-w-0 flex-1 leading-tight">
            <span className="block text-[15px] font-bold">All games combined</span>
            <span className="block text-xs text-room-muted">Lifetime records across every tape</span>
          </span>
          <Icon name="back" size={16} className={cx('shrink-0 transition-transform', allOpen ? 'rotate-90' : '-rotate-90')} />
        </button>
        {allOpen && <AllGames stats={stats} progress={progress} bestStreak={days.best} />}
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

/** Best Daily Tape day of all time (combined score of that day's tapes) and the best single Daily Tape. */
function DailyRecordRow() {
  const dailyLog = useArcadeStore((s) => s.dailyLog);
  const dailyStats = useArcadeStore((s) => s.dailyStats);
  const rec = useMemo(() => dailyRecords(dailyLog), [dailyLog]);
  const perfectDays = useMemo(() => Object.values(dailyLog).filter(([played]) => played >= DAILY_TAPES).length, [dailyLog]);
  return (
    <div className="mt-2 flex items-center gap-2 rounded-2xl bg-room-ink/5 px-3 py-2 ring-1 ring-room-line/60">
      <span className="text-lg" aria-hidden="true">🔥</span>
      <div className="min-w-0 flex-1 leading-tight">
        <div className="text-[10px] font-bold uppercase tracking-wider text-room-muted">Best Daily Tape day · all time</div>
        <div className="flex items-baseline gap-1.5">
          <span className="font-crt text-[24px] leading-none tabular-nums">{rec.bestTotal ? formatNumber(rec.bestTotal) : '—'}</span>
          {rec.bestTotalDay && <span className="text-[11px] text-room-muted">{seasonDay(rec.bestTotalDay)}</span>}
        </div>
        <div className="truncate text-[11px] text-room-muted">
          Best single tape {rec.bestTape ? `${formatNumber(rec.bestTape)}${rec.bestTapeDay ? ` (${seasonDay(rec.bestTapeDay)})` : ''}` : '—'} · {formatNumber(dailyStats.played)} finished · {perfectDays} perfect {perfectDays === 1 ? 'day' : 'days'}
        </div>
      </div>
    </div>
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
  const winRate = stats.timesPlayed ? Math.min(100, Math.round((stats.timesCleared / stats.timesPlayed) * 100)) : 0;
  const avgScore = stats.finishedRuns ? stats.totalScore / stats.finishedRuns : 0;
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
            {formatNumber(stats.timesPlayed)} games · {formatNumber(stats.timesCleared)} wins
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
            <Mini label="Games" value={formatNumber(stats.timesPlayed)} />
            <Mini label="Wins" value={formatNumber(stats.timesCleared)} />
            <Mini label="Win rate" value={`${winRate}%`} />
            <Mini label="Avg score" value={formatNumber(avgScore)} />
            <Mini label="Win streak" value={`${stats.clearStreak} (best ${stats.bestClearStreak})`} />
            <Mini label="High scores set" value={formatNumber(stats.newHighScores)} />
            <Mini label="Daily Tapes" value={formatNumber(stats.dailyPlayed)} />
            <Mini label="No-hint wins" value={formatNumber(stats.hintFreeClears)} />
            <Mini label="Hints used" value={formatNumber(stats.totalHints)} />
            <Mini label="Moves" value={formatNumber(stats.totalMoves)} />
            <Mini label="Last played" value={relativeTime(stats.lastPlayedAt)} />
            <SecretTimeTile label="Time played" seconds={stats.totalSecondsPlayed} />
          </div>
          <ModeTable id={id} stats={stats} />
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
                      {r.cleared ? 'Won' : 'Ended'} · {formatTime(r.seconds)} · {r.moves} moves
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

/** Per-mode lifetime numbers, including the warm-up average the milestones use. */
function ModeTable({ id, stats }: { id: GameId; stats: GameStats }) {
  const modes = GAME_MODES[id].filter((m) => stats.modes[m.key]);
  if (modes.length === 0) return null;
  return (
    <div className="mt-3">
      <div className="mb-1 text-[10px] font-bold uppercase tracking-wider text-room-muted">By mode</div>
      <ul className="space-y-1">
        {modes.map((def) => {
          const m = stats.modes[def.key];
          const warm = m.warmupRuns >= WARMUP_RUNS;
          return (
            <li key={def.key} className="rounded-lg bg-room-ink/5 px-2 py-1 text-xs">
              <div className="flex justify-between gap-2">
                <span className="font-bold">{def.label}</span>
                <span className="font-bold tabular-nums">
                  {m.best >= def.target && '🎯 '}best {formatNumber(m.best)}
                </span>
              </div>
              <div className="flex justify-between gap-2 text-[11px] text-room-muted">
                <span>
                  {formatNumber(m.runs)} finished · {formatNumber(m.wins)} won
                </span>
                <span className="tabular-nums">
                  {warm ? `avg to beat ${formatNumber(m.warmupSum / m.warmupRuns)} · beaten ${formatNumber(m.beats)}×` : `warm-up ${m.warmupRuns}/${WARMUP_RUNS}`}
                </span>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** The drop-down of totals across every tape. */
function AllGames({ stats, progress, bestStreak }: { stats: Record<GameId, GameStats>; progress: ProgressSummary; bestStreak: number }) {
  const list = GAME_IDS.map((id) => stats[id]);
  const sum = (pick: (s: GameStats) => number) => list.reduce((total, s) => total + pick(s), 0);
  const finished = sum((s) => s.finishedRuns);
  const played = progress.totalPlays;
  const lastPlayed = Math.max(0, ...list.map((s) => s.lastPlayedAt ?? 0)) || null;
  const recent = GAME_IDS.flatMap((id) => stats[id].recentRuns.map((r) => ({ ...r, id })))
    .sort((a, b) => b.at - a.at)
    .slice(0, 8);
  return (
    <div className="border-t border-room-line/50 px-3 pb-3 pt-2 animate-fade-up">
      <div className="grid grid-cols-3 gap-2 text-center">
        <Mini label="Games" value={formatNumber(played)} />
        <Mini label="Wins" value={formatNumber(progress.totalWins)} />
        <Mini label="Win rate" value={`${played ? Math.min(100, Math.round((progress.totalWins / played) * 100)) : 0}%`} />
        <Mini label="Avg score" value={formatNumber(finished ? sum((s) => s.totalScore) / finished : 0)} />
        <Mini label="Total score" value={formatNumber(sum((s) => s.totalScore))} />
        <Mini label="High scores set" value={formatNumber(progress.newHighScores)} />
        <Mini label="Days played" value={formatNumber(progress.daysPlayed)} />
        <Mini label="Best day streak" value={`${bestStreak}d`} />
        <Mini label="Tapes played" value={`${PLAYABLE_IDS.filter((id) => stats[id].timesPlayed > 0).length}/${PLAYABLE_IDS.length}`} />
        <Mini label="Daily Tapes" value={formatNumber(progress.dailyPlayed)} />
        <Mini label={`${DAILY_TAPES}/${DAILY_TAPES} Daily days`} value={formatNumber(progress.sweeps)} />
        <Mini label="Best daily total" value={formatNumber(Math.max(0, ...progress.dailyTotals))} />
        <Mini label="Best daily tape" value={formatNumber(Math.max(0, ...progress.dailyBests))} />
        <Mini label="Modes won" value={`${progress.modesWon}/${Object.values(GAME_MODES).reduce((n, m) => n + m.length, 0)}`} />
        <Mini label="Warm-ups beaten" value={formatNumber(GAME_IDS.reduce((n, id) => n + progress.games[id].warmupBeats, 0))} />
        <Mini label="No-hint wins" value={formatNumber(progress.hintFreeWins)} />
        <Mini label="Best win streak" value={formatNumber(progress.bestWinStreak)} />
        <Mini label="No-Undo wins" value={formatNumber(progress.noUndoWins)} />
        <Mini label="Wins under 3 min" value={formatNumber(progress.quickWins)} />
        <Mini label="After-midnight games" value={formatNumber(progress.latePlays)} />
        <Mini label="Weekend days" value={formatNumber(progress.weekendDays)} />
        <Mini label="Hints used" value={formatNumber(sum((s) => s.totalHints))} />
        <Mini label="Moves" value={formatNumber(sum((s) => s.totalMoves))} />
        <Mini label="Launches" value={formatNumber(sum((s) => s.launches))} />
        <Mini label="Last played" value={relativeTime(lastPlayed)} />
        <SecretTimeTile label="Time played" seconds={sum((s) => s.totalSecondsPlayed)} />
      </div>
      {recent.length > 0 && (
        <div className="mt-3">
          <div className="mb-1 text-[10px] font-bold uppercase tracking-wider text-room-muted">Recent runs</div>
          <ul className="space-y-1">
            {recent.map((r, i) => (
              <li key={i} className="flex items-center justify-between gap-2 text-xs">
                <span className="w-14 shrink-0 text-room-muted">{relativeTime(r.at)}</span>
                <span className="flex-1 truncate">
                  {GAMES_BY_ID[r.id].shortTitle} · {r.cleared ? 'Won' : 'Ended'}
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
    </div>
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
