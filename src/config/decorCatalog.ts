/**
 * Room decor catalog + unlock rules. Unlocks are *derived* from play progress
 * (never stored), so they can never drift out of sync with the stats.
 *
 * The room starts small — one poster per wall and one thing on the TV — and
 * grows: milestones open a second TV-top spot and a second poster on each wall.
 */
import type { CanId, PosterId, TopperId } from './artManifest';

export interface ProgressSummary {
  totalClears: number;
  totalPlays: number;
  distinctGamesCleared: number;
  newHighScores: number;
  bestDayStreak: number;
  /** Clears finished without using a single hint (all games). */
  hintFreeClears: number;
  /** Games with at least one hint-free clear. */
  hintFreeGames: number;
  /** Lifetime Daily Tapes played (one per game per day). */
  dailyPlayed: number;
  /** Mid-November → early January: holiday decor is free to use. */
  holidaySeason: boolean;
}

export type UnlockRule =
  | { kind: 'default' }
  | { kind: 'clears'; n: number }
  | { kind: 'variety'; n: number }
  | { kind: 'high-scores'; n: number }
  | { kind: 'day-streak'; n: number }
  | { kind: 'hint-free'; n: number }
  | { kind: 'dailies'; n: number }
  /** Free during the holiday season; kept for good after `n` clears. */
  | { kind: 'seasonal'; n: number };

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

/* ------------------------------------------------------------------ */
/* Room layout: slots                                                  */
/* ------------------------------------------------------------------ */

export const WALL_STRING_IDS = ['lights', 'photos', 'holiday', 'none'] as const;
export type WallStringId = (typeof WALL_STRING_IDS)[number];

export interface DecorState {
  posterLeft: PosterId | null;
  posterRight: PosterId | null;
  /** Second poster on each wall (unlocks with Gallery Wall). */
  posterLeft2: PosterId | null;
  posterRight2: PosterId | null;
  topper: TopperId | null;
  /** Second TV-top spot (unlocks with Double Stack). */
  topper2: TopperId | null;
  /** What hangs across the top of the wall. */
  wallString: WallStringId;
}

export type PosterSlot = 'posterLeft' | 'posterRight' | 'posterLeft2' | 'posterRight2';
export type TopperSlot = 'topper' | 'topper2';
export type DecorSlot = PosterSlot | TopperSlot | 'wallString';

export const POSTER_SLOTS: PosterSlot[] = ['posterLeft', 'posterRight', 'posterLeft2', 'posterRight2'];
export const TOPPER_SLOTS: TopperSlot[] = ['topper', 'topper2'];

export const SLOT_LABELS: Record<DecorSlot, string> = {
  posterLeft: 'Left wall',
  posterRight: 'Right wall',
  posterLeft2: 'Left wall 2',
  posterRight2: 'Right wall 2',
  topper: 'TV top',
  topper2: 'TV top 2',
  wallString: 'Wall string',
};

export interface SlotUpgrade {
  id: string;
  name: string;
  desc: string;
  slots: DecorSlot[];
  rule: UnlockRule;
}

/** Room upgrades: extra spots that open as you play. */
export const SLOT_UPGRADES: SlotUpgrade[] = [
  { id: 'slot-topper-2', name: 'Double Stack', desc: 'A second spot on top of the TV', slots: ['topper2'], rule: { kind: 'clears', n: 10 } },
  { id: 'slot-posters-2', name: 'Gallery Wall', desc: 'A second poster on each wall', slots: ['posterLeft2', 'posterRight2'], rule: { kind: 'clears', n: 20 } },
];

export function slotRule(slot: DecorSlot): UnlockRule {
  return SLOT_UPGRADES.find((u) => u.slots.includes(slot))?.rule ?? { kind: 'default' };
}

/* ------------------------------------------------------------------ */
/* Collectibles                                                        */
/* ------------------------------------------------------------------ */

export const POSTERS: DecorItem<PosterId>[] = [
  { id: 'poster-left-1', name: 'Neon Sunset', rule: { kind: 'default' } },
  { id: 'poster-right-1', name: 'Strawberry Wave', rule: { kind: 'default' } },
  { id: 'poster-left-2', name: 'Midnight Movie', rule: { kind: 'clears', n: 3 } },
  { id: 'poster-right-2', name: 'Arcade Champ', rule: { kind: 'variety', n: 4 } },
  { id: 'poster-christmas', name: 'Merry & Bright', rule: { kind: 'seasonal', n: 20 } },
  { id: 'poster-mario-bros', name: 'Mario Bros. Pixel', rule: { kind: 'clears', n: 30 } },
  { id: 'poster-sonic', name: 'Sonic', rule: { kind: 'day-streak', n: 7 } },
  { id: 'poster-baby-goats', name: 'Baby Goats', rule: { kind: 'high-scores', n: 15 } },
  { id: 'poster-mario-party', name: 'Mario Party', rule: { kind: 'dailies', n: 25 } },
  { id: 'poster-waluigi', name: 'Waluigi', rule: { kind: 'hint-free', n: 15 } },
  { id: 'poster-dk-jamboree', name: 'DK Jamboree', rule: { kind: 'clears', n: 60 } },
  { id: 'poster-jurassic-park', name: 'Jurassic Park', rule: { kind: 'hint-free', n: 40 } },
  { id: 'poster-487', name: '487', rule: { kind: 'clears', n: 100 } },
];

export const TOPPERS: DecorItem<TopperId>[] = [
  { id: 'topper-cans', name: 'Strawberry Electric Cans', rule: { kind: 'default' } },
  { id: 'topper-1', name: 'Bunny-Ear Antenna', rule: { kind: 'clears', n: 1 } },
  { id: 'topper-2', name: 'Lava Lamp', rule: { kind: 'day-streak', n: 3 } },
  { id: 'topper-xmas-tree', name: 'Charlie Brown Tree', rule: { kind: 'seasonal', n: 20 } },
  { id: 'topper-camera', name: 'Film Camera', rule: { kind: 'clears', n: 15 } },
  { id: 'topper-dinos', name: 'Dino Figurines', rule: { kind: 'high-scores', n: 10 } },
  { id: 'topper-beanies', name: 'Beanie Babies', rule: { kind: 'day-streak', n: 5 } },
  { id: 'topper-gamecube', name: 'GameCube', rule: { kind: 'variety', n: 9 } },
];

export const WALL_STRINGS: DecorItem<WallStringId>[] = [
  { id: 'lights', name: 'Fairy Lights', rule: { kind: 'default' } },
  { id: 'photos', name: 'Film Photo String', rule: { kind: 'clears', n: 5 } },
  { id: 'holiday', name: 'Christmas Bulbs', rule: { kind: 'seasonal', n: 20 } },
  { id: 'none', name: 'Bare Wall', rule: { kind: 'default' } },
];

export const CANS: CanItem[] = [
  { id: 'original', name: 'Original', flavor: 'Strawberry + spark', rule: { kind: 'default' }, body: '#ff3d6e', band: '#ffe3ec', bolt: '#fff35c' },
  { id: 'voltage-berry', name: 'Voltage Berry', flavor: 'Blue raspberry jolt', rule: { kind: 'clears', n: 5 }, body: '#5b4cff', band: '#d9d4ff', bolt: '#ffe14d' },
  { id: 'kiwi-shock', name: 'Kiwi Shock', flavor: 'Kiwi-lime zap', rule: { kind: 'high-scores', n: 5 }, body: '#62c94a', band: '#efffd9', bolt: '#ffffff' },
  { id: 'midnight-plum', name: 'Midnight Plum', flavor: 'Late-night plum fizz', rule: { kind: 'clears', n: 25 }, body: '#4b1d52', band: '#e9c8ee', bolt: '#c9f2ff' },
];

/** Everything that can unlock (for the "Unlocked!" toasts and collection counts). */
export function allUnlockables(): { id: string; name: string; rule: UnlockRule }[] {
  return [...SLOT_UPGRADES, ...POSTERS, ...TOPPERS, ...WALL_STRINGS, ...CANS];
}

/* ------------------------------------------------------------------ */
/* Rules                                                               */
/* ------------------------------------------------------------------ */

/** Nov 15 → Jan 6, every year. */
export function isHolidaySeason(d: Date): boolean {
  const m = d.getMonth();
  const day = d.getDate();
  return (m === 10 && day >= 15) || m === 11 || (m === 0 && day <= 6);
}

function count(current: number, n: number) {
  return { done: current >= n, current: Math.min(current, n), target: n };
}

export function ruleProgress(rule: UnlockRule, p: ProgressSummary): { done: boolean; current: number; target: number } {
  switch (rule.kind) {
    case 'default':
      return { done: true, current: 1, target: 1 };
    case 'clears':
      return count(p.totalClears, rule.n);
    case 'variety':
      return count(p.distinctGamesCleared, rule.n);
    case 'high-scores':
      return count(p.newHighScores, rule.n);
    case 'day-streak':
      return count(p.bestDayStreak, rule.n);
    case 'hint-free':
      return count(p.hintFreeClears, rule.n);
    case 'dailies':
      return count(p.dailyPlayed, rule.n);
    case 'seasonal': {
      const c = count(p.totalClears, rule.n);
      return p.holidaySeason ? { ...c, done: true } : c;
    }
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
    case 'hint-free':
      return `${rule.n} clears with no hints`;
    case 'dailies':
      return `Play ${rule.n} Daily Tapes`;
    case 'seasonal':
      return `Holiday season, or ${rule.n} clears`;
  }
}

export function isUnlocked(rule: UnlockRule, p: ProgressSummary, unlockAll: boolean): boolean {
  return unlockAll || ruleProgress(rule, p).done;
}

/* ------------------------------------------------------------------ */
/* Equipping                                                           */
/* ------------------------------------------------------------------ */

/**
 * Put a poster (or nothing) in a slot. A poster can only hang in one spot, so
 * if it's already up elsewhere the two spots swap.
 */
export function equipPoster(decor: DecorState, slot: PosterSlot, id: PosterId | null): Partial<DecorState> {
  if (id === null) return { [slot]: null };
  if (decor[slot] === id) return {};
  const other = POSTER_SLOTS.find((s) => s !== slot && decor[s] === id);
  return other ? { [slot]: id, [other]: decor[slot] } : { [slot]: id };
}

/** Same rule for the TV-top spots. */
export function equipTopper(decor: DecorState, slot: TopperSlot, id: TopperId | null): Partial<DecorState> {
  if (id === null) return { [slot]: null };
  if (decor[slot] === id) return {};
  const other = TOPPER_SLOTS.find((s) => s !== slot && decor[s] === id);
  return other ? { [slot]: id, [other]: decor[slot] } : { [slot]: id };
}
