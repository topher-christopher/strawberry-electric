/**
 * Wordberry (CH 19, v1.11) — our own five-letter word game. Six tries to find
 * the word; each guess shows which letters are in the right place, which are
 * in the word somewhere else, and which aren't in it.
 *
 *  - Words are mostly everyday ones (`answers.ts`), with our own mixed in
 *    (`config/words.ts`, which can also pin a word to a date).
 *  - With one guess left a clue turns up by itself: the personal one for our
 *    own words, a letter clue for the rest.
 *  - Solve it in `BOLT_TRIES` tries or fewer and a Strawberry Electric
 *    Lightning Round opens: one bonus word, first letter given, as many guesses
 *    as fit into `BOLT_SECONDS`.
 *
 * The Word of the Day is simply the deal for the day's seed code
 * (`dailySeedCode`), so it's the same for everybody, offline. The view ticks
 * the lightning clock once a second with `tickBolt`.
 */
import type { GameEngine } from '@/games/types';
import { timeBonus } from '@/games/types';
import { CUSTOM_WORDS, type CustomWord } from '@/config/words';
import { dailySeedCode, dayKey, rngFromCode, type Rng } from '@/utils/seededRandom';
import { ANSWERS } from './answers';
import { inDictionary } from './dictionary';

export const LETTERS = 5;
export const TRIES = 6;
export const BOLT_TRIES = 3;
/** Fifteen seconds is over before you've read the board; a minute keeps it rapid but winnable. */
export const BOLT_SECONDS = 60;
/** Letters the Hint button gives away at most. */
export const MAX_HINTS = 2;

/** 2 = right place, 1 = in the word, 0 = not in it. */
export type Mark = 0 | 1 | 2;

export interface BoltRound {
  answer: string;
  guesses: string[];
  /** Seconds left on the clock. */
  left: number;
  /** ready = waiting for Start, on = clock running. */
  phase: 'ready' | 'on' | 'won' | 'lost' | 'skipped';
}

export interface WordState {
  answer: string;
  guesses: string[];
  /** Positions the Hint button has given away. */
  shown: number[];
  /** Opens after a solve in three or fewer. */
  bolt: BoltRound | null;
}

const clean = (w: string) => w.toUpperCase().replace(/[^A-Z]/g, '');
const OURS: CustomWord[] = CUSTOM_WORDS.map((c) => ({ ...c, word: clean(c.word) })).filter((c) => c.word.length === LETTERS);

/** What we know about one of our own words. */
export const customWord = (word: string): CustomWord | undefined => OURS.find((c) => c.word === word);

export const isWord = (guess: string): boolean => guess.length === LETTERS && (Boolean(customWord(guess)) || inDictionary(guess));

/** Classic marking: right places first, then each leftover letter counts only as often as the word has it. */
export function markGuess(answer: string, guess: string): Mark[] {
  const marks: Mark[] = Array(LETTERS).fill(0);
  const spare: Record<string, number> = {};
  for (let i = 0; i < LETTERS; i++) {
    if (guess[i] === answer[i]) marks[i] = 2;
    else spare[answer[i]] = (spare[answer[i]] ?? 0) + 1;
  }
  for (let i = 0; i < LETTERS; i++) {
    if (marks[i] === 2 || !spare[guess[i]]) continue;
    marks[i] = 1;
    spare[guess[i]]--;
  }
  return marks;
}

/** The best thing known about every letter tried so far (for the keyboard). */
export function keyMarks(answer: string, guesses: string[]): Record<string, Mark> {
  const out: Record<string, Mark> = {};
  for (const g of guesses) markGuess(answer, g).forEach((m, i) => (out[g[i]] = Math.max(out[g[i]] ?? 0, m) as Mark));
  return out;
}

export const solved = (s: WordState) => s.guesses[s.guesses.length - 1] === s.answer;
/** The Lightning Round is open (offered, or its clock is running). It is dealt with the word but only opens on a fast solve. */
export const boltLive = (s: WordState) => solved(s) && (s.bolt?.phase === 'ready' || s.bolt?.phase === 'on');

const DEAL_SALT = 'wordberry|';
const ROLL = 0x3fffffff;

/** Seeds of the dates that have their own word. */
let pinned: Map<number, string> | null = null;
function pinnedWord(roll: number): string | undefined {
  if (!pinned) {
    pinned = new Map();
    for (const c of OURS) {
      if (!c.day) continue;
      const [y, m, d] = c.day.split('-').map(Number);
      pinned.set(rngFromCode(dailySeedCode(new Date(y, m - 1, d, 12)), DEAL_SALT).int(0, ROLL), c.word);
    }
  }
  return pinned.get(roll);
}

function pickWord(rng: Rng, not?: string): string {
  const ours = rng.next() < Math.min(1 / 3, OURS.length * 0.03);
  const pool = (ours ? OURS.map((c) => c.word) : ANSWERS).filter((w) => w !== not);
  return rng.pick(pool.length ? pool : ANSWERS);
}

/** Submit a guess. Null when it isn't five letters, isn't a word, or was already tried. */
export function guess(s: WordState, word: string): WordState | null {
  const w = clean(word);
  if (!isWord(w)) return null;
  if (s.bolt?.phase === 'on') {
    if (s.bolt.guesses.includes(w)) return null;
    return { ...s, bolt: { ...s.bolt, guesses: [...s.bolt.guesses, w], phase: w === s.bolt.answer ? 'won' : 'on' } };
  }
  if (solved(s) || s.guesses.length >= TRIES || s.guesses.includes(w)) return null;
  const next = { ...s, guesses: [...s.guesses, w] };
  if (w !== s.answer) return next;
  // Solved. Fast enough for the Lightning Round?
  return next.guesses.length <= BOLT_TRIES ? next : { ...next, bolt: null };
}

export const startBolt = (s: WordState): WordState => (s.bolt?.phase === 'ready' && solved(s) ? { ...s, bolt: { ...s.bolt, phase: 'on' } } : s);
export const skipBolt = (s: WordState): WordState => (s.bolt?.phase === 'ready' && solved(s) ? { ...s, bolt: { ...s.bolt, phase: 'skipped' } } : s);
/** One second gone. */
export function tickBolt(s: WordState): WordState {
  if (s.bolt?.phase !== 'on') return s;
  const left = Math.max(0, s.bolt.left - 1);
  return { ...s, bolt: { ...s.bolt, left, phase: left === 0 ? 'lost' : 'on' } };
}

/** Hint: give away one more letter that hasn't been placed yet. */
export function revealLetter(s: WordState): { next: WordState; at: number } | null {
  if (s.shown.length >= MAX_HINTS || solved(s) || s.guesses.length >= TRIES) return null;
  const placed = new Set(s.shown);
  s.guesses.forEach((g) => markGuess(s.answer, g).forEach((m, i) => m === 2 && placed.add(i)));
  for (let i = 0; i < LETTERS; i++) if (!placed.has(i)) return { next: { ...s, shown: [...s.shown, i] }, at: i };
  return null;
}

/** The clue that turns up when one guess is left. */
export function lastClue(s: WordState): string | null {
  if (solved(s) || s.guesses.length !== TRIES - 1) return null;
  const ours = customWord(s.answer);
  if (ours) return ours.hint;
  const vowels = [...s.answer].filter((c) => 'AEIOU'.includes(c)).length;
  const twice = [...s.answer].find((c, i) => s.answer.indexOf(c) !== i);
  return `It starts with ${s.answer[0]}, ends with ${s.answer[LETTERS - 1]}, and has ${vowels === 0 ? 'no vowels (not counting Y)' : vowels === 1 ? 'one vowel' : `${vowels} vowels`}.${twice ? ` One letter shows up twice.` : ''}`;
}

/** Days in a row (ending today or yesterday) the Word of the Day was solved. */
export function wordStreak(days: Record<string, number>, today: string): number {
  const at = new Date(`${today}T12:00:00`);
  const key = () => dayKey(at);
  if (!days[key()]) {
    if (key() in days) return 0; // played and missed today
    at.setDate(at.getDate() - 1);
  }
  let n = 0;
  while (days[key()]) {
    n++;
    at.setDate(at.getDate() - 1);
  }
  return n;
}

const TRY_POINTS = [1000, 900, 800, 650, 500, 400];
const BOLT_POINTS = 300;
const BOLT_PER_SECOND = 10;

export function scoreOf(s: WordState): number {
  if (!solved(s)) return s.guesses.length ? Math.max(...s.guesses.map((g) => markGuess(s.answer, g).filter((m) => m === 2).length)) * 20 : 0;
  return TRY_POINTS[s.guesses.length - 1] + (s.bolt?.phase === 'won' ? BOLT_POINTS + s.bolt.left * BOLT_PER_SECOND : 0);
}

export const wordEngine: GameEngine<WordState, Record<string, never>> = {
  id: 'wordberry',
  saveVersion: 1,
  defaultOptions: {},
  create(rng) {
    const pin = pinnedWord(rng.int(0, ROLL));
    const answer = pin ?? pickWord(rng);
    // The bonus word is dealt up front, so a shared code has the same one.
    return { answer, guesses: [], shown: [], bolt: { answer: pickWord(rng, answer), guesses: [], left: BOLT_SECONDS, phase: 'ready' } };
  },
  status(s) {
    if (solved(s)) return boltLive(s) ? 'playing' : 'won';
    return s.guesses.length >= TRIES ? 'lost' : 'playing';
  },
  score: scoreOf,
  isStuck: () => false,
  finalize(s, { seconds, cleared }) {
    const tries = s.guesses.length;
    const bolt = s.bolt?.phase === 'won';
    const best = Math.max(0, ...s.guesses.map((g) => markGuess(s.answer, g).filter((m) => m === 2).length));
    return {
      score: scoreOf(s) + (cleared ? timeBonus(seconds, 180, 100) : 0),
      metrics: cleared
        ? [
            { key: 'fewest-tries', label: 'Fewest Tries', value: tries, better: 'lower', format: 'int' },
            { key: 'best-time', label: 'Fastest Solve', value: seconds, better: 'lower', format: 'time' },
            ...(bolt ? [{ key: 'bolt-seconds', label: 'Lightning Seconds Left', value: s.bolt!.left, better: 'higher' as const, format: 'int' as const }] : []),
          ]
        : [],
      flags: [...(cleared && tries <= BOLT_TRIES ? ['quick-solve'] : []), ...(bolt ? ['bolt'] : [])],
      headline: cleared ? { label: 'Tries', value: tries, of: TRIES, format: 'int', detail: bolt ? '⚡ bonus word' : undefined } : { label: 'Letters placed', value: best, of: LETTERS, format: 'int' },
    };
  },
};
