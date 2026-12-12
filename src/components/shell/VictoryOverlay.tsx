import { useEffect, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import type { GameMeta } from '@/config/gamesRegistry';
import { FONT_CLASS, getGame } from '@/config/gamesRegistry';
import { CIRCUIT_NAME, CIRCUIT_TAPES, circuitFromSeed } from '@/config/circuits';
import { launchGame } from '@/app/router';
import { useArcadeStore } from '@/store/useArcadeStore';
import type { RunResult } from '@/games/useGameSession';
import { Confetti } from '@/components/ui/Confetti';
import { RunBars } from '@/components/ui/RunBars';
import { Icon } from '@/components/ui/Icon';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { formatMetric, formatNumber, formatTime, cx } from '@/utils/format';
import { LIGHT_HINT_MAX } from '@/games/hints';
import { UNDO_COST_PCT } from '@/games/undos';

function useCountUp(target: number, enabled: boolean, ms = 900): number {
  const [value, setValue] = useState(enabled ? 0 : target);
  useEffect(() => {
    if (!enabled) {
      setValue(target);
      return;
    }
    let raf = 0;
    const start = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / ms);
      const eased = 1 - Math.pow(1 - t, 3);
      setValue(Math.round(target * eased));
      if (t < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, enabled, ms]);
  return value;
}

interface Props {
  meta: GameMeta;
  result: RunResult;
  onPlayAgain: () => void;
  onRoom: () => void;
  /** Back to the room with the Daily Tape list open. */
  onDaily: () => void;
  /** Back to the room with the Triple Feature scorecard open. */
  onCircuit: () => void;
  onViewBoard: () => void;
  art?: ReactNode;
}

export function VictoryOverlay({ meta, result, onPlayAgain, onRoom, onDaily, onCircuit, onViewBoard, art }: Props) {
  const reduced = useReducedMotion();
  const score = useCountUp(result.score, !reduced);
  const { outcome } = result;
  const activeCircuit = useArcadeStore((s) => s.circuit);
  // A Triple Feature tape: point at the next unfinished tape (or the scorecard) instead of Play again.
  const circuitRef = result.circuit && activeCircuit?.seed === result.circuit.seed ? result.circuit : null;
  const nextLeg = circuitRef ? activeCircuit!.results.findIndex((r) => !r) : -1;
  const nextTape = circuitRef && nextLeg >= 0 ? circuitFromSeed(circuitRef.seed).legs[nextLeg] : null;
  const baseHeadline = outcome.isNewHighScore ? 'New high score!' : result.cleared ? 'You win!' : 'Game over';
  const headline = circuitRef ? `Tape ${circuitRef.leg + 1} of ${CIRCUIT_TAPES} done!` : baseHeadline;
  const prevBest = outcome.previousHighScore;
  const confettiColors = [meta.theme.accent, meta.theme.accent2, '#ffffff', meta.theme.ink, '#ffd166'];

  return createPortal(
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/45 backdrop-blur-[3px] animate-fade-up sm:items-center" role="dialog" aria-modal="true" aria-label={headline}>
      {(outcome.isNewHighScore || result.cleared) && <Confetti colors={confettiColors} count={outcome.isNewHighScore ? 170 : 90} />}
      <div className="relative mx-auto w-full max-w-[460px] rounded-t-[28px] bg-game-surface px-5 pb-[max(env(safe-area-inset-bottom),16px)] pt-5 text-game-ink shadow-2xl ring-1 ring-game-line animate-sheet-up sm:rounded-[28px]">
        <div className="text-center">
          <div className={cx('text-xs font-bold uppercase tracking-[0.25em] text-game-muted')}>
            {meta.title}
            {result.daily ? ' · Daily Tape' : ''}
            {circuitRef ? ` · 🎬 ${CIRCUIT_NAME}` : ''}
          </div>
          <h2 className={cx('mt-1 text-3xl leading-none', FONT_CLASS[meta.theme.font], outcome.isNewHighScore && 'text-game-accent')}>
            {outcome.isNewHighScore && <Icon name="sparkle" size={22} className="-mt-1 mr-1 inline" />}
            {headline}
          </h2>
        </div>

        {art && <div className="mx-auto mt-3 w-full max-w-[260px] overflow-hidden rounded-2xl ring-1 ring-game-line">{art}</div>}

        <div className="mt-4 flex items-end justify-between gap-4 rounded-2xl bg-game-bg/80 px-4 py-3 ring-1 ring-game-line">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-game-muted">Score</div>
            <div className="font-display text-4xl leading-none tabular-nums">{formatNumber(score)}</div>
            <div className="mt-1 text-xs font-semibold text-game-muted">
              {outcome.isNewHighScore
                ? prevBest > 0
                  ? `Beat your best by ${formatNumber(result.score - prevBest)}`
                  : 'First score on the board!'
                : `Best ${formatNumber(prevBest)} · ${formatNumber(prevBest - result.score + 1)} to beat`}
            </div>
          </div>
          <div className="text-game-accent">
            <div className="mb-1 text-right text-[10px] font-bold uppercase tracking-wider text-game-muted">Last 5</div>
            <RunBars runs={outcome.recentRuns} height={40} barClass="bg-game-accent" />
          </div>
        </div>

        {circuitRef && result.circuitScore && !result.circuitScore.counted && (
          <div className="mt-2 rounded-xl bg-game-accent/15 px-3 py-1.5 text-center text-xs font-semibold ring-1 ring-game-accent/50">
            Your first finish on this tape ({formatNumber(result.circuitScore.score)}) is the one that counts.
          </div>
        )}

        <HintBonusRow result={result} />
        <UndoRow result={result} />

        <div className="mt-3 grid grid-cols-5 gap-1.5 text-center">
          <Stat label="Time" value={formatTime(result.seconds)} />
          <Stat label="Moves" value={formatNumber(result.moves)} />
          <Stat label="Hints" value={result.hints === 0 ? '0 ✓' : formatNumber(result.hints)} highlight={result.hints === 0} />
          <Stat label="Undos" value={result.undos === 0 ? '0 ✓' : formatNumber(result.undos)} highlight={result.undos === 0} />
          <Stat label="Wins" value={formatNumber(outcome.stats.timesCleared)} />
        </div>

        {result.metrics.length > 0 && (
          <ul className="mt-3 space-y-1">
            {result.metrics.map((m) => {
              const improved = outcome.improvedMetrics.includes(m.key) || !outcome.previousMetrics[m.key];
              const best = outcome.stats.bestMetrics[m.key];
              return (
                <li key={m.key} className="flex items-center justify-between rounded-xl px-3 py-1.5 text-sm ring-1 ring-game-line">
                  <span className="font-semibold">{m.label}</span>
                  <span className="flex items-center gap-2 tabular-nums">
                    {formatMetric(m.value, m.format)}
                    {improved ? (
                      <span className="rounded-full bg-game-accent px-2 py-0.5 text-[10px] font-bold uppercase text-game-onAccent">New best</span>
                    ) : (
                      best && <span className="text-xs text-game-muted">best {formatMetric(best.value, best.format)}</span>
                    )}
                  </span>
                </li>
              );
            })}
          </ul>
        )}

        <div className="mt-4 flex gap-2">
          {/* The last Triple Feature tape goes home by way of the scorecard, so the who-won question never gets skipped. */}
          <button type="button" onClick={circuitRef && !nextTape ? onCircuit : onRoom} className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-game-bg ring-1 ring-game-line active:translate-y-px" aria-label="Back to room">
            <Icon name="home" />
          </button>
          <button type="button" onClick={onViewBoard} className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-game-bg ring-1 ring-game-line active:translate-y-px" aria-label="View the final board">
            <Icon name="grid" />
          </button>
          {circuitRef ? (
            nextTape ? (
              <button
                type="button"
                onClick={() => launchGame(nextTape.id, { kind: 'new', circuit: { seed: circuitRef.seed, leg: nextLeg } }, true)}
                className="flex h-14 min-w-0 flex-1 flex-col items-center justify-center rounded-2xl bg-game-accent px-2 font-bold leading-tight text-game-onAccent shadow-key active:translate-y-px"
              >
                <span className="flex items-center gap-1.5 text-base">
                  <Icon name="play" size={18} /> Next tape
                </span>
                <span className="max-w-full truncate text-[11px] opacity-90">{getGame(nextTape.id).title}</span>
              </button>
            ) : (
              <button type="button" onClick={onCircuit} className="flex h-14 flex-1 items-center justify-center gap-2 rounded-2xl bg-game-accent text-base font-bold text-game-onAccent shadow-key active:translate-y-px">
                🎬 Final scores
              </button>
            )
          ) : (
            <>
              <button type="button" onClick={onDaily} className="flex h-14 shrink-0 flex-col items-center justify-center rounded-2xl bg-game-bg px-3 text-[11px] font-bold uppercase leading-tight tracking-wide ring-1 ring-game-line active:translate-y-px" aria-label="Back to the Daily Tape list">
                <Icon name="flame" size={20} className="text-game-accent" />
                Daily
              </button>
              <button type="button" onClick={onPlayAgain} className="flex h-14 flex-1 items-center justify-center gap-2 rounded-2xl bg-game-accent text-lg font-bold text-game-onAccent shadow-key active:translate-y-px">
                <Icon name="play" /> Play again
              </button>
            </>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}

function Stat({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return (
    <div className={cx('rounded-xl py-2 ring-1', highlight ? 'bg-game-accent/15 ring-game-accent/60' : 'bg-game-bg/70 ring-game-line')}>
      <div className="text-[10px] font-bold uppercase tracking-wider text-game-muted">{label}</div>
      <div className="text-lg font-bold tabular-nums">{value}</div>
    </div>
  );
}

/** "💡 Hint-free bonus +25% … +312" — or a gentle nudge when no bonus applied. */
function HintBonusRow({ result }: { result: RunResult }) {
  const { hintBonus: b, hints } = result;
  const earned = b.points > 0;
  const hintFreeClear = result.cleared && hints === 0;
  return (
    <div
      className={cx(
        'mt-2 flex items-center justify-between gap-2 rounded-xl px-3 py-1.5 text-sm ring-1',
        b.tier === 'free' ? 'bg-game-accent/15 ring-game-accent/60' : 'ring-game-line',
      )}
    >
      <span className="flex min-w-0 items-center gap-1.5">
        <span aria-hidden="true">💡</span>
        <span className="truncate font-semibold">
          {b.tier === 'heavy' ? `${hints} hints · no bonus` : `${b.label} +${b.pct}%`}
          {hintFreeClear && <span className="ml-1.5 rounded-full bg-game-accent px-1.5 py-0.5 align-middle text-[10px] font-bold uppercase text-game-onAccent">Solved solo</span>}
        </span>
      </span>
      <span className="shrink-0 text-xs font-bold tabular-nums text-game-muted">
        {earned ? `+${formatNumber(b.points)}` : b.tier === 'heavy' ? `≤${LIGHT_HINT_MAX} for +10%` : '+0'}
      </span>
    </div>
  );
}

/** "⏮️ Undo-free bonus +20% … +250" — or the penalty when Undo was used. */
function UndoRow({ result }: { result: RunResult }) {
  const { undoAdjust: u, undos } = result;
  const free = u.tier === 'free';
  return (
    <div className={cx('mt-2 flex items-center justify-between gap-2 rounded-xl px-3 py-1.5 text-sm ring-1', free ? 'bg-game-accent/15 ring-game-accent/60' : 'ring-game-line')}>
      <span className="flex min-w-0 items-center gap-1.5">
        <span aria-hidden="true">⏮️</span>
        <span className="truncate font-semibold">{free ? `${u.label} +${u.pct}%` : `${undos} undo${undos === 1 ? '' : 's'} · ${u.pct}%`}</span>
      </span>
      <span className="shrink-0 text-xs font-bold tabular-nums text-game-muted">
        {free ? `+${formatNumber(u.points)}` : u.points === 0 ? `−${UNDO_COST_PCT}% each` : `−${formatNumber(Math.abs(u.points))}`}
      </span>
    </div>
  );
}
