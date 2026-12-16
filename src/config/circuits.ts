/**
 * Triple Feature — a three-tape seeded challenge (like a Mario Kart cup instead
 * of a single race). One shareable code, `TF-XXXX`, picks three different tapes,
 * one mode for each (from the registry's `dailyModes`, so never an endless
 * mode) and each tape's seed. Two players who type the same code get the exact
 * same three boards and can compare totals at the end.
 *
 * Pure and engine-free (the room uses it). Like the Daily lineup, every tape is
 * ranked by its own hash of the code, so adding tapes later only rarely changes
 * what an existing code deals — but both players should be on the same version.
 */
import { PLAYABLE_IDS as GAME_IDS, type GameId } from './gameIds';
import { getGame, type DailyMode } from './gamesRegistry';
import { SEED_ALPHABET, SEED_LENGTH, hashString, isValidSeedCode, randomSeedCode } from '@/utils/seededRandom';

export const CIRCUIT_TAPES = 3;
export const CIRCUIT_PREFIX = 'TF';
export const CIRCUIT_NAME = 'Triple Feature';

export interface CircuitLeg {
  id: GameId;
  /** The 4-character seed this tape is dealt with. */
  seed: string;
  mode: DailyMode;
}

export interface Circuit {
  /** The 4-character circuit seed (the `XXXX` of `TF-XXXX`). */
  seed: string;
  code: string;
  legs: CircuitLeg[];
}

function seedFrom(text: string): string {
  let h = hashString(text);
  let out = '';
  for (let i = 0; i < SEED_LENGTH; i++) {
    out += SEED_ALPHABET[h % SEED_ALPHABET.length];
    h = (Math.floor(h / SEED_ALPHABET.length) ^ hashString(out + text)) >>> 0;
  }
  return out;
}

function modeFor(seed: string, id: GameId): DailyMode {
  const modes = getGame(id).dailyModes;
  const total = modes.reduce((sum, m) => sum + (m.weight ?? 1), 0);
  let roll = hashString(`strawberry-electric:circuit-mode:${seed}:${id}`) % total;
  for (const m of modes) {
    roll -= m.weight ?? 1;
    if (roll < 0) return m;
  }
  return modes[0];
}

export function formatCircuitCode(seed: string): string {
  return `${CIRCUIT_PREFIX}-${seed}`;
}

/** The three tapes (in play order), modes and seeds a circuit seed deals. */
export function circuitFromSeed(seed: string): Circuit {
  const rank = (id: GameId) => hashString(`strawberry-electric:circuit:${seed}:${id}`);
  const ids = [...GAME_IDS].sort((a, b) => rank(a) - rank(b) || GAME_IDS.indexOf(a) - GAME_IDS.indexOf(b)).slice(0, CIRCUIT_TAPES);
  return {
    seed,
    code: formatCircuitCode(seed),
    legs: ids.map((id) => ({ id, seed: seedFrom(`strawberry-electric:circuit-leg:${seed}:${id}`), mode: modeFor(seed, id) })),
  };
}

/** `TF-K9P2`, `tf k9p2` or `TFK9P2` → `K9P2`; anything else → null. */
export function parseCircuitCode(input: string): string | null {
  const raw = input
    .toUpperCase()
    .replace(/[–—]/g, '-')
    .replace(/[\s_.]+/g, '');
  const m = raw.match(new RegExp(`^${CIRCUIT_PREFIX}-?([A-Z0-9]{${SEED_LENGTH}})$`));
  return m && isValidSeedCode(m[1]) ? m[1] : null;
}

export function newCircuitSeed(): string {
  return randomSeedCode();
}
