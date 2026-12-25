/**
 * MiniGameShell — the shared frame around every mini-game.
 *
 * Top HUD (glanceable): Room button, title + seed, Music, Dark Mode and Pause
 * buttons (How to play is on the Pause screen), Score / Moves / Time / Best.
 * Bottom action bar (thumb zone): Undo, Hint, game-specific actions, Options.
 * Overlays: How-to (first launch), Game Options sheet, Pause screen (v1.10:
 * hides the board and stops the clock), Victory with personal-best comparison
 * and last-5-runs trend.
 */
import { useEffect, useLayoutEffect, useMemo, useState, type ReactNode } from 'react';
import { getGame, FONT_CLASS } from '@/config/gamesRegistry';
import { CIRCUIT_TAPES, formatCircuitCode } from '@/config/circuits';
import type { GameOptions } from '@/games/types';
import type { GameSession } from '@/games/useGameSession';
import { useGameLaunch } from '@/games/launch';
import { useArcadeStore } from '@/store/useArcadeStore';
import { Icon, type IconName } from '@/components/ui/Icon';
import { HudTimer } from './shell/HudTimer';
import { GameOptionsSheet } from './shell/GameOptionsSheet';
import { HowToSheet } from './shell/HowToSheet';
import { VictoryOverlay } from './shell/VictoryOverlay';
import { themeStyle, useGameTheme } from './shell/theme';
import { feedback } from '@/utils/feedback';
import { toggleMusic } from '@/utils/music';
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
  /** Extra HUD chip (e.g. TriPeaks streak); replaces Time. */
  hudChip?: { label: string; value: ReactNode; highlight?: boolean };
  /** Replaces the Moves chip (e.g. Track Operator's right-platform streak). */
  movesChip?: { label: string; value: ReactNode; highlight?: boolean };
  /** Art shown on the victory card (Ten Crush doodle, Arrow reveal…). */
  victoryArt?: ReactNode;
  stuckMessage?: string;
  /** Hide the stuck banner (game shows its own affordance). */
  suppressStuck?: boolean;
  /** No Undo button (games where a move tells you something, like a word guess). */
  noUndo?: boolean;
  /** Let a finishing animation play (ms) before the results card slides up. */
  victoryDelay?: number;
}

export function MiniGameShell<S, O extends GameOptions>({
  session,
  children,
  onHint,
  actions = [],
  topSlot,
  hudChip,
  movesChip,
  victoryArt,
  stuckMessage = 'No moves left — try Undo or a new deal.',
  suppressStuck,
  victoryDelay = 0,
  noUndo,
}: MiniGameShellProps<S, O>) {
  const { gameId, exitToRoom } = useGameLaunch();
  const meta = getGame(gameId);
  const highScore = useArcadeStore((s) => s.stats[gameId].highScore);
  const seenHowTo = useArcadeStore((s) => s.seenHowTo.includes(gameId));
  const markHowToSeen = useArcadeStore((s) => s.markHowToSeen);
  const dark = useArcadeStore((s) => s.settings.gameDark);
  const music = useArcadeStore((s) => s.settings.music);
  const setSetting = useArcadeStore((s) => s.setSetting);

  const [optionsOpen, setOptionsOpen] = useState(false);
  const [howOpen, setHowOpen] = useState(!seenHowTo);
  const [resultHidden, setResultHidden] = useState(false);

  const theme = useGameTheme(meta.theme);
  const style = useMemo(() => themeStyle(theme), [theme]);

  // Expose the theme tokens to portaled sheets/overlays too, and tint the
  // browser/status bar to match the game while it's open.
  useLayoutEffect(() => {
    const root = document.documentElement;
    const entries = Object.entries(style) as [string, string][];
    entries.forEach(([k, v]) => root.style.setProperty(k, v));
    root.toggleAttribute('data-game-dark', dark);
    const meta = document.querySelector('meta[name="theme-color"]');
    const prevColor = meta?.getAttribute('content') ?? null;
    meta?.setAttribute('content', theme.surface);
    return () => {
      entries.forEach(([k]) => root.style.removeProperty(k));
      root.removeAttribute('data-game-dark');
      if (prevColor) meta?.setAttribute('content', prevColor);
    };
  }, [style, dark, theme.surface]);

  const [holdResult, setHoldResult] = useState(false);
  useEffect(() => {
    setResultHidden(false);
    if (!session.result || !victoryDelay) {
      setHoldResult(false);
      return;
    }
    setHoldResult(true);
    const t = window.setTimeout(() => setHoldResult(false), victoryDelay);
    return () => window.clearTimeout(t);
    // The delay is read once per finished run.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session.result]);

  const stuck = useMemo(
    () => !session.result && !suppressStuck && (session.engine.isStuck?.(session.state) ?? false),
    [session.engine, session.state, session.result, suppressStuck],
  );
  // Tap the banner to put it away; it comes back by itself the next time the board changes.
  const [stuckDismissedFor, setStuckDismissedFor] = useState<unknown>(null);
  const showStuck = stuck && stuckDismissedFor !== session.state;

  const beatingBest = highScore > 0 && session.score > highScore && !session.result;
  const fontClass = FONT_CLASS[meta.theme.font];

  const closeHowTo = () => {
    setHowOpen(false);
    markHowToSeen(gameId);
  };

  const bottomActions: ShellAction[] = [
    ...(noUndo ? [] : [{ id: 'undo', label: 'Undo', icon: 'undo' as IconName, onClick: session.undo, disabled: !session.canUndo, badge: session.undos > 0 ? session.undos : undefined }]),
    ...(onHint ? [{ id: 'hint', label: 'Hint', icon: 'bulb' as IconName, onClick: onHint, disabled: Boolean(session.result), badge: session.hints > 0 ? session.hints : undefined }] : []),
    ...actions,
    { id: 'options', label: 'Options', icon: 'sliders', onClick: () => setOptionsOpen(true) },
  ];

  return (
    <div
      className="fixed inset-0 flex flex-col overflow-hidden bg-game-bg text-game-ink transition-colors duration-300"
      style={style}
      onPointerDownCapture={session.markActive}
      data-game={gameId}
      data-dark={dark ? '' : undefined}
    >
      {/* ── HUD ─────────────────────────────────────────────── */}
      <header className="relative z-20 shrink-0 bg-game-surface/95 pt-[env(safe-area-inset-top)] shadow-[0_1px_0_rgb(var(--g-line))] backdrop-blur transition-colors duration-300">
        <div className="mx-auto flex h-12 max-w-[560px] items-center gap-1.5 px-2 md:max-w-[720px] lg:max-w-[980px]">
          <button
            type="button"
            onClick={() => {
              feedback('tap');
              exitToRoom();
            }}
            className="flex h-10 shrink-0 items-center gap-0.5 rounded-full bg-game-bg pl-1.5 pr-3 text-sm font-bold ring-1 ring-game-line active:scale-95"
            aria-label="Back to room (progress is saved)"
          >
            <Icon name="back" size={18} /> Room
          </button>
          <div className="min-w-0 flex-1 text-center leading-tight">
            <div className={cx('truncate text-[17px]', fontClass)}>{meta.title}</div>
            <button
              type="button"
              onClick={() => setOptionsOpen(true)}
              className="mx-auto flex items-center gap-1 font-crt text-[13px] uppercase tracking-wider text-game-muted"
              aria-label={session.circuit ? `Triple Feature ${formatCircuitCode(session.circuit.seed)}, tape ${session.circuit.leg + 1} of ${CIRCUIT_TAPES}. Open game options` : `Seed code ${session.shareCode}. Open game options`}
            >
              {session.circuit ? (
                <>
                  🎬 Tape {session.circuit.leg + 1}/{CIRCUIT_TAPES} · <span className="tracking-[0.14em] text-game-ink">{formatCircuitCode(session.circuit.seed)}</span>
                </>
              ) : (
                <>
                  {session.daily ? 'Daily · ' : 'Seed '}
                  <span className="tracking-[0.14em] text-game-ink">{session.shareCode}</span>
                </>
              )}
            </button>
          </div>
          <button
            type="button"
            onClick={toggleMusic}
            className={cx('grid h-10 w-10 shrink-0 place-items-center rounded-full ring-1 transition-colors active:scale-95', music ? 'bg-game-accent/15 text-game-accent ring-game-accent/50' : 'bg-game-bg ring-game-line')}
            aria-label={music ? 'Music on. Tap to turn it off' : 'Music off. Tap to play music'}
            aria-pressed={music}
            title="Music"
          >
            <Icon name={music ? 'sound' : 'muted'} size={18} />
          </button>
          <button
            type="button"
            onClick={() => {
              feedback('tap');
              setSetting('gameDark', !dark);
            }}
            className={cx('grid h-10 w-10 shrink-0 place-items-center rounded-full ring-1 transition-colors active:scale-95', dark ? 'bg-game-accent/15 text-game-accent ring-game-accent/50' : 'bg-game-bg ring-game-line')}
            aria-label={dark ? 'Dark Mode on — switch to the light palette' : 'Switch to low-glare Dark Mode'}
            aria-pressed={dark}
            title="Dark Mode"
          >
            <Icon name={dark ? 'moon' : 'sun'} size={19} />
          </button>
          <button
            type="button"
            onClick={() => {
              feedback('tap');
              session.setPaused(true);
            }}
            disabled={Boolean(session.result)}
            className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-game-bg ring-1 ring-game-line transition-opacity active:scale-95 disabled:opacity-35"
            aria-label="Pause"
            title="Pause"
          >
            <Icon name="pause" size={18} />
          </button>
        </div>
        <div className="mx-auto grid max-w-[560px] grid-cols-4 gap-1.5 px-2 pb-2 md:max-w-[720px] lg:max-w-[980px]">
          <HudChip label="Score" value={formatNumber(session.score)} />
          {movesChip ? <HudChip label={movesChip.label} value={movesChip.value} highlight={movesChip.highlight} /> : <HudChip label="Moves" value={formatNumber(session.moves)} />}
          {hudChip ? <HudChip label={hudChip.label} value={hudChip.value} highlight={hudChip.highlight} /> : <HudChip label="Time" value={<HudTimer timer={session.timer} />} />}
          <HudChip label={beatingBest ? 'New best!' : 'Best'} value={formatNumber(Math.max(highScore, beatingBest ? session.score : 0))} highlight={beatingBest} icon="trophy" />
        </div>
      </header>

      {topSlot && <div className="relative z-10 mx-auto w-full max-w-[560px] shrink-0 px-2 pt-2 md:max-w-[720px] lg:max-w-[980px]">{topSlot}</div>}

      {/* ── Board ───────────────────────────────────────────── */}
      <main className="relative min-h-0 flex-1 transition-[background] duration-300" style={{ background: theme.backdrop ?? theme.bg }}>
        <div className="mx-auto h-full w-full max-w-[560px] md:max-w-[720px] lg:max-w-[980px]">{children}</div>
        {showStuck && (
          <div className="pointer-events-none absolute inset-x-0 top-2 z-[1100] flex justify-center px-4">
            <button
              type="button"
              onClick={() => setStuckDismissedFor(session.state)}
              className="pointer-events-auto flex items-center gap-2 rounded-2xl bg-game-ink px-4 py-2.5 text-left text-sm font-semibold text-game-surface shadow-lift ring-2 ring-game-accent animate-pop-in"
              aria-label={`${stuckMessage} Tap to dismiss.`}
            >
              <Icon name="info" size={18} className="shrink-0" /> <span>{stuckMessage}</span>
              <Icon name="close" size={14} className="shrink-0 opacity-60" />
            </button>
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
        <div className="mx-auto flex max-w-[560px] items-stretch justify-around gap-1 px-2 pt-1.5 md:max-w-[720px] lg:max-w-[980px]">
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
              aria-label={
                a.id === 'hint'
                  ? `Hint${session.hints ? ` (${session.hints} used this run)` : ' — none used yet'}`
                  : a.id === 'undo'
                    ? `Undo${session.undos ? ` (${session.undos} used this run — each one lowers your score)` : ' — none used yet (no-undo bonus)'}`
                    : undefined
              }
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

      <GameOptionsSheet
        open={optionsOpen}
        onClose={() => setOptionsOpen(false)}
        meta={meta}
        engine={session.engine as never}
        options={session.options}
        shareCode={session.shareCode}
        daily={session.daily}
        circuit={session.circuit}
        canForfeit={session.moves > 0 && !session.result}
        onForfeit={() => session.forfeit()}
        onCircuitSheet={() => exitToRoom({ openCircuit: true })}
        onStart={(p) => session.newGame(p)}
      />
      {session.paused && !session.result && (
        <PauseScreen
          title={meta.title}
          fontClass={fontClass}
          score={session.score}
          moves={session.moves}
          timer={session.timer}
          onResume={() => {
            feedback('tap');
            session.setPaused(false);
          }}
          onHowTo={() => setHowOpen(true)}
          onRoom={() => {
            feedback('tap');
            exitToRoom();
          }}
        />
      )}
      <HowToSheet meta={meta} open={howOpen} onClose={closeHowTo} />
      {session.result && !resultHidden && !holdResult && (
        <VictoryOverlay
          meta={meta}
          result={session.result}
          art={victoryArt}
          onPlayAgain={() => session.newGame()}
          onRoom={() => exitToRoom()}
          onDaily={() => exitToRoom({ openDaily: true })}
          onCircuit={() => exitToRoom({ openCircuit: true })}
          onViewBoard={() => setResultHidden(true)}
        />
      )}
    </div>
  );
}

/** Covers the whole game (so the board can't be studied while the clock is stopped). */
function PauseScreen({
  title,
  fontClass,
  score,
  moves,
  timer,
  onResume,
  onHowTo,
  onRoom,
}: {
  title: string;
  fontClass: string;
  score: number;
  moves: number;
  timer: GameSession<unknown, GameOptions>['timer'];
  onResume: () => void;
  onHowTo: () => void;
  onRoom: () => void;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === ' ') onResume();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onResume]);
  return (
    <div className="absolute inset-0 z-40 flex flex-col bg-game-bg/95 pb-[max(env(safe-area-inset-bottom),12px)] pt-[env(safe-area-inset-top)] backdrop-blur-md animate-fade-in" role="dialog" aria-modal="true" aria-label="Paused">
      <button type="button" onClick={onResume} className="flex min-h-0 flex-1 flex-col items-center justify-center gap-3 px-6 text-center" aria-label="Resume">
        <span className="grid h-20 w-20 place-items-center rounded-full bg-game-surface text-game-accent shadow-lift ring-1 ring-game-line">
          <Icon name="pause" size={36} />
        </span>
        <span className="font-crt text-3xl uppercase tracking-[0.3em] text-game-muted">Paused</span>
        <span className={cx('text-2xl', fontClass)}>{title}</span>
        <span className="mt-1 flex gap-2">
          <PauseStat label="Time" value={<HudTimer timer={timer} />} />
          <PauseStat label="Score" value={formatNumber(score)} />
          <PauseStat label="Moves" value={formatNumber(moves)} />
        </span>
        <span className="text-xs text-game-muted">The clock is stopped. Your board is saved.</span>
      </button>
      <div className="mx-auto flex w-full max-w-[420px] flex-col gap-2 px-4">
        <button type="button" onClick={onResume} className="flex h-14 items-center justify-center gap-2 rounded-2xl bg-game-accent text-lg font-bold text-game-onAccent shadow-lift active:translate-y-px">
          <Icon name="play" size={20} /> Resume
        </button>
        <div className="grid grid-cols-2 gap-2">
          <button type="button" onClick={onHowTo} className="flex h-12 items-center justify-center gap-1.5 rounded-2xl bg-game-surface text-sm font-bold ring-1 ring-game-line active:translate-y-px">
            <Icon name="help" size={18} /> How to play
          </button>
          <button type="button" onClick={onRoom} className="flex h-12 items-center justify-center gap-1.5 rounded-2xl bg-game-surface text-sm font-bold ring-1 ring-game-line active:translate-y-px">
            <Icon name="back" size={18} /> Room
          </button>
        </div>
      </div>
    </div>
  );
}

function PauseStat({ label, value }: { label: string; value: ReactNode }) {
  return (
    <span className="flex min-w-[76px] flex-col items-center rounded-xl bg-game-surface px-3 py-1.5 ring-1 ring-game-line">
      <span className="text-[9px] font-bold uppercase tracking-wider text-game-muted">{label}</span>
      <span className="text-lg font-bold tabular-nums leading-tight">{value}</span>
    </span>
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
