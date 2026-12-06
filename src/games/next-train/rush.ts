/**
 * Next Train · Rush Hour — clear the rail yard.
 *
 * Trains sit on the yard's tracks facing east or west. Tap one whose way out is
 * clear (nothing in front of its nose) and it pulls into a free platform berth.
 * Riders wait in one line; whoever is at the front boards the first berthed
 * train of their own color, and a full train departs. Four berths full with
 * nobody able to board = stuck (Undo).
 *
 * Solvable by construction: the yard is built in reverse of a dispatch order
 * (each train placed only where its way out is clear of the trains already
 * placed, so it can always leave before them), and the rider line is dealt
 * along that order while at most `open` trains are waiting at the platform
 * (≤ 4 berths). Following the order always works; nothing can deadlock.
 */
import type { Rng } from '@/utils/seededRandom';

export const BERTHS = 4;
/** Riders per car. */
export const SEATS_PER_CAR = 2;

export interface YardTrain {
  id: number;
  line: number;
  row: number;
  col: number;
  len: number;
  dir: 'e' | 'w';
}

export interface Berth {
  trainId: number;
  line: number;
  len: number;
  riders: number;
}

export type RushDifficulty = 'easy' | 'medium' | 'hard';

export interface RushState {
  mode: 'rush';
  difficulty: RushDifficulty;
  rows: number;
  cols: number;
  /** How many line colors are in play. */
  lines: number;
  yard: YardTrain[];
  berths: (Berth | null)[];
  /** Waiting riders' lines, front of the line first. */
  queue: number[];
  totalTrains: number;
  departed: number;
}

export const capacity = (len: number) => len * SEATS_PER_CAR;

const PLAN: Record<RushDifficulty, { rows: number; cols: number; trains: number; lines: number; open: number }> = {
  easy: { rows: 4, cols: 6, trains: 8, lines: 3, open: 2 },
  medium: { rows: 5, cols: 7, trains: 12, lines: 4, open: 3 },
  hard: { rows: 6, cols: 7, trains: 16, lines: 4, open: 4 },
};

/** Is the way out in front of this train's nose clear? */
export function canLeave(yard: YardTrain[], t: YardTrain): boolean {
  return !yard.some((o) => o.id !== t.id && o.row === t.row && (t.dir === 'e' ? o.col > t.col : o.col < t.col));
}

function overlaps(yard: YardTrain[], row: number, col: number, len: number): boolean {
  return yard.some((o) => o.row === row && col < o.col + o.len && o.col < col + len);
}

export function createRush(rng: Rng, difficulty: RushDifficulty): RushState {
  const plan = PLAN[difficulty];
  for (let attempt = 0; attempt < 200; attempt++) {
    const yard: YardTrain[] = [];
    // Place in reverse dispatch order: the last train out goes in first.
    let ok = true;
    for (let k = plan.trains - 1; k >= 0 && ok; k--) {
      const len = rng.bool(0.3) ? 3 : 2;
      const spots: { row: number; col: number; dir: 'e' | 'w' }[] = [];
      for (let row = 0; row < plan.rows; row++) {
        for (let col = 0; col + len <= plan.cols; col++) {
          if (overlaps(yard, row, col, len)) continue;
          for (const dir of ['e', 'w'] as const) {
            const probe: YardTrain = { id: -1, line: 0, row, col, len, dir };
            if (canLeave(yard, probe)) spots.push({ row, col, dir });
          }
        }
      }
      if (!spots.length) ok = false;
      else {
        const s = rng.pick(spots);
        yard.push({ id: k, line: rng.int(0, plan.lines - 1), len, ...s });
      }
    }
    if (!ok) continue;
    // Every line color should show up.
    if (new Set(yard.map((t) => t.line)).size < plan.lines) continue;
    const order = [...yard].sort((a, b) => a.id - b.id);
    // Deal the rider line along the dispatch order.
    const queue: number[] = [];
    const open: { line: number; left: number }[] = [];
    let next = 0;
    while (next < order.length || open.length) {
      while (open.length < plan.open && next < order.length) {
        const t = order[next++];
        open.push({ line: t.line, left: capacity(t.len) });
      }
      // Lean on the oldest waiting train so trains leave in a steady rhythm.
      const g = rng.bool(0.55) ? open[0] : rng.pick(open);
      queue.push(g.line);
      g.left--;
      if (g.left === 0) open.splice(open.indexOf(g), 1);
    }
    return {
      mode: 'rush',
      difficulty,
      rows: plan.rows,
      cols: plan.cols,
      lines: plan.lines,
      yard: yard.sort((a, b) => a.row - b.row || a.col - b.col),
      berths: new Array(BERTHS).fill(null),
      queue,
      totalTrains: plan.trains,
      departed: 0,
    };
  }
  throw new Error('rush: could not build a yard');
}

/** Riders board from the front of the line; full trains depart. Returns departures. */
function board(berths: (Berth | null)[], queue: number[]): { berths: (Berth | null)[]; queue: number[]; departed: number; boarded: number } {
  const b = berths.map((x) => (x ? { ...x } : null));
  let q = 0;
  let departed = 0;
  while (q < queue.length) {
    const line = queue[q];
    const train = b.find((x) => x && x.line === line && x.riders < capacity(x.len));
    if (!train) break;
    train.riders++;
    q++;
    if (train.riders >= capacity(train.len)) {
      b[b.indexOf(train)] = null;
      departed++;
    }
  }
  return { berths: b, queue: q ? queue.slice(q) : queue, departed, boarded: q };
}

export interface DispatchResult {
  next: RushState;
  /** Riders who boarded right away. */
  boarded: number;
  departed: number;
  berth: number;
}

export function dispatch(state: RushState, id: number): DispatchResult | 'blocked' | 'full' | null {
  const t = state.yard.find((x) => x.id === id);
  if (!t) return null;
  if (!canLeave(state.yard, t)) return 'blocked';
  const berth = state.berths.findIndex((b) => b === null);
  if (berth < 0) return 'full';
  const berths = state.berths.slice();
  berths[berth] = { trainId: t.id, line: t.line, len: t.len, riders: 0 };
  const r = board(berths, state.queue);
  return {
    next: { ...state, yard: state.yard.filter((x) => x.id !== id), berths: r.berths, queue: r.queue, departed: state.departed + r.departed },
    boarded: r.boarded,
    departed: r.departed,
    berth,
  };
}

export const rushWon = (s: RushState) => s.yard.length === 0 && s.queue.length === 0 && s.berths.every((b) => b === null);

export function rushStuck(s: RushState): boolean {
  if (rushWon(s) || s.berths.some((b) => b === null)) return false;
  const front = s.queue[0];
  return front === undefined || !s.berths.some((b) => b && b.line === front);
}

/**
 * Hint: the first move of a full solution from here (depth-first search with a
 * sensible move order, memoised on the yard). Falls back to a greedy pick.
 */
export function rushHint(s: RushState, budget = 30000): number | null {
  const free = s.yard.filter((t) => canLeave(s.yard, t));
  if (!free.length || s.berths.every((b) => b !== null)) return null;
  const seen = new Set<string>();
  let nodes = 0;
  const keyOf = (x: RushState) => `${x.yard.map((t) => t.id).join(',')}|${x.queue.length}|${x.berths.map((b) => (b ? `${b.trainId}:${b.riders}` : '-')).join(',')}`;
  const order = (x: RushState) => {
    const soon = new Map<number, number>();
    x.queue.forEach((line, i) => {
      if (!soon.has(line)) soon.set(line, i);
    });
    return x.yard
      .filter((t) => canLeave(x.yard, t))
      .sort((a, b) => (soon.get(a.line) ?? 999) - (soon.get(b.line) ?? 999));
  };
  const dfs = (x: RushState): boolean => {
    if (rushWon(x)) return true;
    if (++nodes > budget) return false;
    const k = keyOf(x);
    if (seen.has(k)) return false;
    seen.add(k);
    for (const t of order(x)) {
      const r = dispatch(x, t.id);
      if (r && typeof r === 'object' && !rushStuck(r.next) && dfs(r.next)) return true;
    }
    return false;
  };
  for (const t of order(s)) {
    const r = dispatch(s, t.id);
    if (r && typeof r === 'object' && !rushStuck(r.next) && dfs(r.next)) return t.id;
    if (nodes > budget) break;
  }
  return order(s)[0]?.id ?? null;
}
