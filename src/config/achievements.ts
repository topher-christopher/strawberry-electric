/**
 * Trophies (tap the 🏆 pill). Like decor unlocks, every trophy is *derived*
 * from lifetime stats — never stored — so it can't drift out of sync.
 */
import { GAME_IDS, type GameId } from './gameIds';
import type { ProgressSummary } from './decorCatalog';

export interface TrophyContext {
  progress: ProgressSummary;
  gamesPlayed: number;
  bestCombo: number;
  dailyPlayed: number;
  dailyBestDay: number;
}

export interface Trophy {
  id: string;
  name: string;
  desc: string;
  emoji: string;
  target: number;
  current: (c: TrophyContext) => number;
}

export const TROPHIES: Trophy[] = [
  { id: 'first-clear', name: 'Pressed Play', desc: 'Clear any tape', emoji: '📼', target: 1, current: (c) => c.progress.totalClears },
  { id: 'clears-10', name: 'Regular', desc: 'Clear 10 tapes', emoji: '🍿', target: 10, current: (c) => c.progress.totalClears },
  { id: 'clears-50', name: 'Couch Legend', desc: 'Clear 50 tapes', emoji: '🛋️', target: 50, current: (c) => c.progress.totalClears },
  { id: 'surfer', name: 'Channel Surfer', desc: `Play all ${GAME_IDS.length} tapes`, emoji: '📺', target: GAME_IDS.length, current: (c) => c.gamesPlayed },
  { id: 'variety', name: 'Arcade Champ', desc: 'Clear 5 different tapes', emoji: '🏅', target: 5, current: (c) => c.progress.distinctGamesCleared },
  { id: 'streak-3', name: 'Hot Streak', desc: 'Play 3 days in a row', emoji: '🔥', target: 3, current: (c) => c.progress.bestDayStreak },
  { id: 'streak-7', name: 'Week on the Couch', desc: 'Play 7 days in a row', emoji: '🗓️', target: 7, current: (c) => c.progress.bestDayStreak },
  { id: 'daily-5', name: 'Daily Ritual', desc: 'Play 5 Daily Tapes', emoji: '☀️', target: 5, current: (c) => c.dailyPlayed },
  { id: 'daily-sweep', name: 'Perfect Day', desc: `Play all ${GAME_IDS.length} Daily Tapes in one day`, emoji: '🌈', target: GAME_IDS.length, current: (c) => c.dailyBestDay },
  { id: 'records-5', name: 'Record Breaker', desc: 'Set 5 new high scores', emoji: '⭐', target: 5, current: (c) => c.progress.newHighScores },
  { id: 'records-25', name: 'Unbeatable', desc: 'Set 25 new high scores', emoji: '👑', target: 25, current: (c) => c.progress.newHighScores },
  { id: 'solo-1', name: 'Figured It Out', desc: 'Clear a tape without a single hint', emoji: '🧠', target: 1, current: (c) => c.progress.hintFreeClears },
  { id: 'solo-25', name: 'No Peeking', desc: '25 clears with no hints', emoji: '🙈', target: 25, current: (c) => c.progress.hintFreeClears },
  { id: 'solo-all', name: 'Big Brain', desc: `A hint-free clear on all ${GAME_IDS.length} tapes`, emoji: '🎓', target: GAME_IDS.length, current: (c) => c.progress.hintFreeGames },
  { id: 'bento-combo', name: 'Bento Master', desc: 'Hit a ×4 combo in Bento Blocks', emoji: '🍱', target: 4, current: (c) => c.bestCombo },
];

export function trophyStatus(t: Trophy, c: TrophyContext): { done: boolean; current: number } {
  const current = Math.min(t.target, t.current(c));
  return { done: current >= t.target, current };
}

export function countPlayed(stats: Record<GameId, { timesPlayed: number }>): number {
  return GAME_IDS.filter((id) => stats[id].timesPlayed > 0).length;
}
