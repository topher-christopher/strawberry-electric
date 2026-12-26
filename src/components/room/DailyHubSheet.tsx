/**
 * Today's Daily Tape Hub (tap the 🔥 streak pill). Each calendar day puts nine
 * tapes on the Daily lineup — same tapes, seed and mode on every device — and
 * this sheet tracks today's score per tape, ★ NEW RECORD runs, and the combined
 * total, with a shareable "Be Kind, Rewind" Daily receipt.
 *
 * v1.10: each tape shows the number that matters for it (time, longest streak,
 * biggest pop, streak, moves vs par, coach match…; see the engines'
 * `headline`). Bento shows moves and time; Spider and Sudoku show their time plus a
 * `no hints ✓` when they used none (a hint count is never shown).
 */
import { useMemo } from 'react';
import { GAMES_BY_ID } from '@/config/gamesRegistry';
import type { GameId } from '@/config/gameIds';
import { seasonDay } from '@/config/seasons';
import { Sheet } from '@/components/ui/Sheet';
import { Icon } from '@/components/ui/Icon';
import { GameMotif } from '@/components/fallbacks/GameMotif';
import { dailyRecords, headlineValue, useArcadeStore, type DailyEntry } from '@/store/useArcadeStore';
import { dailySeedCode, dayKey } from '@/utils/seededRandom';
import { DAILY_TAPES, dailyLineup, dailyModeFor } from '@/utils/daily';
import { formatDuration, formatNumber, cx } from '@/utils/format';
import { useReceiptShare } from '@/hooks/useReceiptShare';
import type { ReceiptLine, ReceiptSpec } from '@/utils/receiptImage';
import { ReceiptCard, ReceiptRule, copyReceipt, useSigned } from './ReceiptCard';

export function useToday() {
  const today = dayKey();
  const entries = (useArcadeStore((s) => s.dailyScores[today]) ?? {}) as Partial<Record<GameId, DailyEntry>>;
  const streak = useArcadeStore((s) => s.days.streak);
  const dailyLog = useArcadeStore((s) => s.dailyLog);
  const lineup = dailyLineup(today);
  const played = lineup.filter((id) => entries[id]);
  const total = played.reduce((sum, id) => sum + (entries[id]?.score ?? 0), 0);
  const won = played.filter((id) => entries[id]?.cleared).length;
  const records = played.filter((id) => entries[id]?.newRecord).length;
  /** Play time on today's tapes (runs from before v1.10 didn't keep it). */
  const seconds = played.reduce((sum, id) => sum + (entries[id]?.seconds ?? 0), 0);
  // The all-time best day before today, so beating it today can light up.
  const before = useMemo(() => dailyRecords(dailyLog, today), [dailyLog, today]);
  const newHigh = total > 0 && total > before.bestTotal;
  const bestTotal = Math.max(before.bestTotal, total);
  return { entries, streak, lineup, played, total, won, records, seconds, before, newHigh, bestTotal };
}

/** The number a played tape shows: its headline stat, or its hints for tapes without one. */
export interface DailyStatLine {
  label: string;
  value: string;
  detail?: string;
  /** Hint-free (shown green). */
  good?: boolean;
}

export function dailyStatLine(e: DailyEntry | undefined): DailyStatLine | null {
  if (!e) return null;
  if (e.stat) {
    const noHints = e.stat.hintCheck && e.hints === 0;
    return { label: e.stat.label, value: headlineValue(e.stat), detail: noHints ? [e.stat.detail, 'no hints ✓'].filter(Boolean).join(' · ') : e.stat.detail, good: noHints };
  }
  if (e.hints === undefined) return null;
  // Older runs without a headline: only the good news (a hint count isn't worth a line).
  return e.hints === 0 ? { label: 'No hints', value: '✓' } : null;
}

/** `TIME: 4:12` · `RIGHT PLATFORM: 93% · 41/44 TRAINS` (receipt). */
function receiptStat(e: DailyEntry | undefined): string | null {
  const line = dailyStatLine(e);
  if (!line) return null;
  return `${line.label}: ${line.value}${line.detail ? ` · ${line.detail}` : ''}`.toUpperCase();
}

function prettyDate(d = new Date()): string {
  return d.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
}

interface HubProps {
  open: boolean;
  onClose: () => void;
  onPlayDaily: (id: GameId) => void;
  onShareReceipt: () => void;
}

export function DailyHubSheet({ open, onClose, onPlayDaily, onShareReceipt }: HubProps) {
  const { entries, streak, lineup, played, total, records, before, newHigh, bestTotal } = useToday();

  return (
    <Sheet
      open={open}
      onClose={onClose}
      tall
      title={
        <span className="flex items-center gap-2 font-display text-base tracking-wide">
          <Icon name="flame" className="text-orange-400" /> Today&apos;s Daily Tapes
        </span>
      }
      footer={
        <button type="button" onClick={onShareReceipt} className="mb-1 flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-room-accent text-base font-bold text-white shadow-key active:translate-y-px">
          <Icon name="share" /> Share Daily Receipt
        </button>
      }
    >
      <div className="grid grid-cols-3 gap-2">
        <Stat label={prettyDate()} value={`🔥 ${streak}`} sub={`day streak`} />
        <Stat label="Played" value={`${played.length}/${DAILY_TAPES}`} sub={played.length === DAILY_TAPES ? 'all done!' : 'daily tapes'} />
        <Stat
          label="Daily total"
          value={formatNumber(total)}
          sub={newHigh ? (before.bestTotal > 0 ? '★ New high score!' : '★ First high score!') : bestTotal > 0 ? `HI ${formatNumber(bestTotal)}` : 'high score: —'}
          highlight={newHigh}
          aria={newHigh ? `Today's total ${total} is a new all-time high` : `Today's total ${total}. All-time high ${bestTotal}${before.bestTotalDay ? `, set ${seasonDay(before.bestTotalDay)}` : ''}`}
        />
      </div>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-room-ink/10">
        <div className="h-full rounded-full bg-gradient-to-r from-orange-400 to-room-accent transition-[width] duration-500" style={{ width: `${(played.length / DAILY_TAPES) * 100}%` }} />
      </div>
      <div className="mt-1.5 flex items-center justify-between gap-2 text-[11px] font-semibold">
        <span className={records ? 'text-[#ffd166]' : 'text-room-muted'}>{records ? `★ ${records} tape record${records > 1 ? 's' : ''} today` : '★ = beat a tape’s best'}</span>
        <span className="shrink-0 text-room-muted">
          {newHigh
            ? `${before.bestTotal > 0 ? `+${formatNumber(total - before.bestTotal)} over your best` : 'Your first Daily day!'}`
            : before.bestTotalDay
              ? `Best day ${formatNumber(before.bestTotal)} · ${seasonDay(before.bestTotalDay)} · ${formatNumber(before.bestTotal - total + 1)} to beat`
              : ''}
        </span>
      </div>
      <p className="mt-1 text-[11px] text-room-muted">
        Same tape on every device today · code <span className="font-mono font-bold tracking-wider text-room-ink">{dailySeedCode()}</span>. Nine tapes a day, picked fresh each morning. Play all nine to fill the receipt.
      </p>

      <ol className="mt-3 space-y-2 pb-2">
        {lineup.map((id) => {
          const g = GAMES_BY_ID[id];
          const entry = entries[g.id];
          const mode = entry?.mode || dailyModeFor(g.id).label;
          const stat = dailyStatLine(entry);
          return (
            <li key={g.id} className={cx('flex items-center gap-2.5 rounded-2xl p-2.5 ring-1', entry?.newRecord ? 'bg-[#ffd166]/10 ring-[#ffd166]/60' : 'bg-room-ink/5 ring-room-line/60')}>
              <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl" style={{ background: g.theme.bg }}>
                <GameMotif id={g.id} size={32} />
              </div>
              <div className="min-w-0 flex-1">
                <div className="truncate text-[15px] font-bold leading-tight">{g.title}</div>
                <div className="truncate text-xs text-room-muted">Mode: {mode}</div>
                {stat && (
                  <div className="truncate text-xs">
                    <span className="text-room-muted">{stat.label} </span>
                    <span className="font-bold tabular-nums text-room-ink">{stat.value}</span>
                    {stat.detail && <span className={stat.good ? 'font-semibold text-emerald-500' : 'text-room-muted'}> · {stat.detail}</span>}
                  </div>
                )}
              </div>
              {entry ? (
                <button type="button" onClick={() => onPlayDaily(g.id)} className="flex shrink-0 flex-col items-end gap-0.5 text-right" aria-label={`${g.title}: ${entry.score} today. Tap to replay the Daily Tape`}>
                  <span className="font-crt text-[22px] leading-none tabular-nums">{formatNumber(entry.score)}</span>
                  {entry.newRecord ? (
                    <span className="daily-record rounded-full bg-[#ffd166] px-1.5 py-px text-[10px] font-black uppercase tracking-wide text-[#3b2a00]">★ New record!</span>
                  ) : (
                    <span className="text-[10px] font-bold uppercase tracking-wide text-room-muted">{entry.cleared ? 'won ✓' : 'played'}</span>
                  )}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onPlayDaily(g.id)}
                  className="flex h-10 shrink-0 items-center gap-1 rounded-xl bg-room-ink px-3 text-xs font-bold text-room-panel shadow-key active:translate-y-px"
                >
                  <Icon name="play" size={12} /> Play Daily
                </button>
              )}
            </li>
          );
        })}
      </ol>
    </Sheet>
  );
}

function Stat({ label, value, sub, highlight, aria }: { label: string; value: string; sub: string; highlight?: boolean; aria?: string }) {
  return (
    <div className={cx('rounded-2xl px-2 py-2.5 text-center ring-1', highlight ? 'daily-record bg-[#ffd166]/10 ring-[#ffd166]/60' : 'bg-room-ink/5 ring-room-line/60')} aria-label={aria} role={aria ? 'group' : undefined}>
      <div className="truncate text-[10px] font-bold uppercase tracking-wider text-room-muted">{label}</div>
      <div className="font-crt text-[24px] leading-none tabular-nums">{value}</div>
      <div className={cx('mt-0.5 truncate text-[10px]', highlight ? 'font-bold text-[#ffd166]' : 'text-room-muted')}>{sub}</div>
    </div>
  );
}

export function DailyReceiptSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { entries, streak, lineup, played, total, won, records, seconds, newHigh, bestTotal } = useToday();
  const who = useSigned();
  const date = new Date().toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
  const spec: ReceiptSpec = {
    title: 'DAILY TAPE RECEIPT',
    date,
    who,
    lines: [
      { kind: 'pair', left: 'STREAK', right: `🔥 ${streak} DAY${streak === 1 ? '' : 'S'}` },
      { kind: 'pair', left: 'TAPES RENTED', right: `${played.length}/${DAILY_TAPES}` },
      { kind: 'rule' },
      ...lineup.map((id): ReceiptLine => {
        const g = GAMES_BY_ID[id];
        const e = entries[id];
        const subs = [`MODE: ${(e?.mode || dailyModeFor(id).label).toUpperCase()}`];
        const stat = receiptStat(e);
        if (stat) subs.push(stat);
        return { kind: 'item', lead: String(g.channel).padStart(2, '0'), title: g.title.toUpperCase(), subs, mark: e?.newRecord ? '★ NEW RECORD' : undefined, right: e ? formatNumber(e.score) : '—', dim: !e };
      }),
      { kind: 'rule' },
      { kind: 'pair', left: 'TAPES WON', right: `${won}/${played.length}` },
      ...(seconds > 0 ? [{ kind: 'pair', left: 'TIME ON TAPE', right: formatDuration(seconds).toUpperCase() } as ReceiptLine] : []),
      ...(records > 0 ? [{ kind: 'pair', left: 'TAPE RECORDS', right: `★ ${records}`, color: '#c2185b' } as ReceiptLine] : []),
      { kind: 'rule' },
      { kind: 'pair', left: 'TOTAL DAILY SCORE', right: formatNumber(total), size: 23 },
      newHigh ? { kind: 'text', text: '★ NEW ALL-TIME HIGH ★', size: 18, color: '#c2185b' } : { kind: 'pair', left: 'ALL-TIME HIGH', right: formatNumber(bestTotal), size: 17 },
    ],
    footer: `DAILY CODE ${dailySeedCode()}`,
  };

  const text = [
    `🍓⚡ Strawberry Electric — ${who.name}'s Daily Tapes ${dayKey()}`,
    `🔥 ${streak}-day streak · ${played.length}/${DAILY_TAPES} tapes`,
    ...lineup.map((id) => {
      const e = entries[id];
      const stat = dailyStatLine(e);
      return `${e ? (e.newRecord ? '★' : '▶') : '·'} ${GAMES_BY_ID[id].title} (${e?.mode || dailyModeFor(id).label}) — ${e ? formatNumber(e.score) : '—'}${stat ? ` · ${stat.label.toLowerCase()} ${stat.value}${stat.detail ? ` (${stat.detail})` : ''}` : ''}`;
    }),
    `✓ ${won}/${played.length} won${seconds > 0 ? ` · ⏱ ${formatDuration(seconds)} on tape` : ''}${records > 0 ? ` · ★ ${records} record${records > 1 ? 's' : ''}` : ''}`,
    `TOTAL DAILY SCORE: ${formatNumber(total)}${newHigh ? ' ★ new all-time high' : ` (high ${formatNumber(bestTotal)})`}`,
  ].join('\n');
  const { share, ready } = useReceiptShare(spec, open, `daily-tapes-${dayKey()}.png`, text);

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Daily receipt"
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
      <p className="mb-3 text-xs text-room-muted">Share sends this receipt as a picture (great for texts). The copy button grabs it as text.</p>
      <ReceiptCard title="DAILY TAPE RECEIPT" date={date} who={who}>
        <div className="flex justify-between text-[16px] leading-none">
          <span>STREAK</span>
          <span>🔥 {streak} DAY{streak === 1 ? '' : 'S'}</span>
        </div>
        <div className="mt-1 flex justify-between text-[16px] leading-none">
          <span>TAPES RENTED</span>
          <span>
            {played.length}/{DAILY_TAPES}
          </span>
        </div>
        <ReceiptRule />
        <ol className="space-y-1.5">
          {lineup.map((id) => {
            const g = GAMES_BY_ID[id];
            const e = entries[g.id];
            return (
              <li key={g.id} className={cx('flex items-start gap-2', !e && 'opacity-45')}>
                <span className="w-6 shrink-0 text-[15px] leading-tight">{String(g.channel).padStart(2, '0')}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[16px] leading-none">{g.title.toUpperCase()}</span>
                  <span className="block truncate text-[13px] leading-tight opacity-70">MODE: {(e?.mode || dailyModeFor(g.id).label).toUpperCase()}</span>
                  {receiptStat(e) && <span className="block truncate text-[13px] leading-tight opacity-80">{receiptStat(e)}</span>}
                  {e?.newRecord && <span className="text-[13px] leading-none text-[#c2185b]">★ NEW RECORD</span>}
                </span>
                <span className="shrink-0 text-right text-[17px] leading-none tabular-nums">{e ? formatNumber(e.score) : '—'}</span>
              </li>
            );
          })}
        </ol>
        <ReceiptRule />
        <div className="flex justify-between text-[16px] leading-none">
          <span>TAPES WON</span>
          <span className="tabular-nums">
            {won}/{played.length}
          </span>
        </div>
        {seconds > 0 && (
          <div className="mt-1 flex justify-between text-[16px] leading-none">
            <span>TIME ON TAPE</span>
            <span className="tabular-nums">{formatDuration(seconds).toUpperCase()}</span>
          </div>
        )}
        {records > 0 && (
          <div className="mt-1 flex justify-between text-[16px] leading-none text-[#c2185b]">
            <span>TAPE RECORDS</span>
            <span className="tabular-nums">★ {records}</span>
          </div>
        )}
        <ReceiptRule />
        <div className="flex items-baseline justify-between text-[19px] leading-none">
          <span>TOTAL DAILY SCORE</span>
          <span className="tabular-nums">{formatNumber(total)}</span>
        </div>
        {newHigh ? (
          <div className="mt-1 text-center text-[15px] leading-none text-[#c2185b]">★ NEW ALL-TIME HIGH ★</div>
        ) : (
          <div className="mt-1 flex justify-between text-[15px] leading-none opacity-80">
            <span>ALL-TIME HIGH</span>
            <span className="tabular-nums">{formatNumber(bestTotal)}</span>
          </div>
        )}
      </ReceiptCard>
    </Sheet>
  );
}
