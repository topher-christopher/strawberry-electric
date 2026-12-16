/**
 * Pop Them! — SameGame-style cluster collapse. Tap a group of 2+ touching
 * matching stamps; tiles fall down, then empty columns close in toward the
 * center. Score per pop = (size − 1)² × 5.
 *
 * Four modes:
 *  - Classic: one 4-stamp sheet. Clear it for +1,000.
 *  - Refill:  4 stamps; every pop is topped back up from the top out of a fixed
 *             reserve. Clear the sheet *and* the reserve to finish (+2,000).
 *  - Zen:     3 stamps (big pops!) with the same refill and a bigger reserve.
 *  - Hard:    4 stamps and a huge reserve, so a game runs for ages. Never in the Daily.
 * The reserve is a seeded sequence (`seed` + how many are left), not a stored list,
 * so Undo, saves and shared seeds stay exact and small.
 */
import type { GameEngine } from '@/games/types';
import { mulberry32 } from '@/utils/seededRandom';

export interface PopTile {
  id: number;
  kind: number;
}

export interface PopState {
  width: number;
  height: number;
  /** Columns left → right; each lists tiles bottom → top. */
  cols: PopTile[][];
  score: number;
  biggest: number;
  kinds: number;
  mode: PopMode;
  /** Stamps still waiting to drop in from the top (refill modes). */
  reserve: number;
  /** Seeds the reserve's stamp sequence. */
  seed: number;
  /** Next unused tile id; tiles with an id at or above a pop's `nextId` are the new arrivals. */
  nextId: number;
  /** Which of the three secret sketches "Surprise" shows. */
  reveal: number;
}

export type PopMode = 'classic' | 'refill' | 'zen' | 'hard';
export type PopBackground = 'plain' | 'random' | 'tv' | 'couch' | 'berry';
export type PopOptions = { mode: PopMode; background: PopBackground };

const HARD_RESERVE = 720;

/** Stamp kinds per mode, and how many extra stamps wait above the sheet. */
export const MODE_KINDS: Record<PopMode, number> = { classic: 4, refill: 4, zen: 3, hard: 4 };
export const MODE_RESERVE: Record<PopMode, number> = { classic: 0, refill: 160, zen: 240, hard: HARD_RESERVE };
const CLEAR_BONUS: Record<PopMode, number> = { classic: 1000, refill: 2000, zen: 2000, hard: 5000 };

/** The stamp that arrives `index`th out of the reserve. */
export function reserveKind(seed: number, index: number, kinds: number): number {
  return Math.floor(mulberry32((seed ^ Math.imul(index + 1, 0x9e3779b1)) >>> 0)() * kinds);
}

export const POP_SIZE = { width: 8, height: 10 };

export function tileAt(s: PopState, c: number, r: number): PopTile | undefined {
  return s.cols[c]?.[r];
}

export function groupAt(s: PopState, c: number, r: number): [number, number][] {
  const start = tileAt(s, c, r);
  if (!start) return [];
  const seen = new Set<string>([`${c},${r}`]);
  const stack: [number, number][] = [[c, r]];
  const out: [number, number][] = [];
  while (stack.length) {
    const [x, y] = stack.pop()!;
    out.push([x, y]);
    for (const [nx, ny] of [
      [x + 1, y],
      [x - 1, y],
      [x, y + 1],
      [x, y - 1],
    ]) {
      const k = `${nx},${ny}`;
      if (seen.has(k)) continue;
      const t = tileAt(s, nx, ny);
      if (t && t.kind === start.kind) {
        seen.add(k);
        stack.push([nx, ny]);
      }
    }
  }
  return out;
}

export const popPoints = (n: number) => (n < 2 ? 0 : (n - 1) * (n - 1) * 5);

export function popGroup(s: PopState, c: number, r: number): { next: PopState; popped: PopTile[] } | null {
  const group = groupAt(s, c, r);
  if (group.length < 2) return null;
  const remove = new Set(group.map(([x, y]) => s.cols[x][y].id));
  const popped = group.map(([x, y]) => s.cols[x][y]);
  const fallen = s.cols.map((col) => col.filter((t) => !remove.has(t.id)));
  // Refill: top every column back up from the reserve, left to right.
  let used = 0;
  let id = s.nextId;
  const total = MODE_RESERVE[s.mode];
  const filled = s.reserve > 0
    ? fallen.map((col) => {
        const take = Math.min(s.height - col.length, s.reserve - used);
        if (take <= 0) return col;
        const add: PopTile[] = [];
        for (let k = 0; k < take; k++) add.push({ id: id++, kind: reserveKind(s.seed, total - s.reserve + used++, s.kinds) });
        return [...col, ...add];
      })
    : fallen;
  const nonEmpty = filled.filter((col) => col.length > 0);
  const start = Math.floor((s.width - nonEmpty.length) / 2);
  let cols: PopTile[][] = Array.from({ length: s.width }, (_, i) => (i >= start && i < start + nonEmpty.length ? nonEmpty[i - start] : []));
  const next: PopState = {
    ...s,
    cols,
    reserve: s.reserve - used,
    nextId: id,
    score: s.score + popPoints(group.length),
    biggest: Math.max(s.biggest, group.length),
  };
  // A refilled sheet is never a dead end: if nothing matches, one new stamp copies the one under it.
  if (used > 0 && !hasMove(next)) {
    cols = cols.map((col) => {
      const top = col.length - 1;
      if (top < 1 || col[top].id < s.nextId || col[top - 1].kind === col[top].kind) return col;
      return [...col.slice(0, top), { ...col[top], kind: col[top - 1].kind }];
    });
    // Only the first column that can be mended needs it.
    const fixed = cols.findIndex((col, i) => col !== next.cols[i]);
    if (fixed >= 0) next.cols = next.cols.map((col, i) => (i === fixed ? cols[i] : col));
  }
  return { next, popped };
}

/** Stamps on the sheet right now. */
export function remainingTiles(s: PopState): number {
  return s.cols.reduce((n, col) => n + col.length, 0);
}

/** Everything left to clear: the sheet plus the reserve still to drop in. */
export function tilesToGo(s: PopState): number {
  return remainingTiles(s) + s.reserve;
}

export function largestGroup(s: PopState): [number, number][] {
  let best: [number, number][] = [];
  const seen = new Set<number>();
  s.cols.forEach((col, c) =>
    col.forEach((t, r) => {
      if (seen.has(t.id)) return;
      const g = groupAt(s, c, r);
      g.forEach(([x, y]) => seen.add(s.cols[x][y].id));
      if (g.length > best.length) best = g;
    }),
  );
  return best.length >= 2 ? best : [];
}

export function hasMove(s: PopState): boolean {
  for (let c = 0; c < s.width; c++) {
    const col = s.cols[c];
    for (let r = 0; r < col.length; r++) {
      const k = col[r].kind;
      if (col[r + 1]?.kind === k || s.cols[c + 1]?.[r]?.kind === k) return true;
    }
  }
  return false;
}

export const popEngine: GameEngine<PopState, PopOptions> = {
  id: 'pop-them',
  saveVersion: 3,
  defaultOptions: { mode: 'classic', background: 'plain' },
  optionDefs: [
    {
      key: 'mode',
      label: 'Mode',
      choices: [
        { value: 'classic', label: 'Classic' },
        { value: 'refill', label: 'Refill' },
        { value: 'zen', label: 'Zen' },
        { value: 'hard', label: 'Hard' },
      ],
    },
    {
      key: 'background',
      label: 'Background',
      cosmetic: true,
      choices: [
        { value: 'plain', label: 'Plain' },
        { value: 'random', label: 'Surprise' },
        { value: 'tv', label: 'TV' },
        { value: 'couch', label: 'Couch' },
        { value: 'berry', label: 'Berry' },
      ],
    },
  ],
  create(rng, options) {
    const mode = options.mode;
    const kinds = MODE_KINDS[mode];
    let id = 0;
    const cols = Array.from({ length: POP_SIZE.width }, () => Array.from({ length: POP_SIZE.height }, () => ({ id: id++, kind: rng.int(0, kinds - 1) })));
    const seed = rng.int(0, 0x3fffffff);
    const reveal = rng.int(0, 2);
    const state: PopState = { width: POP_SIZE.width, height: POP_SIZE.height, cols, score: 0, biggest: 0, kinds, mode, reserve: MODE_RESERVE[mode], seed, nextId: id, reveal };
    // Never open on a dead sheet.
    if (!hasMove(state)) state.cols[0][1] = { ...state.cols[0][1], kind: state.cols[0][0].kind };
    return state;
  },
  status(s) {
    if (tilesToGo(s) === 0) return 'won';
    return hasMove(s) ? 'playing' : 'lost';
  },
  score: (s) => s.score,
  finalize(s, { cleared }) {
    const left = tilesToGo(s);
    const bonus = cleared ? CLEAR_BONUS[s.mode] : left <= 5 ? 250 : left <= 10 ? 100 : 0;
    return {
      score: s.score + bonus,
      metrics: [
        { key: 'biggest-pop', label: 'Biggest Pop', value: s.biggest, better: 'higher', format: 'int' },
        { key: 'fewest-left', label: 'Fewest Left', value: left, better: 'lower', format: 'int' },
      ],
      headline: { label: 'Biggest pop', value: s.biggest, format: 'int' },
    };
  },
};
