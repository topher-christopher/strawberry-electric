/**
 * Profile icons (v1.11): the little round badge next to a name on the Daily
 * receipt, the sign-in screen and Settings. The first four are free; the rest
 * are milestone rewards like any other decoration (`milestones.ts`).
 * Append only: the chosen id is saved.
 */
export const FREE_ICON_IDS = ['icon-strawberry', 'icon-bolt', 'icon-tape', 'icon-tile'] as const;

export const EARNED_ICON_IDS = [
  'icon-popcorn',
  'icon-moon',
  'icon-soda',
  'icon-butter',
  'icon-panda',
  'icon-letters',
  'icon-storm',
  'icon-bus',
  'icon-rocket',
  'icon-rainbow',
  'icon-disco',
  'icon-crown',
  'icon-snowman',
  'icon-party',
  // For Lynn (and Chris)
  'icon-golden',
  'icon-crab',
  // For Paula, Kristee and Chris
  'icon-roadster',
  'icon-cybertruck',
] as const;

export const PROFILE_ICON_IDS = [...FREE_ICON_IDS, ...EARNED_ICON_IDS] as const;
export type ProfileIconId = (typeof PROFILE_ICON_IDS)[number];
export type EarnedIconId = (typeof EARNED_ICON_IDS)[number];

export const isFreeIcon = (id: string): boolean => (FREE_ICON_IDS as readonly string[]).includes(id);

export const PROFILE_ICON_NAMES: Record<ProfileIconId, string> = {
  'icon-strawberry': 'Strawberry',
  'icon-bolt': 'Electric Bolt',
  'icon-tape': 'VHS Tape',
  'icon-tile': 'Mahjong Tile',
  'icon-popcorn': 'Popcorn',
  'icon-moon': 'Night Owl',
  'icon-soda': 'Fizzy Drink',
  'icon-butter': 'Butter Pat',
  'icon-panda': 'Table Panda',
  'icon-letters': 'Wordsmith',
  'icon-storm': 'Lightning Round',
  'icon-bus': 'Bus Driver',
  'icon-rocket': 'Rocket',
  'icon-rainbow': 'Perfect Day',
  'icon-disco': 'Disco Ball',
  'icon-crown': 'Crown',
  'icon-snowman': "Snowman '26",
  'icon-party': "Party Hat '27",
  'icon-golden': 'Golden Retriever',
  'icon-crab': 'Blue Crab',
  'icon-roadster': 'Red Tesla',
  'icon-cybertruck': 'Cybertruck',
};
