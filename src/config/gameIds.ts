/**
 * Every mini-game id, in channel order (03 → 14). The VHS shelf shows the nine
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
  'tape-jam',
  'next-train',
  'butter-melt',
] as const;

export type GameId = (typeof GAME_IDS)[number];

export function isGameId(value: string): value is GameId {
  return (GAME_IDS as readonly string[]).includes(value);
}
