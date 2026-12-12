/**
 * Pocket Sudoku — one engine for Chill 6×6 (2×3 boxes) and Classic 9×9.
 * Puzzles are generated from a seeded full solution, then cells are removed
 * (symmetrically on 9×9) only while the puzzle keeps exactly one solution.
 */
import type { GameEngine } from '@/games/types';
import { timeBonus } from '@/games/types';
import type { Rng } from '@/utils/seededRandom';

export type SudokuMode = '6x6' | '9x9';
export type SudokuDifficulty = 'easy' | 'medium' | 'hard';
export type SudokuOptions = { mode: SudokuMode; difficulty: SudokuDifficulty };

export interface Geo {
  n: number;
  br: number;
  bc: number;
  peers: number[][];
  full: number;
}

export interface SudokuState {
  mode: SudokuMode;
  difficulty: SudokuDifficulty;
  n: number;
  givens: boolean[];
  values: number[];
  solution: number[];
  /** Pencil-mark bitmask per cell (bit d = note d). */
  notes: number[];
  mistakes: number;
  hintsUsed: number;
}

const geoCache = new Map<number, Geo>();

export function geometry(n: number): Geo {
  const cached = geoCache.get(n);
  if (cached) return cached;
  const br = n === 9 ? 3 : 2;
  const bc = 3;
  const boxOf = (i: number) => Math.floor(Math.floor(i / n) / br) * (n / bc) + Math.floor((i % n) / bc);
  const peers: number[][] = [];
  for (let i = 0; i < n * n; i++) {
    const set = new Set<number>();
    for (let j = 0; j < n * n; j++) {
      if (j === i) continue;
      if (Math.floor(j / n) === Math.floor(i / n) || j % n === i % n || boxOf(j) === boxOf(i)) set.add(j);
    }
    peers.push([...set]);
  }
  const geo = { n, br, bc, peers, full: (1 << (n + 1)) - 2 };
  geoCache.set(n, geo);
  return geo;
}

export function boxIndex(geo: Geo, i: number): number {
  return Math.floor(Math.floor(i / geo.n) / geo.br) * (geo.n / geo.bc) + Math.floor((i % geo.n) / geo.bc);
}

function popcount(m: number): number {
  let c = 0;
  while (m) {
    m &= m - 1;
    c++;
  }
  return c;
}

export function candidateMask(values: number[], geo: Geo, i: number): number {
  let used = 0;
  for (const p of geo.peers[i]) if (values[p]) used |= 1 << values[p];
  return geo.full & ~used;
}

export function maskDigits(mask: number, n: number): number[] {
  const out: number[] = [];
  for (let d = 1; d <= n; d++) if (mask & (1 << d)) out.push(d);
  return out;
}

/** Count solutions up to `limit` (MRV backtracking). */
export function countSolutions(values: number[], geo: Geo, limit = 2): number {
  const v = values.slice();
  let count = 0;
  const rec = (): boolean => {
    let best = -1;
    let bestMask = 0;
    let bestCount = 99;
    for (let i = 0; i < v.length; i++) {
      if (v[i]) continue;
      const m = candidateMask(v, geo, i);
      const c = popcount(m);
      if (c === 0) return false;
      if (c < bestCount) {
        best = i;
        bestMask = m;
        bestCount = c;
        if (c === 1) break;
      }
    }
    if (best === -1) {
      count++;
      return count >= limit;
    }
    for (let d = 1; d <= geo.n; d++) {
      if (!(bestMask & (1 << d))) continue;
      v[best] = d;
      if (rec()) return true;
    }
    v[best] = 0;
    return false;
  };
  rec();
  return count;
}

function fillSolution(rng: Rng, geo: Geo): number[] {
  const v = Array(geo.n * geo.n).fill(0);
  const rec = (): boolean => {
    let best = -1;
    let bestMask = 0;
    let bestCount = 99;
    for (let i = 0; i < v.length; i++) {
      if (v[i]) continue;
      const m = candidateMask(v, geo, i);
      const c = popcount(m);
      if (c === 0) return false;
      if (c < bestCount) {
        best = i;
        bestMask = m;
        bestCount = c;
      }
    }
    if (best === -1) return true;
    for (const d of rng.shuffle(maskDigits(bestMask, geo.n))) {
      v[best] = d;
      if (rec()) return true;
    }
    v[best] = 0;
    return false;
  };
  rec();
  return v;
}

// v1.7: Chill 6×6 gives fewer clues (was 20 / 16 / 13) now that taps no longer suggest answers.
const CLUES: Record<SudokuMode, Record<SudokuDifficulty, number>> = {
  '6x6': { easy: 17, medium: 14, hard: 11 },
  '9x9': { easy: 40, medium: 32, hard: 26 },
};

export function generatePuzzle(rng: Rng, mode: SudokuMode, difficulty: SudokuDifficulty): { puzzle: number[]; solution: number[] } {
  const n = mode === '9x9' ? 9 : 6;
  const geo = geometry(n);
  const solution = fillSolution(rng, geo);
  const puzzle = solution.slice();
  const target = CLUES[mode][difficulty];
  let clues = n * n;
  for (const idx of rng.shuffle(Array.from({ length: n * n }, (_, i) => i))) {
    if (clues <= target) break;
    if (!puzzle[idx]) continue;
    const sym = n * n - 1 - idx;
    const group = n === 9 && sym !== idx && puzzle[sym] ? [idx, sym] : [idx];
    const saved = group.map((g) => puzzle[g]);
    group.forEach((g) => (puzzle[g] = 0));
    if (countSolutions(puzzle, geo, 2) !== 1) group.forEach((g, k) => (puzzle[g] = saved[k]));
    else clues -= group.length;
  }
  return { puzzle, solution };
}

/** Cells whose value collides with a peer (for the gentle conflict check). */
export function conflicts(state: SudokuState): Set<number> {
  const geo = geometry(state.n);
  const out = new Set<number>();
  state.values.forEach((v, i) => {
    if (!v) return;
    for (const p of geo.peers[i]) if (state.values[p] === v) out.add(i);
  });
  return out;
}

export function setValue(state: SudokuState, i: number, d: number): SudokuState | null {
  if (state.givens[i] || state.values[i] === d) return null;
  const geo = geometry(state.n);
  const values = state.values.slice();
  values[i] = d;
  const notes = state.notes.slice();
  notes[i] = 0;
  if (d) for (const p of geo.peers[i]) notes[p] &= ~(1 << d);
  const mistakes = state.mistakes + (d && d !== state.solution[i] ? 1 : 0);
  return { ...state, values, notes, mistakes };
}

export function toggleNote(state: SudokuState, i: number, d: number): SudokuState | null {
  if (state.givens[i] || state.values[i]) return null;
  const notes = state.notes.slice();
  notes[i] ^= 1 << d;
  return { ...state, notes };
}

export function eraseCell(state: SudokuState, i: number): SudokuState | null {
  if (state.givens[i] || (!state.values[i] && !state.notes[i])) return null;
  const values = state.values.slice();
  const notes = state.notes.slice();
  values[i] = 0;
  notes[i] = 0;
  return { ...state, values, notes };
}

/**
 * Chill-mode tap order for a cell. Plain (the default since v1.7): 1 → n, so
 * the player does the thinking. With Assist on: digits that currently fit
 * first, then every remaining digit (v1.0–1.6 always did this, which made the
 * first tap the answer far too often). Peers only — the cell's own value never
 * changes the order, so repeated taps walk one stable cycle.
 */
export function cycleOrder(state: SudokuState, i: number, assist = false): number[] {
  const all = Array.from({ length: state.n }, (_, k) => k + 1);
  if (!assist) return all;
  const fits = maskDigits(candidateMask(state.values, geometry(state.n), i), state.n);
  return [...fits, ...all.filter((d) => !fits.includes(d))];
}

/**
 * Chill-mode one-tap: blank → 1 → 2 → … → n → blank (Assist: best fits first).
 * (v1.0 only cycled digits that fit, so a cell with a single fit flipped
 * between that digit and blank — it looked like it flashed and vanished.)
 */
export function cycleCell(state: SudokuState, i: number, assist = false): SudokuState | null {
  if (state.givens[i]) return null;
  const order = cycleOrder(state, i, assist);
  const pos = order.indexOf(state.values[i]);
  const next = pos === -1 ? order[0] : pos + 1 < order.length ? order[pos + 1] : 0;
  return setValue(state, i, next);
}

export function cellOptions(state: SudokuState, i: number): number[] {
  return maskDigits(candidateMask(state.values, geometry(state.n), i), state.n);
}

/** Fill one cell with its solution: the selected cell if wrong/empty, else the easiest open cell. */
export function hintCell(state: SudokuState, selected: number | null): { next: SudokuState; index: number } | null {
  const geo = geometry(state.n);
  let index = -1;
  if (selected !== null && !state.givens[selected] && state.values[selected] !== state.solution[selected]) index = selected;
  if (index === -1) {
    const wrong = state.values.findIndex((v, i) => v && v !== state.solution[i]);
    if (wrong !== -1) index = wrong;
  }
  if (index === -1) {
    let bestCount = 99;
    state.values.forEach((v, i) => {
      if (v) return;
      const c = popcount(candidateMask(state.values, geo, i));
      if (c < bestCount) {
        bestCount = c;
        index = i;
      }
    });
  }
  if (index === -1) return null;
  const placed = setValue({ ...state, values: state.values.map((v, i) => (i === index ? 0 : v)) }, index, state.solution[index]);
  if (!placed) return null;
  return { next: { ...placed, mistakes: state.mistakes, hintsUsed: state.hintsUsed + 1 }, index };
}

export function isSolved(state: SudokuState): boolean {
  return state.values.every((v, i) => v === state.solution[i]);
}

export function digitCount(state: SudokuState, d: number): number {
  return state.values.reduce((n, v) => n + (v === d ? 1 : 0), 0);
}

const BASE: Record<SudokuMode, Record<SudokuDifficulty, number>> = {
  '6x6': { easy: 300, medium: 450, hard: 600 },
  '9x9': { easy: 1000, medium: 1600, hard: 2400 },
};
const PAR: Record<SudokuMode, Record<SudokuDifficulty, number>> = {
  '6x6': { easy: 150, medium: 240, hard: 360 },
  '9x9': { easy: 600, medium: 900, hard: 1500 },
};
const LABEL: Record<SudokuDifficulty, string> = { easy: 'Easy', medium: 'Medium', hard: 'Hard' };

function liveScore(s: SudokuState): number {
  return Math.max(0, BASE[s.mode][s.difficulty] - s.hintsUsed * 50);
}

export const sudokuEngine: GameEngine<SudokuState, SudokuOptions> = {
  id: 'sudoku',
  saveVersion: 1,
  defaultOptions: { mode: '6x6', difficulty: 'easy' },
  optionDefs: [
    {
      key: 'mode',
      label: 'Mode',
      choices: [
        { value: '6x6', label: 'Chill 6×6' },
        { value: '9x9', label: 'Classic 9×9' },
      ],
    },
    {
      key: 'difficulty',
      label: 'Difficulty',
      choices: [
        { value: 'easy', label: 'Easy' },
        { value: 'medium', label: 'Medium' },
        { value: 'hard', label: 'Hard' },
      ],
    },
  ],
  variantOf: (o) => o.mode,
  create(rng, { mode, difficulty }) {
    const { puzzle, solution } = generatePuzzle(rng, mode, difficulty);
    const n = mode === '9x9' ? 9 : 6;
    return {
      mode,
      difficulty,
      n,
      givens: puzzle.map((v) => v !== 0),
      values: puzzle,
      solution,
      notes: Array(n * n).fill(0),
      mistakes: 0,
      hintsUsed: 0,
    };
  },
  status: (s) => (isSolved(s) ? 'won' : 'playing'),
  score: liveScore,
  finalize(s, { seconds, cleared }) {
    const base = BASE[s.mode][s.difficulty];
    return {
      flags: s.mode === '9x9' && s.mistakes === 0 ? ['clean'] : [],
      score: liveScore(s) + (cleared ? timeBonus(seconds, PAR[s.mode][s.difficulty], Math.round(base * 0.6)) : 0),
      metrics: cleared
        ? [{ key: `best-time-${s.mode}-${s.difficulty}`, label: `Best ${s.mode === '9x9' ? '9×9' : '6×6'} ${LABEL[s.difficulty]}`, value: seconds, better: 'lower', format: 'time' }]
        : [],
    };
  },
};
