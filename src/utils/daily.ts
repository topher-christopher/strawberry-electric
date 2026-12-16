/**
 * Daily Tape helpers. Every calendar day picks nine tapes (out of however many
 * there are) and one mode per tape (e.g. "9×9 Classic", "Hard Polyomino") from
 * the registry, purely from the date — so every device deals the same Daily
 * Tape, lineup and modes included. Daily modes never include an endless mode.
 */
import { PLAYABLE_IDS as GAME_IDS, type GameId } from '@/config/gameIds';
import { getGame, type DailyMode } from '@/config/gamesRegistry';
import { dayKey, hashString } from './seededRandom';

/** Tapes on each day's Daily lineup. */
export const DAILY_TAPES = 9;

const keyOf = (date: Date | string) => (typeof date === 'string' ? date : dayKey(date));

export function dailyModeFor(id: GameId, date: Date | string = new Date()): DailyMode {
  const modes = getGame(id).dailyModes;
  const total = modes.reduce((sum, m) => sum + (m.weight ?? 1), 0);
  let roll = hashString(`strawberry-electric:daily-mode:${keyOf(date)}:${id}`) % total;
  for (const m of modes) {
    roll -= m.weight ?? 1;
    if (roll < 0) return m;
  }
  return modes[0];
}

/**
 * The day's nine Daily Tapes, in channel order. Each tape gets its own hash of
 * the date, so adding a tape later only nudges the lineup instead of reshuffling it.
 */
export function dailyLineup(date: Date | string = new Date()): GameId[] {
  if (GAME_IDS.length <= DAILY_TAPES) return [...GAME_IDS];
  const key = keyOf(date);
  const rank = (id: GameId) => hashString(`strawberry-electric:daily-lineup:${key}:${id}`);
  const picked = new Set([...GAME_IDS].sort((a, b) => rank(a) - rank(b) || GAME_IDS.indexOf(a) - GAME_IDS.indexOf(b)).slice(0, DAILY_TAPES));
  return GAME_IDS.filter((id) => picked.has(id));
}

export function isDailyTape(id: GameId, date: Date | string = new Date()): boolean {
  return dailyLineup(date).includes(id);
}
