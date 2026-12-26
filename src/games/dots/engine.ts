/**
 * Berry Chords (CH 20) — connect the dots, modelled on Two Dots without its
 * story map. Drag through two or more touching dots of one color to clear them;
 * new ones drop in from the top. Closing a loop clears every dot of that color,
 * and anything fenced in by the loop bursts, taking its neighbors along.
 *
 * Fill all four goals before the moves run out.
 *
 * The dots that drop in are a seeded sequence (`seed` + how many have been
 * drawn), so Undo, saves and shared seeds stay exact.
 */
import type { GameEngine } from '@/games/types';
import { mulberry32 } from '@/utils/seededRandom';

export const SIZE = 6;
export const KINDS = 4;
export const MOVES = 30;
/** Dot kinds, in goal order. */
export const KIND_NAMES = ['strawberry', 'lightning bolt', 'emerald', 'water drop'] as const;

export interface Dot {
  id: number;
  kind: number;
}

export interface DotsState {
  /** Row by row from the top left. */
  cells: Dot[];
  seed: number;
  /** Dots drawn from the sequence so far. */
  drawn: number;
  nextId: number;
  movesLeft: number;
  /** How many of each kind to clear. */
  goal: number;
  /** Cleared so far, per kind (keeps counting past the goal). */
  got: number[];
  loops: number;
  longest: number;
  score: number;
}

export type DotsOptions = { goal: '15' | '25' | '35' };

const POINTS = 10;
const LOOP_POINTS = 60;
/** Every move still in hand when the goals are filled. */
export const SPARE_MOVE = 40;
const WIN_BONUS: Record<number, number> = { 15: 300, 25: 700, 35: 1200 };

const kindAt = (seed: number, index: number, kinds: number) => Math.floor(mulberry32((seed ^ Math.imul(index + 1, 0x9e3779b1)) >>> 0)() * kinds);

export function touching(a: number, b: number): boolean {
  const dr = Math.abs(Math.floor(a / SIZE) - Math.floor(b / SIZE));
  const dc = Math.abs((a % SIZE) - (b % SIZE));
  return dr + dc === 1;
}

const neighbors = (i: number): number[] => {
  const r = Math.floor(i / SIZE);
  const c = i % SIZE;
  const out: number[] = [];
  if (r > 0) out.push(i - SIZE);
  if (r < SIZE - 1) out.push(i + SIZE);
  if (c > 0) out.push(i - 1);
  if (c < SIZE - 1) out.push(i + 1);
  return out;
};

export function hasMove(cells: Dot[]): boolean {
  return cells.some((d, i) => neighbors(i).some((j) => cells[j].kind === d.kind));
}

/** The path ends on a dot it already went through. */
export function isLoop(path: number[]): boolean {
  return path.length >= 5 && path.indexOf(path[path.length - 1]) < path.length - 1;
}

/**
 * Lengthen (or shorten) a line being drawn to reach cell `i`. Stepping back onto
 * the previous dot takes the last one off. Returns the same array when nothing changes.
 */
export function extendPath(cells: Dot[], path: number[], i: number): number[] {
  const last = path[path.length - 1];
  if (i === last) return path;
  if (path.length > 1 && i === path[path.length - 2]) return path.slice(0, -1);
  if (isLoop(path) || !touching(last, i) || cells[i].kind !== cells[last].kind) return path;
  return [...path, i];
}

/** Cells fenced in by a closed loop. */
export function enclosed(path: number[]): number[] {
  if (!isLoop(path)) return [];
  const wall = new Set(path.slice(path.indexOf(path[path.length - 1])));
  const outside = new Set<number>();
  const stack: number[] = [];
  for (let i = 0; i < SIZE * SIZE; i++) {
    const r = Math.floor(i / SIZE);
    const c = i % SIZE;
    if ((r === 0 || c === 0 || r === SIZE - 1 || c === SIZE - 1) && !wall.has(i)) {
      outside.add(i);
      stack.push(i);
    }
  }
  while (stack.length) {
    for (const j of neighbors(stack.pop()!)) {
      if (wall.has(j) || outside.has(j)) continue;
      outside.add(j);
      stack.push(j);
    }
  }
  return Array.from({ length: SIZE * SIZE }, (_, i) => i).filter((i) => !wall.has(i) && !outside.has(i));
}

/** Everything a line clears. */
export function clearedBy(cells: Dot[], path: number[]): number[] {
  const out = new Set(path);
  if (isLoop(path)) {
    const kind = cells[path[0]].kind;
    cells.forEach((d, i) => d.kind === kind && out.add(i));
    for (const i of enclosed(path)) {
      const r = Math.floor(i / SIZE);
      const c = i % SIZE;
      for (let y = Math.max(0, r - 1); y <= Math.min(SIZE - 1, r + 1); y++) for (let x = Math.max(0, c - 1); x <= Math.min(SIZE - 1, c + 1); x++) out.add(y * SIZE + x);
    }
  }
  return [...out].sort((a, b) => a - b);
}

function validPath(cells: Dot[], path: number[]): boolean {
  if (path.length < 2) return false;
  const loop = isLoop(path);
  const body = loop ? path.slice(0, -1) : path;
  if (new Set(body).size !== body.length) return false;
  return path.every((i, n) => i >= 0 && i < SIZE * SIZE && cells[i].kind === cells[path[0]].kind && (n === 0 || touching(path[n - 1], i)));
}

/** Swap kinds around until something can be connected (only when nothing can). */
function unstick(cells: Dot[], seed: number, salt: number): Dot[] {
  let out = cells;
  for (let n = 0; n < 50 && !hasMove(out); n++) {
    const next = mulberry32((seed ^ Math.imul(salt + n + 1, 0x85ebca6b)) >>> 0);
    const kinds = out.map((d) => d.kind);
    for (let i = kinds.length - 1; i > 0; i--) {
      const j = Math.floor(next() * (i + 1));
      [kinds[i], kinds[j]] = [kinds[j], kinds[i]];
    }
    out = out.map((d, i) => ({ ...d, kind: kinds[i] }));
  }
  if (!hasMove(out)) out = out.map((d, i) => (i === 1 ? { ...d, kind: out[0].kind } : d));
  return out;
}

export interface ConnectResult {
  next: DotsState;
  /** Cells that were cleared. */
  cleared: number[];
  loop: boolean;
}

export function connect(s: DotsState, path: number[]): ConnectResult | null {
  if (s.movesLeft <= 0 || !validPath(s.cells, path)) return null;
  const loop = isLoop(path);
  const kind = s.cells[path[0]].kind;
  const cleared = clearedBy(s.cells, path);
  const gone = new Set(cleared);
  const got = [...s.got];
  cleared.forEach((i) => (got[s.cells[i].kind] += 1));

  let { drawn, nextId } = s;
  // After a loop, the color it cleared stays away for the refill (as in the original).
  const draw = (): number => {
    const k = kindAt(s.seed, drawn++, loop ? KINDS - 1 : KINDS);
    return loop && k >= kind ? k + 1 : k;
  };
  let cells = new Array<Dot>(SIZE * SIZE);
  for (let c = 0; c < SIZE; c++) {
    const stay: Dot[] = [];
    for (let r = SIZE - 1; r >= 0; r--) if (!gone.has(r * SIZE + c)) stay.push(s.cells[r * SIZE + c]);
    while (stay.length < SIZE) stay.push({ id: nextId++, kind: draw() });
    stay.forEach((d, k) => (cells[(SIZE - 1 - k) * SIZE + c] = d));
  }
  cells = unstick(cells, s.seed, drawn);
  return {
    next: {
      ...s,
      cells,
      drawn,
      nextId,
      got,
      movesLeft: s.movesLeft - 1,
      loops: s.loops + (loop ? 1 : 0),
      longest: Math.max(s.longest, cleared.length),
      score: s.score + cleared.length * POINTS + (loop ? LOOP_POINTS : 0),
    },
    cleared,
    loop,
  };
}

export const goalsMet = (s: DotsState) => s.got.every((n) => n >= s.goal);

/** A strong line to draw: a loop if there is one, otherwise the longest line in a color still needed. */
export function bestPath(s: DotsState): number[] {
  const need = (i: number) => Math.max(0, s.goal - s.got[s.cells[i].kind]);
  let best: number[] = [];
  let bestValue = -1;
  const consider = (path: number[]) => {
    const value = clearedBy(s.cells, path).reduce((sum, i) => sum + (need(i) > 0 ? 3 : 1), 0) * 10 - path.length;
    if (value > bestValue) {
      bestValue = value;
      best = path;
    }
  };
  for (let start = 0; start < s.cells.length; start++) {
    let budget = 260;
    const walk = (path: number[]) => {
      if (budget-- <= 0) return;
      let grew = false;
      for (const j of neighbors(path[path.length - 1])) {
        const next = extendPath(s.cells, path, j);
        if (next.length <= path.length) continue;
        grew = true;
        if (isLoop(next)) consider(next);
        else walk(next);
      }
      if (!grew && path.length > 1) consider(path);
    };
    walk([start]);
  }
  return best;
}

export const dotsEngine: GameEngine<DotsState, DotsOptions> = {
  id: 'dots',
  saveVersion: 1,
  defaultOptions: { goal: '15' },
  optionDefs: [
    {
      key: 'goal',
      label: `Clear in ${MOVES} moves`,
      choices: [
        { value: '15', label: '15 of each' },
        { value: '25', label: '25 of each' },
        { value: '35', label: '35 of each' },
      ],
    },
  ],
  create(rng, options) {
    const seed = rng.int(0, 0x3fffffff);
    const cells = Array.from({ length: SIZE * SIZE }, (_, i) => ({ id: i, kind: kindAt(seed, i, KINDS) }));
    return {
      cells: unstick(cells, seed, cells.length),
      seed,
      drawn: cells.length,
      nextId: cells.length,
      movesLeft: MOVES,
      goal: Number(options.goal),
      got: new Array<number>(KINDS).fill(0),
      loops: 0,
      longest: 0,
      score: 0,
    };
  },
  status: (s) => (goalsMet(s) ? 'won' : s.movesLeft <= 0 ? 'lost' : 'playing'),
  score: (s) => s.score,
  finalize(s, { cleared }) {
    return {
      score: s.score + (cleared ? WIN_BONUS[s.goal] + s.movesLeft * SPARE_MOVE : 0),
      metrics: [
        ...(cleared ? [{ key: `moves-left-${s.goal}`, label: `Moves to Spare (${s.goal} each)`, value: s.movesLeft, better: 'higher' as const, format: 'int' as const }] : []),
        { key: 'biggest-connection', label: 'Biggest Connection', value: s.longest, better: 'higher', format: 'int' },
        { key: 'most-loops', label: 'Most Loops', value: s.loops, better: 'higher', format: 'int' },
      ],
      headline: { label: 'Moves to spare', value: s.movesLeft, format: 'int' },
    };
  },
};
