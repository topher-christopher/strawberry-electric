/**
 * VHS shelf pages. The front shelf always holds the nine tapes with the most
 * time played; everything else (new tapes start here) waits on the second
 * shelf, one swipe away. Within a shelf, tapes stay in channel order so they
 * don't shuffle around every time play time changes: a tape only moves when it
 * earns (or loses) a spot on the front shelf.
 */
import { PLAYABLE_IDS as GAME_IDS, type GameId } from './gameIds';

export const SHELF_SIZE = 9;

type PlayTime = Partial<Record<GameId, { totalSecondsPlayed: number }>>;

export function shelfPages(stats: PlayTime): GameId[][] {
  const time = (id: GameId) => stats[id]?.totalSecondsPlayed ?? 0;
  const ranked = [...GAME_IDS].sort((a, b) => time(b) - time(a) || GAME_IDS.indexOf(a) - GAME_IDS.indexOf(b));
  const front = new Set(ranked.slice(0, SHELF_SIZE));
  const rest = GAME_IDS.filter((id) => !front.has(id));
  const pages: GameId[][] = [GAME_IDS.filter((id) => front.has(id))];
  for (let i = 0; i < rest.length; i += SHELF_SIZE) pages.push(rest.slice(i, i + SHELF_SIZE));
  return pages;
}
