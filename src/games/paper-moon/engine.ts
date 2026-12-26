/**
 * Paper Moon (CH 21) — a folded-paper puzzle after KAMI 2. The sheet is a grid of
 * paper triangles. Pick a color from the strips below, tap a patch, and the
 * whole patch folds over into that color, joining anything it touches. Turn the
 * whole sheet one color in as few folds as you can.
 *
 * Designs come from `library.ts`, drawn and solved offline by
 * `scripts/gen-paper-moon.ts`: `par` is the proven fewest folds.
 *
 * Grid: `COLS` columns of triangles that point left or right. Row `r` is half a
 * triangle tall, so a cell's upper and lower neighbors are `r ± 1`, and its third
 * neighbor is across the upright edge: left when `c + r` is even, right when odd.
 */
import { timeBonus, type GameEngine } from '@/games/types';
import { LIBRARY } from './library';

export const COLS = 10;
export const ROWS = 25;
export const CELLS = COLS * ROWS;

export interface PaperState {
  /** Row by row: which of the sheet's colors each triangle is. */
  cells: number[];
  /** Colors on the sheet at the start (they all stay on offer). */
  colors: number;
  /** Which paper set it is drawn in (`PALETTES` in the view). */
  palette: number;
  par: number;
  folds: number;
  difficulty: PaperOptions['difficulty'];
}

export type PaperOptions = { difficulty: 'easy' | 'medium' | 'hard' };

export const PALETTE_COUNT = 8;
/** Papers in each set. */
export const PALETTE_SIZE = 5;

/** The upright edge is on the left. */
export const edgeLeft = (c: number, r: number) => (c + r) % 2 === 0;

export function neighborsOf(i: number): number[] {
  const r = Math.floor(i / COLS);
  const c = i % COLS;
  const out: number[] = [];
  if (r > 0) out.push(i - COLS);
  if (r < ROWS - 1) out.push(i + COLS);
  if (edgeLeft(c, r)) {
    if (c > 0) out.push(i - 1);
  } else if (c < COLS - 1) out.push(i + 1);
  return out;
}

/** The patch a cell belongs to, in the order a fold spreads through it. */
export function patchAt(cells: number[], start: number): { cell: number; from: number; dist: number }[] {
  const seen = new Set([start]);
  const out = [{ cell: start, from: -1, dist: 0 }];
  for (let k = 0; k < out.length; k++) {
    for (const j of neighborsOf(out[k].cell)) {
      if (seen.has(j) || cells[j] !== cells[start]) continue;
      seen.add(j);
      out.push({ cell: j, from: out[k].cell, dist: out[k].dist + 1 });
    }
  }
  return out;
}

export function fold(s: PaperState, cell: number, color: number): PaperState | null {
  if (s.cells[cell] === color || color < 0 || color >= s.colors) return null;
  const cells = s.cells.slice();
  for (const p of patchAt(s.cells, cell)) cells[p.cell] = color;
  return { ...s, cells, folds: s.folds + 1 };
}

export const oneColor = (cells: number[]) => cells.every((c) => c === cells[0]);

/* ------------------------------------------------------------------ */
/* Solver: patches as a graph, bit masks for who touches whom          */
/* ------------------------------------------------------------------ */

interface Patch {
  /** Original patches merged into this one. */
  mask: number;
  /** Original patches next to it. */
  near: number;
  color: number;
}

export interface Graph {
  patches: Patch[];
  /** One cell of each original patch. */
  cellOf: number[];
}

/** Masks are 32-bit, so a sheet has at most 31 patches. */
export const MAX_PATCHES = 31;

export function graphOf(cells: number[]): Graph | null {
  const owner = new Array<number>(cells.length).fill(-1);
  const cellOf: number[] = [];
  for (let i = 0; i < cells.length; i++) {
    if (owner[i] >= 0) continue;
    if (cellOf.length >= MAX_PATCHES) return null;
    const list = patchAt(cells, i);
    list.forEach((p) => (owner[p.cell] = cellOf.length));
    // Somewhere in the middle of the patch, so a hint points at its body.
    cellOf.push(list[Math.floor(list.length / 2)].cell);
  }
  const patches = cellOf.map((cell, n) => ({ mask: 1 << n, near: 0, color: cells[cell] }));
  for (let i = 0; i < cells.length; i++) for (const j of neighborsOf(i)) if (owner[j] !== owner[i]) patches[owner[i]].near |= 1 << owner[j];
  return { patches, cellOf };
}

/** Recolor patch `n`, merging every neighbor that already has the color. */
function recolor(patches: Patch[], n: number, color: number): Patch[] {
  let { mask, near } = patches[n];
  const out: Patch[] = [];
  for (let i = 0; i < patches.length; i++) {
    if (i === n) continue;
    const p = patches[i];
    if (p.color === color && p.mask & patches[n].near) {
      mask |= p.mask;
      near |= p.near;
    } else out.push(p);
  }
  out.push({ mask, near: near & ~mask, color });
  return out;
}

/** Folds needed to reach the farthest patch from each one. */
function reaches(patches: Patch[]): number[] {
  const all = patches.reduce((m, p) => m | p.mask, 0);
  return patches.map((p) => {
    let seen = p.mask;
    let edge = p.near;
    let steps = 0;
    while (seen !== all) {
      steps++;
      let grown = seen;
      let next = 0;
      for (const q of patches) {
        if (q.mask & edge && !(q.mask & seen)) {
          grown |= q.mask;
          next |= q.near;
        }
      }
      if (grown === seen) return 99;
      seen = grown;
      edge = next & ~seen;
    }
    return steps;
  });
}

const countColors = (patches: Patch[]) => {
  let m = 0;
  for (const p of patches) m |= 1 << p.color;
  let n = 0;
  for (; m; m &= m - 1) n++;
  return n;
};

export interface Solution {
  moves: { cell: number; color: number }[];
  /** False when the search ran out of budget and this is only a good guess. */
  proven: boolean;
}

/**
 * Fewest folds, by deepening search. Each fold removes at most one color and
 * brings the farthest patch at most one step closer, which bounds the search.
 */
export function solveFolds(cells: number[], budget = 60_000, maxDepth = 10): Solution | null {
  const graph = graphOf(cells);
  if (!graph) return null;
  let left = budget;
  const path: { cell: number; color: number }[] = [];
  const search = (patches: Patch[], depth: number, seen: Map<string, number>): boolean => {
    if (patches.length === 1) return true;
    if (depth <= 0 || --left <= 0) return false;
    if (countColors(patches) - 1 > depth) return false;
    const reach = reaches(patches);
    if (Math.min(...reach) > depth) return false;
    const key = patches
      .map((p) => `${p.mask}.${p.color}`)
      .sort()
      .join('|');
    if ((seen.get(key) ?? -1) >= depth) return false;
    seen.set(key, depth);
    const order = patches.map((_, i) => i).sort((a, b) => reach[a] - reach[b]);
    for (const i of order) {
      let colors = 0;
      for (const q of patches) if (q.mask & patches[i].near) colors |= 1 << q.color;
      for (let c = 0; colors >> c; c++) {
        if (!((colors >> c) & 1)) continue;
        path.push({ cell: graph.cellOf[31 - Math.clz32(patches[i].mask)], color: c });
        if (search(recolor(patches, i, c), depth - 1, seen)) return true;
        path.pop();
        if (left <= 0) return false;
      }
    }
    return false;
  };
  for (let depth = Math.max(0, countColors(graph.patches) - 1); depth <= maxDepth; depth++) {
    path.length = 0;
    if (search(graph.patches, depth, new Map())) return { moves: path.slice(), proven: true };
    if (left <= 0) break;
  }
  // Out of budget: work outward from the most central patch, biggest gain first.
  let patches = graph.patches;
  const moves: Solution['moves'] = [];
  while (patches.length > 1 && moves.length < 40) {
    const reach = reaches(patches);
    const hub = reach.indexOf(Math.min(...reach));
    const gain = new Map<number, number>();
    for (const q of patches) if (q.mask & patches[hub].near) gain.set(q.color, (gain.get(q.color) ?? 0) + 1);
    const color = [...gain.entries()].sort((a, b) => b[1] - a[1])[0][0];
    moves.push({ cell: graph.cellOf[31 - Math.clz32(patches[hub].mask)], color });
    patches = recolor(patches, hub, color);
  }
  return { moves, proven: false };
}

export function foldHint(s: PaperState): { cell: number; color: number } | null {
  return solveFolds(s.cells)?.moves[0] ?? null;
}

/* ------------------------------------------------------------------ */
/* Engine                                                              */
/* ------------------------------------------------------------------ */

const BASE = { easy: 500, medium: 800, hard: 1200 } as const;
const PAR_POINTS = 60;
const PERFECT = 500;
const OVER_PAR = 100;
const LABEL = { easy: 'Easy', medium: 'Medium', hard: 'Hard' } as const;

export const paperEngine: GameEngine<PaperState, PaperOptions> = {
  id: 'paper-moon',
  saveVersion: 1,
  defaultOptions: { difficulty: 'easy' },
  optionDefs: [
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
  create(rng, { difficulty }) {
    const sheet = rng.pick(LIBRARY[difficulty]);
    const par = Number(sheet[0]);
    const digits = [...sheet.slice(1)].map(Number);
    const colors = Math.max(...digits) + 1;
    // The same design in other papers looks like a new one.
    const paper = rng.shuffle(Array.from({ length: colors }, (_, i) => i));
    return { cells: digits.map((d) => paper[d]), colors, palette: rng.int(0, PALETTE_COUNT - 1), par, folds: 0, difficulty };
  },
  status: (s) => (oneColor(s.cells) ? 'won' : 'playing'),
  score: (s) => (oneColor(s.cells) ? BASE[s.difficulty] + s.par * PAR_POINTS : 0),
  finalize(s, { seconds, moves, cleared }) {
    if (!cleared) return { score: 0, metrics: [], headline: { label: 'Folds', value: moves, format: 'int' } };
    const over = Math.max(0, moves - s.par);
    const score = BASE[s.difficulty] + s.par * PAR_POINTS + (over === 0 ? PERFECT : Math.max(0, PERFECT - 100 - over * OVER_PAR)) + timeBonus(seconds, 30 + s.par * 20, 300);
    return {
      score,
      metrics: [{ key: `fewest-extra-${s.difficulty}`, label: `Fewest Extra Folds (${LABEL[s.difficulty]})`, value: over, better: 'lower', format: 'int' }],
      flags: over === 0 ? ['par'] : [],
      headline: { label: 'Folds', value: moves, format: 'int', detail: over === 0 ? 'perfect ✓' : `best ${s.par}` },
    };
  },
};
