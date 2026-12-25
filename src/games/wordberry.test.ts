/** Wordberry (v1.11): the word game, its Word of the Day and the Lightning Round. */
import { describe, expect, it } from 'vitest';
import { CUSTOM_WORDS } from '@/config/words';
import { featsFor } from '@/config/feats';
import { Rng, dailySeedCode, rngFromCode } from '@/utils/seededRandom';
import { ANSWERS } from './wordberry/answers';
import { inDictionary } from './wordberry/dictionary';
import { BOLT_SECONDS, boltLive, guess, isWord, lastClue, markGuess, revealLetter, skipBolt, startBolt, tickBolt, wordEngine as engine, wordStreak, type WordState } from './wordberry/engine';

const word = (answer: string, bonus = 'LEMON'): WordState => ({ answer, guesses: [], shown: [], bolt: { answer: bonus, guesses: [], left: BOLT_SECONDS, phase: 'ready' } });
const play = (s: WordState, ...words: string[]) => words.reduce((cur, w) => guess(cur, w)!, s);
const wordOn = (y: number, m: number, d: number) => engine.create(rngFromCode(dailySeedCode(new Date(y, m - 1, d, 9)), 'wordberry|'), {}).answer;

describe('Wordberry', () => {
  it('every answer and every custom word is five letters and can be typed in', () => {
    expect(new Set(ANSWERS).size).toBe(ANSWERS.length);
    expect(ANSWERS.length).toBeGreaterThan(800);
    for (const w of ANSWERS) expect(/^[A-Z]{5}$/.test(w) && inDictionary(w)).toBe(true);
    for (const c of CUSTOM_WORDS) {
      expect(c.word, `${c.word} in config/words.ts needs exactly five letters`).toMatch(/^[A-Za-z]{5}$/);
      expect(isWord(c.word.toUpperCase())).toBe(true);
      expect(c.hint.length).toBeGreaterThan(0);
      if (c.day) expect(c.day).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });

  it('Magoo is the word on Christmas 2026; other days are the same for everyone, and mostly different', () => {
    expect(wordOn(2026, 12, 25)).toBe('MAGOO');
    const month = Array.from({ length: 31 }, (_, i) => wordOn(2027, 1, i + 1));
    expect(month).toEqual(Array.from({ length: 31 }, (_, i) => wordOn(2027, 1, i + 1)));
    expect(new Set(month).size).toBeGreaterThan(26);
  });

  it('mixes our own words in, now and then', () => {
    const ours = new Set(CUSTOM_WORDS.map((c) => c.word));
    let n = 0;
    for (let i = 0; i < 600; i++) if (ours.has(engine.create(new Rng(i), {}).answer)) n++;
    expect(n).toBeGreaterThan(5);
    expect(n).toBeLessThan(260);
  });

  it('marks letters, counting doubles properly', () => {
    expect(markGuess('MAGOO', 'MANGO')).toEqual([2, 2, 0, 1, 2]);
    expect(markGuess('MAGOO', 'OOZES')).toEqual([1, 1, 0, 0, 0]);
    expect(markGuess('AMBER', 'BEBOP')).toEqual([0, 1, 2, 0, 0]);
    expect(markGuess('AMBER', 'AMBER')).toEqual([2, 2, 2, 2, 2]);
  });

  it('turns away non-words and repeats for free', () => {
    const s = play(word('CRANE'), 'BERRY');
    expect(guess(s, 'QQQQQ')).toBeNull();
    expect(guess(s, 'FOUR')).toBeNull();
    expect(guess(s, 'berry')).toBeNull();
  });

  it('the clue only turns up with one guess left, and ours is the personal one', () => {
    const s = play(word('AMBER'), 'BERRY', 'LEMON', 'HOUSE', 'TIGER');
    expect(lastClue(s)).toBeNull();
    expect(lastClue(guess(s, 'PIANO')!)).toBe(CUSTOM_WORDS.find((c) => c.word === 'AMBER')!.hint);
    const plain = play(word('CRANE'), 'BERRY', 'LEMON', 'HOUSE', 'TIGER', 'PIANO');
    expect(lastClue(plain)).toContain('starts with C');
    const lost = guess(plain, 'MAGIC')!;
    expect(engine.status(lost)).toBe('lost');
    expect(boltLive(lost)).toBe(false);
  });

  it('hints give away at most two letters, never one already placed', () => {
    const s = play(word('CRANE'), 'CLOUD');
    const one = revealLetter(s)!;
    expect(one.at).toBe(1);
    const two = revealLetter(one.next)!;
    expect(two.at).toBe(2);
    expect(revealLetter(two.next)).toBeNull();
  });

  it('a solve in three opens the Lightning Round; a slower one ends the game', () => {
    const fast = play(word('CRANE'), 'BERRY', 'HOUSE', 'CRANE');
    expect(boltLive(fast)).toBe(true);
    expect(engine.status(fast)).toBe('playing');
    expect(engine.status(skipBolt(fast))).toBe('won');
    const slow = play(word('CRANE'), 'BERRY', 'HOUSE', 'PIANO', 'CRANE');
    expect(engine.status(slow)).toBe('won');
    expect(boltLive(slow)).toBe(false);
  });

  it('the bonus word pays for the seconds left, and running out still wins the game', () => {
    const open = play(word('CRANE'), 'CRANE');
    expect(guess(open, 'LEMON')).toBeNull(); // not before Go
    let s = startBolt(open);
    for (let i = 0; i < 10; i++) s = tickBolt(s);
    s = guess(s, 'LIGHT')!;
    expect(engine.status(s)).toBe('playing');
    const won = guess(s, 'LEMON')!;
    expect(engine.status(won)).toBe('won');
    expect(engine.score(won)).toBe(1000 + 300 + 500);
    const fin = engine.finalize(won, { seconds: 500, moves: 3, options: {}, cleared: true });
    expect(fin.headline).toMatchObject({ label: 'Tries', value: 1, of: 6 });
    expect(featsFor('wordberry', { cleared: true, undos: 0, hints: 0, seconds: 500, metrics: {}, flags: fin.flags! } as never)).toContain('boltWord');
    let out = startBolt(open);
    for (let i = 0; i < BOLT_SECONDS + 5; i++) out = tickBolt(out);
    expect(out.bolt!.phase).toBe('lost');
    expect(engine.status(out)).toBe('won');
    expect(engine.score(out)).toBe(1000);
  });

  it('counts the Word of the Day streak', () => {
    expect(wordStreak({}, '2026-12-27')).toBe(0);
    expect(wordStreak({ '2026-12-25': 3, '2026-12-26': 5 }, '2026-12-27')).toBe(2);
    expect(wordStreak({ '2026-12-25': 3, '2026-12-26': 5, '2026-12-27': 1 }, '2026-12-27')).toBe(3);
    expect(wordStreak({ '2026-12-25': 3, '2026-12-26': 0, '2026-12-27': 4 }, '2026-12-27')).toBe(1);
    expect(wordStreak({ '2026-12-26': 2, '2026-12-27': 0 }, '2026-12-27')).toBe(0);
  });
});
