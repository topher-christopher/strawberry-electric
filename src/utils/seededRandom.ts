/**
 * Deterministic randomness for Strawberry Electric.
 *
 * Every board is dealt from a Mulberry32 PRNG seeded by a 4-character seed code
 * salted with the game id, so the same code always deals the same board for
 * that game on any device (and different games get different boards from the
 * same code). Keep this file stable — changing the math changes every deal.
 */

/** Mulberry32: tiny, fast, well-distributed 32-bit PRNG. Returns floats in [0, 1). */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** FNV-1a 32-bit string hash, used to turn seed codes + salts into PRNG seeds. */
export function hashString(input: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  // Final avalanche so similar strings diverge strongly.
  h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b);
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35);
  h ^= h >>> 16;
  return h >>> 0;
}

/** Convenience wrapper with the helpers game engines need. */
export class Rng {
  private readonly nextFloat: () => number;

  constructor(seed: number) {
    this.nextFloat = mulberry32(seed);
  }

  /** Float in [0, 1). */
  next(): number {
    return this.nextFloat();
  }

  /** Integer in [min, max] inclusive. */
  int(min: number, max: number): number {
    return min + Math.floor(this.nextFloat() * (max - min + 1));
  }

  bool(chance = 0.5): boolean {
    return this.nextFloat() < chance;
  }

  pick<T>(items: readonly T[]): T {
    return items[Math.floor(this.nextFloat() * items.length)];
  }

  /** Fisher–Yates shuffle into a new array. */
  shuffle<T>(items: readonly T[]): T[] {
    const out = items.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(this.nextFloat() * (i + 1));
      const tmp = out[i];
      out[i] = out[j];
      out[j] = tmp;
    }
    return out;
  }

  /** Derive an independent child generator (for retries that must stay deterministic). */
  fork(label: string | number): Rng {
    return new Rng(hashString(`${Math.floor(this.nextFloat() * 4294967296)}:${label}`));
  }
}

/* ------------------------------------------------------------------ */
/* Seed codes                                                          */
/* ------------------------------------------------------------------ */

/** No 0/O, 1/I/L — easy to read aloud and type on a phone. */
export const SEED_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const SEED_LENGTH = 4;

export function isValidSeedCode(code: string): boolean {
  if (code.length !== SEED_LENGTH) return false;
  for (const ch of code) if (!SEED_ALPHABET.includes(ch)) return false;
  return true;
}

/** Uppercases, strips spaces/dashes and validates. Returns null when the code is not a valid seed. */
export function normalizeSeedCode(input: string): string | null {
  const cleaned = input.toUpperCase().replace(/[\s-]+/g, '');
  return isValidSeedCode(cleaned) ? cleaned : null;
}

/** Fresh random seed code (non-deterministic on purpose). */
export function randomSeedCode(): string {
  const bytes = new Uint32Array(SEED_LENGTH);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < SEED_LENGTH; i++) bytes[i] = Math.floor(Math.random() * 4294967296);
  }
  let code = '';
  for (let i = 0; i < SEED_LENGTH; i++) code += SEED_ALPHABET[bytes[i] % SEED_ALPHABET.length];
  return code;
}

/** Local calendar day key, e.g. `2026-11-27`. */
export function dayKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** The shared "Daily Tape" seed code for a given day (same for everyone, every device). */
export function dailySeedCode(date: Date = new Date()): string {
  let h = hashString(`strawberry-electric:daily:${dayKey(date)}`);
  let code = '';
  for (let i = 0; i < SEED_LENGTH; i++) {
    code += SEED_ALPHABET[h % SEED_ALPHABET.length];
    h = Math.floor(h / SEED_ALPHABET.length) ^ hashString(code);
    h >>>= 0;
  }
  return code;
}

/** PRNG seed for a seed code, salted per game (and per variant) so boards differ between games. */
export function seedFromCode(code: string, salt: string): number {
  return hashString(`${salt}#${code}`);
}

export function rngFromCode(code: string, salt: string): Rng {
  return new Rng(seedFromCode(code, salt));
}
