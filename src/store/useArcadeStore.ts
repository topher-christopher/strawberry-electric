/**
 * Arcade store — everything that persists between sessions except in-progress
 * boards (those live in `saves.ts` so analytics don't get rewritten every move).
 *
 * Persisted to localStorage under `strawberry-electric:arcade`.
 */
import { useMemo } from 'react';
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { GAME_IDS, isGameId, type GameId } from '@/config/gameIds';
import { POSTER_IDS, TOPPER_IDS, type PosterId, type TopperId } from '@/config/artManifest';
import { WALL_STRINGS, isHolidaySeason, type DecorState, type ProgressSummary } from '@/config/decorCatalog';
import { dayKey } from '@/utils/seededRandom';

export type { DecorState } from '@/config/decorCatalog';

/* ------------------------------------------------------------------ */
/* Types                                                               */
/* ------------------------------------------------------------------ */

export type MetricFormat = 'int' | 'time';
export type MetricDirection = 'higher' | 'lower';

/** A game-specific personal-best metric reported at the end of a run. */
export interface MetricReport {
  key: string;
  label: string;
  value: number;
  better: MetricDirection;
  format: MetricFormat;
}

export interface BestMetric extends Omit<MetricReport, 'key'> {
  at: number;
}

export interface RunRecord {
  score: number;
  moves: number;
  seconds: number;
  cleared: boolean;
  at: number;
  isNewHighScore: boolean;
  seedCode: string;
  daily: boolean;
  /** Shareable channel-prefixed code, e.g. `03-WMT7` (v1.1+). */
  shareCode?: string;
  /** Hints used during the run (v1.2+; missing on older runs). */
  hints?: number;
}

/** Today's best Daily Tape result for one game (Daily hub + Daily receipt). */
export interface DailyEntry {
  score: number;
  /** A daily run that day beat the all-time high score for the game. */
  newRecord: boolean;
  cleared: boolean;
  /** Daily mode label, e.g. `9×9 Classic`. */
  mode: string;
  at: number;
  /** Hints used on the run behind `score` (v1.2+). */
  hints?: number;
  /** A daily run that day was cleared without any hints. */
  hintFree?: boolean;
}

export interface GameStats {
  /** Times the game was opened from the room. */
  launches: number;
  /** Deals actually started (first move made). Drives "Most Played". */
  timesPlayed: number;
  timesCleared: number;
  totalMoves: number;
  totalSecondsPlayed: number;
  highScore: number;
  bestMetrics: Record<string, BestMetric>;
  /** Newest first, capped at RECENT_RUNS_CAP. */
  recentRuns: RunRecord[];
  lastPlayedAt: number | null;
  clearStreak: number;
  bestClearStreak: number;
  /** Clears finished without a single hint (v1.2+). */
  hintFreeClears: number;
  /** Lifetime hints used (v1.2+). */
  totalHints: number;
  /** Last options picked in the New Deal sheet (difficulty, mode…). */
  lastOptions: Record<string, string> | null;
}

export type LightingMode = 'late-night' | 'afternoon';

export interface Settings {
  lighting: LightingMode;
  /** TV Mode — all SFX muted (default on). */
  muted: boolean;
  haptics: boolean;
  showArtFilenames: boolean;
  unlockAllDecor: boolean;
  reduceMotion: boolean;
  /** In-game low-glare Dark Mode (toggled from any game's header, applies to every game). */
  gameDark: boolean;
}

export interface RunReport {
  score: number;
  moves: number;
  seconds: number;
  cleared: boolean;
  seedCode: string;
  daily: boolean;
  metrics: MetricReport[];
  /** Hints used during the run. */
  hints: number;
  shareCode?: string;
  /** Daily mode label when `daily` is true. */
  dailyMode?: string;
}

export interface RunOutcome {
  isNewHighScore: boolean;
  previousHighScore: number;
  improvedMetrics: string[];
  previousMetrics: Record<string, BestMetric>;
  recentRuns: RunRecord[];
  stats: GameStats;
}

interface ArcadeData {
  schemaVersion: number;
  stats: Record<GameId, GameStats>;
  settings: Settings;
  decor: DecorState;
  newHighScoreCount: number;
  days: { last: string | null; streak: number; best: number };
  /** dayKey → games whose Daily Tape was cleared that day (last 14 days kept). */
  dailyCleared: Record<string, GameId[]>;
  /** dayKey → best Daily Tape result per game that day (last 14 days kept). */
  dailyScores: Record<string, Partial<Record<GameId, DailyEntry>>>;
  /** Lifetime Daily Tape counters (Trophies): distinct game-days played, most games in one day. */
  dailyStats: { played: number; bestDay: number };
  seenHowTo: GameId[];
  seenUnlocks: string[];
  selectedGameId: GameId | null;
  lastPlayedGameId: GameId | null;
}

interface ArcadeActions {
  registerLaunch: (id: GameId) => void;
  registerPlay: (id: GameId) => void;
  addActivity: (id: GameId, moves: number, seconds: number) => void;
  recordRun: (id: GameId, report: RunReport) => RunOutcome;
  setSetting: <K extends keyof Settings>(key: K, value: Settings[K]) => void;
  setDecor: (patch: Partial<DecorState>) => void;
  setLastOptions: (id: GameId, options: Record<string, string>) => void;
  selectGame: (id: GameId | null) => void;
  markHowToSeen: (id: GameId) => void;
  markUnlocksSeen: (ids: string[]) => void;
  resetAllStats: () => void;
  importData: (raw: unknown) => boolean;
}

export type ArcadeState = ArcadeData & ArcadeActions;

/* ------------------------------------------------------------------ */
/* Defaults                                                            */
/* ------------------------------------------------------------------ */

export const RECENT_RUNS_CAP = 10;
/**
 * v2 (v1.1): gameDark setting, dailyScores, cans topper default, Stamps → Bento Blocks.
 * v3 (v1.2): hint stats (hintFreeClears/totalHints, run + daily hints), second poster/topper slots, wall string.
 */
const SCHEMA_VERSION = 3;
const DAYS_KEPT = 14;
export const ARCADE_STORAGE_KEY = 'strawberry-electric:arcade';

export function emptyStats(): GameStats {
  return {
    launches: 0,
    timesPlayed: 0,
    timesCleared: 0,
    totalMoves: 0,
    totalSecondsPlayed: 0,
    highScore: 0,
    bestMetrics: {},
    recentRuns: [],
    lastPlayedAt: null,
    clearStreak: 0,
    bestClearStreak: 0,
    hintFreeClears: 0,
    totalHints: 0,
    lastOptions: null,
  };
}

export function defaultDecor(): DecorState {
  return { posterLeft: 'poster-left-1', posterRight: 'poster-right-1', posterLeft2: null, posterRight2: null, topper: 'topper-cans', topper2: null, wallString: 'lights' };
}

/** Keeps only known ids (an unknown id from an import or a removed item becomes empty). */
function cleanDecor(p: Partial<DecorState> | undefined): DecorState {
  const base = defaultDecor();
  if (!p || typeof p !== 'object') return base;
  const poster = (v: unknown, fallback: PosterId | null): PosterId | null => (v === null ? null : typeof v === 'string' && (POSTER_IDS as readonly string[]).includes(v) ? (v as PosterId) : fallback);
  const topper = (v: unknown, fallback: TopperId | null): TopperId | null => (v === null ? null : typeof v === 'string' && (TOPPER_IDS as readonly string[]).includes(v) ? (v as TopperId) : fallback);
  const wallString = WALL_STRINGS.some((w) => w.id === p.wallString) ? (p.wallString as DecorState['wallString']) : base.wallString;
  return {
    posterLeft: poster(p.posterLeft, base.posterLeft),
    posterRight: poster(p.posterRight, base.posterRight),
    posterLeft2: poster(p.posterLeft2, null),
    posterRight2: poster(p.posterRight2, null),
    topper: topper(p.topper, null),
    topper2: topper(p.topper2, null),
    wallString,
  };
}

function defaultData(): ArcadeData {
  return {
    schemaVersion: SCHEMA_VERSION,
    stats: Object.fromEntries(GAME_IDS.map((id) => [id, emptyStats()])) as Record<GameId, GameStats>,
    settings: {
      lighting: 'late-night',
      muted: true,
      haptics: true,
      showArtFilenames: false,
      unlockAllDecor: false,
      reduceMotion: false,
      gameDark: false,
    },
    decor: defaultDecor(),
    newHighScoreCount: 0,
    days: { last: null, streak: 0, best: 0 },
    dailyCleared: {},
    dailyScores: {},
    dailyStats: { played: 0, bestDay: 0 },
    seenHowTo: [],
    seenUnlocks: [],
    selectedGameId: null,
    lastPlayedGameId: null,
  };
}

/** Deep-ish merge so stats for newly added games/settings always get defaults. */
function hydrate(persisted: Partial<ArcadeData> | undefined): ArcadeData {
  const base = defaultData();
  if (!persisted || typeof persisted !== 'object') return base;
  const stats = { ...base.stats };
  for (const id of GAME_IDS) {
    const p = persisted.stats?.[id];
    if (p) stats[id] = { ...emptyStats(), ...p, bestMetrics: { ...(p.bestMetrics ?? {}) }, recentRuns: [...(p.recentRuns ?? [])] };
  }
  const validId = (id: unknown): GameId | null => (typeof id === 'string' && isGameId(id) ? id : null);
  const dailyCleared: Record<string, GameId[]> = {};
  for (const [day, ids] of Object.entries(persisted.dailyCleared ?? {})) dailyCleared[day] = (ids ?? []).filter((id) => isGameId(id));
  const dailyScores: ArcadeData['dailyScores'] = {};
  for (const [day, entries] of Object.entries(persisted.dailyScores ?? {})) {
    dailyScores[day] = Object.fromEntries(Object.entries(entries ?? {}).filter(([id]) => isGameId(id)));
  }
  return {
    ...base,
    ...persisted,
    schemaVersion: SCHEMA_VERSION,
    stats,
    settings: { ...base.settings, ...(persisted.settings ?? {}) },
    decor: cleanDecor({ ...base.decor, ...(persisted.decor ?? {}) }),
    days: { ...base.days, ...(persisted.days ?? {}) },
    dailyCleared,
    dailyScores,
    dailyStats: { ...base.dailyStats, ...(persisted.dailyStats ?? {}) },
    seenHowTo: (persisted.seenHowTo ?? []).filter((id) => isGameId(id)),
    seenUnlocks: [...(persisted.seenUnlocks ?? [])],
    selectedGameId: validId(persisted.selectedGameId),
    lastPlayedGameId: validId(persisted.lastPlayedGameId),
  };
}

/** Upgrades older saved shapes before `hydrate` fills in defaults. */
function migrate(persisted: unknown, version: number): Partial<ArcadeData> {
  const p = (persisted && typeof persisted === 'object' ? { ...(persisted as Partial<ArcadeData>) } : {}) as Partial<ArcadeData>;
  // v1 → v2: the cans moved off the console onto a TV topper; show it if no topper was chosen.
  if (version < 2 && p.decor && !p.decor.topper) p.decor = { ...p.decor, topper: 'topper-cans' };
  return p;
}

function keepRecentDays<T>(map: Record<string, T>): Record<string, T> {
  const keep = Object.keys(map).sort().slice(-(DAYS_KEPT - 1));
  return Object.fromEntries(keep.map((k) => [k, map[k]]));
}

function previousDayKey(today: string): string {
  const [y, m, d] = today.split('-').map(Number);
  return dayKey(new Date(y, m - 1, d - 1));
}

function touchDay(days: ArcadeData['days']): ArcadeData['days'] {
  const today = dayKey();
  if (days.last === today) return days;
  const streak = days.last === previousDayKey(today) ? days.streak + 1 : 1;
  return { last: today, streak, best: Math.max(days.best, streak) };
}

function isBetter(value: number, prev: BestMetric | undefined, better: MetricDirection): boolean {
  if (!prev) return true;
  return better === 'higher' ? value > prev.value : value < prev.value;
}

/* ------------------------------------------------------------------ */
/* Store                                                               */
/* ------------------------------------------------------------------ */

export const useArcadeStore = create<ArcadeState>()(
  persist(
    (set, get) => ({
      ...defaultData(),

      registerLaunch: (id) =>
        set((s) => ({
          lastPlayedGameId: id,
          selectedGameId: id,
          stats: { ...s.stats, [id]: { ...s.stats[id], launches: s.stats[id].launches + 1, lastPlayedAt: Date.now() } },
        })),

      registerPlay: (id) =>
        set((s) => ({
          days: touchDay(s.days),
          lastPlayedGameId: id,
          stats: { ...s.stats, [id]: { ...s.stats[id], timesPlayed: s.stats[id].timesPlayed + 1, lastPlayedAt: Date.now() } },
        })),

      addActivity: (id, moves, seconds) => {
        if (moves <= 0 && seconds <= 0) return;
        set((s) => ({
          stats: {
            ...s.stats,
            [id]: {
              ...s.stats[id],
              totalMoves: s.stats[id].totalMoves + Math.max(0, moves),
              totalSecondsPlayed: s.stats[id].totalSecondsPlayed + Math.max(0, seconds),
            },
          },
        }));
      },

      recordRun: (id, report) => {
        const s = get();
        const prev = s.stats[id];
        const score = Math.max(0, Math.round(report.score));
        const isNewHighScore = score > prev.highScore;
        const bestMetrics = { ...prev.bestMetrics };
        const improvedMetrics: string[] = [];
        for (const m of report.metrics) {
          if (isBetter(m.value, bestMetrics[m.key], m.better)) {
            if (bestMetrics[m.key]) improvedMetrics.push(m.key);
            bestMetrics[m.key] = { label: m.label, value: m.value, better: m.better, format: m.format, at: Date.now() };
          }
        }
        const run: RunRecord = {
          score,
          moves: report.moves,
          seconds: Math.round(report.seconds),
          cleared: report.cleared,
          at: Date.now(),
          isNewHighScore,
          seedCode: report.seedCode,
          daily: report.daily,
          shareCode: report.shareCode,
          hints: report.hints,
        };
        const hintFree = report.cleared && report.hints === 0;
        const clearStreak = report.cleared ? prev.clearStreak + 1 : 0;
        const stats: GameStats = {
          ...prev,
          timesCleared: prev.timesCleared + (report.cleared ? 1 : 0),
          highScore: Math.max(prev.highScore, score),
          bestMetrics,
          recentRuns: [run, ...prev.recentRuns].slice(0, RECENT_RUNS_CAP),
          clearStreak,
          bestClearStreak: Math.max(prev.bestClearStreak, clearStreak),
          hintFreeClears: prev.hintFreeClears + (hintFree ? 1 : 0),
          totalHints: prev.totalHints + Math.max(0, report.hints),
          lastPlayedAt: Date.now(),
        };

        const today = dayKey();
        let dailyCleared = s.dailyCleared;
        let dailyScores = s.dailyScores;
        let dailyStats = s.dailyStats;
        if (report.daily) {
          if (report.cleared) {
            dailyCleared = keepRecentDays(dailyCleared);
            dailyCleared[today] = Array.from(new Set([...(dailyCleared[today] ?? []), id]));
          }
          dailyScores = keepRecentDays(dailyScores);
          const prevEntry = dailyScores[today]?.[id];
          const beatsPrev = !prevEntry || score > prevEntry.score;
          const entry: DailyEntry = {
            score: Math.max(prevEntry?.score ?? 0, score),
            newRecord: Boolean(prevEntry?.newRecord) || isNewHighScore,
            cleared: Boolean(prevEntry?.cleared) || report.cleared,
            mode: report.dailyMode ?? prevEntry?.mode ?? '',
            at: Date.now(),
            hints: beatsPrev ? report.hints : prevEntry?.hints,
            hintFree: Boolean(prevEntry?.hintFree) || hintFree,
          };
          dailyScores[today] = { ...(dailyScores[today] ?? {}), [id]: entry };
          if (!prevEntry) {
            const playedToday = Object.keys(dailyScores[today] ?? {}).length;
            dailyStats = { played: dailyStats.played + 1, bestDay: Math.max(dailyStats.bestDay, playedToday) };
          }
        }

        set({
          stats: { ...s.stats, [id]: stats },
          newHighScoreCount: s.newHighScoreCount + (isNewHighScore ? 1 : 0),
          days: touchDay(s.days),
          dailyCleared,
          dailyScores,
          dailyStats,
        });

        return {
          isNewHighScore,
          previousHighScore: prev.highScore,
          improvedMetrics,
          previousMetrics: prev.bestMetrics,
          recentRuns: stats.recentRuns,
          stats,
        };
      },

      setSetting: (key, value) => set((s) => ({ settings: { ...s.settings, [key]: value } })),

      setDecor: (patch) => set((s) => ({ decor: { ...s.decor, ...patch } })),

      setLastOptions: (id, options) =>
        set((s) => ({ stats: { ...s.stats, [id]: { ...s.stats[id], lastOptions: { ...options } } } })),

      selectGame: (id) => set({ selectedGameId: id }),

      markHowToSeen: (id) => set((s) => (s.seenHowTo.includes(id) ? s : { seenHowTo: [...s.seenHowTo, id] })),

      markUnlocksSeen: (ids) => set((s) => ({ seenUnlocks: Array.from(new Set([...s.seenUnlocks, ...ids])) })),

      resetAllStats: () =>
        set((s) => {
          const fresh = defaultData();
          return { ...fresh, settings: s.settings, decor: fresh.decor };
        }),

      importData: (raw) => {
        try {
          const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
          const data = (parsed && typeof parsed === 'object' && 'state' in parsed ? (parsed as { state: unknown }).state : parsed) as Partial<ArcadeData>;
          if (!data || typeof data !== 'object' || !data.stats) return false;
          set(hydrate(data));
          return true;
        } catch {
          return false;
        }
      },
    }),
    {
      name: ARCADE_STORAGE_KEY,
      version: SCHEMA_VERSION,
      storage: createJSONStorage(() => localStorage),
      partialize: (s): ArcadeData => ({
        schemaVersion: s.schemaVersion,
        stats: s.stats,
        settings: s.settings,
        decor: s.decor,
        newHighScoreCount: s.newHighScoreCount,
        days: s.days,
        dailyCleared: s.dailyCleared,
        dailyScores: s.dailyScores,
        dailyStats: s.dailyStats,
        seenHowTo: s.seenHowTo,
        seenUnlocks: s.seenUnlocks,
        selectedGameId: s.selectedGameId,
        lastPlayedGameId: s.lastPlayedGameId,
      }),
      // Without `migrate`, zustand would drop every older save on a version bump.
      migrate: (persisted, version) => migrate(persisted, version) as ArcadeState,
      merge: (persisted, current) => ({ ...current, ...hydrate(persisted as Partial<ArcadeData>) }),
    },
  ),
);

/* ------------------------------------------------------------------ */
/* Derived selectors                                                   */
/* ------------------------------------------------------------------ */

export function selectProgress(s: Pick<ArcadeData, 'stats' | 'newHighScoreCount' | 'days' | 'dailyStats'>, now = new Date()): ProgressSummary {
  let totalClears = 0;
  let totalPlays = 0;
  let distinctGamesCleared = 0;
  let hintFreeClears = 0;
  let hintFreeGames = 0;
  for (const id of GAME_IDS) {
    const st = s.stats[id];
    totalClears += st.timesCleared;
    totalPlays += st.timesPlayed;
    hintFreeClears += st.hintFreeClears;
    if (st.timesCleared > 0) distinctGamesCleared++;
    if (st.hintFreeClears > 0) hintFreeGames++;
  }
  return {
    totalClears,
    totalPlays,
    distinctGamesCleared,
    newHighScores: s.newHighScoreCount,
    bestDayStreak: s.days.best,
    hintFreeClears,
    hintFreeGames,
    dailyPlayed: s.dailyStats.played,
    holidaySeason: isHolidaySeason(now),
  };
}

/** React hook: the derived progress summary (unlocks, trophies), memoized on its inputs. */
export function useProgress(): ProgressSummary {
  const stats = useArcadeStore((s) => s.stats);
  const newHighScoreCount = useArcadeStore((s) => s.newHighScoreCount);
  const days = useArcadeStore((s) => s.days);
  const dailyStats = useArcadeStore((s) => s.dailyStats);
  return useMemo(() => selectProgress({ stats, newHighScoreCount, days, dailyStats }), [stats, newHighScoreCount, days, dailyStats]);
}

/** Games ranked Most → Least played (ties broken by time played, then recency). */
export function rankGames(stats: Record<GameId, GameStats>): GameId[] {
  return [...GAME_IDS].sort((a, b) => {
    const A = stats[a];
    const B = stats[b];
    return (
      B.timesPlayed - A.timesPlayed ||
      B.totalSecondsPlayed - A.totalSecondsPlayed ||
      (B.lastPlayedAt ?? 0) - (A.lastPlayedAt ?? 0) ||
      GAME_IDS.indexOf(a) - GAME_IDS.indexOf(b)
    );
  });
}

export function favoriteGame(stats: Record<GameId, GameStats>): GameId | null {
  const top = rankGames(stats)[0];
  return stats[top].timesPlayed > 0 ? top : null;
}

/** Positive = improving. Compares the newest run to the average of the 4 before it. */
export function improvementTrend(runs: RunRecord[]): number {
  const last5 = runs.slice(0, 5);
  if (last5.length < 2) return 0;
  const [latest, ...rest] = last5;
  const avg = rest.reduce((sum, r) => sum + r.score, 0) / rest.length;
  if (avg === 0) return latest.score > 0 ? 1 : 0;
  return (latest.score - avg) / avg;
}

/** Non-hook accessor for code outside React (feedback, sessions). */
export const arcade = () => useArcadeStore.getState();
