/**
 * VHS shelf pages. The front shelf always holds the nine tapes with the most
 * time played; everything else (new tapes start here) waits on the second
 * shelf, one swipe away. Within a shelf, tapes stay in channel order so they
 * don't shuffle around every time play time changes: a tape only moves when it
 * earns (or loses) a spot on the front shelf.
 *
 * The newest tape (`NEW_TAPE`) borrows the last spot on the front shelf until
 * it has been played once, so nobody has to go looking for it.
 *
 * Someone with a pinned tape (`profiles.ts`; Paula's is Pocket Mahjong) always finds it
 * first on the front shelf.
 */
import { PLAYABLE_IDS as GAME_IDS, type GameId } from './gameIds';

export const SHELF_SIZE = 9;

/** v1.11: the word game. */
export const NEW_TAPE: GameId | null = 'wordberry';

type PlayTime = Partial<Record<GameId, { totalSecondsPlayed: number }>>;

export function shelfPages(stats: PlayTime, pinned?: GameId): GameId[][] {
  const time = (id: GameId) => stats[id]?.totalSecondsPlayed ?? 0;
  const ranked = [...GAME_IDS].sort((a, b) => Number(b === pinned) - Number(a === pinned) || time(b) - time(a) || GAME_IDS.indexOf(a) - GAME_IDS.indexOf(b));
  const front = new Set(ranked.slice(0, SHELF_SIZE));
  if (NEW_TAPE && time(NEW_TAPE) === 0 && !front.has(NEW_TAPE)) {
    front.delete(ranked[SHELF_SIZE - 1]);
    front.add(NEW_TAPE);
  }
  const rest = GAME_IDS.filter((id) => !front.has(id));
  const pages: GameId[][] = [GAME_IDS.filter((id) => front.has(id)).sort((a, b) => Number(b === pinned) - Number(a === pinned))];
  for (let i = 0; i < rest.length; i += SHELF_SIZE) pages.push(rest.slice(i, i + SHELF_SIZE));
  return pages;
}
