import { describe, expect, it } from 'vitest';
import { Rng, dailySeedCode, isValidSeedCode, normalizeSeedCode, randomSeedCode, rngFromCode } from '@/utils/seededRandom';
import { applyPour, isSolved, smartPour, solve, generateSortDeal } from './shared/sortCore';
import { spiderEngine, moveRun, dealRow, runStart } from './spider-solitaire/engine';
import { tripeaksEngine, SLOTS, playableSlots, isExposed } from './tripeaks/engine';
import { zenEngine, isFree, pickTile, TILE_TYPES } from './zen-tile-match/engine';
import { arrowEngine, freePieces, tapCell as tapArrowCell, remaining, pathClear, type ArrowState } from './arrow-tap-away/engine';
import { bentoEngine, placeEndless, bestEndlessMove, fitsAt, SHAPES, puzzleHint, puzzleSolved, fullGroups, type EndlessState, type PuzzleState } from './bento-blocks/engine';
import { drinkEngine } from './drink-sort/engine';
import { encodeOptions, decodeOptions } from './shareCode';
import { parseShareCode, formatShareCode } from '@/utils/shareCode';
import { dailyModeFor } from '@/utils/daily';
import { GAMES } from '@/config/gamesRegistry';
import { popEngine, popGroup, remainingTiles } from './pop-them/engine';
import { canPair, pairCells, addRows, type TenCell } from './ten-crush/engine';
import { sudokuEngine, countSolutions, geometry, cycleCell, cycleOrder, conflicts } from './sudoku/engine';
import { hintBonus, hintTier } from './hints';
import { equipPoster, equipTopper, isHolidaySeason, ruleProgress, isUnlocked, type DecorState, type ProgressSummary } from '@/config/decorCatalog';
import { arcade, defaultDecor, selectProgress } from '@/store/useArcadeStore';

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

describe('sort core (Cafe Fizz)', () => {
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
  const clearAll = (start: ArrowState) => {
    let s = start;
    for (let guard = 0; guard < 400 && remaining(s) > 0; guard++) {
      const [first] = freePieces(s);
      if (!first) return s;
      s = tapArrowCell(s, first.cells[0])!.next;
    }
    return s;
  };

  it('every generated polyomino board can be fully cleared (reverse-removal guarantee)', () => {
    for (const size of ['small', 'medium', 'large'] as const) {
      for (const difficulty of ['easy', 'standard', 'hard'] as const) {
        for (const code of SEEDS) {
          const s = arrowEngine.create(rngFromCode(code, `arrow-${size}-${difficulty}`), { size, difficulty });
          expect(clearAll(s).grid.every((c) => c === null), `stuck on ${code}/${size}/${difficulty}`).toBe(true);
        }
      }
    }
  });

  it('uses multi-cell pieces, bends only above Easy, and fills (nearly) the whole board', () => {
    let cells = 0;
    let covered = 0;
    for (const difficulty of ['easy', 'standard', 'hard'] as const) {
      for (const code of SEEDS) {
        const s = arrowEngine.create(rngFromCode(code, `arrow-mix-${difficulty}`), { size: 'medium', difficulty });
        cells += s.size * s.size;
        covered += s.totalCells;
        expect(s.pieces.some((p) => p.cells.length >= 2)).toBe(true);
        const bent = s.pieces.some((p) => new Set(p.cells.map((c) => c % s.size)).size > 1 && new Set(p.cells.map((c) => Math.floor(c / s.size))).size > 1);
        if (difficulty === 'easy') expect(bent).toBe(false);
        // Every piece is a connected path whose arrow continues its lead segment.
        s.pieces.forEach((p) => {
          for (let k = 1; k < p.cells.length; k++) {
            const a = p.cells[k - 1];
            const b = p.cells[k];
            expect(Math.abs((a % s.size) - (b % s.size)) + Math.abs(Math.floor(a / s.size) - Math.floor(b / s.size))).toBe(1);
          }
        });
      }
    }
    console.log(`arrow fill ratio ${(covered / cells).toFixed(4)}`);
    expect(covered / cells).toBeGreaterThan(0.98);
  });

  it('slides a whole piece off only when every cell has a clear path', () => {
    const grid = [0, 0, null, null, 1, null, null, null, null];
    expect(pathClear(grid, 3, [0, 1], 1, 0)).toBe(true); // bar moving right: own cells don't block
    expect(pathClear(grid, 3, [0, 1], 2, 0)).toBe(false); // moving down: cell 1 hits piece 1 at index 4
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

  it('chill tap cycles every digit (fits first) then blank, and the value stays put', () => {
    const s = sudokuEngine.create(rngFromCode('MEOW', 'sudoku'), { mode: '6x6', difficulty: 'easy' });
    const empty = s.values.findIndex((v) => v === 0);
    const order = cycleOrder(s, empty);
    expect([...order].sort()).toEqual([1, 2, 3, 4, 5, 6]);
    const once = cycleCell(s, empty)!;
    expect(once.values[empty]).toBe(order[0]);
    expect(conflicts(once).has(empty)).toBe(false); // first tap = a digit that fits
    let cur = once;
    const seen = [cur.values[empty]];
    for (let k = 0; k < 6; k++) {
      cur = cycleCell(cur, empty)!;
      seen.push(cur.values[empty]);
    }
    expect(seen).toEqual([...order, 0]); // 6 digits, then blank
    expect(cycleCell(cur, empty)!.values[empty]).toBe(order[0]); // and around again
    expect(cycleCell(s, s.givens.indexOf(true))).toBeNull(); // givens never change
  });
});

describe('Bento Blocks', () => {
  it('endless: deals a 3-piece tray, places, clears full rows / compartments, refills deterministically', () => {
    const a = bentoEngine.create(rngFromCode('ABCD', 'bento'), { mode: 'endless', difficulty: 'medium' }) as EndlessState;
    const b = bentoEngine.create(rngFromCode('ABCD', 'bento'), { mode: 'endless', difficulty: 'medium' }) as EndlessState;
    expect(a.tray.filter(Boolean).length).toBe(3);
    expect(a).toEqual(b);
    expect(new Set(a.comp).size).toBe(9);
    // Fill row 0 except one cell, then drop a monomino in → the row clears.
    const cells = a.cells.slice();
    for (let x = 1; x < 8; x++) cells[x] = 0;
    const s: EndlessState = { ...a, cells, tray: [{ id: 99, shape: 0, kind: 1 }, a.tray[1], a.tray[2]] };
    const res = placeEndless(s, 0, 0, 0)!;
    expect(res.groups).toBeGreaterThanOrEqual(1);
    expect(res.next.cells.slice(0, 8).every((c) => c === null)).toBe(true);
    expect(res.next.combo).toBe(1);
    expect(fullGroups(res.next.cells, res.next.comp, 8).length).toBe(0);
  });

  it('endless: autopilot plays a long run without illegal moves', () => {
    let s = bentoEngine.create(rngFromCode('ZZ99', 'bento'), { mode: 'endless', difficulty: 'easy' }) as EndlessState;
    let placed = 0;
    for (let i = 0; i < 120 && bentoEngine.status(s) === 'playing'; i++) {
      const move = bestEndlessMove(s)!;
      expect(fitsAt(s.cells, 8, SHAPES[s.tray[move.slot]!.shape], move.x, move.y)).toBe(true);
      s = placeEndless(s, move.slot, move.x, move.y)!.next;
      placed++;
    }
    expect(placed).toBeGreaterThan(30);
    expect(s.clears).toBeGreaterThan(0);
  });

  it('puzzle: pieces exactly tile the irregular box and hints solve it', () => {
    for (const difficulty of ['easy', 'medium', 'hard'] as const) {
      for (const code of SEEDS) {
        let s = bentoEngine.create(rngFromCode(code, `bento-p-${difficulty}`), { mode: 'puzzle', difficulty }) as PuzzleState;
        const area = s.inside.filter(Boolean).length;
        expect(s.pieces.reduce((n, p) => n + p.cells.length, 0)).toBe(area);
        expect(s.inside.some((v) => !v) || difficulty === 'easy').toBe(true);
        for (let guard = 0; guard < 40 && !puzzleSolved(s); guard++) s = puzzleHint(s)!.next;
        expect(puzzleSolved(s), `${code}/${difficulty}`).toBe(true);
        expect(bentoEngine.status(s)).toBe('won');
      }
    }
  });
});

describe('Cafe Fizz', () => {
  it('rotates all six drinks through the menu and stays solvable', () => {
    const seen = new Set<number>();
    for (const code of SEEDS) {
      const s = drinkEngine.create(rngFromCode(code, 'fizz'), { difficulty: 'medium' });
      expect(s.palette.length).toBe(5);
      s.palette.forEach((p) => seen.add(p));
      expect(solve(s.tubes, 4, true, 60000)).toBeTruthy();
    }
    expect(drinkEngine.create(rngFromCode('ABCD', 'fizz'), { difficulty: 'hard' }).palette.length).toBe(6);
    expect(seen.size).toBe(6);
  });
});

describe('Share codes & Daily modes', () => {
  it('parses channel-prefixed and bare codes', () => {
    expect(parseShareCode('03-WMT7')).toEqual({ channel: 3, seed: 'WMT7', opts: '' });
    expect(parseShareCode(' 11 k9p2-9m ')).toEqual({ channel: 11, seed: 'K9P2', opts: '9M' });
    expect(parseShareCode('08K9P2')).toEqual({ channel: 8, seed: 'K9P2', opts: '' });
    expect(parseShareCode('WMT7')).toEqual({ channel: null, seed: 'WMT7', opts: '' });
    expect(parseShareCode('03-W0T7')).toBeNull();
    expect(formatShareCode(4, '8FNY')).toBe('04-8FNY');
  });

  it('round-trips options through the suffix (defaults stay short)', () => {
    expect(encodeOptions(sudokuEngine, sudokuEngine.defaultOptions)).toBe('');
    const code = encodeOptions(sudokuEngine, { mode: '9x9', difficulty: 'medium' } as const);
    expect(code).toBe('9M');
    expect(decodeOptions(sudokuEngine, code)).toEqual({ mode: '9x9', difficulty: 'medium' });
    expect(decodeOptions(bentoEngine, encodeOptions(bentoEngine, { mode: 'puzzle', difficulty: 'hard' } as const))).toEqual({ mode: 'puzzle', difficulty: 'hard' });
    expect(decodeOptions(sudokuEngine, 'ZZ')).toBeNull();
  });

  it('channels are unique 03–11 and daily modes are deterministic per date', () => {
    expect(GAMES.map((g) => g.channel)).toEqual([3, 4, 5, 6, 7, 8, 9, 10, 11]);
    const day = new Date(2026, 10, 27);
    for (const g of GAMES) {
      expect(dailyModeFor(g.id, day)).toBe(dailyModeFor(g.id, new Date(2026, 10, 27, 22)));
      expect(g.dailyModes).toContain(dailyModeFor(g.id, day));
    }
  });
});

describe('Hints & decor', () => {
  it('rewards hint-free and light-hint runs', () => {
    expect(hintTier(0)).toBe('free');
    expect(hintTier(2)).toBe('light');
    expect(hintTier(3)).toBe('heavy');
    expect(hintBonus(0, 1000)).toMatchObject({ pct: 25, points: 250 });
    expect(hintBonus(1, 1000)).toMatchObject({ pct: 10, points: 100 });
    expect(hintBonus(5, 1000)).toMatchObject({ pct: 0, points: 0 });
    expect(hintBonus(0, 0).points).toBe(0);
  });

  it('tracks hint-free clears and daily hints in the store', () => {
    const before = arcade().stats.sudoku;
    arcade().recordRun('sudoku', { score: 500, moves: 10, seconds: 60, cleared: true, seedCode: 'ABCD', daily: false, metrics: [], hints: 0 });
    arcade().recordRun('sudoku', { score: 300, moves: 12, seconds: 80, cleared: true, seedCode: 'ABCE', daily: false, metrics: [], hints: 3 });
    const after = arcade().stats.sudoku;
    expect(after.hintFreeClears).toBe(before.hintFreeClears + 1);
    expect(after.totalHints).toBe(before.totalHints + 3);
    expect(after.recentRuns[0].hints).toBe(3);
    const p = selectProgress(arcade(), new Date(2026, 6, 1));
    expect(p.hintFreeClears).toBeGreaterThanOrEqual(1);
    expect(p.hintFreeGames).toBeGreaterThanOrEqual(1);
    expect(p.holidaySeason).toBe(false);
  });

  it('swaps posters/toppers instead of hanging one twice', () => {
    const d: DecorState = { ...defaultDecor(), posterLeft2: 'poster-sonic' };
    expect(equipPoster(d, 'posterLeft', 'poster-sonic')).toEqual({ posterLeft: 'poster-sonic', posterLeft2: 'poster-left-1' });
    expect(equipPoster(d, 'posterRight2', 'poster-487')).toEqual({ posterRight2: 'poster-487' });
    expect(equipPoster(d, 'posterLeft', null)).toEqual({ posterLeft: null });
    expect(equipTopper(d, 'topper2', 'topper-cans')).toEqual({ topper2: 'topper-cans', topper: null });
  });

  it('holiday decor is free in season and kept after enough clears', () => {
    expect(isHolidaySeason(new Date(2026, 10, 28))).toBe(true);
    expect(isHolidaySeason(new Date(2027, 0, 6))).toBe(true);
    expect(isHolidaySeason(new Date(2027, 0, 7))).toBe(false);
    expect(isHolidaySeason(new Date(2026, 10, 14))).toBe(false);
    const base: ProgressSummary = { totalClears: 3, totalPlays: 5, distinctGamesCleared: 1, newHighScores: 0, bestDayStreak: 1, hintFreeClears: 0, hintFreeGames: 0, dailyPlayed: 0, holidaySeason: false };
    const rule = { kind: 'seasonal', n: 20 } as const;
    expect(isUnlocked(rule, base, false)).toBe(false);
    expect(isUnlocked(rule, { ...base, holidaySeason: true }, false)).toBe(true);
    expect(isUnlocked(rule, { ...base, totalClears: 20 }, false)).toBe(true);
    expect(ruleProgress({ kind: 'hint-free', n: 15 }, { ...base, hintFreeClears: 4 })).toEqual({ done: false, current: 4, target: 15 });
  });
});
