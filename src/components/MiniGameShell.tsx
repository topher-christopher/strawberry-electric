/**
 * MiniGameShell — the shared frame around every mini-game.
 *
 * Top HUD (glanceable): Room button, title + seed, Score / Moves / Time / Best.
 * Bottom action bar (thumb zone): Undo, Hint, game-specific actions, New Deal.
 * Overlays: How-to (first launch), New Deal / seed sheet, Victory with
 * personal-best comparison and last-5-runs trend.
 */
import { useEffect, useLayoutEffect, useMemo, useState, type ReactNode } from 'react';
import { getGame, FONT_CLASS } from '@/config/gamesRegistry';
import type { GameOptions } from '@/games/types';
import type { GameSession } from '@/games/useGameSession';
import { useGameLaunch } from '@/games/launch';
import { useArcadeStore } from '@/store/useArcadeStore';
import { Icon, type IconName } from '@/components/ui/Icon';
import { HudTimer } from './shell/HudTimer';
import { NewGameSheet } from './shell/NewGameSheet';
import { HowToSheet } from './shell/HowToSheet';
import { VictoryOverlay } from './shell/VictoryOverlay';
import { themeStyle } from './shell/theme';
import { feedback } from '@/utils/feedback';
import { cx, formatNumber } from '@/utils/format';

export interface ShellAction {
  id: string;
  label: string;
  icon: IconName;
  onClick: () => void;
  disabled?: boolean;
  active?: boolean;
  badge?: string | number;
}

interface MiniGameShellProps<S, O extends GameOptions> {
  session: GameSession<S, O>;
  children: ReactNode;
  onHint?: () => void;
  actions?: ShellAction[];
  /** Rendered between the HUD and the board (e.g. Sudoku mode toggle). */
  topSlot?: ReactNode;
  /** Extra HUD chip (e.g. TriPeaks streak). */
  hudChip?: { label: string; value: ReactNode; highlight?: boolean };
  /** Art shown on the victory card (Ten Crush doodle, Arrow reveal…). */
  victoryArt?: ReactNode;
  stuckMessage?: string;
  /** Hide the stuck banner (game shows its own affordance). */
  suppressStuck?: boolean;
}

export function MiniGameShell<S, O extends GameOptions>({
  session,
  children,
  onHint,
  actions = [],
  topSlot,
  hudChip,
  victoryArt,
  stuckMessage = 'No moves left — try Undo or a new deal.',
  suppressStuck,
}: MiniGameShellProps<S, O>) {
  const { gameId, exitToRoom } = useGameLaunch();
  const meta = getGame(gameId);
  const highScore = useArcadeStore((s) => s.stats[gameId].highScore);
  const seenHowTo = useArcadeStore((s) => s.seenHowTo.includes(gameId));
  const markHowToSeen = useArcadeStore((s) => s.markHowToSeen);

  const [newOpen, setNewOpen] = useState(false);
  const [howOpen, setHowOpen] = useState(!seenHowTo);
  const [resultHidden, setResultHidden] = useState(false);

  const style = useMemo(() => themeStyle(meta.theme), [meta.theme]);

  // Expose the theme tokens to portaled sheets/overlays too.
  useLayoutEffect(() => {
    const root = document.documentElement;
    const entries = Object.entries(style) as [string, string][];
    entries.forEach(([k, v]) => root.style.setProperty(k, v));
    return () => entries.forEach(([k]) => root.style.removeProperty(k));
  }, [style]);

  useEffect(() => {
    setResultHidden(false);
  }, [session.result]);

  const stuck = useMemo(
    () => !session.result && !suppressStuck && (session.engine.isStuck?.(session.state) ?? false),
    [session.engine, session.state, session.result, suppressStuck],
  );

  const beatingBest = highScore > 0 && session.score > highScore && !session.result;
  const fontClass = FONT_CLASS[meta.theme.font];

  const closeHowTo = () => {
    setHowOpen(false);
    markHowToSeen(gameId);
  };

  const bottomActions: ShellAction[] = [
    { id: 'undo', label: 'Undo', icon: 'undo', onClick: session.undo, disabled: !session.canUndo },
    ...(onHint ? [{ id: 'hint', label: 'Hint', icon: 'bulb' as IconName, onClick: onHint, disabled: Boolean(session.result) }] : []),
    ...actions,
    { id: 'new', label: 'New', icon: 'shuffle', onClick: () => setNewOpen(true) },
  ];

  return (
    <div
      className="fixed inset-0 flex flex-col overflow-hidden bg-game-bg text-game-ink"
      style={style}
      onPointerDownCapture={session.markActive}
      data-game={gameId}
    >
      {/* ── HUD ─────────────────────────────────────────────── */}
      <header className="relative z-20 shrink-0 bg-game-surface/95 pt-[env(safe-area-inset-top)] shadow-[0_1px_0_rgb(var(--g-line))] backdrop-blur">
        <div className="mx-auto flex h-12 max-w-[560px] items-center gap-2 px-2">
          <button
            type="button"
            onClick={() => {
              feedback('tap');
              exitToRoom();
            }}
            className="flex h-10 items-center gap-0.5 rounded-full bg-game-bg pl-1.5 pr-3 text-sm font-bold ring-1 ring-game-line active:scale-95"
            aria-label="Back to room (progress is saved)"
          >
            <Icon name="back" size={18} /> Room
          </button>
          <div className="min-w-0 flex-1 text-center leading-tight">
            <div className={cx('truncate text-[17px]', fontClass)}>{meta.title}</div>
            <button
              type="button"
              onClick={() => setNewOpen(true)}
              className="mx-auto flex items-center gap-1 font-crt text-[13px] uppercase tracking-wider text-game-muted"
              aria-label={`Seed ${session.seedCode}. Open new deal options`}
            >
              CH {String(meta.channel).padStart(2, '0')} · {session.daily ? 'Daily ' : 'Seed '}
              <span className="tracking-[0.2em] text-game-ink">{session.seedCode}</span>
            </button>
          </div>
          <button type="button" onClick={() => setHowOpen(true)} className="grid h-10 w-10 place-items-center rounded-full bg-game-bg ring-1 ring-game-line active:scale-95" aria-label="How to play">
            <Icon name="help" size={20} />
          </button>
        </div>
        <div className="mx-auto grid max-w-[560px] grid-cols-4 gap-1.5 px-2 pb-2">
          <HudChip label="Score" value={formatNumber(session.score)} />
          <HudChip label="Moves" value={formatNumber(session.moves)} />
          {hudChip ? <HudChip label={hudChip.label} value={hudChip.value} highlight={hudChip.highlight} /> : <HudChip label="Time" value={<HudTimer timer={session.timer} />} />}
          <HudChip label={beatingBest ? 'New best!' : 'Best'} value={formatNumber(Math.max(highScore, beatingBest ? session.score : 0))} highlight={beatingBest} icon="trophy" />
        </div>
      </header>

      {topSlot && <div className="relative z-10 mx-auto w-full max-w-[560px] shrink-0 px-2 pt-2">{topSlot}</div>}

      {/* ── Board ───────────────────────────────────────────── */}
      <main className="relative min-h-0 flex-1" style={{ background: meta.theme.backdrop }}>
        <div className="mx-auto h-full w-full max-w-[560px]">{children}</div>
        {stuck && (
          <div className="pointer-events-none absolute inset-x-0 bottom-2 z-10 flex justify-center px-4">
            <div className="pointer-events-auto flex items-center gap-2 rounded-full bg-game-ink px-4 py-2 text-sm font-semibold text-game-surface shadow-lift animate-fade-up">
              <Icon name="info" size={16} /> {stuckMessage}
            </div>
          </div>
        )}
        {session.result && resultHidden && (
          <div className="absolute inset-x-0 bottom-3 z-10 flex justify-center">
            <button type="button" onClick={() => setResultHidden(false)} className="flex h-12 items-center gap-2 rounded-full bg-game-accent px-5 font-bold text-game-onAccent shadow-lift animate-pop-in">
              <Icon name="trophy" size={18} /> Results
            </button>
          </div>
        )}
      </main>

      {/* ── Thumb-zone action bar ───────────────────────────── */}
      <nav className="relative z-20 shrink-0 bg-game-surface/95 pb-[max(env(safe-area-inset-bottom),6px)] shadow-[0_-1px_0_rgb(var(--g-line))] backdrop-blur" aria-label="Game actions">
        <div className="mx-auto flex max-w-[560px] items-stretch justify-around gap-1 px-2 pt-1.5">
          {bottomActions.map((a) => (
            <button
              key={a.id}
              type="button"
              onClick={() => {
                if (a.disabled) return;
                a.onClick();
              }}
              disabled={a.disabled}
              aria-pressed={a.active}
              className={cx(
                'relative flex min-h-[54px] min-w-[56px] flex-1 flex-col items-center justify-center gap-0.5 rounded-2xl text-[11px] font-bold uppercase tracking-wide transition',
                a.active ? 'bg-game-accent text-game-onAccent' : 'active:bg-game-bg',
                a.disabled && 'opacity-35',
              )}
            >
              <Icon name={a.icon} size={22} />
              {a.label}
              {a.badge !== undefined && (
                <span className="absolute right-2 top-1 min-w-[18px] rounded-full bg-game-accent2 px-1 text-[10px] leading-[18px] text-game-surface">{a.badge}</span>
              )}
            </button>
          ))}
        </div>
      </nav>

      <NewGameSheet
        open={newOpen}
        onClose={() => setNewOpen(false)}
        engine={session.engine as never}
        options={session.options}
        seedCode={session.seedCode}
        daily={session.daily}
        onStart={(p) => session.newGame(p)}
      />
      <HowToSheet meta={meta} open={howOpen} onClose={closeHowTo} />
      {session.result && !resultHidden && (
        <VictoryOverlay
          meta={meta}
          result={session.result}
          art={victoryArt}
          onPlayAgain={() => session.newGame()}
          onRoom={exitToRoom}
          onViewBoard={() => setResultHidden(true)}
        />
      )}
    </div>
  );
}

function HudChip({ label, value, highlight, icon }: { label: string; value: ReactNode; highlight?: boolean; icon?: IconName }) {
  return (
    <div className={cx('flex flex-col items-center justify-center rounded-xl py-1 ring-1 transition-colors', highlight ? 'bg-game-accent text-game-onAccent ring-game-accent animate-pulse-soft' : 'bg-game-bg/70 ring-game-line')}>
      <span className={cx('flex items-center gap-0.5 text-[9px] font-bold uppercase tracking-wider', highlight ? 'opacity-90' : 'text-game-muted')}>
        {icon && <Icon name={icon} size={10} strokeWidth={2.5} />}
        {label}
      </span>
      <span className="text-[15px] font-bold leading-tight tabular-nums">{value}</span>
    </div>
  );
}
