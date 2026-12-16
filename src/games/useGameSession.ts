/**
 * useGameSession — the shared brain behind every mini-game.
 *
 * Owns: the current state + undo history, seed/daily/options, autosave &
 * resume, the idle-aware run timer, move counting, play/clear analytics, and
 * end-of-run scoring. Game components stay focused on rules and rendering:
 * they call `session.apply(nextState)` for every move.
 */
import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import { getGame } from '@/config/gamesRegistry';
import { modeKeyFor } from '@/config/gameModes';
import { arcade, type MetricReport, type RunOutcome } from '@/store/useArcadeStore';
import { clearSave, latestSave, readSave, slotKey, writeSave, type SaveFile } from '@/store/saves';
import { dailySeedCode, randomSeedCode, rngFromCode } from '@/utils/seededRandom';
import { dailyModeFor, isDailyTape } from '@/utils/daily';
import { circuitFromSeed } from '@/config/circuits';
import { formatShareCode } from '@/utils/shareCode';
import { feedback } from '@/utils/feedback';
import { useGameLaunch, type CircuitRef, type LaunchIntent } from './launch';
import { decodeOptions, encodeOptions } from './shareCode';
import { hintBonus, type HintBonus } from './hints';
import { undoAdjust, type UndoAdjust } from './undos';
import type { GameEngine, GameOptions } from './types';

export interface RunResult {
  cleared: boolean;
  /** Final score, including the hint bonus and the Undo bonus / penalty. */
  score: number;
  /** The game's own score before the hint and Undo adjustments. */
  baseScore: number;
  hints: number;
  hintBonus: HintBonus;
  undos: number;
  undoAdjust: UndoAdjust;
  moves: number;
  seconds: number;
  metrics: MetricReport[];
  outcome: RunOutcome;
  seedCode: string;
  daily: boolean;
  /** The Triple Feature tape this run was (null for an ordinary game). */
  circuit: CircuitRef | null;
  /** What the Triple Feature kept for this tape: the first finish counts. */
  circuitScore: { counted: boolean; score: number } | null;
}

interface Snapshot<S> {
  state: S;
  moves: number;
}

interface SessionData<S, O extends GameOptions> {
  slot: string;
  options: O;
  seedCode: string;
  daily: boolean;
  circuit: CircuitRef | null;
  state: S;
  history: Snapshot<S>[];
  moves: number;
  /** Hints revealed this run (Undo never rewinds it). */
  hints: number;
  /** Undos used this run. */
  undos: number;
  counted: boolean;
  result: RunResult | null;
  dealKey: number;
}

export interface NewGameParams<O extends GameOptions> {
  seedCode?: string;
  daily?: boolean;
  options?: Partial<O>;
  /** Replay the current deal from the start. */
  restart?: boolean;
  /** Switching variant (e.g. Sudoku mode): resume that variant's save if one exists. */
  resumeIfSaved?: boolean;
  /** Option suffix from a channel-prefixed share code; overrides `options` with defaults + suffix. */
  shareOpts?: string;
}

export interface RunTimerHandle {
  get: () => number;
  subscribe: (cb: () => void) => () => void;
}

export interface GameSession<S, O extends GameOptions> {
  engine: GameEngine<S, O>;
  state: S;
  options: O;
  seedCode: string;
  /** Shareable channel-prefixed code for this exact board, e.g. `03-WMT7` or `11-K9P2-9M`. */
  shareCode: string;
  daily: boolean;
  /** The Triple Feature tape being played, if any. */
  circuit: CircuitRef | null;
  moves: number;
  /** Hints used this run. */
  hints: number;
  /** Undos used this run (each one lowers the final score; none earns a bonus). */
  undos: number;
  score: number;
  canUndo: boolean;
  result: RunResult | null;
  /** Increments on every new deal / resume — key local UI state on it. */
  dealKey: number;
  /**
   * Commit a move. `snapshot: false` skips the Undo history (real-time games
   * like Next Train's Flow tick through here many times a second).
   */
  apply: (next: S, opts?: { countMove?: boolean; snapshot?: boolean }) => void;
  /** End the run now and score what's on the board (Triple Feature "end this tape", Flow "clock out"). */
  forfeit: (cleared?: boolean) => void;
  /** Call whenever the Hint button actually reveals something (before any `apply`). */
  noteHint: () => void;
  undo: () => void;
  newGame: (params?: NewGameParams<O>) => void;
  timer: RunTimerHandle;
  markActive: () => void;
  /** The Pause screen is up: the clock is stopped (real-time games stop their sim too). */
  paused: boolean;
  setPaused: (paused: boolean) => void;
}

const HISTORY_CAP = 300;
const SAVED_HISTORY_CAP = 40;
/** Timer pauses after this long without input — couch-friendly. */
const IDLE_MS = 90_000;

class RunTimer implements RunTimerHandle {
  seconds = 0;
  running = false;
  /** Pause screen up: no ticking, whatever the run state. */
  paused = false;
  pending = 0;
  lastInput = Date.now();
  private listeners = new Set<() => void>();

  get = () => this.seconds;

  subscribe = (cb: () => void) => {
    this.listeners.add(cb);
    return () => {
      this.listeners.delete(cb);
    };
  };

  reset(seconds: number, running: boolean) {
    this.seconds = seconds;
    this.running = running;
    this.emit();
  }

  tick() {
    if (!this.running || this.paused) return;
    if (typeof document !== 'undefined' && document.visibilityState !== 'visible') return;
    if (Date.now() - this.lastInput > IDLE_MS) return;
    this.seconds += 1;
    this.pending += 1;
    this.emit();
  }

  private emit() {
    this.listeners.forEach((l) => l());
  }
}

function resolveOptions<S, O extends GameOptions>(engine: GameEngine<S, O>, ...layers: Array<Partial<GameOptions> | null | undefined>): O {
  const out: GameOptions = { ...engine.defaultOptions };
  for (const layer of layers) {
    if (!layer) continue;
    for (const key of Object.keys(engine.defaultOptions)) {
      const value = layer[key];
      if (typeof value !== 'string') continue;
      const def = engine.optionDefs?.find((d) => d.key === key);
      if (def && !def.choices.some((c) => c.value === value)) continue;
      out[key] = value;
    }
  }
  return out as O;
}

function slotFor<S, O extends GameOptions>(engine: GameEngine<S, O>, options: O): string {
  return slotKey(engine.id, engine.variantOf?.(options));
}

export function shareCodeFor<S, O extends GameOptions>(engine: GameEngine<S, O>, options: O, seedCode: string): string {
  return formatShareCode(getGame(engine.id).channel, seedCode, encodeOptions(engine, options));
}

/** Today's Daily Tape options: game defaults + the date's daily mode (identical on every device). */
function dailyOptions<S, O extends GameOptions>(engine: GameEngine<S, O>): O {
  return resolveOptions(engine, dailyModeFor(engine.id).options);
}

function sharedOptions<S, O extends GameOptions>(engine: GameEngine<S, O>, suffix: string): O {
  return resolveOptions(engine, decodeOptions(engine, suffix) as Partial<GameOptions> | null);
}

function saltFor(engine: { id: string; optionDefs?: { key: string; cosmetic?: boolean }[] }, options: GameOptions): string {
  const cosmetic = new Set((engine.optionDefs ?? []).filter((d) => d.cosmetic).map((d) => d.key));
  const opts = Object.keys(options)
    .filter((k) => !cosmetic.has(k))
    .sort()
    .map((k) => `${k}=${options[k]}`)
    .join('&');
  return `${engine.id}|${opts}`;
}

function deal<S, O extends GameOptions>(engine: GameEngine<S, O>, options: O, seedCode: string, daily: boolean, dealKey: number, circuit: CircuitRef | null = null): SessionData<S, O> {
  const rng = rngFromCode(seedCode, saltFor(engine, options));
  return {
    slot: slotFor(engine, options),
    options,
    seedCode,
    daily,
    circuit,
    state: engine.create(rng, options),
    history: [],
    moves: 0,
    hints: 0,
    undos: 0,
    counted: false,
    result: null,
    dealKey,
  };
}

function fromSave<S, O extends GameOptions>(engine: GameEngine<S, O>, save: SaveFile | null, dealKey: number): { data: SessionData<S, O>; seconds: number } | null {
  if (!save || save.version !== engine.saveVersion || save.gameId !== engine.id) return null;
  const options = resolveOptions(engine, save.options);
  return {
    data: {
      slot: save.slot,
      options,
      seedCode: save.seedCode,
      daily: save.daily,
      circuit: save.circuit && typeof save.circuit.seed === 'string' ? save.circuit : null,
      state: save.state as S,
      history: (save.history ?? []) as Snapshot<S>[],
      moves: save.moves,
      hints: typeof save.hints === 'number' ? save.hints : 0,
      undos: typeof save.undos === 'number' ? save.undos : 0,
      counted: save.counted,
      result: null,
      dealKey,
    },
    seconds: save.seconds,
  };
}

function initialSession<S, O extends GameOptions>(engine: GameEngine<S, O>, intent: LaunchIntent): { data: SessionData<S, O>; seconds: number } {
  const lastOptions = arcade().stats[engine.id]?.lastOptions;
  if (intent.kind === 'resume') {
    const options = resolveOptions(engine, lastOptions);
    const resumed = fromSave(engine, readSave(slotFor(engine, options)), 0) ?? fromSave(engine, latestSave(engine.id), 0);
    if (resumed) return resumed;
    return { data: deal(engine, options, randomSeedCode(), false, 0), seconds: 0 };
  }
  if (intent.circuit) {
    const leg = circuitFromSeed(intent.circuit.seed).legs[intent.circuit.leg];
    if (leg?.id === engine.id) {
      const ref = intent.circuit;
      const options = resolveOptions(engine, leg.mode.options);
      const existing = readSave(slotFor(engine, options));
      if (existing?.circuit?.seed === ref.seed && existing.circuit.leg === ref.leg) {
        const resumed = fromSave(engine, existing, 0);
        if (resumed) return resumed;
      }
      return { data: deal(engine, options, leg.seed, false, 0, ref), seconds: 0 };
    }
  }
  // A tape that isn't on today's Daily lineup just deals an ordinary new game.
  if (intent.daily && isDailyTape(engine.id)) {
    const options = dailyOptions(engine);
    const today = dailySeedCode();
    const existing = readSave(slotFor(engine, options));
    if (existing?.daily && existing.seedCode === today) {
      const resumed = fromSave(engine, existing, 0);
      if (resumed) return resumed;
    }
    return { data: deal(engine, options, today, true, 0), seconds: 0 };
  }
  const options = intent.shareOpts !== undefined ? sharedOptions(engine, intent.shareOpts) : resolveOptions(engine, lastOptions, intent.options);
  return { data: deal(engine, options, intent.seedCode ?? randomSeedCode(), false, 0), seconds: 0 };
}

export function useGameSession<S, O extends GameOptions>(engine: GameEngine<S, O>): GameSession<S, O> {
  const launch = useGameLaunch();
  const [, forceRender] = useReducer((x: number) => x + 1, 0);

  const timerRef = useRef<RunTimer | null>(null);
  const dataRef = useRef<SessionData<S, O> | null>(null);
  if (dataRef.current === null || timerRef.current === null) {
    const init = initialSession(engine, launch.intent);
    dataRef.current = init.data;
    timerRef.current = new RunTimer();
    timerRef.current.reset(init.seconds, init.data.counted);
  }
  const timer = timerRef.current;
  const pendingMoves = useRef(0);
  const saveTimer = useRef<number | undefined>(undefined);
  const [paused, setPausedState] = useState(false);

  const persistNow = useCallback(() => {
    window.clearTimeout(saveTimer.current);
    const d = dataRef.current;
    if (!d || d.result || d.moves === 0) return;
    writeSave<S>({
      gameId: engine.id,
      slot: d.slot,
      version: engine.saveVersion,
      options: d.options,
      seedCode: d.seedCode,
      daily: d.daily,
      state: d.state,
      history: d.history.slice(-SAVED_HISTORY_CAP),
      moves: d.moves,
      hints: d.hints,
      undos: d.undos,
      seconds: timer.get(),
      counted: d.counted,
      updatedAt: Date.now(),
      shareCode: shareCodeFor(engine, d.options, d.seedCode),
      circuit: d.circuit ?? undefined,
    });
  }, [engine, timer]);

  const flushActivity = useCallback(() => {
    const moves = pendingMoves.current;
    const seconds = timer.pending;
    pendingMoves.current = 0;
    timer.pending = 0;
    if (moves > 0 || seconds > 0) arcade().addActivity(engine.id, moves, seconds);
  }, [engine, timer]);

  const commit = useCallback(
    (next: SessionData<S, O>) => {
      dataRef.current = next;
      forceRender();
      window.clearTimeout(saveTimer.current);
      saveTimer.current = window.setTimeout(persistNow, 250);
    },
    [persistNow],
  );

  // A fresh deal requested from the room replaces any older save for its slot.
  useEffect(() => {
    if (launch.intent.kind === 'new' && dataRef.current && dataRef.current.moves === 0) clearSave(dataRef.current.slot);
  }, [launch.intent.kind]);

  // Timer ticks, activity flushes, and save-on-hide.
  useEffect(() => {
    const interval = window.setInterval(() => {
      timer.tick();
      if (timer.pending >= 20) flushActivity();
    }, 1000);
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') {
        persistNow();
        flushActivity();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pagehide', persistNow);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pagehide', persistNow);
      persistNow();
      flushActivity();
    };
  }, [timer, persistNow, flushActivity]);

  const endRun = useCallback(
    (d: SessionData<S, O>, cleared: boolean): SessionData<S, O> => {
      timer.running = false;
      timer.paused = false;
      setPausedState(false);
      const seconds = timer.get();
      const final = engine.finalize(d.state, { seconds, moves: d.moves, options: d.options, cleared });
      const baseScore = Math.max(0, Math.round(final.score));
      const bonus = hintBonus(d.hints, baseScore);
      const undoAdj = undoAdjust(d.undos, baseScore);
      const score = Math.max(0, baseScore + bonus.points + undoAdj.points);
      flushActivity();
      const outcome = arcade().recordRun(engine.id, {
        score,
        moves: d.moves,
        hints: d.hints,
        seconds,
        cleared,
        seedCode: d.seedCode,
        daily: d.daily,
        metrics: final.metrics,
        shareCode: shareCodeFor(engine, d.options, d.seedCode),
        dailyMode: d.daily ? dailyModeFor(engine.id).label : undefined,
        mode: modeKeyFor(engine.id, d.options),
        undos: d.undos,
        flags: final.flags,
        headline: final.headline,
      });
      const circuitScore = d.circuit ? arcade().recordCircuitLeg(d.circuit.seed, d.circuit.leg, { score, cleared, hints: d.hints, undos: d.undos, seconds }) : null;
      clearSave(d.slot);
      feedback(outcome.isNewHighScore ? 'highscore' : cleared ? 'win' : 'clear');
      return {
        ...d,
        result: {
          cleared,
          score,
          baseScore,
          hints: d.hints,
          hintBonus: bonus,
          undos: d.undos,
          undoAdjust: undoAdj,
          moves: d.moves,
          seconds,
          metrics: final.metrics,
          outcome,
          seedCode: d.seedCode,
          daily: d.daily,
          circuit: d.circuit,
          circuitScore,
        },
      };
    },
    [engine, timer, flushActivity],
  );

  const apply = useCallback(
    (nextState: S, opts?: { countMove?: boolean; snapshot?: boolean }) => {
      const d = dataRef.current;
      if (!d || d.result) return;
      const countMove = opts?.countMove ?? true;
      let history = d.history;
      if (opts?.snapshot !== false) {
        history = d.history.length >= HISTORY_CAP ? d.history.slice(1) : d.history.slice();
        history.push({ state: d.state, moves: d.moves });
      }
      let counted = d.counted;
      if (!counted) {
        counted = true;
        arcade().registerPlay(engine.id, d.daily);
        timer.running = true;
      }
      timer.lastInput = Date.now();
      if (countMove) pendingMoves.current += 1;
      let next: SessionData<S, O> = { ...d, state: nextState, history, moves: d.moves + (countMove ? 1 : 0), counted };
      const status = engine.status(nextState);
      if (status !== 'playing') next = endRun(next, status === 'won');
      commit(next);
    },
    [engine, timer, commit, endRun],
  );

  // Asking again for the same board doesn't count twice.
  const lastHinted = useRef<S | null>(null);
  const noteHint = useCallback(() => {
    const d = dataRef.current;
    if (!d || d.result || lastHinted.current === d.state) return;
    lastHinted.current = d.state;
    timer.lastInput = Date.now();
    commit({ ...d, hints: d.hints + 1 });
  }, [commit, timer]);

  const forfeit = useCallback(
    (cleared = false) => {
      const d = dataRef.current;
      if (!d || d.result || !d.counted) return;
      commit(endRun(d, cleared));
    },
    [commit, endRun],
  );

  const undo = useCallback(() => {
    const d = dataRef.current;
    if (!d || d.result || d.history.length === 0) return;
    const prev = d.history[d.history.length - 1];
    timer.lastInput = Date.now();
    commit({ ...d, state: prev.state, moves: prev.moves, undos: d.undos + 1, history: d.history.slice(0, -1) });
    feedback('tap');
  }, [commit, timer]);

  const newGame = useCallback(
    (params: NewGameParams<O> = {}) => {
      const d = dataRef.current;
      if (!d) return;
      flushActivity();
      timer.paused = false;
      setPausedState(false);
      const isDaily = !params.restart && Boolean(params.daily) && isDailyTape(engine.id);
      const options = isDaily
        ? dailyOptions(engine)
        : params.shareOpts !== undefined
          ? sharedOptions(engine, params.shareOpts)
          : resolveOptions(engine, d.options, params.options as GameOptions | undefined);
      if (params.resumeIfSaved) {
        persistNow();
        const resumed = fromSave(engine, readSave(slotFor(engine, options)), d.dealKey + 1);
        if (resumed) {
          timer.reset(resumed.seconds, resumed.data.counted);
          commit(resumed.data);
          arcade().setLastOptions(engine.id, options);
          feedback('deal');
          return;
        }
      } else if (!d.result) {
        clearSave(d.slot); // abandoning the current run
      }
      const seedCode = params.restart ? d.seedCode : isDaily ? dailySeedCode() : params.seedCode ?? randomSeedCode();
      const daily = params.restart ? d.daily : isDaily;
      // Restarting a Triple Feature tape keeps it in the Triple Feature; any other new deal is an ordinary game.
      const next = deal(engine, options, seedCode, daily, d.dealKey + 1, params.restart ? d.circuit : null);
      clearSave(next.slot);
      timer.reset(0, false);
      commit(next);
      // The Daily Tape's mode is the day's pick, not a preference — keep the player's own options.
      if (!daily && !next.circuit) arcade().setLastOptions(engine.id, options);
      feedback('deal');
    },
    [engine, timer, commit, persistNow, flushActivity],
  );

  const markActive = useCallback(() => {
    timer.lastInput = Date.now();
  }, [timer]);

  const setPaused = useCallback(
    (p: boolean) => {
      const d = dataRef.current;
      if (p && (!d || d.result)) return;
      timer.paused = p;
      if (p) {
        // A natural save point: the board and the time so far.
        persistNow();
        flushActivity();
      } else timer.lastInput = Date.now();
      setPausedState(p);
    },
    [timer, persistNow, flushActivity],
  );

  const d = dataRef.current;
  return {
    engine,
    state: d.state,
    options: d.options,
    seedCode: d.seedCode,
    shareCode: shareCodeFor(engine, d.options, d.seedCode),
    daily: d.daily,
    circuit: d.circuit,
    moves: d.moves,
    hints: d.hints,
    undos: d.undos,
    score: engine.score(d.state),
    canUndo: d.history.length > 0 && !d.result,
    result: d.result,
    dealKey: d.dealKey,
    apply,
    forfeit,
    noteHint,
    undo,
    newGame,
    timer,
    markActive,
    paused,
    setPaused,
  };
}
