/**
 * Ten Crush — number-match. Pair equal digits or digits summing to 10 when
 * they touch horizontally, vertically or diagonally with only crossed-out
 * cells between them — or wrap from a row's end to the next row's start.
 * Fully crossed-out rows collapse. "+ Rows" re-appends every live digit.
 *
 * v1.11: you always pick both numbers yourself. `linkOf` says how a pair joins
 * (so the view can draw it) or what is in the way, and reaching across gaps
 * and picking without a miss score extra.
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
  /** Pairs in a row without a blocked try (missing on older saves). */
  streak?: number;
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

export type LinkKind = 'row' | 'column' | 'diagonal' | 'wrap';

export interface Link {
  kind: LinkKind;
  /** Cells strictly between the two, in order from the upper-left one. */
  path: number[];
  /** Live numbers standing in the way (empty = the pair connects). */
  blockers: number[];
}

/** How two cells line up: the way that connects if there is one, else the straight line that's blocked. Null when they share no line. */
export function linkOf(cells: TenCell[], i: number, j: number): Link | null {
  const a = Math.min(i, j);
  const b = Math.max(i, j);
  const [ra, ca, rb, cb] = [Math.floor(a / WIDTH), a % WIDTH, Math.floor(b / WIDTH), b % WIDTH];
  const lines: { kind: LinkKind; step: number }[] = [];
  if (ra === rb) lines.push({ kind: 'row', step: 1 });
  if (ca === cb) lines.push({ kind: 'column', step: WIDTH });
  if (rb > ra && rb - ra === cb - ca) lines.push({ kind: 'diagonal', step: WIDTH + 1 });
  if (rb > ra && rb - ra === ca - cb) lines.push({ kind: 'diagonal', step: WIDTH - 1 });
  if (rb > ra) lines.push({ kind: 'wrap', step: 1 });
  let blocked: Link | null = null;
  for (const { kind, step } of lines) {
    const path: number[] = [];
    for (let k = a + step; k < b; k += step) path.push(k);
    const blockers = path.filter((k) => !cells[k].gone);
    if (!blockers.length) return { kind, path, blockers };
    // A wrap only explains a miss when it runs from one row into the very next.
    if (!blocked && (kind !== 'wrap' || rb - ra === 1)) blocked = { kind, path, blockers };
  }
  return blocked;
}

/** Every pair on the page right now. */
export function countPairs(cells: TenCell[]): number {
  let n = 0;
  for (let i = 0; i < cells.length; i++) if (!cells[i].gone) n += partnersOf(cells, i).filter((k) => k > i).length;
  return n;
}

/** Points for a pair: 10, +5 per gap it reaches across, +2 per pair in the current clean streak (up to 10). */
export const pairPoints = (gaps: number, streak: number) => 10 + Math.min(gaps, 8) * 5 + Math.min(streak, 10) * 2;

/** A blocked try ends the clean streak (nothing else changes). */
export const missed = (state: TenState): TenState => ({ ...state, streak: 0 });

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
  const streak = state.streak ?? 0;
  let score = state.score + pairPoints(linkOf(state.cells, i, j)?.path.length ?? 0, streak);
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
  return { ...state, cells, score, pairs: state.pairs + 1, rowsCleared, streak: streak + 1 };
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
