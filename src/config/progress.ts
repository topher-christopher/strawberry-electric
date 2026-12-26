/**
 * The derived progress summary every milestone reads. Built from lifetime
 * stats by `selectProgress()` in the store — never stored itself.
 */
import type { FeatId } from './feats';
import type { GameId } from './gameIds';
import type { PresentId } from './letters';
import type { ProfileId } from './profiles';
import type { SeasonId } from './seasons';

export interface GameProgress {
  plays: number;
  wins: number;
  noHintWins: number;
  /** Modes whose best score has reached the mode target. */
  modesOnTarget: number;
  /** Finished runs that reached their mode's target. */
  targetRuns: number;
  /** Wins per mode key. */
  modeWins: Record<string, number>;
  /** Runs that reached the target, per mode key. */
  modeTargetRuns: Record<string, number>;
  /** Runs (after warm-up) that beat that mode's warm-up average. */
  warmupBeats: number;
  /** Most warm-up runs recorded in any single mode (caps at WARMUP_RUNS). */
  warmupRuns: number;
  feats: Partial<Record<FeatId, number>>;
}

export interface SeasonProgress {
  /** Everything below counts only inside the season's dates. */
  days: number;
  plays: number;
  wins: number;
  /** Daily Tapes started / finished / won. */
  dailyStarts: number;
  dailies: number;
  dailyWins: number;
  /** Days with every Daily Tape finished. */
  sweeps: number;
}

/**
 * The day the per-person decor arrived (v1.11). Its goals count from here, so someone with
 * thousands of games and someone brand new both start them at zero.
 */
export const GIFTS_FROM = '2026-12-25';

export interface ProgressSummary {
  /** `YYYY-MM-DD` the summary was built for. */
  today: string;
  /** Who is signed in (decides which personal decor exists for them). */
  profile: ProfileId | null;
  /** Presents unwrapped from letters. */
  presents: PresentId[];
  /** Play since `GIFTS_FROM`. */
  gifts: SeasonProgress;
  /** At least one game has been played today. */
  playedToday: boolean;
  /** Tapes whose Daily Tape has been finished today. */
  dailyToday: GameId[];
  totalPlays: number;
  totalWins: number;
  /** Different calendar days with at least one game. */
  daysPlayed: number;
  bestDayStreak: number;
  /** Times a game's own high score was beaten (a first score doesn't count). */
  newHighScores: number;
  /** Wins without using a single hint (all games). */
  hintFreeWins: number;
  /** Games with at least one no-hint win. */
  hintFreeGames: number;
  /** Tapes played at least once / won at least once / played `REGULAR_PLAYS` times. */
  gamesPlayed: number;
  gamesWon: number;
  regularTapes: number;
  /** Different game modes won at least once. */
  modesWon: number;
  /** Longest run of wins on a single tape. */
  bestWinStreak: number;
  /** Wins without Undo, wins under three minutes, games played between midnight and 4am. */
  noUndoWins: number;
  /** Wins with no hints AND no Undo, and tapes that have at least one. */
  pureWins: number;
  pureGames: number;
  quickWins: number;
  latePlays: number;
  /** Days with 2+ different tapes / `BINGE_GAMES`+ games / on a Saturday or Sunday. */
  doubleDays: number;
  bingeDays: number;
  weekendDays: number;
  /** Lifetime Daily Tapes finished (one per game per day). */
  dailyPlayed: number;
  /** Days where all Daily Tapes were finished. */
  sweeps: number;
  /** Combined Daily score for every day a Daily Tape was played. */
  dailyTotals: number[];
  /** Best single Daily Tape score for each of those days. */
  dailyBests: number[];
  /** Games where a later run beat that mode's warm-up average by 25%+. */
  glowGames: number;
  seasons: Record<SeasonId, SeasonProgress>;
  games: Record<GameId, GameProgress>;
}

/** Games started from midnight up to this hour count as late night. */
export const LATE_NIGHT_ENDS = 4;
/** Plays that make a tape count toward "Channel Surfer". */
export const REGULAR_PLAYS = 50;
/** Games in one day that make it a "Binge Watcher" day. */
export const BINGE_GAMES = 40;
