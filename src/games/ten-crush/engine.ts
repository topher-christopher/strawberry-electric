/**
 * Ten Crush — number-match. Pair equal digits or digits summing to 10 when
 * they touch horizontally, vertically or diagonally with only crossed-out
 * cells between them — or wrap from a row's end to the next row's start.
 * Fully crossed-out rows collapse. "+ Rows" re-appends every live digit.
 */
import type { GameEngine } from '@/games/types';
import { timeBonus } from '@/games/types';

export const WIDTH = 9;
export const MAX_ADDS = 5;

export interface TenCell {
  d: number;
  gone: boolean;
}

export interface TenState {
  cells: TenCell[];
  addsLeft: number;
  score: number;
  pairs: number;
  rowsCleared: number;
}

export const digitsMatch = (a: number, b: number) => a === b || a + b === 10;

function between(cells: TenCell[], a: number, b: number, step: number): boolean {
  for (let i = a + step; i !== b; i += step) if (!cells[i].gone) return false;
  return true;
}

/** Are cells i and j a legal pair right now? */
export function canPair(cells: TenCell[], i: number, j: number): boolean {
  if (i === j || i < 0 || j < 0 || i >= cells.length || j >= cells.length) return false;
  const a = Math.min(i, j);
  const b = Math.max(i, j);
  if (cells[a].gone || cells[b].gone || !digitsMatch(cells[a].d, cells[b].d)) return false;
  // Reading order (covers left/right neighbors and row wrap).
  if (between(cells, a, b, 1)) return true;
  const ra = Math.floor(a / WIDTH);
  const ca = a % WIDTH;
  const rb = Math.floor(b / WIDTH);
  const cb = b % WIDTH;
  if (ca === cb && between(cells, a, b, WIDTH)) return true;
  if (rb - ra === cb - ca && between(cells, a, b, WIDTH + 1)) return true;
  if (rb - ra === ca - cb && between(cells, a, b, WIDTH - 1)) return true;
  return false;
}

/** All partners for cell i (searches outward only along legal lines, so it's cheap). */
export function partnersOf(cells: TenCell[], i: number): number[] {
  if (!cells[i] || cells[i].gone) return [];
  const out = new Set<number>();
  const probe = (step: number, sameLine: (k: number) => boolean) => {
    for (const dir of [1, -1]) {
      let k = i + step * dir;
      while (k >= 0 && k < cells.length && sameLine(k)) {
        if (!cells[k].gone) {
          if (canPair(cells, i, k)) out.add(k);
          break;
        }
        k += step * dir;
      }
    }
  };
  const col = i % WIDTH;
  const row = Math.floor(i / WIDTH);
  probe(1, () => true);
  probe(WIDTH, () => true);
  probe(WIDTH + 1, (k) => Math.floor(k / WIDTH) - row === (k % WIDTH) - col);
  probe(WIDTH - 1, (k) => Math.floor(k / WIDTH) - row === col - (k % WIDTH));
  return [...out];
}

export function findAnyPair(cells: TenCell[]): [number, number] | null {
  for (let i = 0; i < cells.length; i++) {
    if (cells[i].gone) continue;
    const p = partnersOf(cells, i);
    if (p.length) return [i, p[0]];
  }
  return null;
}

export function pairCells(state: TenState, i: number, j: number): TenState | null {
  if (!canPair(state.cells, i, j)) return null;
  let cells = state.cells.slice();
  cells[i] = { ...cells[i], gone: true };
  cells[j] = { ...cells[j], gone: true };
  let score = state.score + 10 + (Math.abs(i - j) > WIDTH ? 5 : 0);
  let rowsCleared = state.rowsCleared;
  // Collapse rows that are fully crossed out (bottom-up so indices stay valid).
  const rows = Math.ceil(cells.length / WIDTH);
  for (let r = rows - 1; r >= 0; r--) {
    const slice = cells.slice(r * WIDTH, r * WIDTH + WIDTH);
    if (slice.length && slice.every((c) => c.gone)) {
      cells = [...cells.slice(0, r * WIDTH), ...cells.slice(r * WIDTH + WIDTH)];
      score += 50;
      rowsCleared += 1;
    }
  }
  if (cells.every((c) => c.gone)) {
    cells = [];
    score += 500;
  }
  return { ...state, cells, score, pairs: state.pairs + 1, rowsCleared };
}

export function addRows(state: TenState): TenState | null {
  if (state.addsLeft <= 0) return null;
  const live = state.cells.filter((c) => !c.gone).map((c) => ({ d: c.d, gone: false }));
  if (!live.length) return null;
  return { ...state, cells: [...state.cells, ...live], addsLeft: state.addsLeft - 1 };
}

export function liveCount(state: TenState): number {
  return state.cells.reduce((n, c) => n + (c.gone ? 0 : 1), 0);
}

export const tenEngine: GameEngine<TenState, Record<string, never>> = {
  id: 'ten-crush',
  saveVersion: 1,
  defaultOptions: {},
  create(rng) {
    let cells: TenCell[] = [];
    for (let attempt = 0; attempt < 40; attempt++) {
      cells = Array.from({ length: WIDTH * 4 }, () => ({ d: rng.int(1, 9), gone: false }));
      let pairs = 0;
      for (let i = 0; i < cells.length && pairs < 4; i++) if (partnersOf(cells, i).some((k) => k > i)) pairs++;
      if (pairs >= 4) break;
    }
    return { cells, addsLeft: MAX_ADDS, score: 0, pairs: 0, rowsCleared: 0 };
  },
  status(s) {
    if (s.cells.length === 0) return 'won';
    if (s.addsLeft === 0 && !findAnyPair(s.cells)) return 'lost';
    return 'playing';
  },
  score: (s) => s.score,
  finalize(s, { seconds, cleared }) {
    const adds = MAX_ADDS - s.addsLeft;
    return {
      score: s.score + (cleared ? timeBonus(seconds, 600, 400) + s.addsLeft * 100 : 0),
      metrics: cleared
        ? [
            { key: 'best-time', label: 'Fastest Win', value: seconds, better: 'lower', format: 'time' },
            { key: 'fewest-adds', label: 'Fewest + Rows', value: adds, better: 'lower', format: 'int' },
          ]
        : [{ key: 'most-pairs', label: 'Most Pairs', value: s.pairs, better: 'higher', format: 'int' }],
      headline: { label: 'Time', value: seconds, format: 'time' },
    };
  },
};
