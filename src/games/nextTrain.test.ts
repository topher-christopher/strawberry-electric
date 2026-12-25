/** Next Train (v1.11): the four-way yard. */
import { describe, expect, it } from 'vitest';
import { Rng } from '@/utils/seededRandom';
import { nextTrainEngine } from './next-train/engine';
import { BERTHS, blockerOf, canLeave, capacity, cellsOf, dispatch, obviousWins, rushHint, rushStuck, rushWon, type RushState } from './next-train/rush';

const deal = (seed: number, difficulty: 'easy' | 'medium' | 'hard') => nextTrainEngine.create(new Rng(seed), { difficulty });
const go = (s: RushState, id: number) => {
  const r = dispatch(s, id);
  expect(r && typeof r === 'object').toBe(true);
  return (r as Exclude<typeof r, string | null>).next;
};

describe('Next Train', () => {
  it('parks trains in all four directions without overlaps, with a seat for every rider', () => {
    for (const d of ['easy', 'medium', 'hard'] as const) {
      const dirs = new Set<string>();
      for (let seed = 1; seed <= 12; seed++) {
        const s = deal(seed, d);
        const cells = [...s.walls, ...s.yard.flatMap((t) => cellsOf(t, s.cols))];
        expect(new Set(cells).size).toBe(cells.length);
        expect(Math.max(...cells)).toBeLessThan(s.rows * s.cols);
        for (let line = 0; line < s.lines; line++) {
          const seats = s.yard.filter((t) => t.line === line).reduce((n, t) => n + capacity(t.len), 0);
          expect(seats).toBeGreaterThan(0);
          expect(s.queue.filter((q) => q === line)).toHaveLength(seats);
        }
        s.yard.forEach((t) => dirs.add(t.dir));
        expect(deal(seed, d)).toEqual(s);
      }
      expect(dirs.size).toBe(4);
    }
  });

  it('every yard clears by following the hints', () => {
    for (const d of ['easy', 'medium', 'hard'] as const) {
      for (let seed = 1; seed <= 15; seed++) {
        let s = deal(seed, d);
        for (let steps = 0; !rushWon(s); steps++) {
          expect(steps).toBeLessThan(40);
          const id = rushHint(s);
          expect(typeof id).toBe('number');
          s = go(s, id as number);
          expect(rushStuck(s)).toBe(false);
        }
        expect(nextTrainEngine.status(s)).toBe('won');
        expect(s.departed).toBe(s.totalTrains);
      }
    }
  });

  it('is a puzzle: medium and hard yards mostly beat "send whatever the front rider wants"', () => {
    for (const d of ['medium', 'hard'] as const) {
      let easy = 0;
      for (let seed = 1; seed <= 25; seed++) if (obviousWins(deal(seed, d))) easy++;
      expect(easy).toBeLessThanOrEqual(8);
    }
  });

  it('a boxed-in train stays put, and five full berths mean Undo', () => {
    const s = deal(3, 'medium');
    const stuck = s.yard.find((t) => !canLeave(s, t))!;
    expect(blockerOf(s, stuck)).not.toBeNull();
    expect(dispatch(s, stuck.id)).toBe('blocked');
    const full: RushState = { ...s, berths: Array.from({ length: BERTHS }, (_, i) => ({ trainId: 100 + i, line: 1, len: 2, riders: 0 })), queue: [0, ...s.queue] };
    expect(dispatch(full, s.yard.find((t) => canLeave(s, t))!.id)).toBe('full');
    expect(rushStuck(full)).toBe(true);
    expect(rushHint(full)).toBe('undo');
  });
});
