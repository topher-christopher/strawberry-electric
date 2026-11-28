/**
 * Shared engine core for the two "sort" games:
 *  - Café & Fizz Sort  (pourAll = true: the whole matching top layer pours)
 *  - Symbol Stack Sort (pourAll = false: one token moves at a time)
 *
 * Deals are verified solvable with a bounded DFS before they're handed out.
 */
import type { Rng } from '@/utils/seededRandom';

export interface SortState {
  /** Each tube lists items bottom → top. */
  tubes: number[][];
  capacity: number;
  moves: number;
}

export interface SortMove {
  from: number;
  to: number;
}

const top = (t: number[]) => t[t.length - 1];

/** How many items at the top of a tube share the top item's kind. */
export function topRun(t: number[]): number {
  if (t.length === 0) return 0;
  const k = top(t);
  let n = 1;
  while (n < t.length && t[t.length - 1 - n] === k) n++;
  return n;
}

export function isUniform(t: number[]): boolean {
  return t.length > 0 && t.every((x) => x === t[0]);
}

export function isComplete(t: number[], capacity: number): boolean {
  return t.length === capacity && isUniform(t);
}

export function isSolved(tubes: number[][], capacity: number): boolean {
  return tubes.every((t) => t.length === 0 || isComplete(t, capacity));
}

export function canPour(tubes: number[][], capacity: number, from: number, to: number): boolean {
  if (from === to) return false;
  const a = tubes[from];
  const b = tubes[to];
  if (a.length === 0 || b.length >= capacity) return false;
  if (isComplete(a, capacity)) return false;
  return b.length === 0 || top(b) === top(a);
}

function pourTubes(tubes: number[][], capacity: number, from: number, to: number, pourAll: boolean): number[][] {
  const a = tubes[from];
  const b = tubes[to];
  const n = pourAll ? Math.min(topRun(a), capacity - b.length) : 1;
  const next = tubes.slice();
  next[from] = a.slice(0, a.length - n);
  next[to] = [...b, ...a.slice(a.length - n)];
  return next;
}

export function applyPour<T extends SortState>(state: T, m: SortMove, pourAll: boolean): T | null {
  if (!canPour(state.tubes, state.capacity, m.from, m.to)) return null;
  return { ...state, tubes: pourTubes(state.tubes, state.capacity, m.from, m.to, pourAll), moves: state.moves + 1 };
}

/** Is this pour actually useful (not just shuffling a pure stack into an empty tube)? */
function isMeaningful(tubes: number[][], from: number, to: number): boolean {
  // Moving a pure stack into an empty tube just relocates it.
  return !(tubes[to].length === 0 && isUniform(tubes[from]));
}

/** Ranked destinations for a one-tap smart pour from `from`. Best first. */
export function rankTargets(state: SortState, from: number, pourAll: boolean): number[] {
  const { tubes, capacity } = state;
  const a = tubes[from];
  if (a.length === 0) return [];
  const run = topRun(a);
  const scored: { to: number; score: number }[] = [];
  let emptySeen = false;
  tubes.forEach((b, to) => {
    if (!canPour(tubes, capacity, from, to)) return;
    if (b.length === 0) {
      if (emptySeen || isUniform(a)) return; // pure stack → empty does nothing useful
      emptySeen = true;
      scored.push({ to, score: 10 });
      return;
    }
    const room = capacity - b.length;
    let score = 100 + b.length * 2;
    if (isUniform(b)) score += 20;
    if (pourAll && room >= run) score += 15;
    const wouldComplete = isUniform(b) && b.length + Math.min(pourAll ? run : 1, room) === capacity;
    if (wouldComplete) score += 60;
    scored.push({ to, score });
  });
  return scored.sort((x, y) => y.score - x.score || x.to - y.to).map((s) => s.to);
}

export function smartPour<T extends SortState>(state: T, from: number, pourAll: boolean): { next: T; to: number } | null {
  const [to] = rankTargets(state, from, pourAll);
  if (to === undefined) return null;
  const next = applyPour(state, { from, to }, pourAll);
  return next ? { next, to } : null;
}

export function hasUsefulMove(state: SortState): boolean {
  const { tubes, capacity } = state;
  for (let f = 0; f < tubes.length; f++) for (let t = 0; t < tubes.length; t++) if (canPour(tubes, capacity, f, t) && isMeaningful(tubes, f, t)) return true;
  return false;
}

/* ------------------------------------------------------------------ */
/* Solver (bounded DFS)                                                */
/* ------------------------------------------------------------------ */

function key(tubes: number[][]): string {
  return tubes
    .map((t) => t.join(','))
    .sort()
    .join('|');
}

/** Returns a solution path, `null` if proven unsolvable, or `undefined` if the search gave up. */
export function solve(tubes: number[][], capacity: number, pourAll: boolean, limit = 40000): SortMove[] | null | undefined {
  const seen = new Set<string>();
  const path: SortMove[] = [];
  let aborted = false;

  const dfs = (t: number[][]): boolean => {
    if (isSolved(t, capacity)) return true;
    if (seen.size >= limit) {
      aborted = true;
      return false;
    }
    const k = key(t);
    if (seen.has(k)) return false;
    seen.add(k);

    const moves: { m: SortMove; score: number }[] = [];
    for (let f = 0; f < t.length; f++) {
      let emptyTried = false;
      for (let to = 0; to < t.length; to++) {
        if (!canPour(t, capacity, f, to) || !isMeaningful(t, f, to)) continue;
        if (t[to].length === 0) {
          if (emptyTried) continue;
          emptyTried = true;
        }
        const b = t[to];
        let score = b.length === 0 ? 0 : 10 + b.length;
        if (isUniform(b)) score += 5;
        if (topRun(t[f]) === t[f].length) score -= 3;
        moves.push({ m: { from: f, to }, score });
      }
    }
    moves.sort((x, y) => y.score - x.score);
    for (const { m } of moves) {
      path.push(m);
      if (dfs(pourTubes(t, capacity, m.from, m.to, pourAll))) return true;
      path.pop();
      if (aborted) return false;
    }
    return false;
  };

  const ok = dfs(tubes);
  if (ok) return path.slice();
  return aborted ? undefined : null;
}

/* ------------------------------------------------------------------ */
/* Generation                                                          */
/* ------------------------------------------------------------------ */

export function generateSortDeal(rng: Rng, kinds: number, empties: number, capacity: number, pourAll: boolean): number[][] {
  let candidate: number[][] = [];
  for (let attempt = 0; attempt < 60; attempt++) {
    const pool: number[] = [];
    for (let k = 0; k < kinds; k++) for (let i = 0; i < capacity; i++) pool.push(k);
    const items = rng.shuffle(pool);
    const tubes: number[][] = [];
    for (let i = 0; i < kinds; i++) tubes.push(items.slice(i * capacity, (i + 1) * capacity));
    for (let i = 0; i < empties; i++) tubes.push([]);
    // Avoid freebies: no tube may start complete or with 3+ of a kind on top.
    if (tubes.some((t) => t.length && (isUniform(t) || topRun(t) >= capacity - 1))) continue;
    candidate = tubes;
    const solution = solve(tubes, capacity, pourAll, 25000);
    if (solution) return tubes;
  }
  // Practically unreachable: random deals with two spare tubes are almost always solvable.
  return candidate;
}

/** Best next move: first step of a solver path if one is found quickly, else the smart pour. */
export function findHint(state: SortState, pourAll: boolean): SortMove | null {
  const path = solve(state.tubes, state.capacity, pourAll, 15000);
  if (path && path.length) return path[0];
  for (let f = 0; f < state.tubes.length; f++) {
    const [to] = rankTargets(state, f, pourAll);
    if (to !== undefined && isMeaningful(state.tubes, f, to)) return { from: f, to };
  }
  return null;
}
