/**
 * VHS shelf pages. The front shelf always holds the nine tapes with the most
 * time played; everything else (new tapes start here) waits on the second
 * shelf, one swipe away. Within a shelf, tapes stay in channel order so they
 * don't shuffle around every time play time changes: a tape only moves when it
 * earns (or loses) a spot on the front shelf.
 *
 * New tapes (`NEW_TAPES`) borrow the last spots on the front shelf until each has
 * been played once, so nobody has to go looking for them.
 *
 * Someone with a pinned tape (`profiles.ts`; Paula's is Pocket Mahjong) always finds it
 * first on the front shelf.
 */
import { PLAYABLE_IDS as GAME_IDS, type GameId } from './gameIds';

export const SHELF_SIZE = 9;

/** v1.12: the four tapes that replaced Next Train, Butter Melt and Pop Them! 2. */
export const NEW_TAPES: readonly GameId[] = ['dots', 'paper-moon', 'strawberry-fade', 'triple-berry'];

type PlayTime = Partial<Record<GameId, { totalSecondsPlayed: number }>>;

export function shelfPages(stats: PlayTime, pinned?: GameId): GameId[][] {
  const time = (id: GameId) => stats[id]?.totalSecondsPlayed ?? 0;
  const ranked = [...GAME_IDS].sort((a, b) => Number(b === pinned) - Number(a === pinned) || time(b) - time(a) || GAME_IDS.indexOf(a) - GAME_IDS.indexOf(b));
  const unplayed = NEW_TAPES.filter((id) => time(id) === 0);
  const front = new Set([...ranked.filter((id) => !unplayed.includes(id)).slice(0, SHELF_SIZE - unplayed.length), ...unplayed]);
  const rest = GAME_IDS.filter((id) => !front.has(id));
  const pages: GameId[][] = [GAME_IDS.filter((id) => front.has(id)).sort((a, b) => Number(b === pinned) - Number(a === pinned))];
  for (let i = 0; i < rest.length; i += SHELF_SIZE) pages.push(rest.slice(i, i + SHELF_SIZE));
  return pages;
}
