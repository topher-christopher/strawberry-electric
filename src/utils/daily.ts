/**
 * Daily Tape helpers. Every calendar day picks one mode per game (e.g.
 * "9×9 Classic", "Endless 8×8", "Hard Polyomino") from the registry, purely
 * from the date — so every device deals the same Daily Tape, mode included.
 */
import type { GameId } from '@/config/gameIds';
import { getGame, type DailyMode } from '@/config/gamesRegistry';
import { dayKey, hashString } from './seededRandom';

export function dailyModeFor(id: GameId, date: Date = new Date()): DailyMode {
  const modes = getGame(id).dailyModes;
  const total = modes.reduce((sum, m) => sum + (m.weight ?? 1), 0);
  let roll = hashString(`strawberry-electric:daily-mode:${dayKey(date)}:${id}`) % total;
  for (const m of modes) {
    roll -= m.weight ?? 1;
    if (roll < 0) return m;
  }
  return modes[0];
}
