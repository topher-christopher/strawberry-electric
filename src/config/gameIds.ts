/**
 * Every mini-game id, in channel order (03 → 23). The VHS shelf shows the nine
 * most-played tapes up front (see `shelfPages()` in `config/shelf.ts`); the rest
 * sit on the second shelf.
 */
export const GAME_IDS = [
  'spider-solitaire',
  'drink-sort',
  'zen-tile-match',
  'tripeaks',
  'arrow-tap-away',
  'bento-blocks',
  'pop-them',
  'ten-crush',
  'sudoku',
  'tape-return',
  'next-train',
  'butter-melt',
  'pop-them-2',
  'track-operator',
  'tape-jam',
  'mahjong',
  'wordberry',
  'dots',
  'paper-moon',
  'strawberry-fade',
  'triple-berry',
] as const;

export type GameId = (typeof GAME_IDS)[number];

export function isGameId(value: string): value is GameId {
  return (GAME_IDS as readonly string[]).includes(value);
}

/**
 * Tapes taken off the shelf for now (v1.10: Arrow Tap-Away; v1.12: Next Train,
 * Butter Melt and Pop Them! 2, whose awards moved to the four new tapes, see
 * `CARRY` in `milestones.ts`). Their code, saves
 * and stats stay (nothing earned is lost, and bringing one back is a one-line
 * change), but they're not on the shelf, the Daily lineup, Triple Features,
 * SURF, seed codes or the per-tape trophies.
 */
export const SHELVED_IDS: readonly GameId[] = ['arrow-tap-away', 'next-train', 'butter-melt', 'pop-them-2'];

export function isShelved(id: GameId): boolean {
  return SHELVED_IDS.includes(id);
}

/** The tapes you can play, in channel order. */
export const PLAYABLE_IDS: readonly GameId[] = GAME_IDS.filter((id) => !isShelved(id));
