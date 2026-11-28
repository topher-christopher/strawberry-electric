import { describe, expect, it } from 'vitest';
import { Rng, dailySeedCode, isValidSeedCode, normalizeSeedCode, randomSeedCode, rngFromCode } from '@/utils/seededRandom';
import { applyPour, isSolved, smartPour, solve, generateSortDeal } from './shared/sortCore';
import { spiderEngine, moveRun, dealRow, runStart } from './spider-solitaire/engine';
import { tripeaksEngine, SLOTS, playableSlots, isExposed } from './tripeaks/engine';
import { zenEngine, isFree, pickTile, TILE_TYPES } from './zen-tile-match/engine';
import { arrowEngine, freeArrows, tapArrow, remaining } from './arrow-tap-away/engine';
import { popEngine, popGroup, remainingTiles } from './pop-them/engine';
import { canPair, pairCells, addRows, type TenCell } from './ten-crush/engine';
import { sudokuEngine, countSolutions, geometry, cycleCell, conflicts } from './sudoku/engine';

const SEEDS = ['ABCD', 'ZZ99', 'MEOW', 'K7Q2', 'HJKP'];

describe('seeded random', () => {
  it('is deterministic per code + salt', () => {
    const a = rngFromCode('ABCD', 'x');
    const b = rngFromCode('ABCD', 'x');
    const c = rngFromCode('ABCD', 'y');
    const seqA = Array.from({ length: 5 }, () => a.next());
    expect(seqA).toEqual(Array.from({ length: 5 }, () => b.next()));
    expect(seqA).not.toEqual(Array.from({ length: 5 }, () => c.next()));
  });

  it('produces valid seed codes', () => {
    for (let i = 0; i < 50; i++) expect(isValidSeedCode(randomSeedCode())).toBe(true);
    expect(isValidSeedCode(dailySeedCode(new Date(2026, 10, 27)))).toBe(true);
    expect(dailySeedCode(new Date(2026, 10, 27))).toBe(dailySeedCode(new Date(2026, 10, 27, 23, 59)));
    expect(normalizeSeedCode(' ab-cd ')).toBe('ABCD');
    expect(normalizeSeedCode('AB0D')).toBeNull();
  });

  it('shuffles without losing items', () => {
    const r = new Rng(42);
    const out = r.shuffle([1, 2, 3, 4, 5, 6, 7, 8]);
    expect([...out].sort()).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
  });
});

describe('sort core (Café & Fizz / Symbol Stack)', () => {
  for (const pourAll of [true, false]) {
    it(`deals are solvable (pourAll=${pourAll})`, () => {
      for (const code of SEEDS) {
        const tubes = generateSortDeal(rngFromCode(code, 'sort'), pourAll ? 7 : 6, 2, 4, pourAll);
        const path = solve(tubes, 4, pourAll, 60000);
        expect(path, `seed ${code}`).toBeTruthy();
        let state = { tubes, capacity: 4, moves: 0 };
        for (const m of path!) state = applyPour(state, m, pourAll)!;
        expect(isSolved(state.tubes, 4)).toBe(true);
      }
    });
  }

  it('smart pour prefers a matching tube over an empty one', () => {
    const state = { tubes: [[0, 1], [2, 1], [], [0, 0, 2, 2]], capacity: 4, moves: 0 };
    const res = smartPour(state, 0, true);
    expect(res?.to).toBe(1);
  });
});

describe('Spider Solitaire', () => {
  it('deals 54 to the tableau and 50 to the stock', () => {
    const s = spiderEngine.create(rngFromCode('ABCD', 'spider'), { suits: '1' });
    expect(s.cols.reduce((n, c) => n + c.length, 0)).toBe(54);
    expect(s.stock.length).toBe(50);
    expect(s.cols.every((c) => c[c.length - 1].faceUp)).toBe(true);
  });

  it('collapses a completed K→A run', () => {
    const run = Array.from({ length: 12 }, (_, k) => ({ id: k, rank: 13 - k, suit: 'S' as const, faceUp: true }));
    const ace = { id: 99, rank: 1, suit: 'S' as const, faceUp: true };
    const cols = Array.from({ length: 10 }, () => [] as typeof run);
    cols[0] = run;
    cols[1] = [{ id: 50, rank: 5, suit: 'S', faceUp: false }, ace];
    const next = moveRun({ cols, stock: [], done: [], score: 500 }, { from: 1, index: 1, to: 0 });
    expect(next?.done.length).toBe(1);
    expect(next?.cols[0].length).toBe(0);
    expect(next?.cols[1][0].faceUp).toBe(true);
    expect(runStart(next!.cols[1])).toBe(0);
  });

  it('deals one card onto each column', () => {
    const s = spiderEngine.create(rngFromCode('ZZ99', 'spider'), { suits: '2' });
    const d = dealRow(s)!;
    expect(d.stock.length).toBe(40);
    d.cols.forEach((c, i) => expect(c.length).toBe(s.cols[i].length + 1));
  });
});

describe('TriPeaks', () => {
  it('has a consistent 28-slot layout', () => {
    expect(SLOTS.length).toBe(28);
    const s = tripeaksEngine.create(rngFromCode('ABCD', 'tp'), {});
    expect(s.stock.length).toBe(23);
    expect(s.waste.length).toBe(1);
    const exposed = s.tableau.map((_, i) => isExposed(s.tableau, i)).filter(Boolean).length;
    expect(exposed).toBe(10);
    playableSlots(s).forEach((i) => expect(i).toBeGreaterThanOrEqual(18));
  });
});

describe('Zen Tile Match', () => {
  it('uses each tile type in multiples of three and starts with free tiles', () => {
    for (const difficulty of ['easy', 'medium', 'hard'] as const) {
      const s = zenEngine.create(rngFromCode('MEOW', 'zen'), { difficulty });
      const counts = new Array(TILE_TYPES).fill(0);
      s.tiles.forEach((t) => counts[t.type]++);
      counts.forEach((c) => expect(c % 3).toBe(0));
      expect(s.tiles.some((t) => isFree(s.tiles, t))).toBe(true);
    }
  });

  it('pops a triple from the tray', () => {
    let s = zenEngine.create(rngFromCode('ABCD', 'zen'), { difficulty: 'easy' });
    s = { ...s, tiles: [{ id: 1, type: 2, x: 0, y: 0, z: 0 }, { id: 2, type: 2, x: 4, y: 0, z: 0 }, { id: 3, type: 2, x: 8, y: 0, z: 0 }], tray: [] };
    s = pickTile(s, 1)!.next;
    s = pickTile(s, 2)!.next;
    const r = pickTile(s, 3)!;
    expect(r.popped.length).toBe(3);
    expect(r.next.tray.length).toBe(0);
    expect(zenEngine.status(r.next)).toBe('won');
  });
});

describe('Arrow Tap-Away', () => {
  it('every generated board can be fully cleared', () => {
    for (const size of ['small', 'medium', 'large'] as const) {
      for (const code of SEEDS) {
        let s = arrowEngine.create(rngFromCode(code, 'arrow'), { size });
        expect(s.total).toBe(s.size * s.size);
        for (let guard = 0; guard < 200 && remaining(s) > 0; guard++) {
          const [first] = freeArrows(s);
          expect(first, `stuck on ${code}/${size}`).toBeDefined();
          s = tapArrow(s, first)!.next;
        }
        expect(remaining(s)).toBe(0);
      }
    }
  });
});

describe('Pop Them!', () => {
  it('pops groups, applies gravity and centers columns', () => {
    const s = popEngine.create(rngFromCode('ABCD', 'pop'), { kinds: '3' });
    const total = remainingTiles(s);
    // Find any poppable group.
    let popped = false;
    outer: for (let c = 0; c < s.width; c++)
      for (let r = 0; r < s.cols[c].length; r++) {
        const res = popGroup(s, c, r);
        if (res) {
          expect(remainingTiles(res.next)).toBe(total - res.popped.length);
          popped = true;
          break outer;
        }
      }
    expect(popped).toBe(true);
    const lone = { ...s, cols: [[], [{ id: 1, kind: 0 }, { id: 2, kind: 0 }], [], [], [], [], [], []] };
    const res = popGroup(lone, 1, 0)!;
    expect(res.next.cols.every((c) => c.length === 0)).toBe(true);
    expect(popEngine.status(res.next)).toBe('won');
  });
});

describe('Ten Crush', () => {
  const cells = (digits: (number | null)[]): TenCell[] => digits.map((d) => ({ d: d ?? 1, gone: d === null }));

  it('matches equal digits and tens along clear lines', () => {
    const c = cells([3, 7, 5, 1, 9, 2, 2, 4, 6, /* row 2 */ 3, null, 8, 1, 1, 5, 5, 4, 6]);
    expect(canPair(c, 0, 1)).toBe(true); // 3 + 7
    expect(canPair(c, 0, 9)).toBe(true); // vertical 3 / 3
    expect(canPair(c, 0, 2)).toBe(false); // blocked by the 7
    expect(canPair(c, 8, 9)).toBe(false); // 6 + 3 = 9, no
    expect(canPair(c, 1, 11)).toBe(false); // 7 / 8 no match
    expect(canPair(c, 0, 10)).toBe(false); // crossed out
    expect(canPair(c, 2, 13)).toBe(false); // 5 vs 1 diagonal
    expect(canPair(c, 3, 13)).toBe(true); // diagonal down-right: 1 / 1
  });

  it('wraps from a row end to the next row start', () => {
    const c = cells([1, 2, 3, 4, 5, 6, 7, 8, 4, 6, 9, 9, 9, 9, 9, 9, 9, 9]);
    expect(canPair(c, 8, 9)).toBe(true);
  });

  it('collapses cleared rows and appends rows', () => {
    const state = { cells: cells([5, 5, null, null, null, null, null, null, null, 2, 3]), addsLeft: 5, score: 0, pairs: 0, rowsCleared: 0 };
    const next = pairCells(state, 0, 1)!;
    expect(next.rowsCleared).toBe(1);
    expect(next.cells.length).toBe(2);
    const added = addRows(next)!;
    expect(added.cells.length).toBe(4);
    expect(added.addsLeft).toBe(4);
  });
});

describe('Pocket Sudoku', () => {
  it('generates unique-solution puzzles for every mode', () => {
    for (const mode of ['6x6', '9x9'] as const) {
      for (const difficulty of ['easy', 'hard'] as const) {
        const s = sudokuEngine.create(rngFromCode('ABCD', `sudoku-${mode}-${difficulty}`), { mode, difficulty });
        const geo = geometry(s.n);
        expect(countSolutions(s.values, geo, 2)).toBe(1);
        expect(conflicts({ ...s, values: s.solution }).size).toBe(0);
        s.values.forEach((v, i) => v && expect(v).toBe(s.solution[i]));
      }
    }
  });

  it('chill tap cycles only through digits that fit', () => {
    const s = sudokuEngine.create(rngFromCode('MEOW', 'sudoku'), { mode: '6x6', difficulty: 'easy' });
    const empty = s.values.findIndex((v) => v === 0);
    const once = cycleCell(s, empty)!;
    expect(once.values[empty]).toBeGreaterThan(0);
    expect(conflicts(once).has(empty)).toBe(false);
  });
});
