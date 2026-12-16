/**
 * Tape Return — a sliding-block puzzle on a 6×6 return bin. Rental tapes (2 or 3
 * cells long) slide only along their own length; the glowing Strawberry
 * Electric tape sits in the exit row and has to reach the return slot on the
 * right edge.
 *
 * Boards come from a library built offline by `scripts/gen-tape-return.ts` (a
 * long hill-climbing search no phone should have to run). Every library board
 * is the hardest position of a space the solver has mapped completely, so it
 * is always solvable and its par (the fewest possible moves) is exact. At deal
 * time the seed picks a board, re-rolls the rental labels and picks one of the
 * equally hardest starting positions in its space, then re-proves the par.
 * One move = one tape sliding any distance.
 */
import type { GameEngine } from '@/games/types';
import { timeBonus } from '@/games/types';
import type { Rng } from '@/utils/seededRandom';
import { LIBRARY } from './library';
import { dealTitles } from '@/games/shared/movies';

export const SIZE = 6;
/** The row the Strawberry Electric tape leaves by (0 = top). */
export const EXIT_ROW = 2;

export interface Tape {
  id: number;
  /** Horizontal tapes slide left/right, vertical ones up/down. */
  dir: 'h' | 'v';
  len: number;
  row: number;
  col: number;
  /** Which shelf it's from (cosmetic: label colors). */
  label: number;
  /** The movie or show on its label (index into `MOVIES`; cosmetic). */
  title?: number;
  hero?: boolean;
}

export type TapeReturnOptions = { difficulty: 'easy' | 'medium' | 'hard' };

export interface TapeReturnState {
  tapes: Tape[];
  difficulty: TapeReturnOptions['difficulty'];
  /** Fewest possible moves from the deal. */
  par: number;
  /** The hero tape has slid out of the return slot. */
  out: boolean;
}

/** The hero is home when its right end touches the right edge. */
export const HERO_GOAL_COL = SIZE - 2;

/* ------------------------------------------------------------------ */
/* Board helpers                                                       */
/* ------------------------------------------------------------------ */

export function cellsOf(t: Pick<Tape, 'dir' | 'len' | 'row' | 'col'>): [number, number][] {
  return Array.from({ length: t.len }, (_, i) => (t.dir === 'h' ? [t.row, t.col + i] : [t.row + i, t.col]) as [number, number]);
}

function occupancy(tapes: Tape[], skip?: number): boolean[] {
  const grid = new Array<boolean>(SIZE * SIZE).fill(false);
  for (const t of tapes) {
    if (t.id === skip) continue;
    for (const [r, c] of cellsOf(t)) grid[r * SIZE + c] = true;
  }
  return grid;
}

/** How far a tape can slide: [furthest back (≤ 0), furthest forward (≥ 0)] in cells. */
export function slideRange(tapes: Tape[], id: number): [number, number] {
  const t = tapes.find((x) => x.id === id);
  if (!t) return [0, 0];
  const grid = occupancy(tapes, id);
  const free = (r: number, c: number) => r >= 0 && c >= 0 && r < SIZE && c < SIZE && !grid[r * SIZE + c];
  let back = 0;
  let fwd = 0;
  if (t.dir === 'h') {
    while (free(t.row, t.col + back - 1)) back--;
    while (free(t.row, t.col + t.len + fwd)) fwd++;
  } else {
    while (free(t.row + back - 1, t.col)) back--;
    while (free(t.row + t.len + fwd, t.col)) fwd++;
  }
  return [back, fwd];
}

/** Slide a tape by `delta` cells (clamped to what's free). Returns null when it can't move. */
export function slideTape(state: TapeReturnState, id: number, delta: number): TapeReturnState | null {
  if (state.out || delta === 0) return null;
  const [back, fwd] = slideRange(state.tapes, id);
  const d = Math.max(back, Math.min(fwd, delta));
  if (d === 0) return null;
  const tapes = state.tapes.map((t) => (t.id !== id ? t : t.dir === 'h' ? { ...t, col: t.col + d } : { ...t, row: t.row + d }));
  const hero = tapes.find((t) => t.hero)!;
  return { ...state, tapes, out: hero.col === HERO_GOAL_COL };
}

/* ------------------------------------------------------------------ */
/* Solver                                                              */
/* ------------------------------------------------------------------ */

/*
 * A position is just each tape's one moving coordinate (0–4), packed into a
 * single number in base 5 so the searches can use plain numeric keys. The
 * tapes' fixed lanes come from the `Tape[]` the search was started with.
 */
const BASE5 = Array.from({ length: 16 }, (_, i) => 5 ** i);

interface Lanes {
  n: number;
  dir: Uint8Array; // 1 = horizontal
  len: Uint8Array;
  lane: Uint8Array; // the fixed row (horizontal) or column (vertical)
  hero: number;
}

function lanesOf(tapes: Tape[]): Lanes {
  const n = tapes.length;
  const l: Lanes = { n, dir: new Uint8Array(n), len: new Uint8Array(n), lane: new Uint8Array(n), hero: tapes.findIndex((t) => t.hero) };
  tapes.forEach((t, i) => {
    l.dir[i] = t.dir === 'h' ? 1 : 0;
    l.len[i] = t.len;
    l.lane[i] = t.dir === 'h' ? t.row : t.col;
  });
  return l;
}

function encode(tapes: Tape[]): number {
  return tapes.reduce((code, t, i) => code + (t.dir === 'h' ? t.col : t.row) * BASE5[i], 0);
}

function decodeInto(code: number, n: number, pos: Uint8Array): void {
  for (let i = 0; i < n; i++) {
    pos[i] = code % 5;
    code = (code - pos[i]) / 5;
  }
}

function fromCode(tapes: Tape[], code: number): Tape[] {
  const pos = new Uint8Array(tapes.length);
  decodeInto(code, tapes.length, pos);
  return tapes.map((t, i) => (t.dir === 'h' ? { ...t, col: pos[i] } : { ...t, row: pos[i] }));
}

const POS = new Uint8Array(16);
const GRID = new Int8Array(SIZE * SIZE);

/**
 * Calls `visit(nextCode, tapeIndex, delta)` for every position one move away.
 * Allocation-free (shared scratch buffers), which keeps generation quick.
 */
function eachNeighbour(l: Lanes, code: number, visit: (next: number, idx: number, delta: number) => void): void {
  decodeInto(code, l.n, POS);
  GRID.fill(-1);
  for (let i = 0; i < l.n; i++) {
    for (let k = 0; k < l.len[i]; k++) GRID[l.dir[i] ? l.lane[i] * SIZE + POS[i] + k : (POS[i] + k) * SIZE + l.lane[i]] = i;
  }
  for (let i = 0; i < l.n; i++) {
    const h = l.dir[i];
    const lane = l.lane[i];
    const p = POS[i];
    const step = BASE5[i];
    for (let k = p - 1; k >= 0 && GRID[h ? lane * SIZE + k : k * SIZE + lane] === -1; k--) visit(code + (k - p) * step, i, k - p);
    for (let k = p + l.len[i]; k < SIZE && GRID[h ? lane * SIZE + k : k * SIZE + lane] === -1; k++) {
      const d = k - l.len[i] + 1 - p;
      visit(code + d * step, i, d);
    }
  }
}

const heroOut = (l: Lanes, code: number) => Math.floor(code / BASE5[l.hero]) % 5 === HERO_GOAL_COL;

/** Fewest moves to free the hero from here, and the first move of one such solution. */
export function solve(tapes: Tape[], limit = 80000): { moves: number; first: { id: number; delta: number } | null } | null {
  const l = lanesOf(tapes);
  const start = encode(tapes);
  if (heroOut(l, start)) return { moves: 0, first: null };
  // For each position: the first move of the shortest path that reached it.
  const firstOf = new Map<number, number>([[start, -1]]);
  const moves: { id: number; delta: number }[] = [];
  let frontier = [start];
  for (let depth = 1; frontier.length && firstOf.size < limit; depth++) {
    const next: number[] = [];
    let found: number | null = null;
    for (const code of frontier) {
      const inherited = firstOf.get(code)!;
      eachNeighbour(l, code, (n, idx, delta) => {
        if (found !== null || firstOf.has(n)) return;
        let first = inherited;
        if (first < 0) {
          first = moves.length;
          moves.push({ id: tapes[idx].id, delta });
        }
        if (heroOut(l, n)) found = first;
        firstOf.set(n, first);
        next.push(n);
      });
      if (found !== null) return { moves: depth, first: moves[found] };
    }
    frontier = next;
  }
  return null;
}

/**
 * Map the whole space reachable from `tapes` and measure every position's
 * distance (in moves) to the nearest solved one (-1: no way out). Null when
 * the space is bigger than `cap` or holds no solved position.
 */
export function mapSpace(tapes: Tape[], cap: number): { codes: number[]; dist: Int16Array } | null {
  const l = lanesOf(tapes);
  const start = encode(tapes);
  const index = new Map<number, number>([[start, 0]]);
  const codes: number[] = [start];
  const edgeStart: number[] = [];
  const edges: number[] = [];
  for (let i = 0; i < codes.length; i++) {
    if (codes.length > cap) return null;
    edgeStart.push(edges.length);
    eachNeighbour(l, codes[i], (n) => {
      let j = index.get(n);
      if (j === undefined) {
        j = codes.length;
        index.set(n, j);
        codes.push(n);
      }
      edges.push(j);
    });
  }
  edgeStart.push(edges.length);
  // Moves are reversible, so a BFS out from every solved position gives each
  // position's distance to the nearest solution.
  const dist = new Int16Array(codes.length).fill(-1);
  let frontier: number[] = [];
  codes.forEach((c, i) => {
    if (heroOut(l, c)) {
      dist[i] = 0;
      frontier.push(i);
    }
  });
  if (!frontier.length) return null;
  while (frontier.length) {
    const next: number[] = [];
    for (const i of frontier) {
      for (let e = edgeStart[i]; e < edgeStart[i + 1]; e++) {
        const j = edges[e];
        if (dist[j] < 0) {
          dist[j] = dist[i] + 1;
          next.push(j);
        }
      }
    }
    frontier = next;
  }
  return { codes, dist };
}

/** The furthest position from solved in `tapes`' space (used by the library generator). */
export function hardestInSpace(tapes: Tape[], cap: number): { tapes: Tape[]; dist: number; size: number } | null {
  const space = mapSpace(tapes, cap);
  if (!space) return null;
  let best = 0;
  for (let i = 1; i < space.codes.length; i++) if (space.dist[i] > space.dist[best]) best = i;
  return { tapes: fromCode(tapes, space.codes[best]), dist: space.dist[best], size: space.codes.length };
}

/* ------------------------------------------------------------------ */
/* Library boards                                                      */
/* ------------------------------------------------------------------ */

export const LABELS = 6;

/**
 * Boards are stored as 36 characters, row by row: `.` empty, `A` the
 * Strawberry Electric tape, `B`… the rentals.
 */
export function boardToString(tapes: Tape[]): string {
  const cells = new Array<string>(SIZE * SIZE).fill('.');
  let letter = 66; // 'B'
  for (const t of tapes) {
    const ch = t.hero ? 'A' : String.fromCharCode(letter++);
    for (const [r, c] of cellsOf(t)) cells[r * SIZE + c] = ch;
  }
  return cells.join('');
}

export function boardFromString(board: string): Tape[] {
  const groups = new Map<string, number[]>();
  [...board].forEach((ch, i) => {
    if (ch !== '.') groups.set(ch, [...(groups.get(ch) ?? []), i]);
  });
  const tapes: Tape[] = [];
  [...groups.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .forEach(([ch, cells]) => {
      const row = Math.floor(cells[0] / SIZE);
      const col = cells[0] % SIZE;
      const dir = Math.floor(cells[1] / SIZE) === row ? 'h' : 'v';
      tapes.push({ id: tapes.length, dir, len: cells.length, row, col, label: 0, ...(ch === 'A' ? { hero: true } : {}) });
    });
  return tapes;
}

/** Big enough for every library space (the generator never keeps a bigger one). */
export const SPACE_CAP = 6000;

/**
 * Deal a board: a library pick, fresh labels, and a seeded choice among the
 * positions in its space exactly as far from solved as the stored one.
 */
export function deal(rng: Rng, difficulty: TapeReturnOptions['difficulty']): { tapes: Tape[]; par: number } {
  const picked = boardFromString(rng.pick(LIBRARY[difficulty])).map((t) => ({ ...t, label: t.hero ? 0 : rng.int(0, LABELS - 1) }));
  const space = mapSpace(picked, SPACE_CAP);
  const titled = (tapes: Tape[]) => {
    const rentals = tapes.filter((t) => !t.hero);
    const titles = dealTitles(rentals.map((t) => t.label), (n) => rng.int(0, n - 1));
    return tapes.map((t) => (t.hero ? t : { ...t, title: titles[rentals.indexOf(t)] }));
  };
  if (!space) return { tapes: titled(picked), par: solve(picked)?.moves ?? 1 };
  const par = space.dist[0]; // index 0 is the stored position itself
  const twins = space.codes.filter((_, i) => space.dist[i] === par);
  return { tapes: titled(fromCode(picked, rng.pick(twins))), par };
}

/* ------------------------------------------------------------------ */
/* Engine                                                              */
/* ------------------------------------------------------------------ */

const BASE = { easy: 500, medium: 700, hard: 900 } as const;
const PAR_POINTS = 45;
const PERFECT = 500;
const OVER_PAR = 45;
const LABEL = { easy: 'Easy', medium: 'Medium', hard: 'Hard' } as const;

export const tapeReturnEngine: GameEngine<TapeReturnState, TapeReturnOptions> = {
  id: 'tape-return',
  // v2 (v1.8): tapes carry movie titles.
  saveVersion: 2,
  defaultOptions: { difficulty: 'medium' },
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
    const { tapes, par } = deal(rng, difficulty);
    return { tapes, difficulty, par, out: false };
  },
  status: (s) => (s.out ? 'won' : 'playing'),
  score: (s) => (s.out ? BASE[s.difficulty] + s.par * PAR_POINTS : 0),
  finalize(s, { seconds, moves, cleared }) {
    if (!cleared) return { score: 0, metrics: [], headline: { label: 'Moves', value: moves, format: 'int' } };
    const over = Math.max(0, moves - s.par);
    const efficiency = over === 0 ? PERFECT : Math.max(0, PERFECT - 100 - over * OVER_PAR);
    const score = BASE[s.difficulty] + s.par * PAR_POINTS + efficiency + timeBonus(seconds, 40 + s.par * 12, 300);
    return {
      score,
      metrics: [{ key: `fewest-moves-${s.difficulty}`, label: `Fewest Moves (${LABEL[s.difficulty]})`, value: moves, better: 'lower', format: 'int' }],
      flags: over === 0 ? ['par'] : [],
      headline: { label: 'Moves', value: moves, format: 'int', detail: over === 0 ? 'par ✓' : `par ${s.par}` },
    };
  },
};
