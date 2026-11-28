/** Every mini-game id. The order here is the default VHS shelf order (channels 03 → 11). */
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
] as const;

export type GameId = (typeof GAME_IDS)[number];

export function isGameId(value: string): value is GameId {
  return (GAME_IDS as readonly string[]).includes(value);
}
