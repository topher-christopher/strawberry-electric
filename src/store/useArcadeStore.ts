/**
 * Arcade store — everything that persists between sessions except in-progress
 * boards (those live in `saves.ts` so analytics don't get rewritten every move).
 *
 * Persisted to localStorage under `strawberry-electric:arcade`.
 */
import { useMemo } from 'react';
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { GAME_IDS, PLAYABLE_IDS, isGameId, type GameId } from '@/config/gameIds';
import { ALANI_IDS, HANGER_IDS, LAVA_IDS, POSTER_IDS, TOPPER_IDS, WALLPAPER_IDS } from '@/config/artManifest';
import { WALL_STRING_IDS, defaultDecor, type DecorState } from '@/config/decorCatalog';
import { featsFor, type FeatId } from '@/config/feats';
import { SEASONS, SEASON_IDS, type SeasonId } from '@/config/seasons';
import { cleanName, emptyProfile, isProfileId, PROFILES, type ProfileId, type ProfileState } from '@/config/profiles';
import { PROFILE_ICON_IDS, type ProfileIconId } from '@/config/profileIcons';
import { GAME_MODES, WARMUP_RUNS } from '@/config/gameModes';
import { BINGE_GAMES, GIFTS_FROM, LATE_NIGHT_ENDS, REGULAR_PLAYS, type GameProgress, type ProgressSummary, type SeasonProgress } from '@/config/progress';
import { dayKey } from '@/utils/seededRandom';
import { formatNumber, formatTime } from '@/utils/format';
import { DAILY_TAPES } from '@/utils/daily';
import type { PresentId } from '@/config/letters';
import { cleanGarden, emptyGarden, giveFlower, tendGarden as tend, toNewOrder, waterOrchid as water, waterVase as drink, type GardenEvent, type GardenState, type TendInput } from '@/config/garden';
import { allowShrink, blockWrites, bootRaw, guardedLocalStorage, stashRescue, unblockWrites } from './saveGuard';

export type { DecorState } from '@/config/decorCatalog';
export { defaultDecor } from '@/config/decorCatalog';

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

/**
 * The number a tape puts on the Daily hub and receipt (v1.10): time for the
 * quick puzzles, longest streak, biggest pop, right-platform %, moves, coach
 * match… Tapes that don't report one show their hint count.
 */
export interface RunHeadline {
  label: string;
  value: number;
  format: 'int' | 'time' | 'pct';
  /** Shown as `value/of`, e.g. drills right 6/8. */
  of?: number;
  /** A little context, e.g. `par 12`, `won in 14 turns`. */
  detail?: string;
  /** Add a `no hints ✓` when the run used none (Spider, Sudoku, Bento, Butter Melt; a hint count is never shown). */
  hintCheck?: boolean;
}

/** `4:12` · `23` · `93%` · `6/8` */
export function headlineValue(h: RunHeadline): string {
  const v = h.format === 'time' ? formatTime(h.value) : h.format === 'pct' ? `${Math.round(h.value)}%` : formatNumber(h.value);
  return h.of !== undefined ? `${v}/${h.of}` : v;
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
  /** The tape's headline number on the run behind `score` (v1.10+). */
  stat?: RunHeadline;
  /** Play time of the run behind `score` (v1.10+). */
  seconds?: number;
}

/** Lifetime numbers for one mode of one game (v1.3+). */
export interface ModeStats {
  /** Finished runs. */
  runs: number;
  wins: number;
  best: number;
  /** The first `WARMUP_RUNS` finished runs set the personal average. */
  warmupRuns: number;
  warmupSum: number;
  /** Later runs that beat that average. */
  beats: number;
  /** Best score after the warm-up. */
  bestAfterWarmup: number;
  /** Finished runs that reached the mode's target score. */
  onTarget: number;
}

/** One day of play: games started, games won, and which tapes. */
export interface DayEntry {
  plays: number;
  wins: number;
  games: GameId[];
  /** Daily Tapes started / won that day. */
  dailyStarts?: number;
  dailyWins?: number;
}

/** One day of Daily Tapes: [tapes finished, combined best score, best single tape]. */
export type DailyDay = [number, number, number];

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
  /** Finished runs and their combined score (average score; runs before v1.3 only count if still in the log). */
  finishedRuns: number;
  totalScore: number;
  newHighScores: number;
  /** Daily Tapes finished (one per day). */
  dailyPlayed: number;
  modes: Record<string, ModeStats>;
  /** Games started between midnight and 4am. */
  latePlays: number;
  /** How many runs pulled off each feat. */
  feats: Partial<Record<FeatId, number>>;
  /** Last options picked in the New Deal sheet (difficulty, mode…). */
  lastOptions: Record<string, string> | null;
}

/** One finished tape of a Triple Feature (the first finish is the one that counts). */
export interface CircuitLegResult {
  score: number;
  cleared: boolean;
  hints: number;
  undos: number;
  seconds: number;
  at: number;
}

/** The Triple Feature in progress (its tapes are derived from the seed, never stored). */
export interface ActiveCircuit {
  seed: string;
  startedAt: number;
  results: (CircuitLegResult | null)[];
}

export type CircuitOutcome = 'win' | 'loss' | 'tie';

/** Head-to-head tally she keeps by hand after comparing totals (no accounts, works offline). */
export interface CircuitRecord {
  played: number;
  wins: number;
  losses: number;
  ties: number;
  bestTotal: number;
  /** Newest first, capped. */
  history: { seed: string; total: number; outcome: CircuitOutcome | null; at: number }[];
}

export type LightingMode = 'late-night' | 'afternoon';

export interface Settings {
  /** Locked to Late-Night since v1.10 (see `LIGHTING_LOCK`); the Afternoon room still exists. */
  lighting: LightingMode;
  /** Background music (v1.10; replaces the old SFX mute). Off by default so nothing talks over a show or audiobook. */
  music: boolean;
  /** Berry Chords' piano notes (v1.12; the only game with sound). On by default: they are the game. */
  piano: boolean;
  haptics: boolean;
  showArtFilenames: boolean;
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
  /** Mode key from `modeKeyFor()` (per-mode stats). */
  mode?: string;
  /** Undos used during the run. */
  undos?: number;
  /** The engine's feat flags. */
  flags?: string[];
  /** The Daily hub / receipt number for this run (see `RunHeadline`). */
  headline?: RunHeadline;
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
  /** Whose save this is (v1.11). `id` is null until someone signs in. */
  profile: ProfileState;
  stats: Record<GameId, GameStats>;
  settings: Settings;
  decor: DecorState;
  newHighScoreCount: number;
  days: { last: string | null; streak: number; best: number; total: number };
  /** dayKey → games whose Daily Tape was cleared that day (last 14 days kept). */
  dailyCleared: Record<string, GameId[]>;
  /** dayKey → best Daily Tape result per game that day (last 14 days kept). */
  dailyScores: Record<string, Partial<Record<GameId, DailyEntry>>>;
  /** Lifetime Daily Tape counters (Trophies): distinct game-days played, most games in one day. */
  dailyStats: { played: number; bestDay: number };
  /** Every day a Daily Tape was finished, kept for good (small: three numbers a day). */
  dailyLog: Record<string, DailyDay>;
  /** Every day with play, kept for good (days, streak-style milestones, holiday packs). */
  dayLog: Record<string, DayEntry>;
  /** Decor already looked at in Decorate (anything else unlocked shows a NEW tag). */
  viewedDecor: string[];
  /** Ids of letters (config/letters.ts) she has opened; anything else is new mail. */
  lettersRead: string[];
  /** Presents unwrapped from letters (config/letters.ts `present`) (v1.12). */
  presents: PresentId[];
  /** Wordberry's Word of the Day: dayKey → tries it took (0 = missed) (v1.11). */
  words: Record<string, number>;
  seenHowTo: GameId[];
  seenUnlocks: string[];
  selectedGameId: GameId | null;
  lastPlayedGameId: GameId | null;
  /** The Triple Feature being played, if any (v1.6). */
  circuit: ActiveCircuit | null;
  circuitRecord: CircuitRecord;
  /** Living decor: vase flowers, the orchid, Pete (v1.8; see `config/garden.ts`). */
  garden: GardenState;
}

interface ArcadeActions {
  /** Sign this save in as someone (all progress stays; a brand-new save also gets their front tape). */
  claimProfile: (id: ProfileId, name: string) => void;
  setProfileName: (name: string) => void;
  setProfileIcon: (icon: ProfileIconId) => void;
  /** Start an empty save for another person (their profile is claimed next). */
  startFresh: () => void;
  registerLaunch: (id: GameId) => void;
  registerPlay: (id: GameId, daily?: boolean) => void;
  addActivity: (id: GameId, moves: number, seconds: number) => void;
  recordRun: (id: GameId, report: RunReport) => RunOutcome;
  setSetting: <K extends keyof Settings>(key: K, value: Settings[K]) => void;
  setDecor: (patch: Partial<DecorState>) => void;
  setLastOptions: (id: GameId, options: Record<string, string>) => void;
  selectGame: (id: GameId | null) => void;
  markHowToSeen: (id: GameId) => void;
  markUnlocksSeen: (ids: string[]) => void;
  markDecorViewed: (id: string) => void;
  markLettersRead: (ids: string[]) => void;
  /** The Word of the Day is done (the first result of a day counts). */
  recordWordDay: (day: string, tries: number) => void;
  markAllLettersUnread: () => void;
  /** Start (or switch to) a Triple Feature. */
  startCircuit: (seed: string) => void;
  /** Store a finished tape. Only the first finish of each tape counts; returns the score that counts. */
  recordCircuitLeg: (seed: string, leg: number, result: Omit<CircuitLegResult, 'at'>) => { counted: boolean; score: number } | null;
  /** Close a finished Triple Feature with who won (null = just put it away). */
  settleCircuit: (outcome: CircuitOutcome | null) => void;
  quitCircuit: () => void;
  /** Move the garden forward (wilting, earning and placing stems, orchid growth). Returns what happened. */
  tendGarden: (input: Omit<TendInput, 'plays' | 'now'> & { now?: number }) => GardenEvent[];
  waterOrchid: () => void;
  waterVase: () => void;
  /** Unwrap a present from a letter (once). */
  openPresent: (id: PresentId) => void;
  setPeteDown: (down: boolean) => void;
  resetAllStats: () => void;
  importData: (raw: unknown) => boolean;
}

export type ArcadeState = ArcadeData & ArcadeActions;

/* ------------------------------------------------------------------ */
/* Defaults                                                            */
/* ------------------------------------------------------------------ */

export const RECENT_RUNS_CAP = 10;
const CIRCUIT_HISTORY_CAP = 12;
const CIRCUIT_LEGS = 3;
/**
 * v2 (v1.1): gameDark setting, dailyScores, cans topper default, Stamps → Bento Blocks.
 * v3 (v1.2): hint stats (hintFreeClears/totalHints, run + daily hints), second poster/topper slots, wall string.
 * v4 (v1.3): per-mode stats + warm-up averages, days played, daily log, wallpaper / wall hanger / topper
 *            variants, retired posters, "Clear" wording → "Win", feats, day log.
 * v5 (v1.6): Triple Feature (active circuit + head-to-head record); three new tapes (stats fill in by default).
 * v6 (v1.7): Next Train's Flow mode became its own tape, Track Operator: its Flow stats move over (see `toV6`).
 *            Pop Them! 2 and Night Drop start fresh.
 * v7 (v1.8): the v1.6 "Tape Jam" is now Tape Return (`tape-return`) and the v1.7 "Night Drop" took the
 *            Tape Jam name and id (`tape-jam`); everything keyed by game id is renamed (see `toV7`).
 *            Garden (vase flowers, orchid) state added.
 * v8 (v1.10): settings.muted (sound effects, now gone) → settings.music (background music, off);
 *            room lighting locked to Late-Night. Nothing to move: `cleanSettings` handles both.
 * v9 (v1.11): profile (who this save belongs to). Older saves load with nobody signed in, so the
 *            sign-in screen shows once and whoever taps their name keeps everything in the save.
 * v10 (v1.12): `presents` (opened gift letters), vase watering, a new flower order (`toNewOrder`), and
 *            `decor.vaseOnTv` (the vase no longer takes a topper spot; `cleanDecor` moves it).
 */
const SCHEMA_VERSION = 10;
/** Tapes with new rules in schema 9 (v1.11). */
const NEW_RULES: readonly GameId[] = ['next-train', 'pop-them-2', 'drink-sort', 'ten-crush', 'mahjong'];
/** The room is Late-Night only for now; set to null to bring back the Afternoon lighting choice. */
export const LIGHTING_LOCK: LightingMode | null = 'late-night';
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
    finishedRuns: 0,
    totalScore: 0,
    newHighScores: 0,
    dailyPlayed: 0,
    modes: {},
    feats: {},
    latePlays: 0,
    lastOptions: null,
  };
}

export function emptyModeStats(): ModeStats {
  return { runs: 0, wins: 0, best: 0, warmupRuns: 0, warmupSum: 0, beats: 0, bestAfterWarmup: 0, onTarget: 0 };
}

/** Keeps only known ids (an unknown id from an import or a removed item falls back or empties). */
function cleanDecor(p: Partial<DecorState> | undefined): DecorState {
  const base = defaultDecor();
  if (!p || typeof p !== 'object') return base;
  const pick = <T extends string, F extends T | null>(list: readonly T[], v: unknown, fallback: F): T | F | null =>
    v === null ? null : typeof v === 'string' && (list as readonly string[]).includes(v) ? (v as T) : fallback;
  return {
    posterLeft: pick(POSTER_IDS, p.posterLeft, null),
    posterRight: pick(POSTER_IDS, p.posterRight, null),
    posterLeft2: pick(POSTER_IDS, p.posterLeft2, null),
    posterRight2: pick(POSTER_IDS, p.posterRight2, null),
    // Before v1.12 the vase took a topper spot; now it has its own.
    topper: p.topper === 'topper-vase' ? null : pick(TOPPER_IDS, p.topper, null),
    topper2: p.topper2 === 'topper-vase' ? null : pick(TOPPER_IDS, p.topper2, null),
    vaseOnTv: Boolean(p.vaseOnTv) || p.topper === 'topper-vase' || p.topper2 === 'topper-vase',
    wallString: pick(WALL_STRING_IDS, p.wallString, base.wallString) ?? base.wallString,
    wallpaper: pick(WALLPAPER_IDS, p.wallpaper, null),
    hanger: pick(HANGER_IDS, p.hanger, base.hanger),
    alaniFlavors: Array.isArray(p.alaniFlavors) ? ALANI_IDS.filter((f) => p.alaniFlavors!.includes(f)) : base.alaniFlavors,
    lavaColor: pick(LAVA_IDS, p.lavaColor, base.lavaColor) ?? base.lavaColor,
    shelfPlant: p.shelfPlant === 'vase' || p.shelfPlant === 'orchid' ? p.shelfPlant : base.shelfPlant,
  };
}

function cleanProfile(p: unknown): ProfileState {
  const x = (p && typeof p === 'object' ? p : {}) as Partial<ProfileState>;
  if (!isProfileId(x.id)) return emptyProfile();
  const icon = (PROFILE_ICON_IDS as readonly string[]).includes(x.icon ?? '') ? (x.icon as ProfileIconId) : null;
  return { id: x.id, name: cleanName(typeof x.name === 'string' ? x.name : '') || PROFILES[x.id].defaultName, icon };
}

function defaultData(): ArcadeData {
  return {
    schemaVersion: SCHEMA_VERSION,
    profile: emptyProfile(),
    stats: Object.fromEntries(GAME_IDS.map((id) => [id, emptyStats()])) as Record<GameId, GameStats>,
    settings: {
      lighting: 'late-night',
      music: false,
      piano: true,
      haptics: true,
      showArtFilenames: false,
      reduceMotion: false,
      gameDark: false,
    },
    decor: defaultDecor(),
    newHighScoreCount: 0,
    days: { last: null, streak: 0, best: 0, total: 0 },
    dailyCleared: {},
    dailyScores: {},
    dailyStats: { played: 0, bestDay: 0 },
    dailyLog: {},
    dayLog: {},
    viewedDecor: [],
    lettersRead: [],
    presents: [],
    words: {},
    seenHowTo: [],
    seenUnlocks: [],
    selectedGameId: null,
    lastPlayedGameId: null,
    circuit: null,
    circuitRecord: emptyCircuitRecord(),
    garden: emptyGarden(),
  };
}

export function emptyCircuitRecord(): CircuitRecord {
  return { played: 0, wins: 0, losses: 0, ties: 0, bestTotal: 0, history: [] };
}

function cleanCircuit(c: unknown): ActiveCircuit | null {
  if (!c || typeof c !== 'object') return null;
  const x = c as Partial<ActiveCircuit>;
  if (typeof x.seed !== 'string' || x.seed.length !== 4) return null;
  const results = Array.from({ length: CIRCUIT_LEGS }, (_, i) => {
    const r = Array.isArray(x.results) ? x.results[i] : null;
    return r && typeof r === 'object' && typeof r.score === 'number' ? r : null;
  });
  return { seed: x.seed, startedAt: typeof x.startedAt === 'number' ? x.startedAt : Date.now(), results };
}

/** Total score of a circuit's finished tapes. */
export function circuitTotal(c: ActiveCircuit): number {
  return c.results.reduce((sum, r) => sum + (r?.score ?? 0), 0);
}

/** Drops settings that no longer exist (the testing-only "Unlock all decor", v1.10's SFX mute) and applies the lighting lock. */
function cleanSettings(s: Settings): Settings {
  const { unlockAllDecor: _gone, muted: _sfx, ...rest } = s as Settings & { unlockAllDecor?: boolean; muted?: boolean };
  return { ...rest, music: Boolean(rest.music), lighting: LIGHTING_LOCK ?? rest.lighting };
}

/** Deep-ish merge so stats for newly added games/settings always get defaults. */
function hydrate(persisted: Partial<ArcadeData> | undefined): ArcadeData {
  const base = defaultData();
  if (!persisted || typeof persisted !== 'object') return base;
  const stats = { ...base.stats };
  for (const id of GAME_IDS) {
    const p = persisted.stats?.[id];
    if (!p) continue;
    const modes = Object.fromEntries(Object.entries(p.modes ?? {}).map(([k, m]) => [k, { ...emptyModeStats(), ...m }]));
    stats[id] = { ...emptyStats(), ...p, bestMetrics: { ...(p.bestMetrics ?? {}) }, recentRuns: [...(p.recentRuns ?? [])], modes, feats: { ...(p.feats ?? {}) } };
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
    profile: cleanProfile(persisted.profile),
    stats,
    settings: cleanSettings({ ...base.settings, ...(persisted.settings ?? {}) }),
    decor: cleanDecor({ ...base.decor, ...(persisted.decor ?? {}) }),
    days: { ...base.days, ...(persisted.days ?? {}) },
    dailyCleared,
    dailyScores,
    dailyStats: { ...base.dailyStats, ...(persisted.dailyStats ?? {}) },
    dailyLog: { ...(persisted.dailyLog ?? {}) },
    dayLog: { ...(persisted.dayLog ?? {}) },
    viewedDecor: [...(persisted.viewedDecor ?? [])],
    lettersRead: [...(persisted.lettersRead ?? [])],
    presents: [...(persisted.presents ?? [])],
    words: { ...(persisted.words ?? {}) },
    // Tapes whose rules changed in v1.11 show How to play once more.
    seenHowTo: (persisted.seenHowTo ?? []).filter((id) => isGameId(id) && ((persisted.schemaVersion ?? 0) >= 9 || !NEW_RULES.includes(id))),
    seenUnlocks: [...(persisted.seenUnlocks ?? [])],
    selectedGameId: validId(persisted.selectedGameId),
    lastPlayedGameId: validId(persisted.lastPlayedGameId),
    circuit: cleanCircuit(persisted.circuit),
    circuitRecord: { ...emptyCircuitRecord(), ...(persisted.circuitRecord ?? {}), history: [...(persisted.circuitRecord?.history ?? [])] },
    garden: (persisted.schemaVersion ?? 0) >= 10 ? cleanGarden(persisted.garden) : toNewOrder(cleanGarden(persisted.garden)),
  };
}

/** Posters retired in v1.3. */
const RETIRED_POSTERS = ['poster-left-1', 'poster-left-2', 'poster-right-2'];

/** Which modes an older save proves were won, read from its personal-best metric keys. */
function wonModes(id: GameId, stats: Partial<GameStats>): string[] {
  const keys = Object.keys(stats.bestMetrics ?? {});
  const known = GAME_MODES[id].map((m) => m.key);
  if (id === 'tripeaks' || id === 'ten-crush') return (stats.timesCleared ?? 0) > 0 ? ['classic'] : [];
  const out = keys.flatMap((k) => {
    if (id === 'spider-solitaire') return k === 'best-time' ? ['1'] : k === 'best-time-2s' ? ['2'] : [];
    if (id === 'bento-blocks') return k.startsWith('best-time-puzzle-') ? [k.replace('best-time-', '')] : [];
    if (id === 'drink-sort') return k.startsWith('fewest-moves-') ? [k.replace('fewest-moves-', '')] : [];
    if (id === 'arrow-tap-away') return k.startsWith('best-time-') ? [k.split('-')[2]] : [];
    return k.startsWith('best-time-') ? [k.replace('best-time-', '')] : [];
  });
  return known.filter((k) => out.includes(k));
}

/** v3 → v4: backfill what older saves can prove, so earned progress isn't lost. */
function toV4(p: Partial<ArcadeData>): Partial<ArcadeData> {
  const playedDays = new Set<string>(Object.keys(p.dailyScores ?? {}));
  const stats = { ...(p.stats ?? {}) } as Record<GameId, GameStats>;
  for (const id of GAME_IDS) {
    const old = stats[id] as Partial<GameStats> | undefined;
    if (!old) continue;
    const runs = old.recentRuns ?? [];
    runs.forEach((r) => playedDays.add(dayKey(new Date(r.at))));
    const bestMetrics = Object.fromEntries(
      Object.entries(old.bestMetrics ?? {}).map(([k, m]) => [k, { ...m, label: m.label.replace('Best Clear', 'Fastest Win').replace('Most Clears', 'Most Lines Cleared') }]),
    );
    stats[id] = {
      ...emptyStats(),
      ...old,
      bestMetrics,
      finishedRuns: runs.length,
      totalScore: runs.reduce((sum, r) => sum + r.score, 0),
      newHighScores: runs.filter((r) => r.isNewHighScore).length,
      dailyPlayed: Object.values(p.dailyScores ?? {}).filter((day) => day?.[id]).length,
      modes: Object.fromEntries(wonModes(id, old).map((k) => [k, { ...emptyModeStats(), wins: 1 }])),
    };
  }
  const dailyLog: Record<string, DailyDay> = {};
  for (const [day, entries] of Object.entries(p.dailyScores ?? {})) {
    const list = Object.values(entries ?? {});
    if (list.length) dailyLog[day] = summarizeDay(list as DailyEntry[]);
  }
  const days = { last: null, streak: 0, best: 0, ...(p.days ?? {}) };
  const out: Partial<ArcadeData> = { ...p, stats, dailyLog, days: { ...days, total: Math.max(playedDays.size, days.best) } };
  if (p.decor) {
    // Retired posters are swapped for one that isn't already hanging.
    const decor = { ...p.decor } as Record<string, unknown>;
    const slots = ['posterLeft', 'posterRight', 'posterLeft2', 'posterRight2'];
    for (const slot of slots) {
      if (!RETIRED_POSTERS.includes(decor[slot] as string)) continue;
      const used = slots.map((s) => decor[s]);
      decor[slot] = ['poster-right-1', 'poster-baby-goats'].find((id) => !used.includes(id)) ?? null;
    }
    out.decor = decor as unknown as DecorState;
  }
  return out;
}

/** Personal bests that belonged to Next Train's Flow mode. */
const FLOW_METRICS = ['most-trains', 'best-streak'];

/**
 * v5 → v6: Next Train's Flow mode is now Track Operator. Its mode record
 * (renamed Endless), Flow personal bests, big-shift feats, finished runs and
 * wins move over; the high score goes with whichever mode set it.
 */
export function toV6(p: Partial<ArcadeData>): Partial<ArcadeData> {
  const stats = { ...(p.stats ?? {}) } as Partial<Record<GameId, GameStats>>;
  const nt = stats['next-train'];
  if (!nt) return p;
  const flow = nt.modes?.flow;
  const flowMetrics = Object.fromEntries(Object.entries(nt.bestMetrics ?? {}).filter(([k]) => FLOW_METRICS.includes(k)));
  if (!flow && !Object.keys(flowMetrics).length && !nt.feats?.bigShift) return p;
  const to: GameStats = { ...emptyStats(), ...(stats['track-operator'] ?? {}) };
  const rushBest = Math.max(0, ...Object.entries(nt.modes ?? {}).filter(([k]) => k !== 'flow').map(([, m]) => m.best ?? 0));
  const runs = flow?.runs ?? 0;
  const won = flow?.wins ?? 0;
  to.modes = { ...to.modes, ...(flow ? { endless: { ...emptyModeStats(), ...flow } } : {}) };
  to.bestMetrics = { ...to.bestMetrics, ...flowMetrics };
  to.feats = { ...to.feats, ...(nt.feats?.bigShift ? { bigShift: nt.feats.bigShift } : {}) };
  to.timesPlayed += runs;
  to.finishedRuns += runs;
  to.timesCleared += won;
  to.highScore = Math.max(to.highScore, flow?.best ?? 0);
  const { flow: _flow, ...rushModes } = nt.modes ?? {};
  const { bigShift: _big, ...feats } = nt.feats ?? {};
  stats['next-train'] = {
    ...nt,
    modes: rushModes,
    feats,
    bestMetrics: Object.fromEntries(Object.entries(nt.bestMetrics ?? {}).filter(([k]) => !FLOW_METRICS.includes(k))),
    timesPlayed: Math.max(0, nt.timesPlayed - runs),
    finishedRuns: Math.max(0, (nt.finishedRuns ?? 0) - runs),
    timesCleared: Math.max(0, nt.timesCleared - won),
    // Keep a Rush high score; a Flow one went with the Flow mode.
    highScore: flow && (flow.best ?? 0) >= nt.highScore ? rushBest : nt.highScore,
  };
  stats['track-operator'] = to;
  return { ...p, stats: stats as Record<GameId, GameStats> };
}

/** Game ids renamed in v1.8 (applied in order: the old Tape Jam moves out before Night Drop moves in). */
export const RENAMED_GAMES: [from: string, to: GameId][] = [
  ['tape-jam', 'tape-return'],
  ['night-drop', 'tape-jam'],
];

/** Rename one game id everywhere it is stored (stats, Daily scores and logs, how-tos, last played). */
function renameGame(p: Partial<ArcadeData>, from: string, to: GameId): Partial<ArcadeData> {
  const swap = <T>(rec: Record<string, T> | undefined): Record<string, T> | undefined => {
    if (!rec || !(from in rec)) return rec;
    const { [from]: moved, ...rest } = rec;
    return { ...rest, [to]: moved };
  };
  const swapId = (id: unknown) => (id === from ? to : id);
  const out: Partial<ArcadeData> = { ...p };
  if (p.stats) out.stats = swap(p.stats as Record<string, GameStats>) as Record<GameId, GameStats>;
  if (p.dailyScores) out.dailyScores = Object.fromEntries(Object.entries(p.dailyScores).map(([day, e]) => [day, swap(e as Record<string, DailyEntry>) ?? {}])) as ArcadeData['dailyScores'];
  if (p.dailyCleared) out.dailyCleared = Object.fromEntries(Object.entries(p.dailyCleared).map(([day, ids]) => [day, (ids ?? []).map(swapId)])) as ArcadeData['dailyCleared'];
  if (p.dayLog) out.dayLog = Object.fromEntries(Object.entries(p.dayLog).map(([day, d]) => [day, d ? { ...d, games: (d.games ?? []).map(swapId) } : d])) as ArcadeData['dayLog'];
  if (p.seenHowTo) out.seenHowTo = p.seenHowTo.map(swapId) as GameId[];
  out.selectedGameId = swapId(p.selectedGameId) as GameId | null;
  out.lastPlayedGameId = swapId(p.lastPlayedGameId) as GameId | null;
  return out;
}

/** v6 → v7: the tape games swap names. In-progress boards move with them. */
export function toV7(p: Partial<ArcadeData>): Partial<ArcadeData> {
  let out = p;
  for (const [from, to] of RENAMED_GAMES) {
    out = renameGame(out, from, to);
    moveSaves(from, to);
  }
  return out;
}

/** Board saves live under their own keys (see `saves.ts`). */
function moveSaves(from: string, to: string): void {
  try {
    if (typeof localStorage === 'undefined') return;
    const prefix = 'strawberry-electric:save:';
    for (const key of Object.keys(localStorage)) {
      if (!key.startsWith(`${prefix}${from}`) || (key.length > prefix.length + from.length && key[prefix.length + from.length] !== ':')) continue;
      const raw = localStorage.getItem(key);
      localStorage.removeItem(key);
      if (!raw) continue;
      const save = JSON.parse(raw) as { gameId?: string; slot?: string };
      const slot = `${to}${key.slice(prefix.length + from.length)}`;
      localStorage.setItem(prefix + slot, JSON.stringify({ ...save, gameId: to, slot }));
    }
  } catch {
    /* a board that can't be moved just starts fresh */
  }
}

/** Upgrades older saved shapes before `hydrate` fills in defaults. */
function migrate(persisted: unknown, version: number): Partial<ArcadeData> {
  let p = (persisted && typeof persisted === 'object' ? { ...(persisted as Partial<ArcadeData>) } : {}) as Partial<ArcadeData>;
  // v1 → v2: the cans moved off the console onto a TV topper; show it if no topper was chosen.
  if (version < 2 && p.decor && !p.decor.topper) p.decor = { ...p.decor, topper: 'topper-cans' };
  if (version < 4) p = toV4(p);
  if (version < 6) p = toV6(p);
  if (version < 7) p = toV7(p);
  return p;
}

function summarizeDay(entries: DailyEntry[]): DailyDay {
  return [entries.length, entries.reduce((sum, e) => sum + e.score, 0), entries.reduce((max, e) => Math.max(max, e.score), 0)];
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
  return { last: today, streak, best: Math.max(days.best, streak), total: days.total + 1 };
}

function logDay(log: ArcadeData['dayLog'], id: GameId, add: Partial<Omit<DayEntry, 'games'>>): ArcadeData['dayLog'] {
  const today = dayKey();
  const prev = log[today] ?? { plays: 0, wins: 0, games: [] };
  const entry: DayEntry = {
    plays: prev.plays + (add.plays ?? 0),
    wins: prev.wins + (add.wins ?? 0),
    dailyStarts: (prev.dailyStarts ?? 0) + (add.dailyStarts ?? 0),
    dailyWins: (prev.dailyWins ?? 0) + (add.dailyWins ?? 0),
    games: prev.games.includes(id) ? prev.games : [...prev.games, id],
  };
  return { ...log, [today]: entry };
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

      claimProfile: (id, name) =>
        set((s) => {
          const fresh = GAME_IDS.every((g) => s.stats[g].timesPlayed === 0);
          const pinned = PROFILES[id].pinned;
          return {
            profile: { id, name: cleanName(name) || PROFILES[id].defaultName, icon: s.profile.id === id ? s.profile.icon : null },
            ...(fresh && pinned ? { selectedGameId: pinned } : {}),
          };
        }),

      setProfileName: (name) => set((s) => (s.profile.id ? { profile: { ...s.profile, name: cleanName(name) || PROFILES[s.profile.id].defaultName } } : s)),

      setProfileIcon: (icon) => set((s) => ({ profile: { ...s.profile, icon } })),

      startFresh: () => {
        allowShrink();
        set(defaultData());
      },

      registerLaunch: (id) =>
        set((s) => ({
          lastPlayedGameId: id,
          selectedGameId: id,
          stats: { ...s.stats, [id]: { ...s.stats[id], launches: s.stats[id].launches + 1, lastPlayedAt: Date.now() } },
        })),

      registerPlay: (id, daily = false) =>
        set((s) => {
          const prev = s.stats[id];
          const late = new Date().getHours() < LATE_NIGHT_ENDS ? 1 : 0;
          return {
            days: touchDay(s.days),
            dayLog: logDay(s.dayLog, id, { plays: 1, dailyStarts: daily ? 1 : 0 }),
            lastPlayedGameId: id,
            stats: { ...s.stats, [id]: { ...prev, timesPlayed: prev.timesPlayed + 1, latePlays: prev.latePlays + late, lastPlayedAt: Date.now() } },
          };
        }),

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
        const modeKey = report.mode ?? 'classic';
        const mode = { ...emptyModeStats(), ...prev.modes[modeKey] };
        mode.runs += 1;
        mode.wins += report.cleared ? 1 : 0;
        mode.best = Math.max(mode.best, score);
        if (mode.warmupRuns < WARMUP_RUNS) {
          mode.warmupRuns += 1;
          mode.warmupSum += score;
        } else {
          if (score > mode.warmupSum / mode.warmupRuns) mode.beats += 1;
          mode.bestAfterWarmup = Math.max(mode.bestAfterWarmup, score);
        }
        const target = GAME_MODES[id].find((m) => m.key === modeKey)?.target;
        if (target !== undefined && score >= target) mode.onTarget += 1;
        const feats = { ...prev.feats };
        const facts = {
          cleared: report.cleared,
          seconds: report.seconds,
          undos: report.undos ?? 0,
          hints: report.hints,
          metrics: Object.fromEntries(report.metrics.map((m) => [m.key, m.value])),
          flags: report.flags ?? [],
        };
        for (const f of featsFor(id, facts)) feats[f] = (feats[f] ?? 0) + 1;
        // Beating your own best counts; the very first score has nothing to beat.
        const beatOwnBest = isNewHighScore && prev.highScore > 0;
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
          finishedRuns: prev.finishedRuns + 1,
          totalScore: prev.totalScore + score,
          newHighScores: prev.newHighScores + (beatOwnBest ? 1 : 0),
          modes: { ...prev.modes, [modeKey]: mode },
          feats,
        };

        const today = dayKey();
        let dailyCleared = s.dailyCleared;
        let dailyScores = s.dailyScores;
        let dailyStats = s.dailyStats;
        let dailyLog = s.dailyLog;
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
            stat: beatsPrev ? report.headline : prevEntry?.stat,
            seconds: beatsPrev ? Math.round(report.seconds) : prevEntry?.seconds,
          };
          dailyScores[today] = { ...(dailyScores[today] ?? {}), [id]: entry };
          if (!prevEntry) {
            const playedToday = Object.keys(dailyScores[today] ?? {}).length;
            dailyStats = { played: dailyStats.played + 1, bestDay: Math.max(dailyStats.bestDay, playedToday) };
            stats.dailyPlayed += 1;
          }
          dailyLog = { ...dailyLog, [today]: summarizeDay(Object.values(dailyScores[today] ?? {}) as DailyEntry[]) };
        }

        set({
          stats: { ...s.stats, [id]: stats },
          newHighScoreCount: s.newHighScoreCount + (beatOwnBest ? 1 : 0),
          dayLog: logDay(s.dayLog, id, { wins: report.cleared ? 1 : 0, dailyWins: report.daily && report.cleared ? 1 : 0 }),
          days: touchDay(s.days),
          dailyCleared,
          dailyScores,
          dailyStats,
          dailyLog,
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

      markDecorViewed: (id) => set((s) => (s.viewedDecor.includes(id) ? s : { viewedDecor: [...s.viewedDecor, id] })),

      markLettersRead: (ids) => set((s) => (ids.every((id) => s.lettersRead.includes(id)) ? s : { lettersRead: Array.from(new Set([...s.lettersRead, ...ids])) })),

      recordWordDay: (day, tries) => set((s) => (day in s.words ? s : { words: { ...s.words, [day]: tries } })),

      markAllLettersUnread: () => set({ lettersRead: [] }),

      startCircuit: (seed) => set({ circuit: { seed, startedAt: Date.now(), results: Array.from({ length: CIRCUIT_LEGS }, () => null) } }),

      recordCircuitLeg: (seed, leg, result) => {
        const c = get().circuit;
        if (!c || c.seed !== seed || leg < 0 || leg >= CIRCUIT_LEGS) return null;
        const prev = c.results[leg];
        if (prev) return { counted: false, score: prev.score };
        const results = c.results.slice();
        results[leg] = { ...result, score: Math.max(0, Math.round(result.score)), at: Date.now() };
        set({ circuit: { ...c, results } });
        return { counted: true, score: results[leg]!.score };
      },

      settleCircuit: (outcome) =>
        set((s) => {
          const c = s.circuit;
          if (!c || c.results.some((r) => !r)) return s;
          const total = circuitTotal(c);
          const r = s.circuitRecord;
          return {
            circuit: null,
            circuitRecord: {
              played: r.played + 1,
              wins: r.wins + (outcome === 'win' ? 1 : 0),
              losses: r.losses + (outcome === 'loss' ? 1 : 0),
              ties: r.ties + (outcome === 'tie' ? 1 : 0),
              bestTotal: Math.max(r.bestTotal, total),
              history: [{ seed: c.seed, total, outcome, at: Date.now() }, ...r.history].slice(0, CIRCUIT_HISTORY_CAP),
            },
          };
        }),

      quitCircuit: () => set({ circuit: null }),

      tendGarden: ({ now = Date.now(), ...rest }) => {
        const s = get();
        const plays = GAME_IDS.reduce((n, id) => n + s.stats[id].timesPlayed, 0);
        const { garden, events } = tend(s.garden, { ...rest, plays, now });
        if (JSON.stringify(garden) !== JSON.stringify(s.garden)) set({ garden });
        return events;
      },

      waterOrchid: () => set((s) => ({ garden: water(s.garden, Date.now()) })),

      waterVase: () => set((s) => ({ garden: drink(s.garden, Date.now()) })),

      openPresent: (id) =>
        set((s) => {
          if (s.presents.includes(id)) return s;
          // The letter itself shows what was inside, so no unlock banners for it.
          return { presents: [...s.presents, id], seenUnlocks: Array.from(new Set([...s.seenUnlocks, 'topper-vase'])), garden: giveFlower(s.garden, 'christmas-rose') };
        }),

      setPeteDown: (down) => set((s) => (s.garden.peteDown === down ? s : { garden: { ...s.garden, peteDown: down } })),

      resetAllStats: () =>
        set((s) => {
          allowShrink();
          const fresh = defaultData();
          // A clean slate: preferences stay.
          return { ...fresh, settings: s.settings, decor: fresh.decor, profile: s.profile };
        }),

      importData: (raw) => {
        try {
          const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
          const data = (parsed && typeof parsed === 'object' && 'state' in parsed ? (parsed as { state: unknown }).state : parsed) as Partial<ArcadeData>;
          if (!data || typeof data !== 'object' || !data.stats) return false;
          const next = hydrate(migrate(data, data.schemaVersion ?? 1));
          // A file from before profiles keeps whoever is signed in here; otherwise it signs in as its owner.
          if (!next.profile.id) next.profile = get().profile;
          // A deliberate import replaces whatever is here (and lets saving resume after a failed load).
          allowShrink();
          unblockWrites();
          set(next);
          return true;
        } catch {
          return false;
        }
      },
    }),
    {
      name: ARCADE_STORAGE_KEY,
      version: SCHEMA_VERSION,
      // Guarded: a save that fails to load is never overwritten (see `saveGuard.ts`).
      storage: createJSONStorage(() => guardedLocalStorage),
      onRehydrateStorage: () => (_state, error) => {
        if (!error) return;
        console.error('[Strawberry Electric] could not load the saved arcade; saving is paused so it stays intact', error);
        const raw = bootRaw();
        if (raw) stashRescue(raw);
        blockWrites(error);
      },
      partialize: (s): ArcadeData => ({
        schemaVersion: s.schemaVersion,
        profile: s.profile,
        stats: s.stats,
        settings: s.settings,
        decor: s.decor,
        newHighScoreCount: s.newHighScoreCount,
        days: s.days,
        dailyCleared: s.dailyCleared,
        dailyScores: s.dailyScores,
        dailyStats: s.dailyStats,
        dailyLog: s.dailyLog,
        dayLog: s.dayLog,
        viewedDecor: s.viewedDecor,
        lettersRead: s.lettersRead,
        presents: s.presents,
        words: s.words,
        seenHowTo: s.seenHowTo,
        seenUnlocks: s.seenUnlocks,
        selectedGameId: s.selectedGameId,
        lastPlayedGameId: s.lastPlayedGameId,
        circuit: s.circuit,
        circuitRecord: s.circuitRecord,
        garden: s.garden,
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

type ProgressInput = Pick<ArcadeData, 'stats' | 'newHighScoreCount' | 'days' | 'dailyStats' | 'dailyLog' | 'dayLog'> & Partial<Pick<ArcadeData, 'dailyScores' | 'profile' | 'presents'>>;

/** A later run this far over the warm-up average counts toward "Glow Up". */
const GLOW_RATIO = 1.25;

function isWeekend(key: string): boolean {
  const [y, m, d] = key.split('-').map(Number);
  const day = new Date(y, m - 1, d).getDay();
  return day === 0 || day === 6;
}

const seasonProgress = (id: SeasonId, dayLog: ArcadeData['dayLog'], dailyLog: ArcadeData['dailyLog']): SeasonProgress => rangeProgress(SEASONS[id].start, SEASONS[id].end, dayLog, dailyLog);

function rangeProgress(start: string, end: string, dayLog: ArcadeData['dayLog'], dailyLog: ArcadeData['dailyLog']): SeasonProgress {
  const inside = ([key]: [string, unknown]) => key >= start && key <= end;
  const days = Object.entries(dayLog).filter(inside) as [string, DayEntry][];
  const total = (pick: (d: DayEntry) => number) => days.reduce((sum, [, d]) => sum + pick(d), 0);
  return {
    days: days.length,
    plays: total((d) => d.plays),
    wins: total((d) => d.wins),
    dailyStarts: total((d) => d.dailyStarts ?? 0),
    dailyWins: total((d) => d.dailyWins ?? 0),
    dailies: Object.entries(dailyLog).filter(inside).reduce((sum, [, d]) => sum + (d as DailyDay)[0], 0),
    sweeps: Object.entries(dailyLog).filter(inside).filter(([, d]) => (d as DailyDay)[0] >= DAILY_TAPES).length,
  };
}

export function selectProgress(s: ProgressInput, now = new Date()): ProgressSummary {
  const days = Object.entries(s.dayLog);
  const p: ProgressSummary = {
    today: dayKey(now),
    profile: s.profile?.id ?? null,
    presents: s.presents ?? [],
    gifts: rangeProgress(GIFTS_FROM, '9999', s.dayLog, s.dailyLog),
    playedToday: Boolean(s.dayLog[dayKey(now)]),
    dailyToday: GAME_IDS.filter((id) => s.dailyScores?.[dayKey(now)]?.[id]),
    totalPlays: 0,
    totalWins: 0,
    daysPlayed: s.days.total,
    bestDayStreak: s.days.best,
    newHighScores: s.newHighScoreCount,
    hintFreeWins: 0,
    hintFreeGames: 0,
    gamesPlayed: 0,
    gamesWon: 0,
    regularTapes: 0,
    modesWon: 0,
    bestWinStreak: 0,
    noUndoWins: 0,
    pureWins: 0,
    pureGames: 0,
    quickWins: 0,
    latePlays: 0,
    doubleDays: days.filter(([, d]) => d.games.length >= 2).length,
    bingeDays: days.filter(([, d]) => d.plays >= BINGE_GAMES).length,
    weekendDays: days.filter(([key]) => isWeekend(key)).length,
    dailyPlayed: s.dailyStats.played,
    sweeps: 0,
    dailyTotals: [],
    dailyBests: [],
    glowGames: 0,
    seasons: Object.fromEntries(SEASON_IDS.map((id) => [id, seasonProgress(id, s.dayLog, s.dailyLog)])) as Record<SeasonId, SeasonProgress>,
    games: {} as Record<GameId, GameProgress>,
  };
  for (const id of GAME_IDS) {
    const st = s.stats[id];
    p.totalPlays += st.timesPlayed;
    p.totalWins += st.timesCleared;
    p.hintFreeWins += st.hintFreeClears;
    if (st.timesPlayed > 0) p.gamesPlayed++;
    if (st.timesCleared > 0) p.gamesWon++;
    if (st.timesPlayed >= REGULAR_PLAYS) p.regularTapes++;
    if (st.hintFreeClears > 0) p.hintFreeGames++;
    p.bestWinStreak = Math.max(p.bestWinStreak, st.bestClearStreak);
    p.noUndoWins += st.feats.noUndoWin ?? 0;
    p.pureWins += st.feats.pureWin ?? 0;
    if ((st.feats.pureWin ?? 0) > 0) p.pureGames++;
    p.quickWins += st.feats.quickWin ?? 0;
    p.latePlays += st.latePlays;
    const game: GameProgress = { plays: st.timesPlayed, wins: st.timesCleared, noHintWins: st.hintFreeClears, modesOnTarget: 0, targetRuns: 0, modeWins: {}, modeTargetRuns: {}, warmupBeats: 0, warmupRuns: 0, feats: st.feats };
    let glowing = false;
    for (const def of GAME_MODES[id]) {
      const m = st.modes[def.key];
      if (!m) continue;
      if (m.wins > 0) p.modesWon++;
      game.modeWins[def.key] = m.wins;
      if (m.best >= def.target) game.modesOnTarget++;
      game.targetRuns += m.onTarget;
      game.modeTargetRuns[def.key] = m.onTarget;
      game.warmupBeats += m.beats;
      game.warmupRuns = Math.max(game.warmupRuns, m.warmupRuns);
      if (m.warmupRuns >= WARMUP_RUNS && m.warmupSum > 0 && m.bestAfterWarmup >= (m.warmupSum / m.warmupRuns) * GLOW_RATIO) glowing = true;
    }
    if (glowing) p.glowGames++;
    p.games[id] = game;
  }
  for (const [played, total, best] of Object.values(s.dailyLog)) {
    if (played >= DAILY_TAPES) p.sweeps++;
    p.dailyTotals.push(total);
    p.dailyBests.push(best);
  }
  // A full day recorded before the log existed still counts once.
  if (s.dailyStats.bestDay >= DAILY_TAPES) p.sweeps = Math.max(p.sweeps, 1);
  return p;
}

/** React hook: the derived progress summary (unlocks, trophies), memoized on its inputs. */
export function useProgress(): ProgressSummary {
  const stats = useArcadeStore((s) => s.stats);
  const newHighScoreCount = useArcadeStore((s) => s.newHighScoreCount);
  const days = useArcadeStore((s) => s.days);
  const dailyStats = useArcadeStore((s) => s.dailyStats);
  const dailyLog = useArcadeStore((s) => s.dailyLog);
  const dayLog = useArcadeStore((s) => s.dayLog);
  const dailyScores = useArcadeStore((s) => s.dailyScores);
  const profile = useArcadeStore((s) => s.profile);
  const presents = useArcadeStore((s) => s.presents);
  return useMemo(() => selectProgress({ stats, newHighScoreCount, days, dailyStats, dailyLog, dayLog, dailyScores, profile, presents }), [stats, newHighScoreCount, days, dailyStats, dailyLog, dayLog, dailyScores, profile, presents]);
}

/** Games ranked Most → Least played (ties broken by time played, then recency). */
export function rankGames(stats: Record<GameId, GameStats>): GameId[] {
  // Shelved tapes keep their stats but sit out the rankings.
  return [...PLAYABLE_IDS].sort((a, b) => {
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

export interface DailyRecords {
  /** Best combined Daily score in one day, and the day it was set (null before any Daily). */
  bestTotal: number;
  bestTotalDay: string | null;
  /** Best single Daily Tape score, and its day. */
  bestTape: number;
  bestTapeDay: string | null;
}

/** All-time Daily Tape records, read from the permanent Daily log (`skipDay` leaves one day out, e.g. today). */
export function dailyRecords(log: Record<string, DailyDay>, skipDay?: string): DailyRecords {
  const out: DailyRecords = { bestTotal: 0, bestTotalDay: null, bestTape: 0, bestTapeDay: null };
  for (const [day, [, total, best]] of Object.entries(log)) {
    if (day === skipDay) continue;
    if (total > out.bestTotal) {
      out.bestTotal = total;
      out.bestTotalDay = day;
    }
    if (best > out.bestTape) {
      out.bestTape = best;
      out.bestTapeDay = day;
    }
  }
  return out;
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
