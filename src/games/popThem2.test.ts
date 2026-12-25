/** Pop Them! 2 (v1.11): the sticker-swap puzzle. */
import { describe, expect, it } from 'vitest';
import { Rng, rngFromCode } from '@/utils/seededRandom';
import { bestMove, goalLeft, hasMove, matchesOf, movesOf, orderFilled, play, popThem2Engine as engine, sheetsIn, type P2State, type P2Tile } from './pop-them-2/engine';

const CODES = ['MEOW', 'ABCD', 'QRST', 'WXYZ', 'BUMV', 'KITT'];

/** Rows top → bottom; 0–4 patterns, w wild, H/V zappers, B bomb, L bolt. */
function sheet(rows: string[], features: P2State['features'] = 'both'): P2State {
  const height = rows.length;
  const width = rows[0].length;
  let id = 0;
  const cols: P2Tile[][] = Array.from({ length: width }, (_, c) =>
    Array.from({ length: height }, (_, r) => {
      const ch = rows[height - 1 - r][c];
      const fx = ({ H: 'zap-h', V: 'zap-v', B: 'bomb', L: 'bolt' } as const)[ch as 'H'];
      return { id: id++, kind: ch === 'w' ? -1 : fx ? 0 : Number(ch), ...(fx ? { fx } : {}) };
    }),
  );
  return { width, height, cols, foil: cols.map((c) => c.map(() => 0)), goals: [{ kind: 4, need: 99, got: 0 }], swaps: 9, score: 0, biggest: 0, boosters: 0, bestChain: 0, kinds: 5, palette: [0, 1, 2, 3, 4], mode: 'classic', features, wave: 1, seed: 7, drawn: 0, nextId: id };
}

describe('Pop Them! 2', () => {
  it('deals a full sheet with an order, nothing lined up yet, the same for the same seed', () => {
    for (const mode of ['classic', 'waves'] as const) {
      for (const code of CODES) {
        const s = engine.create(rngFromCode(code, 'p2'), { mode, features: 'both' });
        expect(s.cols.map((c) => c.length)).toEqual(Array(7).fill(8));
        expect(matchesOf(s)).toEqual([]);
        expect(hasMove(s)).toBe(true);
        const foil = s.goals.find((g) => g.kind === 'foil')!;
        expect(s.foil.flat().reduce((a, b) => a + b, 0)).toBe(foil.need);
        expect(s.swaps).toBeGreaterThan(6);
        expect(s.swaps).toBeLessThan(45);
        expect(engine.create(rngFromCode(code, 'p2'), { mode, features: 'both' })).toEqual(s);
      }
    }
  });

  it('every order can be filled with the swaps it comes with, sheet after sheet', () => {
    for (const mode of ['classic', 'waves'] as const) {
      for (const code of CODES) {
        let s = engine.create(rngFromCode(code, 'p2'), { mode, features: 'both' });
        while (engine.status(s) === 'playing') {
          const res = play(s, bestMove(s)!)!;
          expect(res.next.cols.every((c) => c.length === 8)).toBe(true);
          expect(matchesOf(res.next)).toEqual([]);
          expect(hasMove(res.next)).toBe(true);
          if (res.sheet) expect(res.next.swaps).toBeGreaterThan(s.swaps - 1); // spare swaps carry over
          s = res.next;
        }
        expect(engine.status(s)).toBe('won');
        expect(s.wave).toBe(sheetsIn(mode));
      }
    }
  });

  it('rewards planning: swapping at random rarely fills the order', () => {
    let won = 0;
    for (let seed = 1; seed <= 16; seed++) {
      const rng = new Rng(seed + 99);
      let s = engine.create(new Rng(seed), { mode: 'classic', features: 'both' });
      while (engine.status(s) === 'playing') s = play(s, rng.pick(movesOf(s)))!.next;
      if (engine.status(s) === 'won') won++;
    }
    expect(won).toBeLessThanOrEqual(6);
  });

  it('a swap that lines nothing up is free, and neighbors only', () => {
    const s = sheet(['0123', '1230', '2301']);
    expect(play(s, { from: [0, 0], to: [1, 0] })).toBeNull();
    expect(play(s, { from: [0, 0], to: [2, 0] })).toBeNull();
    expect(play(s, { from: [0, 0] })).toBeNull(); // only power-ups go off on a tap
  });

  it('collects patterns and peels foil', () => {
    const s = { ...sheet(['2313', '1132', '4410']), goals: [{ kind: 1, need: 3, got: 0 }, { kind: 'foil' as const, need: 1, got: 0 }] };
    s.foil = s.foil.map((c) => c.slice());
    s.foil[0][1] = 1;
    // Slide the bottom 1 up between the row's two others: 1 1 1.
    const res = play(s, { from: [2, 0], to: [2, 1] })!;
    expect(res.steps[0].cleared).toHaveLength(3);
    expect(res.steps[0].goals.map(goalLeft)).toEqual([0, 0]);
    expect(orderFilled(res.next)).toBe(true);
    expect(engine.status(res.next)).toBe('won');
  });

  it('makes a Zapper from 4, a Bomb from an L or T, a Bolt from 5, and none in Wilds only', () => {
    const four = ['23123', '11314', '40142'];
    const zap = play(sheet(four), { from: [2, 0], to: [2, 1] })!;
    expect(zap.steps[0].spawned).toMatchObject([{ fx: 'zap-h', c: 2 }]);
    expect(play(sheet(four, 'chameleon'), { from: [2, 0], to: [2, 1] })!.steps[0].spawned).toEqual([]);
    const bolt = play(sheet(['23123', '11311', '40142']), { from: [2, 0], to: [2, 1] })!;
    expect(bolt.steps[0].spawned[0].fx).toBe('bolt');
    const bomb = play(sheet(['23123', '30143', '11314', '40142']), { from: [2, 0], to: [2, 1] });
    expect(bomb).not.toBeNull();
    expect(matchesOf(sheet(['0133', '2143', '1114', '4023']))[0]).toMatchObject({ kind: 1, fx: 'bomb' });
  });

  it('wild stickers stand in for any pattern, next to at least two real ones', () => {
    expect(matchesOf(sheet(['1w1', '234', '320']))[0]).toMatchObject({ kind: 1 });
    expect(matchesOf(sheet(['1ww', '234', '320']))).toEqual([]);
  });

  it('sets off power-ups by tap, in chains, and combines two swapped together', () => {
    const s = sheet(['01234', '12340', 'BH123', '34012']);
    const tap = play(s, { from: [0, 1] })!;
    expect(tap.steps[0].blasts.map((b) => b.fx)).toEqual(['bomb', 'zap-h']);
    expect(tap.next.boosters).toBeGreaterThanOrEqual(2);
    expect(tap.next.swaps).toBe(s.swaps - 1);
    // Bomb + Zapper: three rows and three columns.
    const both = play(s, { from: [0, 1], to: [1, 1] })!;
    expect(both.steps[0].cleared.length).toBeGreaterThan(tap.steps[0].cleared.length);
    // A Bolt takes the pattern it's swapped with; two Bolts take everything.
    const one = play(sheet(['01234', '12340', 'L1230', '34012']), { from: [0, 1], to: [1, 1] })!;
    expect(one.steps[0].cleared.filter((x) => x.tile.kind === 1 && !x.tile.fx)).toHaveLength(4);
    expect(play(sheet(['01234', '12340', 'LL230', '34012']), { from: [0, 1], to: [1, 1] })!.steps[0].cleared).toHaveLength(20);
  });
});
