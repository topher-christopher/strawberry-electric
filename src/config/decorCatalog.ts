/**
 * Room decor catalog + unlock rules. Unlocks are *derived* from play progress
 * (never stored), so they can never drift out of sync with the stats.
 */
import type { CanId, PosterId, TopperId } from './artManifest';

export interface ProgressSummary {
  totalClears: number;
  totalPlays: number;
  distinctGamesCleared: number;
  newHighScores: number;
  bestDayStreak: number;
}

export type UnlockRule =
  | { kind: 'default' }
  | { kind: 'clears'; n: number }
  | { kind: 'variety'; n: number }
  | { kind: 'high-scores'; n: number }
  | { kind: 'day-streak'; n: number };

export interface DecorItem<Id extends string> {
  id: Id;
  name: string;
  rule: UnlockRule;
}

export interface CanItem extends DecorItem<CanId> {
  /** Fallback illustration colors. */
  body: string;
  band: string;
  bolt: string;
  flavor: string;
}

export const POSTERS: DecorItem<PosterId>[] = [
  { id: 'poster-left-1', name: 'Neon Sunset', rule: { kind: 'default' } },
  { id: 'poster-left-2', name: 'Midnight Movie', rule: { kind: 'clears', n: 3 } },
  { id: 'poster-right-1', name: 'Strawberry Wave', rule: { kind: 'default' } },
  { id: 'poster-right-2', name: 'Arcade Champ', rule: { kind: 'variety', n: 4 } },
];

export const LEFT_POSTERS: PosterId[] = ['poster-left-1', 'poster-left-2'];
export const RIGHT_POSTERS: PosterId[] = ['poster-right-1', 'poster-right-2'];

export const TOPPERS: DecorItem<TopperId>[] = [
  { id: 'topper-cans', name: 'Strawberry Electric Cans', rule: { kind: 'default' } },
  { id: 'topper-1', name: 'Bunny-Ear Antenna', rule: { kind: 'clears', n: 1 } },
  { id: 'topper-2', name: 'Lava Lamp', rule: { kind: 'day-streak', n: 3 } },
];

export const CANS: CanItem[] = [
  { id: 'original', name: 'Original', flavor: 'Strawberry + spark', rule: { kind: 'default' }, body: '#ff3d6e', band: '#ffe3ec', bolt: '#fff35c' },
  { id: 'voltage-berry', name: 'Voltage Berry', flavor: 'Blue raspberry jolt', rule: { kind: 'clears', n: 5 }, body: '#5b4cff', band: '#d9d4ff', bolt: '#ffe14d' },
  { id: 'kiwi-shock', name: 'Kiwi Shock', flavor: 'Kiwi-lime zap', rule: { kind: 'high-scores', n: 5 }, body: '#62c94a', band: '#efffd9', bolt: '#ffffff' },
  { id: 'midnight-plum', name: 'Midnight Plum', flavor: 'Late-night plum fizz', rule: { kind: 'clears', n: 25 }, body: '#4b1d52', band: '#e9c8ee', bolt: '#c9f2ff' },
];

export function ruleProgress(rule: UnlockRule, p: ProgressSummary): { done: boolean; current: number; target: number } {
  switch (rule.kind) {
    case 'default':
      return { done: true, current: 1, target: 1 };
    case 'clears':
      return { done: p.totalClears >= rule.n, current: Math.min(p.totalClears, rule.n), target: rule.n };
    case 'variety':
      return { done: p.distinctGamesCleared >= rule.n, current: Math.min(p.distinctGamesCleared, rule.n), target: rule.n };
    case 'high-scores':
      return { done: p.newHighScores >= rule.n, current: Math.min(p.newHighScores, rule.n), target: rule.n };
    case 'day-streak':
      return { done: p.bestDayStreak >= rule.n, current: Math.min(p.bestDayStreak, rule.n), target: rule.n };
  }
}

export function ruleLabel(rule: UnlockRule): string {
  switch (rule.kind) {
    case 'default':
      return 'Included';
    case 'clears':
      return rule.n === 1 ? 'Clear any game once' : `Clear ${rule.n} games`;
    case 'variety':
      return `Clear ${rule.n} different games`;
    case 'high-scores':
      return `Set ${rule.n} new high scores`;
    case 'day-streak':
      return `Play ${rule.n} days in a row`;
  }
}

export function isUnlocked(rule: UnlockRule, p: ProgressSummary, unlockAll: boolean): boolean {
  return unlockAll || ruleProgress(rule, p).done;
}
