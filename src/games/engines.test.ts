import { describe, expect, it, vi } from 'vitest';
import { Rng, dailySeedCode, dayKey as dayKeyOf, isValidSeedCode, normalizeSeedCode, randomSeedCode, rngFromCode } from '@/utils/seededRandom';
import { applyPour, isSolved, smartPour, solve, generateSortDeal } from './shared/sortCore';
import { spiderEngine, moveRun, dealRow, runStart, usefulMoves } from './spider-solitaire/engine';
import { tripeaksEngine, SLOTS, playableSlots, isExposed, bestPlay, type TriPeaksState } from './tripeaks/engine';
import { zenEngine, isFree, pickTile, TILE_TYPES } from './zen-tile-match/engine';
import { arrowEngine, freePieces, tapCell as tapArrowCell, remaining, pathClear, type ArrowState } from './arrow-tap-away/engine';
import { bentoEngine, placeEndless, bestEndlessMove, fitsAt, SHAPES, puzzleHint, puzzleSolved, fullGroups, type EndlessState, type PuzzleState } from './bento-blocks/engine';
import { drinkEngine } from './drink-sort/engine';
import { CUP, TALL_SHAPE, oneDrink, pourCup, serve, serveAmount, solveTall, tallHint } from './drink-sort/tall';
import { encodeOptions, decodeOptions } from './shareCode';
import { parseShareCode, formatShareCode } from '@/utils/shareCode';
import { DAILY_TAPES, dailyLineup, dailyModeFor, isDailyTape } from '@/utils/daily';
import { GAMES, gameForChannel } from '@/config/gamesRegistry';
import { popEngine, popGroup, remainingTiles, tilesToGo, largestGroup, MODE_RESERVE, type PopMode, type PopState } from './pop-them/engine';
import { addRows, canPair, countPairs, linkOf, missed, pairCells, type TenCell } from './ten-crush/engine';
import { sudokuEngine, countSolutions, geometry, conflicts, setValue, eraseCell, toggleNote, hintCell } from './sudoku/engine';
import { hintBonus, hintTier } from './hints';
import { undoAdjust, UNDO_MAX_PENALTY_PCT } from './undos';
import { DECOR_SLOTS, POSTER_SLOTS, TOPPER_SLOTS, POSTERS, POSTER_FAMILIES, allCollectibles, equipPoster, equipTopper, isOwned, isWideTopper, previewTopper, isSlotOpen, milestoneFor, nextCopy, posterCopies, toggleFlavor, visibleDecor, type DecorState, type ProgressSummary } from '@/config/decorCatalog';
import { nudgesFor, pickNudge } from '@/config/nudges';
import { MILESTONES, TROPHIES, milestoneDone, seasonMissed, seasonOpens, tallyText } from '@/config/milestones';
import { daysUntilChristmas, seasonDaysLeft, seasonState } from '@/config/seasons';
import { countdownLines } from '@/components/fallbacks/HangersHoliday';
import { BINGE_GAMES, REGULAR_PLAYS } from '@/config/progress';
import { featsFor, type RunFacts } from '@/config/feats';
import { GAME_MODES, WARMUP_RUNS, modeKeyFor } from '@/config/gameModes';
import { GAME_IDS, PLAYABLE_IDS, type GameId } from '@/config/gameIds';
import { LETTERS, letterDate } from '@/config/letters';
import { artManifest, WIDE_TOPPER_IDS } from '@/config/artManifest';
import { arcade, circuitTotal, dailyRecords, defaultDecor, emptyModeStats, emptyStats, selectProgress, toV6, toV7, type GameStats } from '@/store/useArcadeStore';
import { MOVIES, SHELVES, dealTitles, labelLines, moviesOn } from './shared/movies';
import { FLOWERS, VASE_WATER_DAYS, WATER_BONUS_DAYS, bloomAge, emptyGarden, orchidStage, orchidThirsty, tendGarden, toNewOrder, vaseThirsty, waterOrchid as waterTheOrchid, waterVase, type GardenState } from '@/config/garden';
import { plantsShown, shelfPlantShown } from '@/config/decorCatalog';
import { mahjongEngine, type MahjongState } from './mahjong/engine';
import { advise, followsCoach } from './mahjong/coach';
import { pickRestore, shouldReplace, snapshotsToDrop, summarizeSave, type Snapshot } from '@/store/saveGuard';
import { exportDue } from '@/store/backups';
import { dailyStatLine } from '@/components/room/DailyHubSheet';
import { headlineValue, rankGames } from '@/store/useArcadeStore';
import { tapeReturnEngine } from './tape-return/engine';
import { butterEngine } from './butter-melt/engine';
import { canStillReach, clockOut, createFlow, layoutFor, LATE_SHARE, SHIFT_GOALS, tickFlow, toggleSwitch, WRONG_LIMIT, type FlowState } from './track-operator/flow';
import { trackOperatorEngine } from './track-operator/engine';
import { tapeJamEngine } from './tape-jam/engine';
import { CIRCUIT_TAPES, circuitFromSeed, parseCircuitCode } from '@/config/circuits';
import { NEW_TAPES, SHELF_SIZE, shelfPages } from '@/config/shelf';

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

  it('is never "stuck" while splitting a run would finish K→A (the v1.6 false "no moves")', () => {
    let id = 0;
    const card = (rank: number, faceUp = true) => ({ id: id++, rank, suit: 'S' as const, faceUp });
    const cols: ReturnType<typeof card>[][] = Array.from({ length: 10 }, () => []);
    // K…5 in one column; 7 6 5 4 3 2 A in another: the 4-3-2-A tail finishes the run.
    cols[0] = [card(9, false), ...[13, 12, 11, 10, 9, 8, 7, 6, 5].map((r) => card(r))];
    cols[1] = [card(2, false), ...[7, 6, 5, 4, 3, 2, 1].map((r) => card(r))];
    for (let c = 2; c < 10; c++) cols[c] = [card(c % 2 ? 3 : 11, false), card(c % 2 ? 11 : 3)];
    const s = { cols, stock: [], done: [], score: 500 };
    expect(spiderEngine.isStuck!(s)).toBe(false);
    const best = usefulMoves(s)[0];
    expect(best).toMatchObject({ from: 1, index: 4, to: 0 });
    expect(moveRun(s, best)!.done).toHaveLength(1);
    // Pure shuffles still don't count: two equal runs, no empty column, nothing to reveal.
    const flat: ReturnType<typeof card>[][] = Array.from({ length: 10 }, (_, c) => [card(c % 2 ? 3 : 11, false), card(c % 2 ? 11 : 3)]);
    expect(spiderEngine.isStuck!({ cols: flat, stock: [], done: [], score: 500 })).toBe(true);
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

  it('hints the play that keeps the longest run going', () => {
    const c = (id: number, rank: number) => ({ id, rank, suit: 'S' as const, faceUp: true });
    const tableau: (TriPeaksState['tableau'][number])[] = new Array(28).fill(null);
    // Waste shows a 6. Slot 18 (7) is a dead end; slot 19 (5) leads on to slot 20 (4) and 21 (3).
    tableau[18] = c(1, 7);
    tableau[19] = c(2, 5);
    tableau[20] = c(3, 4);
    tableau[21] = c(4, 3);
    const s: TriPeaksState = { tableau, stock: [], waste: [c(9, 6)], streak: 0, bestStreak: 0, score: 0, peaksCleared: 0 };
    expect(playableSlots(s)).toEqual([18, 19]);
    expect(bestPlay(s)).toBe(19);
    expect(bestPlay({ ...s, tableau: new Array(28).fill(null) })).toBeNull();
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
  const deal = (mode: PopMode, code = 'ABCD') => popEngine.create(rngFromCode(code, 'pop'), { mode, background: 'plain' });
  it('pops groups, applies gravity and centers columns', () => {
    const s = deal('classic');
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

  it('classic has no reserve; refill and zen deal one', () => {
    expect(deal('classic').reserve).toBe(0);
    expect(deal('refill').reserve).toBe(MODE_RESERVE.refill);
    expect(deal('hard').reserve).toBeGreaterThan(MODE_RESERVE.zen * 2);
    expect(deal('zen').kinds).toBe(3);
  });

  it('refill tops columns back up from the top until the reserve runs out', () => {
    for (const mode of ['refill', 'zen', 'hard'] as const) {
      let s = deal(mode);
      const seen = new Set(s.cols.flat().map((t) => t.id));
      const total = tilesToGo(s);
      let guard = 0;
      while (s.reserve > 0 && guard++ < 2000) {
        const g = largestGroup(s);
        expect(g.length).toBeGreaterThanOrEqual(2); // never a dead end while stamps are still dropping
        const res = popGroup(s, g[0][0], g[0][1])!;
        // The sheet stays full while the reserve lasts.
        if (res.next.reserve > 0) expect(remainingTiles(res.next)).toBe(s.width * s.height);
        expect(tilesToGo(res.next)).toBe(tilesToGo(s) - res.popped.length);
        res.next.cols.flat().forEach((t) => {
          if (!seen.has(t.id)) seen.add(t.id);
        });
        s = res.next;
      }
      expect(s.reserve).toBe(0);
      expect(seen.size).toBe(total); // every stamp got a unique id
      expect(popEngine.status(s)).not.toBe('won');
    }
  });

  it('only ends when the sheet and the reserve are both cleared', () => {
    const lone: PopState = { ...deal('refill'), cols: [[], [{ id: 1, kind: 0 }, { id: 2, kind: 0 }], [], [], [], [], [], []], reserve: 0, nextId: 3 };
    expect(popEngine.status(lone)).toBe('playing');
    expect(popEngine.status(popGroup(lone, 1, 0)!.next)).toBe('won');
    const waiting = { ...lone, reserve: 3 };
    const after = popGroup(waiting, 1, 0)!.next;
    expect(popEngine.status(after)).not.toBe('won');
    expect(after.reserve).toBe(0);
    expect(remainingTiles(after)).toBe(3);
  });

  it('background is cosmetic: the same seed deals the same board', () => {
    const a = popEngine.create(rngFromCode('ABCD', 'pop'), { mode: 'zen', background: 'plain' });
    const b = popEngine.create(rngFromCode('ABCD', 'pop'), { mode: 'zen', background: 'berry' });
    expect(a.cols).toEqual(b.cols);
    expect(popEngine.optionDefs?.find((d) => d.key === 'background')?.cosmetic).toBe(true);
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

  it('explains every connection, or what is in the way', () => {
    const c = cells([1, 2, 3, 4, 8, null, null, null, null, 2, null, 7, 6, 5, 9, 9, 9, 9]);
    // An 8 one row up and four to the right of a 2, with only gaps between: it wraps.
    expect(linkOf(c, 9, 4)).toEqual({ kind: 'wrap', path: [5, 6, 7, 8], blockers: [] });
    expect(linkOf(c, 2, 11)).toMatchObject({ kind: 'column', blockers: [] });
    expect(linkOf(c, 0, 3)).toMatchObject({ kind: 'row', blockers: [1, 2] });
    expect(linkOf(cells(Array(27).fill(1)), 0, 23)).toBeNull();
    // The explanation always agrees with the rule.
    const rng = new Rng(4);
    const page = Array.from({ length: 45 }, () => ({ d: rng.int(1, 9), gone: rng.next() < 0.5 }));
    let n = 0;
    for (let i = 0; i < 45; i++)
      for (let j = i + 1; j < 45; j++) {
        if (page[i].gone || page[j].gone || !(page[i].d === page[j].d || page[i].d + page[j].d === 10)) continue;
        expect(canPair(page, i, j)).toBe(linkOf(page, i, j)?.blockers.length === 0);
        if (canPair(page, i, j)) n++;
      }
    expect(countPairs(page)).toBe(n);
  });

  it('pays for reach and a clean streak, not for tapping everything', () => {
    const state = { cells: cells([5, null, null, 5, 3, 3, 1, 2, 4]), addsLeft: 5, score: 0, pairs: 0, rowsCleared: 0 };
    const far = pairCells(state, 0, 3)!;
    expect(far.score).toBe(20); // 10 + two gaps
    expect(pairCells(far, 4, 5)!.score).toBe(32); // 10 + a streak of one
    expect(pairCells(missed(far), 4, 5)!.score).toBe(30);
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

  it('6×6 plays like 9×9 since v1.10: pick a square, enter a number, notes and erase', () => {
    const s = sudokuEngine.create(rngFromCode('MEOW', 'sudoku'), { mode: '6x6', difficulty: 'easy' });
    expect(s.givens.filter(Boolean).length).toBe(17);
    const empty = s.values.findIndex((v) => v === 0);
    const right = s.solution[empty];
    const placed = setValue(s, empty, right)!;
    expect(placed.values[empty]).toBe(right);
    expect(placed.mistakes).toBe(0);
    const wrong = setValue(s, empty, (right % 6) + 1)!;
    expect(wrong.mistakes).toBe(1);
    expect(eraseCell(placed, empty)!.values[empty]).toBe(0);
    const noted = toggleNote(s, empty, 3)!;
    expect(noted.notes[empty] & (1 << 3)).toBeTruthy();
    expect(setValue(s, s.givens.indexOf(true), 1)).toBeNull(); // givens never change
  });

  it('hints say what they changed: a fix reports the old number, a fill reports empty', () => {
    const s = sudokuEngine.create(rngFromCode('MEOW', 'sudoku'), { mode: '6x6', difficulty: 'easy' });
    const empty = s.values.findIndex((v) => v === 0);
    const wrongDigit = (s.solution[empty] % 6) + 1;
    const fix = hintCell(setValue(s, empty, wrongDigit)!, empty)!;
    expect(fix.index).toBe(empty);
    expect(fix.from).toBe(wrongDigit);
    expect(fix.to).toBe(s.solution[empty]);
    expect(fix.next.values[empty]).toBe(s.solution[empty]);
    const fill = hintCell(s, null)!;
    expect(fill.from).toBe(0);
    expect(fill.next.values[fill.index]).toBe(s.solution[fill.index]);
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
      const s = drinkEngine.create(rngFromCode(code, 'fizz'), { difficulty: 'medium', mode: 'sort' });
      expect(s.palette.length).toBe(5);
      s.palette.forEach((p) => seen.add(p));
      expect(solve(s.tubes, 4, true, 60000)).toBeTruthy();
    }
    expect(drinkEngine.create(rngFromCode('ABCD', 'fizz'), { difficulty: 'hard', mode: 'sort' }).palette.length).toBe(6);
    expect(seen.size).toBe(6);
  });

  it('Tall Order: one drink fills the glass, every deal is winnable and takes real digging', () => {
    for (const difficulty of ['easy', 'medium', 'hard'] as const) {
      for (const code of SEEDS) {
        const s = drinkEngine.create(rngFromCode(code, `tall-${difficulty}`), { difficulty, mode: 'tall' });
        const shape = TALL_SHAPE[difficulty];
        const want = s.order!.recipe[0];
        expect(oneDrink(s)).toBe(true);
        expect(s.order).toMatchObject({ filled: 0 });
        expect(s.order!.recipe).toHaveLength(shape.bottle);
        expect(s.tubes).toHaveLength(shape.cups);
        expect(s.tubes.flat().filter((k) => k === want)).toHaveLength(shape.bottle);
        expect(s.tubes.every((t) => t.length <= CUP)).toBe(true);
        // Replay the solver's line through the real move rules: it fills the glass.
        const line = solveTall(s, 60000)!;
        expect(line.filter((m) => m.kind === 'pour').length).toBeGreaterThanOrEqual(4);
        let cur = s;
        for (const m of line) cur = m.kind === 'serve' ? serve(cur, m.from)! : pourCup(cur, m.from, m.to)!;
        expect(drinkEngine.status(cur)).toBe('won');
      }
    }
  });

  it('Tall Order: the glass takes only its drink, cups follow the usual rules, old layered orders still finish', () => {
    const s = { ...drinkEngine.create(new Rng(1), { difficulty: 'easy', mode: 'tall' }), tubes: [[0, 1], [1], [2, 0, 0], [], [3, 3], [2]], order: { recipe: [0, 0, 0], filled: 0 } };
    expect(serve(s, 0)).toBeNull(); // 1 on top, the glass wants 0
    expect(serveAmount(s, 2)).toBe(2);
    expect(serve(s, 2)).toMatchObject({ order: { filled: 2 }, moves: s.moves + 1 });
    expect(pourCup(s, 0, 5)).toBeNull();
    const dug = pourCup(s, 0, 1)!;
    expect(dug.tubes[0]).toEqual([0]);
    expect(drinkEngine.status(serve(serve(dug, 2)!, 0)!)).toBe('won');
    expect(tallHint(s)).toBeTruthy();
    const old = { ...s, capacity: 3, tubes: [[1], [0, 0]], order: { recipe: [0, 0, 1], filled: 0 } };
    expect(oneDrink(old)).toBe(false);
    expect(drinkEngine.status(serve(serve(old, 1)!, 0)!)).toBe('won');
    expect(modeKeyFor('drink-sort', { mode: 'tall', difficulty: 'hard' })).toBe('tall-hard');
    expect(modeKeyFor('drink-sort', { difficulty: 'hard' })).toBe('hard');
  });

  it('old Cafe Fizz share codes (from before Tall Order) still decode', () => {
    expect(decodeOptions(drinkEngine, 'E')).toEqual({ difficulty: 'easy' });
    expect(decodeOptions(drinkEngine, encodeOptions(drinkEngine, { difficulty: 'medium', mode: 'tall' } as const))).toEqual({ difficulty: 'medium', mode: 'tall' });
    expect(decodeOptions(drinkEngine, 'ETX')).toBeNull();
  });

  it('a mode added later never raises the bar on an earned master trophy', () => {
    const master = MILESTONES.find((m) => m.id === 'drink-sort-master')!;
    expect(master.target).toBe(3 * 40);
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

  it('channels are unique 03–23 and daily modes are deterministic per date', () => {
    expect(GAMES.map((g) => g.channel)).toEqual([3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23]);
    const day = new Date(2026, 10, 27);
    for (const g of GAMES) {
      expect(dailyModeFor(g.id, day)).toBe(dailyModeFor(g.id, new Date(2026, 10, 27, 22)));
      expect(g.dailyModes).toContain(dailyModeFor(g.id, day));
    }
  });

  it('never puts an endless mode on a Daily Tape or a Triple Feature', () => {
    for (const g of GAMES) for (const m of g.dailyModes) expect(['endless', 'flow'], `${g.id} ${m.label}`).not.toContain(modeKeyFor(g.id, m.options));
  });
});

const run = (score: number, extra: Partial<Parameters<ReturnType<typeof arcade>['recordRun']>[1]> = {}) => ({
  score,
  moves: 10,
  seconds: 60,
  cleared: true,
  seedCode: 'ABCD',
  daily: false,
  metrics: [],
  hints: 0,
  ...extra,
});

/** A brand-new player. */
function fresh(): ProgressSummary {
  arcade().resetAllStats();
  return selectProgress(arcade(), new Date(2026, 6, 1));
}

describe('Trophy hints and nudges', () => {
  const withWins = (p: ProgressSummary, missing: string[]) => {
    const games = { ...p.games };
    for (const id of GAME_IDS) games[id] = { ...games[id], plays: 6, wins: missing.includes(id) ? 0 : 1 };
    return { ...p, games, gamesPlayed: GAME_IDS.length, gamesWon: GAME_IDS.length - missing.length };
  };

  it('says which tapes could still count on an "any 9 tapes" trophy', () => {
    // Wins on 8 tapes: one more is needed, and any of the other tapes would do.
    const missing = GAME_IDS.slice(8);
    const p = withWins(fresh(), missing);
    const warp = MILESTONES.find((m) => m.id === 'warp-zone')!;
    expect(warp.detail?.(p)).toMatch(/^Still need 1 more · any of .+ · .+$/);
    const big = MILESTONES.find((m) => m.id === 'big-brain')!;
    expect(big.detail?.(p)).toContain('any of');
    expect(nudgesFor(p).find((n) => n.id === 'close:warp-zone')?.text).toMatch(/^Win on 1 more tape \(like .+ or .+\) to unlock the .+ wallpaper!$/);
    // Nine wins: done.
    expect(warp.detail?.(withWins(fresh(), missing.slice(1)))).toBe('');
  });

  it('says what is left of today\'s Daily Tapes on the Perfect Day trophy', () => {
    const base = fresh();
    const p = { ...base, dailyToday: dailyLineup(base.today).slice(0, 7), sweeps: find('perfect-day').target - 1 };
    const day = MILESTONES.find((m) => m.id === 'perfect-day')!;
    expect(day.detail?.(p)).toMatch(/^Today: 7\/9 done · still need .+ · .+$/);
    expect(nudgesFor(p).find((n) => n.id === 'close:perfect-day')?.text).toMatch(/^Finish today's Daily Tape on .+ and .+ to unlock/);
  });

  it('nudges "come back tomorrow" when a days trophy is one day away', () => {
    const base = fresh();
    const home = MILESTONES.find((m) => m.id === 'home-sweet-home')!;
    const p = { ...base, daysPlayed: home.target - 1, playedToday: true };
    expect(nudgesFor(p).find((n) => n.id === 'close:home-sweet-home')?.text).toMatch(/^Come back tomorrow to unlock/);
    expect(nudgesFor({ ...p, playedToday: false }).find((n) => n.id === 'close:home-sweet-home')?.text).toMatch(/^Play a game today to unlock/);
  });

  it('counts down games and never repeats the last nudge', () => {
    const base = fresh();
    const late = MILESTONES.find((m) => m.id === 'midnight-snack')!;
    const p = { ...base, latePlays: late.target - 1 };
    expect(nudgesFor(p).find((n) => n.id === 'close:midnight-snack')?.text).toMatch(/^Just 1 more late game to unlock the .+ poster!$/);
    const all = nudgesFor(p);
    expect(all.length).toBeGreaterThan(1);
    for (let i = 0; i < 20; i++) expect(pickNudge(all, 'close:midnight-snack', () => i / 20)?.id).not.toBe('close:midnight-snack');
    expect(pickNudge([], null)).toBeNull();
  });
});

describe('Undos', () => {
  it('rewards undo-free runs and charges for every undo, up to a cap', () => {
    expect(undoAdjust(0, 1000)).toMatchObject({ tier: 'free', pct: 20, points: 200 });
    expect(undoAdjust(1, 1000)).toMatchObject({ tier: 'used', pct: -3, points: -30 });
    expect(undoAdjust(5, 1000).points).toBe(-150);
    expect(undoAdjust(500, 1000).pct).toBe(-UNDO_MAX_PENALTY_PCT);
    expect(undoAdjust(0, 0).points).toBe(0);
    // More undos never score better.
    for (let u = 0; u < 30; u++) expect(undoAdjust(u + 1, 1000).points).toBeLessThanOrEqual(undoAdjust(u, 1000).points);
  });

  it('counts pure wins (no hints, no undos) in the store and progress', () => {
    fresh();
    arcade().recordRun('sudoku', run(300, { seedCode: 'PUR1', hints: 0, undos: 0 }));
    arcade().recordRun('sudoku', run(300, { seedCode: 'PUR2', hints: 0, undos: 2 }));
    arcade().recordRun('sudoku', run(300, { seedCode: 'PUR3', hints: 1, undos: 0 }));
    const p = summary();
    expect(p.pureWins).toBe(1);
    expect(p.pureGames).toBe(1);
    expect(p.hintFreeWins).toBe(2);
    expect(p.noUndoWins).toBe(2);
  });
});

describe('Hints', () => {
  it('rewards hint-free and light-hint runs', () => {
    expect(hintTier(0)).toBe('free');
    expect(hintTier(2)).toBe('light');
    expect(hintTier(3)).toBe('heavy');
    expect(hintBonus(0, 1000)).toMatchObject({ pct: 25, points: 250 });
    expect(hintBonus(1, 1000)).toMatchObject({ pct: 10, points: 100 });
    expect(hintBonus(5, 1000)).toMatchObject({ pct: 0, points: 0 });
    expect(hintBonus(0, 0).points).toBe(0);
  });

  it('tracks hint-free wins and daily hints in the store', () => {
    fresh();
    arcade().recordRun('sudoku', run(500));
    arcade().recordRun('sudoku', run(300, { seedCode: 'ABCE', hints: 3 }));
    const after = arcade().stats.sudoku;
    expect(after.hintFreeClears).toBe(1);
    expect(after.totalHints).toBe(3);
    expect(after.recentRuns[0].hints).toBe(3);
    const p = selectProgress(arcade(), new Date(2026, 6, 1));
    expect(p.hintFreeWins).toBe(1);
    expect(p.hintFreeGames).toBe(1);
  });
});

const JULY = new Date(2026, 6, 1);
const summary = (now = JULY) => selectProgress(arcade(), now);
const find = (id: string) => MILESTONES.find((m) => m.id === id)!;

describe('Milestones', () => {
  it('give every decoration and every room spot exactly one way to unlock', () => {
    expect(new Set(MILESTONES.map((m) => m.id)).size).toBe(MILESTONES.length);
    const rewards = MILESTONES.flatMap((m) => m.rewards);
    expect(rewards.length).toBe(new Set(rewards).size);
    expect([...rewards].sort()).toEqual(allCollectibles().map((c) => c.id).sort());
    expect(MILESTONES.flatMap((m) => m.slots ?? []).sort()).toEqual([...DECOR_SLOTS].sort());
  });

  it('only keep the requested sets together', () => {
    const sets = MILESTONES.filter((m) => m.rewards.length > 1).map((m) => m.id);
    expect(sets.sort()).toEqual(['ratings-hit', 'tape-archivist', 'tesla-bulletproof']);
  });

  it('start locked for a new player and nothing is earned', () => {
    const p = fresh();
    expect(MILESTONES.filter((m) => milestoneDone(m, p))).toEqual([]);
    expect(allCollectibles().filter((c) => isOwned(c.id, p))).toEqual([]);
    expect(DECOR_SLOTS.filter((slot) => isSlotOpen(slot, p))).toEqual([]);
  });

  it('open just one spot and one poster in a first sitting', () => {
    // An ordinary afternoon: holiday packs (like New Year's) have their own easy goals.
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 6, 1, 14));
    fresh();
    // Eight quick, perfect, hint-free games: the most generous first session.
    const session = ['sudoku', 'sudoku', 'sudoku', 'pop-them', 'tripeaks', 'drink-sort', 'zen-tile-match', 'sudoku'] as const;
    session.forEach((id, i) => {
      arcade().registerPlay(id);
      arcade().recordRun(id, run(900 + i * 100, { mode: id === 'sudoku' ? '6x6-easy' : 'classic' }));
    });
    const p = summary();
    expect(DECOR_SLOTS.filter((slot) => isSlotOpen(slot, p))).toEqual(['posterLeft']);
    expect(allCollectibles().filter((c) => c.kind !== 'icon' && isOwned(c.id, p)).map((c) => c.id)).toEqual(['poster-right-1']);
    expect(isOwned('icon-popcorn', p)).toBe(true);
    expect(TROPHIES.filter((m) => milestoneDone(m, p)).map((m) => m.id).sort()).toEqual(['clean-sheet', 'figured-it-out', 'opening-night', 'pressed-play']);
    vi.useRealTimers();
  });

  it('keeps a heavy player grinding: a flawless 40 games a day opens only the intro set on day one and a slice of the rest by the end of a month', () => {
    // Every game a hint-free win, every Daily finished, scores at each mode's target: the fastest possible pace.
    vi.useFakeTimers();
    fresh();
    // Room decor only: profile icons are small and quick on purpose.
    const decor = allCollectibles().filter((c) => c.kind !== 'icon' && !milestoneFor(c.id)!.audience);
    const owned = () => decor.filter((c) => isOwned(c.id, selectProgress(arcade(), new Date(2026, 6, 1 + day, 14)))).length;
    let day = 0;
    const counts: Record<number, number> = {};
    for (day = 0; day < 30; day++) {
      vi.setSystemTime(new Date(2026, 6, 1 + day, 14));
      for (let i = 0; i < 40; i++) {
        const id = GAME_IDS[i % GAME_IDS.length];
        const modes = GAME_MODES[id];
        const m = modes[Math.floor(i / GAME_IDS.length) % modes.length];
        arcade().registerPlay(id);
        arcade().recordRun(id, run(m.target + 100, { mode: m.key, seedCode: `S${day}${i}`, daily: i < GAME_IDS.length, seconds: 400 }));
      }
      counts[day + 1] = owned();
    }
    const total = decor.length;
    // Day one is only the intro set (Pressed Play, Tune In, Snack Break, Warp Zone, Big Brain, and Mode Hopper
    // for a player who deliberately wins a different mode every game); week one adds a little; a flawless month
    // still leaves most of the collection to earn.
    expect(counts[1]).toBeLessThanOrEqual(6);
    expect(counts[7]).toBeLessThanOrEqual(10);
    expect(counts[30]).toBeLessThanOrEqual(Math.round(total * 0.35));
    vi.useRealTimers();
  });

  it('open the first poster on the second game', () => {
    fresh();
    arcade().registerPlay('sudoku');
    let p = summary();
    expect(isSlotOpen('posterLeft', p)).toBe(true);
    expect(isOwned('poster-right-1', p)).toBe(false);
    arcade().registerPlay('sudoku');
    p = summary();
    expect(visibleDecor(arcade().decor, p)).toMatchObject({ posterLeft: 'poster-right-1', posterRight: null, topper: null, hanger: null, wallString: 'none' });
  });

  it('every game option maps to a known mode', () => {
    for (const g of GAMES) {
      for (const mode of g.dailyModes) {
        const key = modeKeyFor(g.id, mode.options);
        expect(GAME_MODES[g.id].map((m) => m.key), `${g.id} ${mode.label}`).toContain(key);
      }
    }
    expect(modeKeyFor('sudoku', { mode: '9x9', difficulty: 'hard' })).toBe('9x9-hard');
    expect(modeKeyFor('bento-blocks', { mode: 'endless', difficulty: 'hard' })).toBe('endless');
  });

  it('set a warm-up average first, then count runs that beat it', () => {
    fresh();
    for (let i = 0; i < WARMUP_RUNS; i++) arcade().recordRun('pop-them', run(1000, { mode: '4' }));
    expect(arcade().stats['pop-them'].modes['4']).toMatchObject({ warmupRuns: WARMUP_RUNS, warmupSum: 1000 * WARMUP_RUNS, beats: 0 });
    arcade().recordRun('pop-them', run(900, { mode: '4' }));
    arcade().recordRun('pop-them', run(1900, { mode: '4' }));
    const p = summary();
    expect(p.games['pop-them']).toMatchObject({ warmupBeats: 1, modesOnTarget: 1, targetRuns: 1 });
    expect(p.glowGames).toBe(1);
    expect(p.modesWon).toBe(1);
  });

  it('count a high score only when an earlier best is beaten', () => {
    fresh();
    arcade().recordRun('sudoku', run(100));
    expect(summary().newHighScores).toBe(0);
    arcade().recordRun('sudoku', run(200));
    arcade().recordRun('sudoku', run(150));
    expect(summary().newHighScores).toBe(1);
  });

  it('count feats, and only the ones a run really pulled off', () => {
    const facts: RunFacts = { cleared: true, seconds: 100, undos: 0, hints: 0, metrics: {}, flags: [] };
    expect(featsFor('sudoku', facts)).toEqual(['noUndoWin', 'pureWin', 'quickWin']);
    expect(featsFor('sudoku', { ...facts, hints: 1 })).toEqual(['noUndoWin', 'quickWin']);
    expect(featsFor('sudoku', { ...facts, undos: 2, seconds: 500, flags: ['clean'] })).toEqual(['cleanSolve']);
    expect(featsFor('arrow-tap-away', { ...facts, cleared: false, flags: ['no-bump'] })).toEqual([]);
    expect(featsFor('pop-them', { ...facts, cleared: false, metrics: { 'biggest-pop': 15 } })).toEqual(['bigPop']);
    expect(featsFor('tripeaks', { ...facts, cleared: false, metrics: { 'best-streak': 7 } })).toEqual([]);
    fresh();
    arcade().recordRun('arrow-tap-away', run(500, { flags: ['no-bump'], undos: 1, seconds: 500 }));
    expect(summary().games['arrow-tap-away'].feats.noBump).toBe(1);
    expect(summary().noUndoWins).toBe(0);
  });

  it('log days for the day-based goals', () => {
    fresh();
    arcade().registerPlay('sudoku');
    arcade().registerPlay('tripeaks');
    for (let i = 0; i < Math.max(BINGE_GAMES, REGULAR_PLAYS); i++) arcade().registerPlay('sudoku');
    const p = summary();
    expect(p).toMatchObject({ daysPlayed: 1, doubleDays: 1, bingeDays: 1, gamesPlayed: 2, regularTapes: 1 });
  });

  it('count full Daily days and keep counting', () => {
    fresh();
    const lineup = dailyLineup();
    expect(lineup).toHaveLength(DAILY_TAPES);
    lineup.forEach((id) => arcade().recordRun(id, run(2000, { daily: true })));
    arcade().recordRun(lineup[0], run(3000, { daily: true }));
    const p = summary();
    expect(p.dailyPlayed).toBe(DAILY_TAPES);
    expect(p.sweeps).toBe(1);
    expect(p.dailyTotals).toEqual([2000 * (DAILY_TAPES - 1) + 3000]);
    expect(p.dailyBests).toEqual([3000]);
    expect(arcade().stats[lineup[0]].dailyPlayed).toBe(1);
  });

  it('earn extra poster copies by doing it again, and say what the next one needs', () => {
    const p = fresh();
    expect(posterCopies('poster-487', p)).toBe(0);
    expect(nextCopy('poster-487', p)).toBeNull();
    expect(posterCopies('poster-487', { ...p, totalWins: 3050 })).toBe(2);
    expect(nextCopy('poster-487', { ...p, totalWins: 1800 })).toEqual({ have: 1, current: 1800, target: 3000, unit: 'wins' });
    expect(nextCopy('poster-487', { ...p, totalWins: 9999 })).toBeNull();
    // Starter posters need a real stretch of play for the second copy.
    expect(nextCopy('poster-right-1', { ...p, totalPlays: 2 })).toMatchObject({ target: 502, unit: 'games' });
    expect(milestoneFor('poster-chrysler')).toBe(milestoneFor('topper-chrysler'));
    expect(milestoneFor('poster-vetter')).toBe(milestoneFor('hang-vetter'));
  });
});

describe('Holiday decor and the Christmas countdown', () => {
  it('counts the real days until Christmas', () => {
    expect(daysUntilChristmas('2026-12-02')).toBe(23);
    expect(daysUntilChristmas('2026-12-24')).toBe(1);
    expect(daysUntilChristmas('2026-12-25')).toBe(0);
    // After Christmas it counts to the next one.
    expect(daysUntilChristmas('2026-12-26')).toBe(364);
    expect(daysUntilChristmas('2027-01-01')).toBe(358);
    expect(countdownLines(23)).toEqual({ big: '23', small: 'DAYS TO GO' });
    expect(countdownLines(1).small).toBe('DAY TO GO');
    expect(countdownLines(0)).toEqual({ big: 'MERRY', small: 'CHRISTMAS!' });
  });

  it('puts the year on every holiday item so later years can add their own', () => {
    const names = new Map(allCollectibles().map((c) => [c.id, c.name]));
    const holiday = MILESTONES.filter((m) => m.season).flatMap((m) => m.rewards);
    expect(holiday.length).toBeGreaterThanOrEqual(11);
    for (const id of holiday) expect(names.get(id), id).toMatch(/'2[67]|2027/);
    // New holiday ids end in their two-digit year too.
    for (const id of ['hang-xmas-countdown-26', 'topper-snowglobe-26'] as const) expect(milestoneFor(id)?.season).toBe('xmas-2026');
    // v1.11: every Christmas goal is quick, so a Christmas Day starter can finish the pack.
    const christmas = MILESTONES.filter((m) => m.season === 'xmas-2026');
    expect(milestoneFor('hang-xmas-countdown-26')!.target).toBe(Math.min(...christmas.map((m) => m.target)));
    expect(milestoneFor('hang-xmas-countdown-26')!.target).toBe(1);
    expect(milestoneFor('topper-snowglobe-26')!.target).toBe(5);
    for (const m of christmas) expect(m.target).toBeLessThanOrEqual(10);
  });

  it('earns the new Mario Kart and Christmas pieces from their own milestones', () => {
    for (const id of ['poster-mario-kart', 'topper-waluigi', 'topper-shy-guy', 'topper-mario-kart', 'topper-banana'] as const) {
      expect(milestoneFor(id), id).toBeDefined();
      expect(milestoneFor(id)!.season).toBeUndefined();
    }
  });
});

describe('Wide toppers', () => {
  const V = 'topper-snowglobe-village-26';
  const base = defaultDecor();

  it('the Winter Village is the first and only wide topper, drawn 2:1', () => {
    expect([...WIDE_TOPPER_IDS]).toEqual([V]);
    expect(isWideTopper(V)).toBe(true);
    expect(isWideTopper('topper-snowglobe-26')).toBe(false);
    expect(artManifest.room.toppers[V].aspect).toBe('2:1');
    expect(artManifest.room.toppers['topper-snowglobe-26'].aspect).toBe('1:1');
  });

  it('takes both spots with the same id, and clearing either half frees both', () => {
    const on = { ...base, ...equipTopper(base, 'topper', V) };
    expect([on.topper, on.topper2]).toEqual([V, V]);
    expect(equipTopper(on, 'topper2', V)).toEqual({});
    expect(equipTopper(on, 'topper', null)).toEqual({ topper: null, topper2: null });
    expect(equipTopper(on, 'topper2', null)).toEqual({ topper: null, topper2: null });
    // From the right tab it is the same thing.
    expect(equipTopper(base, 'topper2', V)).toEqual({ topper: V, topper2: V });
  });

  it('a normal topper on either half frees the other', () => {
    const on: DecorState = { ...base, topper: V, topper2: V };
    expect(equipTopper(on, 'topper', 'topper-1')).toEqual({ topper: 'topper-1', topper2: null });
    expect(equipTopper(on, 'topper2', 'topper-cans')).toEqual({ topper2: 'topper-cans', topper: null });
    // Putting the wide one on over two normal toppers replaces both.
    const two: DecorState = { ...base, topper: 'topper-1', topper2: 'topper-2' };
    expect(equipTopper(two, 'topper2', V)).toEqual({ topper: V, topper2: V });
  });

  it('previews fill both spots, and a normal preview over it frees the other half', () => {
    expect(previewTopper(base, 'topper2', V)).toMatchObject({ topper: V, topper2: V });
    const on: DecorState = { ...base, topper: V, topper2: V };
    expect(previewTopper(on, 'topper2', 'topper-1')).toMatchObject({ topper: null, topper2: 'topper-1' });
  });

  it('takes one full Daily day (the old 150 wins still count)', () => {
    const village = find('winter-village');
    expect(village.season).toBe('xmas-2026');
    expect(village.rewards).toEqual([V]);
    arcade().resetAllStats();
    const on = (n: number, day = '2026-12-26') => selectProgress({ ...arcade(), dailyLog: { [day]: [n, 9000, 2000] } }, new Date(2026, 11, 26));
    expect(isOwned(V, on(DAILY_TAPES))).toBe(true);
    expect(isOwned(V, on(DAILY_TAPES - 1))).toBe(false);
    expect(isOwned(V, on(DAILY_TAPES, '2026-11-01'))).toBe(false);
  });

  it('is only shown when it has both halves and both spots are open', () => {
    arcade().resetAllStats();
    const today = new Date(2026, 11, 2);
    const wins = (n: number) => selectProgress({ ...arcade(), dayLog: { '2026-12-02': { plays: n, wins: n, games: ['sudoku'] } } }, today);
    const open = { ...wins(150), totalPlays: 999999 };
    const on: DecorState = { ...base, topper: V, topper2: V };
    expect(isOwned(V, open)).toBe(true);
    expect(visibleDecor(on, open)).toMatchObject({ topper: V, topper2: V });
    // One half on its own is not a wide topper.
    expect(visibleDecor({ ...on, topper2: null }, open)).toMatchObject({ topper: null, topper2: null });
    expect(visibleDecor({ ...on, topper: 'topper-1' }, open)).toMatchObject({ topper: 'topper-1', topper2: null });
    // TV Top Right shut (under 800 games): the village waits, even though it is earned.
    const early = { ...wins(150), totalPlays: 150 };
    expect(isOwned(V, early)).toBe(true);
    expect(isSlotOpen('topper2', early)).toBe(false);
    expect(visibleDecor(on, early)).toMatchObject({ topper: null, topper2: null });
    // Without a full Daily day, 149 wins is not enough.
    expect(isOwned(V, { ...wins(149), totalPlays: 999999 })).toBe(false);
    // The single globe comes first.
    const fifty = { ...wins(50), totalPlays: 999999 };
    expect([isOwned('topper-snowglobe-26', fifty), isOwned(V, fifty)]).toEqual([true, false]);
    arcade().resetAllStats();
  });
});

describe('Copies match the spots', () => {
  it('only posters can be earned more than once, capped at the poster spots', () => {
    expect([POSTER_SLOTS.length, TOPPER_SLOTS.length]).toEqual([4, 2]);
    const p = { ...fresh(), totalWins: 999999, totalPlays: 999999 };
    // Way past every goal: still never more than one poster per spot.
    expect(posterCopies('poster-487', p)).toBe(POSTER_SLOTS.length);
    expect(posterCopies('poster-right-1', p)).toBe(POSTER_SLOTS.length);
    expect(nextCopy('poster-487', p)).toBeNull();
    // Only poster milestones ever repeat; nothing else has extra copies to earn.
    for (const m of MILESTONES.filter((x) => x.repeat !== undefined)) expect(m.rewards.every((r) => r.startsWith('poster-'))).toBe(true);
  });

  it('keeps counting past the cap without earning more', () => {
    const p = fresh();
    expect(tallyText(find('blockbuster'), { ...p, totalWins: 9000 })).toBe('Times completed: 9,000');
    expect(tallyText(find('tune-in'), { ...p, totalPlays: 800 })).toBe('Times completed: 800');
  });

  it('one wallpaper, one hanger, one string, and a topper cannot hang twice', () => {
    const d = defaultDecor();
    expect(Object.keys(d).filter((k) => ['wallpaper', 'hanger', 'wallString'].includes(k))).toHaveLength(3);
    const both: DecorState = { ...d, topper: 'topper-1', topper2: 'topper-2' };
    expect(equipTopper(both, 'topper2', 'topper-1')).toEqual({ topper2: 'topper-1', topper: 'topper-2' });
  });
});

describe('Holiday packs', () => {
  const log = (key: string, wins = 1) => ({ [key]: { plays: 3, wins, games: ['sudoku' as const] } });
  const withDays = (dayLog: ReturnType<typeof log>, now: Date) => {
    arcade().resetAllStats();
    return selectProgress({ ...arcade(), dayLog }, now);
  };

  it('run Christmas 2026 to Jan 1, then New Year 2027 from Jan 1', () => {
    expect(seasonState('xmas-2026', '2026-11-14')).toBe('upcoming');
    expect(seasonState('xmas-2026', '2026-11-15')).toBe('live');
    expect(seasonState('xmas-2026', '2027-01-01')).toBe('live');
    expect(seasonState('xmas-2026', '2027-01-02')).toBe('over');
    expect(seasonState('newyear-2027', '2026-12-24')).toBe('upcoming');
    expect(seasonState('newyear-2027', '2026-12-25')).toBe('live');
    expect(seasonState('newyear-2027', '2027-01-31')).toBe('live');
    expect(seasonState('newyear-2027', '2027-02-01')).toBe('over');
    expect(seasonDaysLeft('xmas-2026', '2026-12-01')).toBe(31);
  });

  it('keep New Year locked until Dec 25, then open each goal easily', () => {
    const early = withDays({ ...log('2026-12-23', 20), ...log('2026-12-24', 20) }, new Date(2026, 11, 24));
    expect(isOwned('poster-newyear', early)).toBe(false);
    expect(seasonOpens(find('ring-it-in'), early)).toContain('Opens');
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 26, 14));
    arcade().resetAllStats();
    arcade().registerPlay('sudoku');
    let p = selectProgress(arcade(), new Date());
    expect(['poster-newyear', 'topper-newyear', 'wp-newyear', 'hang-newyear'].map((id) => isOwned(id as 'poster-newyear', p))).toEqual([true, false, false, false]);
    arcade().registerPlay('sudoku', true);
    p = selectProgress(arcade(), new Date());
    expect(isOwned('topper-newyear', p)).toBe(true);
    arcade().recordRun('sudoku', run(500, { daily: true }));
    p = selectProgress(arcade(), new Date());
    expect(isOwned('wp-newyear', p)).toBe(true);
    for (let i = 0; i < 23; i++) arcade().registerPlay('sudoku');
    p = selectProgress(arcade(), new Date());
    expect(isOwned('hang-newyear', p)).toBe(true);
    expect(nextCopy('poster-newyear', p)).toMatchObject({ target: 26 });
    vi.useRealTimers();
    arcade().resetAllStats();
  });

  it('count late-night games only from midnight to 4am', () => {
    vi.useFakeTimers();
    arcade().resetAllStats();
    for (const hour of [23, 0, 3, 4, 21]) {
      vi.setSystemTime(new Date(2026, 6, 1, hour, 30));
      arcade().registerPlay('sudoku');
    }
    expect(selectProgress(arcade()).latePlays).toBe(2);
    expect(find('late-show').target).toBe(100);
    vi.useRealTimers();
    arcade().resetAllStats();
  });

  it('count only play inside the season, keep what was earned and close the rest', () => {
    const days = { ...log('2026-11-10'), ...log('2026-12-01'), ...log('2026-12-02'), ...log('2027-01-01'), ...log('2027-02-10') };
    const after = withDays(days, new Date(2027, 2, 1));
    expect(after.seasons['xmas-2026']).toMatchObject({ days: 3, wins: 3 });
    expect(isOwned('poster-christmas', after)).toBe(true);
    expect(seasonMissed(find('wrapped-up'), after)).toBe(true);
    expect(seasonMissed(find('deck-the-walls'), after)).toBe(false);
    expect(nextCopy('poster-christmas', after)).toBeNull();
    // Nothing is free just for being in season.
    expect(isOwned('poster-christmas', withDays(log('2026-11-10'), new Date(2026, 11, 1)))).toBe(false);
    // Coming back a second day lights the bulbs.
    expect(isOwned('holiday', withDays(log('2026-12-25'), new Date(2026, 11, 25)))).toBe(false);
    expect(isOwned('holiday', withDays({ ...log('2026-12-25'), ...log('2026-12-26') }, new Date(2026, 11, 26)))).toBe(true);
    arcade().resetAllStats();
  });
});

describe('Times completed', () => {
  it('keeps counting after a milestone is done', () => {
    const p = fresh();
    expect(tallyText(find('chart-topper'), { ...p, newHighScores: 40 })).toBe('Times completed: 40');
    expect(tallyText(find('streak-7'), { ...p, bestDayStreak: 12 })).toBe('Best so far: 12 days in a row');
  });

  it('counts full rounds for goals that cover every tape', () => {
    const p = fresh();
    const games = Object.fromEntries(GAME_IDS.map((id) => [id, { ...p.games[id], plays: REGULAR_PLAYS * 2 + 1, wins: 3 }])) as typeof p.games;
    expect(tallyText(find('channel-surfer'), { ...p, games })).toBe('Times completed: 2');
    expect(tallyText(find('warp-zone'), { ...p, games })).toBe('Times completed: 3');
  });
});

describe('Poster families', () => {
  it('group the Bikini Bottom posters as requested', () => {
    const family = (id: string) => POSTER_FAMILIES.find((f) => f.id === id)!.variants;
    expect(family('spongebob')).toEqual(expect.arrayContaining(['poster-bb-employee', 'poster-bb-pineapple', 'poster-sb-patrick']));
    expect(family('bikini-bottom')).toEqual(expect.arrayContaining(['poster-sb-frycook', 'poster-sb-jellyfish']));
  });

  it('never offer a copy that cannot be reached', () => {
    const p = fresh();
    const everyMode = Object.fromEntries(GAME_MODES.sudoku.map((m) => [m.key, 999]));
    const maxed = { ...p, games: { ...p.games, sudoku: { ...p.games.sudoku, modesOnTarget: GAME_MODES.sudoku.length, modeTargetRuns: everyMode } } };
    expect(posterCopies('poster-svq-cathedral', maxed)).toBe(1);
    expect(nextCopy('poster-svq-cathedral', maxed)).toBeNull();
  });

  it('hold every poster exactly once', () => {
    const all = POSTER_FAMILIES.flatMap((f) => f.variants);
    expect([...all].sort()).toEqual(POSTERS.map((p) => p.id).sort());
    expect(POSTER_FAMILIES.find((f) => f.id === 'sevilla')!.variants).toHaveLength(4);
    expect(POSTER_FAMILIES.find((f) => f.id === 'twilight')!.variants).toHaveLength(4);
  });

  it('earn each design on its own', () => {
    const milestones = POSTER_FAMILIES.filter((f) => f.variants.length > 1).flatMap((f) => f.variants.map((v) => milestoneFor(v)!.id));
    expect(new Set(milestones).size).toBe(milestones.length);
  });
});

describe('Decor', () => {
  it('hangs spare copies, otherwise swaps spots', () => {
    const d: DecorState = { ...defaultDecor(), posterLeft2: 'poster-sonic' };
    expect(equipPoster(d, 'posterLeft', 'poster-sonic', 1)).toEqual({ posterLeft: 'poster-sonic', posterLeft2: 'poster-right-1' });
    expect(equipPoster(d, 'posterLeft', 'poster-sonic', 2)).toEqual({ posterLeft: 'poster-sonic' });
    expect(equipPoster(d, 'posterLeft', null)).toEqual({ posterLeft: null });
    expect(equipTopper(d, 'topper2', 'topper-cans')).toEqual({ topper2: 'topper-cans', topper: null });
  });

  it('only shows as many of a poster as have been earned', () => {
    const p = { ...fresh(), totalPlays: 1200, daysPlayed: 45, totalWins: 1800 };
    const four: DecorState = { ...defaultDecor(), posterLeft: 'poster-487', posterRight: 'poster-487', posterLeft2: 'poster-487', posterRight2: null };
    expect(visibleDecor(four, p)).toMatchObject({ posterLeft: 'poster-487', posterRight: null, posterLeft2: null });
  });

  it('keeps at least one can flavor showing', () => {
    expect(toggleFlavor(['alani-pink-slush'], 'alani-witches-brew')).toEqual(['alani-witches-brew', 'alani-pink-slush']);
    expect(toggleFlavor(['alani-pink-slush'], 'alani-pink-slush')).toEqual(['alani-pink-slush']);
  });

  it('a reset wipes progress and keeps preferences', () => {
    arcade().setSetting('haptics', false);
    arcade().registerPlay('sudoku');
    arcade().resetAllStats();
    expect(arcade().settings.haptics).toBe(false);
    expect(summary().totalPlays).toBe(0);
    expect(arcade().dayLog).toEqual({});
  });
});

describe('Mail', () => {
  it('every letter has a unique id, a real date and something to say', () => {
    expect(new Set(LETTERS.map((l) => l.id)).size).toBe(LETTERS.length);
    for (const l of LETTERS) {
      expect(Number.isNaN(new Date(`${l.date}T12:00:00`).getTime())).toBe(false);
      expect(l.title.length).toBeGreaterThan(0);
      expect(l.signoff.length).toBeGreaterThan(0);
    }
  });

  it('writes dates the way she will read them', () => {
    expect(letterDate('2026-12-01')).toBe('December 1st, 2026');
    expect(letterDate('2027-01-02')).toBe('January 2nd, 2027');
    expect(letterDate('2027-01-03')).toBe('January 3rd, 2027');
    expect(letterDate('2027-01-11')).toBe('January 11th, 2027');
    expect(letterDate('2027-01-22')).toBe('January 22nd, 2027');
  });

  it('remembers what was read, can mark it unread, and a reset brings the first note back', () => {
    arcade().resetAllStats();
    expect(arcade().lettersRead).toEqual([]);
    arcade().markLettersRead([LETTERS[0].id]);
    arcade().markLettersRead([LETTERS[0].id]);
    expect(arcade().lettersRead).toEqual([LETTERS[0].id]);
    arcade().markAllLettersUnread();
    expect(arcade().lettersRead).toEqual([]);
    arcade().markLettersRead([LETTERS[0].id]);
    arcade().resetAllStats();
    expect(arcade().lettersRead).toEqual([]);
  });
});

describe('v1.2 saves', () => {
  it('upgrade without losing progress', () => {
    const stats = Object.fromEntries(GAME_IDS.map((id) => [id, emptyStats()])) as Record<GameId, ReturnType<typeof emptyStats>>;
    stats.sudoku = {
      ...emptyStats(),
      timesPlayed: 12,
      timesCleared: 9,
      bestMetrics: { 'best-time-9x9-hard': { label: 'Best Clear (Hard)', value: 90, better: 'lower', format: 'time', at: 1 } },
      recentRuns: [{ score: 400, moves: 5, seconds: 30, cleared: true, at: new Date(2026, 5, 3).getTime(), isNewHighScore: true, seedCode: 'ABCD', daily: false }],
    };
    // A v3 save has none of the new fields.
    for (const id of GAME_IDS) {
      const old = stats[id] as unknown as Record<string, unknown>;
      ['modes', 'finishedRuns', 'totalScore', 'newHighScores', 'dailyPlayed'].forEach((k) => delete old[k]);
    }
    const ok = arcade().importData({
      schemaVersion: 3,
      stats,
      days: { last: '2026-06-03', streak: 1, best: 2 },
      dailyScores: { '2026-06-02': { sudoku: { score: 700, newRecord: false, cleared: true, mode: '', at: 1 } } },
      dailyStats: { played: 1, bestDay: 1 },
      decor: { posterLeft: 'poster-left-1', posterRight: 'poster-right-1', posterLeft2: 'poster-right-2', posterRight2: null, topper: 'topper-cans', topper2: null, wallString: 'photos' },
    });
    expect(ok).toBe(true);
    const s = arcade();
    expect(s.stats.sudoku.timesCleared).toBe(9);
    expect(s.stats.sudoku.bestMetrics['best-time-9x9-hard'].label).toBe('Fastest Win (Hard)');
    expect(s.stats.sudoku.modes['9x9-hard'].wins).toBe(1);
    expect(s.stats.sudoku).toMatchObject({ finishedRuns: 1, totalScore: 400, newHighScores: 1, dailyPlayed: 1 });
    expect(s.days.total).toBe(2);
    expect(s.dailyLog['2026-06-02']).toEqual([1, 700, 700]);
    expect(s.decor).toMatchObject({ posterLeft: 'poster-baby-goats', posterRight: 'poster-right-1', posterLeft2: null, wallString: 'photos', hanger: 'hang-clock', wallpaper: null, lavaColor: 'pink' });
    arcade().resetAllStats();
  });
});

/* ------------------------------------------------------------------ */
/* v1.6: new tapes, Triple Feature, the 9-tape Daily, shelf pages      */
/* ------------------------------------------------------------------ */

describe('v1.7 saves', () => {
  it('move Next Train Flow stats over to Track Operator, keeping Rush where it was', () => {
    const nt: GameStats = {
      ...emptyStats(),
      timesPlayed: 50,
      finishedRuns: 45,
      timesCleared: 30,
      highScore: 5200,
      modes: { 'rush-medium': { ...emptyModeStats(), runs: 25, wins: 20, best: 1900 }, flow: { ...emptyModeStats(), runs: 20, wins: 10, best: 5200 } },
      bestMetrics: { 'most-trains': { label: 'Most Trains', value: 64, better: 'higher', format: 'int', at: 1 }, 'best-time-rush-medium': { label: 'Fastest', value: 70, better: 'lower', format: 'time', at: 1 } },
      feats: { bigShift: 3, noUndoWin: 9 },
    };
    const out = toV6({ stats: { 'next-train': nt } as never });
    const to = out.stats!['track-operator'];
    const rush = out.stats!['next-train'];
    expect(to.modes.endless).toMatchObject({ runs: 20, wins: 10, best: 5200 });
    expect(to.bestMetrics['most-trains'].value).toBe(64);
    expect(to.feats.bigShift).toBe(3);
    expect(to).toMatchObject({ timesPlayed: 20, finishedRuns: 20, timesCleared: 10, highScore: 5200 });
    expect(rush.modes.flow).toBeUndefined();
    expect(rush.bestMetrics['most-trains']).toBeUndefined();
    expect(rush.bestMetrics['best-time-rush-medium']).toBeDefined();
    expect(rush.feats).toEqual({ noUndoWin: 9 });
    expect(rush).toMatchObject({ timesPlayed: 30, finishedRuns: 25, timesCleared: 20, highScore: 1900 });
    // Nothing to move: untouched.
    const plain = { stats: { 'next-train': { ...emptyStats(), timesPlayed: 3 } } as never };
    expect(toV6(plain)).toBe(plain);
  });

  it('read the all-time best Daily day (and can leave today out)', () => {
    const log = { '2026-12-01': [9, 18000, 4000], '2026-12-05': [5, 9000, 6100], '2026-12-11': [3, 21000, 3000] } as Record<string, [number, number, number]>;
    expect(dailyRecords(log)).toEqual({ bestTotal: 21000, bestTotalDay: '2026-12-11', bestTape: 6100, bestTapeDay: '2026-12-05' });
    expect(dailyRecords(log, '2026-12-11')).toMatchObject({ bestTotal: 18000, bestTotalDay: '2026-12-01' });
    expect(dailyRecords({})).toEqual({ bestTotal: 0, bestTotalDay: null, bestTape: 0, bestTapeDay: null });
  });
});

describe('Track Operator', () => {
  it('off-peak trains never collide, the sim is deterministic, and Endless is only a win after 25 trains', () => {
    for (const station of ['metro-center', 'rosslyn'] as const) {
      let s = trackOperatorEngine.create(new Rng(4), { shift: 'endless', station });
      // Leave the switches alone all off-peak: wrong platforms, but never a collision (and no limit in Endless).
      for (let i = 0; i < 30 * 39; i++) s = tickFlow(s, 1 / 30).next;
      expect(s.over).toBe(false);
      expect(s.delivered + s.wrong).toBeGreaterThan(0);
      const again = tickFlow(s, 0.5).next;
      expect(tickFlow(s, 0.5).next).toEqual(again);
      expect(trackOperatorEngine.status(clockOut(s))).toBe('lost');
      expect(trackOperatorEngine.status(clockOut({ ...s, delivered: SHIFT_GOALS.endless }))).toBe('won');
    }
  });

  it('a train sent the wrong way at the first crossover can still reach every platform (late)', () => {
    const L = layoutFor('metro-center');
    // After the first crossover a train is on A1 or B1: both still reach all four platforms.
    for (const seg of ['A1', 'B1']) for (const platform of [0, 1, 2, 3]) expect(canStillReach(L, seg, platform)).toBe(true);
    // Once past the recovery crossover, only its own side's platforms remain.
    expect(canStillReach(L, 'A3', 2)).toBe(false);
    expect(L.segs.Ax.slow && L.segs.Bx.slow).toBe(true);
    expect(LATE_SHARE).toBeLessThan(1);
  });

  it('routes a Blue train through the slow recovery crossover and scores it late', () => {
    // Force a Blue train out of tunnel A (the Red/Orange side) and route it across the recovery crossover.
    let s: FlowState = { ...createFlow(new Rng(9), 'metro-center', 'short'), next: { at: 0, portal: 'A', line: 2 } };
    s = toggleSwitch(s, 'RA'); // recovery crossover: A side → B side (SB's default leads to P3, Blue)
    let served = false;
    for (let i = 0; i < 30 * 30 && !served; i++) {
      const r = tickFlow(s, 1 / 30);
      s = r.next;
      // Only the first train matters here.
      if (r.events.served.length) {
        expect(r.events.served[0]).toMatchObject({ line: 2, ok: true, late: true });
        served = true;
      }
      if (s.trains.length > 1) s = { ...s, trains: s.trains.filter((t) => t.id === 1) };
    }
    expect(served).toBe(true);
    expect(s.late).toBe(1);
    expect(s.wrong).toBe(0);
  });

  it(`ends a Short or Full shift after ${WRONG_LIMIT} wrong platforms, and wins at the goal`, () => {
    let s = trackOperatorEngine.create(new Rng(4), { shift: 'short', station: 'metro-center' });
    for (let i = 0; i < 30 * 600 && !s.over; i++) s = tickFlow(s, 1 / 30).next;
    expect(s.over).toBe(true);
    expect(s.endReason).toBe('strikes');
    expect(s.wrong).toBe(WRONG_LIMIT);
    expect(trackOperatorEngine.status(s)).toBe('lost');
    expect(trackOperatorEngine.status({ ...s, endReason: 'goal' })).toBe('won');
    // Endless never ends on wrong platforms.
    expect(trackOperatorEngine.finalize({ ...s, endReason: 'goal', wrong: 0 }, { seconds: 300, moves: 30, options: { shift: 'short', station: 'metro-center' }, cleared: true }).flags).toEqual(['perfect-shift']);
  });
});

describe('Video store stock (v1.8)', () => {
  it('has titles on every shelf, short labels, and deals without repeats while it can', () => {
    for (let s = 0; s < SHELVES.length; s++) expect(moviesOn(s).length).toBeGreaterThanOrEqual(5);
    for (const m of MOVIES) {
      expect(labelLines(m.label.toUpperCase()).length).toBeLessThanOrEqual(2);
      expect(m.label.length).toBeLessThanOrEqual(30);
    }
    const r = new Rng(3);
    const titles = dealTitles([1, 1, 1, 1], (n) => r.int(0, n - 1));
    expect(new Set(titles).size).toBe(4);
    titles.forEach((t) => expect(MOVIES[t].shelf).toBe(1));
    expect(MOVIES.some((m) => m.title.includes('Twilight'))).toBe(true);
    expect(MOVIES.some((m) => m.title === 'Hamilton')).toBe(true);
  });

  it('puts a movie on every rental in Tape Return and every tape in Tape Jam', () => {
    const tr = tapeReturnEngine.create(new Rng(4), { difficulty: 'medium' });
    tr.tapes.filter((t) => !t.hero).forEach((t) => expect(MOVIES[t.title!].shelf).toBe(t.label));
    expect(tr.tapes.find((t) => t.hero)!.title).toBeUndefined();
    const tj = tapeJamEngine.create(new Rng(4), { difficulty: 'medium' });
    tj.pieces.forEach((p) => expect(MOVIES[p.title!].shelf).toBe(p.color));
  });
});

describe('v1.8 saves: the tape games swap names', () => {
  it('moves the old Tape Jam to Tape Return everywhere, and Night Drop into Tape Jam', () => {
    const old = { ...emptyStats(), timesPlayed: 40, highScore: 2400 };
    const nd = { ...emptyStats(), timesPlayed: 3 };
    const out = toV7({
      stats: { 'tape-jam': old, 'night-drop': nd } as never,
      dailyScores: { '2026-12-10': { 'tape-jam': { score: 900, newRecord: false, cleared: true, mode: 'Late Fee', at: 1 } } } as never,
      dailyCleared: { '2026-12-10': ['tape-jam'] } as never,
      dayLog: { '2026-12-10': { plays: 3, wins: 2, games: ['tape-jam', 'sudoku'] } } as never,
      seenHowTo: ['tape-jam', 'night-drop'] as never,
      selectedGameId: 'tape-jam' as never,
      lastPlayedGameId: 'night-drop' as never,
    });
    expect(out.stats!['tape-return'].timesPlayed).toBe(40);
    expect(out.stats!['tape-jam'].timesPlayed).toBe(3);
    expect((out.stats as Record<string, unknown>)['night-drop']).toBeUndefined();
    expect(out.dailyScores!['2026-12-10']['tape-return']!.score).toBe(900);
    expect(out.dailyCleared!['2026-12-10']).toEqual(['tape-return']);
    expect(out.dayLog!['2026-12-10'].games).toEqual(['tape-return', 'sudoku']);
    expect(out.seenHowTo).toEqual(['tape-return', 'tape-jam']);
    expect(out.selectedGameId).toBe('tape-return');
    expect(out.lastPlayedGameId).toBe('tape-jam');
  });
});

describe('Garden (v1.8)', () => {
  const DAY = 86_400_000;
  const t0 = Date.UTC(2026, 11, 1);
  const tend = (g: GardenState, plays: number, now: number, vaseShown = true, orchidShown = false) => tendGarden(g, { plays, now, vaseOwned: true, vaseShown, orchidShown });

  it('earns a stem from games played while the vase is empty, then the achievement resets', () => {
    let g = tend(emptyGarden(), 100, t0).garden; // starts counting now
    expect(g.banked).toBe(0);
    const first = FLOWERS[0];
    const r = tend(g, 100 + first.goal, t0 + DAY);
    g = r.garden;
    expect(r.events.map((e) => e.kind)).toEqual(['earned', 'placed']);
    expect(g.vase?.flower).toBe(first.id);
    expect(g.banked).toBe(0);
    expect(g.earned[first.id]).toBe(1);
    expect(g.next).toBe(1);
    // While it blooms, games don't count toward the next stem.
    g = tend(g, 100 + first.goal + 500, t0 + 2 * DAY).garden;
    expect(g.banked).toBe(0);
    // It wilts after its vase life, leaving an empty vase; then games count again.
    const wilt = tend(g, 100 + first.goal + 500, t0 + DAY + first.lifeDays * DAY + 1);
    expect(wilt.events).toEqual([{ kind: 'wilted', flower: first.id }]);
    expect(wilt.garden.vase).toBeNull();
    const again = tend(wilt.garden, 100 + first.goal + 540, t0 + 20 * DAY).garden;
    expect(again.banked).toBe(40);
  });

  it('waits for the vase to come out before a stem starts wilting', () => {
    const g = { ...emptyGarden(), mark: 0, banked: 9999 };
    const earned = tend(g, 0, t0, false).garden;
    expect(earned.stem).toBe(FLOWERS[0].id);
    expect(earned.vase).toBeNull();
    const placed = tend(earned, 0, t0 + 5 * DAY, true).garden;
    expect(placed.vase).toEqual({ flower: FLOWERS[0].id, at: t0 + 5 * DAY, watered: null, away: null });
    expect(bloomAge(placed.vase, t0 + 5 * DAY)).toBe(0);
  });

  it('a drink the flower asked for keeps it longer; extra taps and forgetting change nothing', () => {
    let g: GardenState = { ...emptyGarden(), vase: { flower: 'christmas-rose', at: t0, watered: null, away: null } };
    expect(vaseThirsty(g.vase, t0)).toBe(true);
    g = waterVase(g, t0);
    expect(g.vase).toEqual({ flower: 'christmas-rose', at: t0, watered: t0, away: null }); // never younger than new
    expect(waterVase(g, t0 + DAY)).toBe(g);
    const later = t0 + VASE_WATER_DAYS * DAY + 1;
    expect(vaseThirsty(g.vase, later)).toBe(true);
    expect(waterVase(g, later).vase).toEqual({ flower: 'christmas-rose', at: t0 + WATER_BONUS_DAYS * DAY, watered: later, away: null });
    // Never watered: still its full vase life, then it stops asking.
    expect(bloomAge({ flower: 'christmas-rose', at: t0, watered: null, away: null }, t0 + 7.9 * DAY)).toBeLessThan(1);
    expect(vaseThirsty(g.vase, t0 + 9 * DAY)).toBe(false);
  });

  it('a flower keeps while the vase is put away, however long that is', () => {
    let g: GardenState = { ...emptyGarden(), mark: 0, vase: { flower: 'christmas-rose', at: t0, watered: t0, away: null } };
    g = tend(g, 0, t0 + DAY, false).garden; // put away after one day
    const age = bloomAge(g.vase, t0 + DAY);
    const months = tend(g, 0, t0 + 91 * DAY, false);
    expect(months.events).toEqual([]);
    expect(bloomAge(months.garden.vase, t0 + 91 * DAY)).toBeCloseTo(age, 8);
    expect(vaseThirsty(months.garden.vase, t0 + 91 * DAY)).toBe(false);
    // Back out: one day old, last watered one day ago, and it ages again from there.
    g = tend(months.garden, 0, t0 + 91 * DAY, true).garden;
    expect(g.vase).toEqual({ flower: 'christmas-rose', at: t0 + 90 * DAY, watered: t0 + 90 * DAY, away: null });
    expect(tend(g, 0, t0 + 99 * DAY, true).events).toEqual([{ kind: 'wilted', flower: 'christmas-rose' }]);
    // An earned stem waits for the vase just as patiently.
    const stem = tend({ ...emptyGarden(), mark: 0, stem: 'amaryllis' }, 500, t0 + 400 * DAY, false).garden;
    expect(stem.stem).toBe('amaryllis');
  });

  it('the vase stands beside any toppers, and an older save moves it to its own place', () => {
    arcade().resetAllStats();
    const { schemaVersion, stats } = arcade();
    arcade().importData({ schemaVersion: schemaVersion - 1, stats, decor: { ...defaultDecor(), topper: 'topper-vase', topper2: 'topper-cans' } });
    expect(arcade().decor).toMatchObject({ topper: null, topper2: 'topper-cans', vaseOnTv: true });
    const next = { ...arcade().decor, ...equipTopper(arcade().decor, 'topper', 'topper-snowglobe-village-26') };
    expect(next).toMatchObject({ topper: 'topper-snowglobe-village-26', topper2: 'topper-snowglobe-village-26', vaseOnTv: true });
    arcade().resetAllStats();
  });

  it('flowers take 50 to 150 games, starting with the Christmas Rose', () => {
    expect(FLOWERS[0].id).toBe('christmas-rose');
    expect(FLOWERS.map((f) => f.goal)).toEqual([50, 60, 80, 110, 150]);
    // A save from the old order keeps the flower it was working toward.
    const old = { ...emptyGarden(), next: 2, earned: { paperwhites: 1 } };
    expect(FLOWERS[toNewOrder(old).next].id).toBe('christmas-rose');
    expect(FLOWERS[toNewOrder({ ...old, next: 0 }).next].id).toBe('paperwhites');
    expect(toNewOrder(emptyGarden()).next).toBe(0);
  });

  it('the present gives a brand-new player the vase and a Christmas Rose, with no topper spot needed', () => {
    arcade().resetAllStats();
    const now = () => selectProgress(arcade(), new Date(2026, 11, 26));
    expect(isOwned('topper-vase', now())).toBe(false);
    arcade().openPresent('vase');
    arcade().openPresent('vase');
    expect(isOwned('topper-vase', now())).toBe(true);
    expect(arcade().garden).toMatchObject({ stem: 'christmas-rose', next: 1, earned: { 'christmas-rose': 1 } });
    expect(isSlotOpen('topper', now())).toBe(false);
    arcade().setDecor({ vaseOnTv: true });
    expect(plantsShown(visibleDecor(arcade().decor, now()), now()).vase).toBe(true);
    arcade().tendGarden({ vaseOwned: true, vaseShown: true, orchidShown: false });
    expect(arcade().garden.vase?.flower).toBe('christmas-rose');
    // It survives being saved and loaded.
    const { schemaVersion, stats, presents, garden } = arcade();
    expect(arcade().importData({ schemaVersion, stats, presents, garden })).toBe(true);
    expect(arcade().presents).toEqual(['vase']);
    expect(arcade().garden.vase?.flower).toBe('christmas-rose');
    arcade().resetAllStats();
    expect(arcade().presents).toEqual([]);
  });

  it('grows the orchid only while it is out and watered, and never kills it', () => {
    let g = tend(emptyGarden(), 0, t0, false, true).garden;
    expect(orchidThirsty(g.orchid, t0)).toBe(true);
    g = waterTheOrchid(g, t0);
    g = tend(g, 0, t0 + 2 * DAY, false, true).garden;
    expect(g.orchid.growth).toBeCloseTo(2, 5);
    // Dry after 3 days: growth stops at 3 even a week later.
    g = tend(g, 0, t0 + 9 * DAY, false, true).garden;
    expect(g.orchid.growth).toBeCloseTo(3, 5);
    expect(orchidThirsty(g.orchid, t0 + 9 * DAY)).toBe(true);
    // Put away, time doesn't count at all.
    g = waterTheOrchid(g, t0 + 9 * DAY);
    g = tend(g, 0, t0 + 9 * DAY, false, false).garden;
    g = tend(g, 0, t0 + 11 * DAY, false, true).garden;
    expect(g.orchid.growth).toBeCloseTo(3, 5);
    expect(orchidStage(0).blooms).toBe(0);
    expect(orchidStage(60).blooms).toBe(7);
  });

  it('puts the chosen plant on the shelf unless it is already up on the TV', () => {
    fresh();
    for (let i = 0; i < 5000; i++) arcade().registerPlay('sudoku');
    const p = selectProgress({ ...arcade(), days: { ...arcade().days, total: 400 }, stats: { ...arcade().stats, sudoku: { ...arcade().stats.sudoku, timesCleared: 5000, finishedRuns: 5000 } } }, new Date(2026, 6, 1));
    const decor = { ...defaultDecor(), hanger: 'hang-plant-shelf' as const, shelfPlant: 'orchid' as const, topper: 'topper-orchid' as const };
    // Orchid is on the TV, so the shelf shows the vase (if it's owned).
    expect(shelfPlantShown(decor, p)).toBe('vase');
    expect(plantsShown(decor, p)).toEqual({ vase: true, orchid: true });
    expect(shelfPlantShown({ ...decor, topper: null }, p)).toBe('orchid');
    arcade().resetAllStats();
  });
});

describe('Triple Feature', () => {
  it('turns one code into the same three tapes, seeds and modes, never endless', () => {
    const a = circuitFromSeed('K9P2');
    expect(circuitFromSeed('K9P2')).toEqual(a);
    expect(a.legs).toHaveLength(CIRCUIT_TAPES);
    expect(new Set(a.legs.map((l) => l.id)).size).toBe(CIRCUIT_TAPES);
    for (const leg of a.legs) {
      expect(GAMES.find((g) => g.id === leg.id)!.dailyModes).toContain(leg.mode);
      expect(['endless', 'flow']).not.toContain(modeKeyFor(leg.id, leg.mode.options));
      expect(leg.mode.options.shift).not.toBe('endless');
    }
    expect(circuitFromSeed('ZZ22').legs.map((l) => l.id)).not.toEqual(a.legs.map((l) => l.id));
    expect(parseCircuitCode('TF-K9P2')).toBe('K9P2');
    expect(parseCircuitCode('tf k9p2')).toBe('K9P2');
    expect(parseCircuitCode('TFK9P2')).toBe('K9P2');
    expect(parseCircuitCode('03-K9P2')).toBeNull();
  });

  it('counts the first finish of each tape and keeps a head-to-head record', () => {
    arcade().resetAllStats();
    arcade().startCircuit('K9P2');
    const leg = { score: 900, cleared: true, hints: 0, undos: 0, seconds: 60 };
    expect(arcade().recordCircuitLeg('K9P2', 0, leg)).toEqual({ counted: true, score: 900 });
    expect(arcade().recordCircuitLeg('K9P2', 0, { ...leg, score: 5000 })).toEqual({ counted: false, score: 900 });
    expect(arcade().recordCircuitLeg('ZZZZ', 1, leg)).toBeNull();
    arcade().recordCircuitLeg('K9P2', 1, { ...leg, score: 1000 });
    arcade().recordCircuitLeg('K9P2', 2, { ...leg, score: 1100 });
    expect(circuitTotal(arcade().circuit!)).toBe(3000);
    arcade().settleCircuit('win');
    expect(arcade().circuit).toBeNull();
    expect(arcade().circuitRecord).toMatchObject({ played: 1, wins: 1, losses: 0, ties: 0, bestTotal: 3000 });
    arcade().resetAllStats();
  });
});

describe('Daily lineup and shelf pages', () => {
  it('picks 9 tapes a day, the same on every device, different across days', () => {
    const day = dailyLineup('2026-12-05');
    expect(day).toHaveLength(DAILY_TAPES);
    expect(new Set(day).size).toBe(DAILY_TAPES);
    expect(dailyLineup('2026-12-05')).toEqual(day);
    expect(dailyLineup(new Date(2026, 11, 5, 23))).toEqual(day);
    const days = ['2026-12-06', '2026-12-07', '2026-12-08', '2026-12-09'].map((d) => dailyLineup(d).join());
    expect(new Set([day.join(), ...days]).size).toBeGreaterThan(1);
    for (const id of GAME_IDS) expect(isDailyTape(id, '2026-12-05')).toBe(day.includes(id));
  });

  it('puts the 9 most-played tapes (by time) on the front shelf in channel order', () => {
    const stats = Object.fromEntries(PLAYABLE_IDS.map((id, i) => [id, { totalSecondsPlayed: i === 0 ? 0 : 1000 - i }])) as Record<GameId, { totalSecondsPlayed: number }>;
    stats['tape-jam'] = { totalSecondsPlayed: 5000 };
    const [front, back] = shelfPages(stats);
    expect(front).toHaveLength(SHELF_SIZE);
    expect(front).toContain('tape-jam');
    expect(front).not.toContain(PLAYABLE_IDS[0]);
    expect(front).toEqual(PLAYABLE_IDS.filter((id) => front.includes(id)));
    expect(back).toEqual(PLAYABLE_IDS.filter((id) => !front.includes(id)));
    // A brand-new player: channel order, with the new tapes in the last spots until each has been played.
    expect(shelfPages({})[0]).toEqual([...PLAYABLE_IDS.slice(0, SHELF_SIZE - NEW_TAPES.length), ...NEW_TAPES]);
    const played = { [NEW_TAPES[0]]: { totalSecondsPlayed: 1 } };
    expect(shelfPages({ ...stats, ...played })[0]).not.toContain(NEW_TAPES[0]);
    expect(shelfPages(stats, 'mahjong')[0][0]).toBe('mahjong');
  });
});

describe('Save safety (v1.10)', () => {
  const save = (plays: number, wins = 0) => JSON.stringify({ state: { stats: { sudoku: { timesPlayed: plays, timesCleared: wins }, mahjong: { timesPlayed: 1 } }, days: { total: 4 } }, version: 7 });
  const snap = (day: string, plays: number, savedAt: number): Snapshot => ({ day, plays, wins: 0, days: 1, savedAt, raw: save(plays - 1) });

  it('reads totals from a save (export format or bare state) and rejects anything else', () => {
    expect(summarizeSave(save(9, 3))).toEqual({ plays: 10, wins: 3, days: 4, owner: null });
    expect(summarizeSave(JSON.stringify({ stats: { sudoku: { timesPlayed: 2 } } }))?.plays).toBe(2);
    expect(summarizeSave('not json')).toBeNull();
    expect(summarizeSave(JSON.stringify({ hello: 1 }))).toBeNull();
  });

  it('never lets a sudden wipe replace a backup, unless it was a deliberate reset or import', () => {
    const kept = snap('2026-12-15', 500, 1);
    expect(shouldReplace(kept, { plays: 0, wins: 0, days: 0 }, false)).toBe(false);
    expect(shouldReplace(kept, { plays: 499, wins: 0, days: 0 }, false)).toBe(false);
    expect(shouldReplace(kept, { plays: 501, wins: 0, days: 0 }, false)).toBe(true);
    expect(shouldReplace(kept, { plays: 0, wins: 0, days: 0 }, true)).toBe(true);
    expect(shouldReplace(undefined, { plays: 0, wins: 0, days: 0 }, false)).toBe(true);
  });

  it('restores the newest backup that has any play, and keeps ten days', () => {
    expect(pickRestore([snap('2026-12-13', 300, 10), snap('2026-12-14', 320, 20), snap('2026-12-15', 0, 30)])?.day).toBe('2026-12-14');
    expect(pickRestore([snap('2026-12-15', 0, 30)])).toBeNull();
    const days = Array.from({ length: 13 }, (_, i) => `2026-12-${String(i + 1).padStart(2, '0')}`);
    expect(snapshotsToDrop(days)).toEqual(['2026-12-03', '2026-12-02', '2026-12-01']);
  });

  it('nudges for a backup file about once a week, once there is progress worth keeping', () => {
    const now = Date.UTC(2026, 11, 15);
    const day = 86_400_000;
    expect(exportDue(10, null, now, false)).toBe(false);
    expect(exportDue(40, null, now, false)).toBe(true);
    expect(exportDue(40, now - 3 * day, now, false)).toBe(false);
    expect(exportDue(40, now - 8 * day, now, false)).toBe(true);
    expect(exportDue(40, now - 8 * day, now, true)).toBe(false);
  });

  it('the store still works (and ignores writes) with no localStorage at all', () => {
    arcade().resetAllStats();
    arcade().recordRun('sudoku', run(100));
    expect(arcade().stats.sudoku.timesCleared).toBe(1);
  });
});

describe('Daily headline stats (v1.10)', () => {
  it('formats each kind of headline', () => {
    expect(headlineValue({ label: 'Time', value: 252, format: 'time' })).toBe('4:12');
    expect(headlineValue({ label: 'Right platform', value: 93.4, format: 'pct' })).toBe('93%');
    expect(headlineValue({ label: 'Drills right', value: 6, of: 8, format: 'int' })).toBe('6/8');
    expect(headlineValue({ label: 'Biggest pop', value: 1234, format: 'int' })).toBe('1,234');
  });

  it('the Daily entry keeps the headline and time of its best-scoring run', () => {
    arcade().resetAllStats();
    const today = dayKeyOf(new Date());
    arcade().recordRun('drink-sort', run(400, { daily: true, seconds: 200, headline: { label: 'Time', value: 200, format: 'time' } }));
    arcade().recordRun('drink-sort', run(300, { daily: true, seconds: 90, headline: { label: 'Time', value: 90, format: 'time' } }));
    const e = arcade().dailyScores[today]?.['drink-sort'];
    expect(e?.score).toBe(400);
    expect(e?.stat?.value).toBe(200);
    expect(e?.seconds).toBe(200);
    arcade().recordRun('drink-sort', run(500, { daily: true, seconds: 120, headline: { label: 'Time', value: 120, format: 'time' } }));
    expect(arcade().dailyScores[today]?.['drink-sort']?.stat?.value).toBe(120);
  });

  it('the tapes she named report the stat that matters for them', () => {
    const fin = <S, O extends Record<string, string>>(engine: { create: (r: Rng, o: O) => S; finalize: (s: S, c: { seconds: number; moves: number; options: O; cleared: boolean }) => { headline?: { label: string } } }, o: O) =>
      engine.finalize(engine.create(new Rng(3), o), { seconds: 75, moves: 12, options: o, cleared: false }).headline?.label;
    expect(fin(drinkEngine, drinkEngine.defaultOptions)).toBe('Time');
    expect(fin(tripeaksEngine, tripeaksEngine.defaultOptions)).toBe('Cards left');
    expect(fin(arrowEngine, arrowEngine.defaultOptions)).toBe('Time');
    expect(fin(popEngine, popEngine.defaultOptions)).toBe('Biggest pop');
    expect(fin(zenEngine, zenEngine.defaultOptions)).toBe('Time');
    expect(fin(tapeReturnEngine, tapeReturnEngine.defaultOptions)).toBe('Moves');
    expect(fin(mahjongEngine, { mode: 'drills', level: 'relaxed' })).toBe('Drills right');
    // Since v1.10 these show their time too (with a no-hints check).
    expect(fin(sudokuEngine, sudokuEngine.defaultOptions)).toBe('Time');
    expect(fin(spiderEngine, spiderEngine.defaultOptions)).toBe('Time');
  });

  it('Track Operator reports its longest right-platform streak', () => {
    const s = { ...trackOperatorEngine.create(new Rng(2), { shift: 'short', station: 'metro-center' }), delivered: 41, wrong: 3, bestStreak: 17 };
    const h = trackOperatorEngine.finalize(s, { seconds: 300, moves: 20, options: { shift: 'short', station: 'metro-center' }, cleared: true }).headline!;
    expect(h).toMatchObject({ label: 'Longest streak', value: 17, format: 'int' });
  });

  it('Spider and Sudoku show their time with a no-hints check', () => {
    for (const engine of [spiderEngine, sudokuEngine] as { create: (r: Rng, o: never) => unknown; defaultOptions: unknown; finalize: (s: never, c: never) => { headline?: { label: string; hintCheck?: boolean } } }[]) {
      const s = engine.create(new Rng(5), engine.defaultOptions as never);
      const h = engine.finalize(s as never, { seconds: 95, moves: 9, options: engine.defaultOptions, cleared: false } as never).headline;
      expect(h).toMatchObject({ label: 'Time', hintCheck: true });
    }
  });

  it('Bento shows moves and time together, in both modes', () => {
    for (const mode of ['puzzle', 'endless'] as const) {
      const options = { ...bentoEngine.defaultOptions, mode };
      const stat = bentoEngine.finalize(bentoEngine.create(new Rng(5), options), { seconds: 95, moves: 9, options, cleared: false }).headline!;
      expect(stat).toMatchObject({ label: 'Moves', value: 9, format: 'int', detail: 'time 1:35', hintCheck: true });
      const line = dailyStatLine({ score: 1, newRecord: false, cleared: true, mode: '', at: 0, hints: 0, stat });
      expect(line).toMatchObject({ label: 'Moves', value: '9', detail: 'time 1:35 · no hints ✓' });
    }
  });

  it('Butter Melt shows moves against par, TriPeaks the cards left (v1.11)', () => {
    const b = butterEngine.create(new Rng(5), butterEngine.defaultOptions);
    expect(butterEngine.finalize(b, { seconds: 95, moves: 9, options: butterEngine.defaultOptions, cleared: true }).headline).toMatchObject({ label: 'Moves', value: 9, format: 'int', detail: `par ${b.par}` });
    const t = tripeaksEngine.create(new Rng(5), tripeaksEngine.defaultOptions);
    expect(tripeaksEngine.finalize(t, { seconds: 95, moves: 9, options: tripeaksEngine.defaultOptions, cleared: false }).headline).toMatchObject({ label: 'Cards left', value: 28 });
  });

  it('the Daily line shows time with a no-hints check, and never a hint count', () => {
    const time = { label: 'Time', value: 95, format: 'time' as const, hintCheck: true };
    const base = { score: 1, newRecord: false, cleared: true, mode: '', at: 0 };
    expect(dailyStatLine({ ...base, hints: 0, stat: time })).toMatchObject({ label: 'Time', value: '1:35', detail: 'no hints ✓', good: true });
    expect(dailyStatLine({ ...base, hints: 2, stat: time })).toMatchObject({ label: 'Time', value: '1:35', detail: undefined });
    expect(dailyStatLine({ ...base, hints: 2 })).toBeNull();
    expect(dailyStatLine({ ...base, hints: 0 })?.label).toBe('No hints');
  });

  it('Arrows is off the shelf, the Daily lineup and Triple Features, but keeps its stats', () => {
    expect(PLAYABLE_IDS).not.toContain('arrow-tap-away');
    expect(GAME_IDS).toContain('arrow-tap-away');
    for (let d = 1; d <= 28; d++) expect(dailyLineup(`2027-02-${String(d).padStart(2, '0')}`)).not.toContain('arrow-tap-away');
    expect(gameForChannel(7)).toBeUndefined();
    arcade().resetAllStats();
    arcade().recordRun('arrow-tap-away', run(100));
    expect(arcade().stats['arrow-tap-away'].timesCleared).toBe(1);
    expect(rankGames(arcade().stats)).not.toContain('arrow-tap-away');
  });

  it('Mahjong Dailies (and Triple Features) are only ever the Guided Table or the Drills', () => {
    const modes = GAMES.find((g) => g.id === 'mahjong')!.dailyModes.map((m) => m.options.mode);
    expect(modes.sort()).toEqual(['coach', 'drills']);
    for (let d = 1; d <= 60; d++) expect(dailyModeFor('mahjong', `2027-01-${String((d % 28) + 1).padStart(2, '0')}`).options.mode).not.toBe('free');
  });

  it('Mahjong Guided Table scores how often you matched the coach', () => {
    let s: MahjongState = mahjongEngine.create(new Rng(7), { mode: 'coach', level: 'relaxed' });
    const a = advise(s)!;
    expect(a.move.type).toBe('discard');
    if (a.move.type !== 'discard') return;
    const bestKind = a.move.kind;
    expect(followsCoach(a, { type: 'discard', kind: bestKind })).toBe(true);
    const worst = a.choices.find((c) => !c.best);
    if (worst) expect(followsCoach(a, { type: 'discard', kind: worst.tiles[0] })).toBe(false);
    expect(followsCoach(a, { type: 'pass' })).toBe(false);
    s = { ...s, coach: { asked: 20, matched: 17 } };
    const h = mahjongEngine.finalize(s, { seconds: 1, moves: 1, options: { mode: 'coach', level: 'relaxed' }, cleared: false }).headline!;
    expect(h).toMatchObject({ label: 'Coach match', value: 85, format: 'pct' });
  });
});
