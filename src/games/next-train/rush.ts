/**
 * Next Train (v1.11) — a rail yard traffic jam.
 *
 * Trains are parked nose to tail in every direction. Tap one and it drives
 * straight out the way it points, if nothing is in front of it, and pulls into
 * a free berth. Riders wait in one line; whoever is at the front boards the
 * first berthed train of their own color, and a full train departs. The jam and
 * the line pull against each other: the train you need next is usually boxed
 * in, and every train you move to reach it takes up one of five berths.
 *
 * Always solvable: the yard is built backwards from a dispatch order (each
 * train is placed where its way out is clear of the ones that leave after it),
 * and the riders are dealt along that order while at most `open` trains wait at
 * the platform. Several yards are built per deal and the one kept is one that
 * simply following the front of the line does NOT clear.
 */
import type { Rng } from '@/utils/seededRandom';

export const BERTHS = 5;
/** Riders per car. */
export const SEATS_PER_CAR = 2;

export type Dir = 'n' | 'e' | 's' | 'w';

export interface YardTrain {
  id: number;
  line: number;
  /** Top-left cell. */
  row: number;
  col: number;
  /** Cells long (across for e / w, down for n / s). */
  len: number;
  dir: Dir;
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
  /** Cells nothing can drive through (trees and sheds), as row * cols + col. */
  walls: number[];
  berths: (Berth | null)[];
  /** Waiting riders' lines, front of the line first. */
  queue: number[];
  totalTrains: number;
  departed: number;
  /** One order that clears the yard (for hints). */
  order: number[];
}

export const capacity = (len: number) => len * SEATS_PER_CAR;

const PLAN: Record<RushDifficulty, { rows: number; cols: number; trains: number; lines: number; open: number; walls: number; tries: number }> = {
  easy: { rows: 6, cols: 6, trains: 10, lines: 4, open: 3, walls: 1, tries: 4 },
  medium: { rows: 7, cols: 7, trains: 15, lines: 5, open: 3, walls: 2, tries: 14 },
  hard: { rows: 8, cols: 8, trains: 20, lines: 6, open: 4, walls: 3, tries: 20 },
};

export const STEP: Record<Dir, [number, number]> = { n: [-1, 0], e: [0, 1], s: [1, 0], w: [0, -1] };
const isAcross = (d: Dir) => d === 'e' || d === 'w';

/** Cells a train stands on. */
export function cellsOf(t: Pick<YardTrain, 'row' | 'col' | 'len' | 'dir'>, cols: number): number[] {
  return Array.from({ length: t.len }, (_, i) => (isAcross(t.dir) ? t.row * cols + t.col + i : (t.row + i) * cols + t.col));
}

/** Cells between a train's nose and the edge of the yard, nearest first. */
export function pathOf(t: Pick<YardTrain, 'row' | 'col' | 'len' | 'dir'>, rows: number, cols: number): number[] {
  const [dr, dc] = STEP[t.dir];
  let r = t.dir === 's' ? t.row + t.len : t.dir === 'n' ? t.row - 1 : t.row;
  let c = t.dir === 'e' ? t.col + t.len : t.dir === 'w' ? t.col - 1 : t.col;
  const out: number[] = [];
  for (; r >= 0 && c >= 0 && r < rows && c < cols; r += dr, c += dc) out.push(r * cols + c);
  return out;
}

type Yard = Pick<RushState, 'yard' | 'rows' | 'cols'>;

/** The train in this one's way (the nearest), or null when it can drive out. */
export function blockerOf(s: Yard, t: YardTrain): YardTrain | null {
  const at = new Map<number, YardTrain>();
  for (const o of s.yard) if (o.id !== t.id) for (const cell of cellsOf(o, s.cols)) at.set(cell, o);
  for (const cell of pathOf(t, s.rows, s.cols)) {
    const o = at.get(cell);
    if (o) return o;
  }
  return null;
}

export const canLeave = (s: Yard, t: YardTrain) => blockerOf(s, t) === null;

/** How many cells it could roll forward before touching something. */
export function roomAhead(s: Yard, t: YardTrain): number {
  const taken = new Set(s.yard.filter((o) => o.id !== t.id).flatMap((o) => cellsOf(o, s.cols)));
  const path = pathOf(t, s.rows, s.cols);
  const i = path.findIndex((cell) => taken.has(cell));
  return i < 0 ? path.length : i;
}

/* ------------------------------------------------------------------ */
/* Dealing                                                             */
/* ------------------------------------------------------------------ */

const DIRS: Dir[] = ['n', 'e', 's', 'w'];

/** One packed yard, built from the last train out to the first. Null when it didn't fit. */
function buildYard(rng: Rng, plan: (typeof PLAN)[RushDifficulty]): { yard: YardTrain[]; walls: number[] } | null {
  const { rows, cols } = plan;
  const inner = Array.from({ length: rows * cols }, (_, i) => i).filter((i) => {
    const r = Math.floor(i / cols);
    const c = i % cols;
    return r > 0 && c > 0 && r < rows - 1 && c < cols - 1;
  });
  const walls = rng.shuffle(inner).slice(0, plan.walls);
  const blocked = new Set(walls);
  const yard: YardTrain[] = [];
  const paths = new Map<number, number[]>();
  for (let k = plan.trains - 1; k >= 0; k--) {
    const len = rng.bool(0.32) ? 3 : 2;
    let best: YardTrain | null = null;
    let bestScore = -1;
    for (const dir of DIRS) {
      const h = isAcross(dir) ? 1 : len;
      const w = isAcross(dir) ? len : 1;
      for (let row = 0; row + h <= rows; row++) {
        for (let col = 0; col + w <= cols; col++) {
          const t: YardTrain = { id: k, line: 0, row, col, len, dir };
          const cells = cellsOf(t, cols);
          if (cells.some((x) => blocked.has(x))) continue;
          const path = pathOf(t, rows, cols);
          // Its way out has to be clear of everything that leaves after it.
          if (path.some((x) => blocked.has(x))) continue;
          // Leaves earlier, so the more trains it boxes in the better the jam.
          const boxes = yard.filter((o) => paths.get(o.id)!.some((x) => cells.includes(x))).length;
          const score = boxes * 1.1 + Math.min(path.length, 4) * 0.12 + rng.next() * 1.6;
          if (score > bestScore) {
            best = t;
            bestScore = score;
          }
        }
      }
    }
    if (!best) return null;
    yard.push(best);
    paths.set(best.id, pathOf(best, rows, cols));
    cellsOf(best, cols).forEach((x) => blocked.add(x));
  }
  return { yard, walls };
}

function build(rng: Rng, difficulty: RushDifficulty): RushState | null {
  const plan = PLAN[difficulty];
  const made = buildYard(rng, plan);
  if (!made) return null;
  // Colors in even shares, so every line matters.
  const colors = rng.shuffle(Array.from({ length: plan.trains }, (_, i) => i % plan.lines));
  const yard = made.yard.map((t, i) => ({ ...t, line: colors[i] }));
  const order = [...yard].sort((a, b) => a.id - b.id);
  const queue: number[] = [];
  const open: { line: number; left: number }[] = [];
  let next = 0;
  while (next < order.length || open.length) {
    while (open.length < plan.open && next < order.length) {
      const t = order[next++];
      open.push({ line: t.line, left: capacity(t.len) });
    }
    // Riders come in small groups of friends; mostly for the train that's waited longest.
    const g = rng.bool(0.5) ? open[0] : rng.pick(open);
    // Same-color trains fill first come, first served: always serve the earliest one.
    const first = open.find((x) => x.line === g.line)!;
    for (let n = Math.min(first.left, rng.int(1, 3)); n > 0; n--) {
      queue.push(first.line);
      first.left--;
    }
    if (first.left === 0) open.splice(open.indexOf(first), 1);
  }
  return {
    mode: 'rush',
    difficulty,
    rows: plan.rows,
    cols: plan.cols,
    lines: plan.lines,
    yard: yard.sort((a, b) => a.row - b.row || a.col - b.col),
    walls: made.walls,
    berths: new Array(BERTHS).fill(null),
    queue,
    totalTrains: plan.trains,
    departed: 0,
    order: order.map((t) => t.id),
  };
}

/** Lines in the order the line of riders needs them. */
function soonest(s: RushState): Map<number, number> {
  const soon = new Map<number, number>();
  // Seats already waiting at the platform take riders first.
  const seats = new Map<number, number>();
  s.berths.forEach((b) => b && seats.set(b.line, (seats.get(b.line) ?? 0) + capacity(b.len) - b.riders));
  s.queue.forEach((line, i) => {
    const free = seats.get(line) ?? 0;
    if (free > 0) seats.set(line, free - 1);
    else if (!soon.has(line)) soon.set(line, i);
  });
  return soon;
}

/** The habit the yards are built to beat: always send the free train the front of the line wants. */
export function obviousMove(s: RushState): number | null {
  const soon = soonest(s);
  const free = s.yard.filter((t) => canLeave(s, t));
  if (!free.length || s.berths.every((b) => b !== null)) return null;
  return free.reduce((a, b) => ((soon.get(b.line) ?? 999) < (soon.get(a.line) ?? 999) ? b : a)).id;
}

export function obviousWins(start: RushState): boolean {
  let s = start;
  for (;;) {
    if (rushWon(s)) return true;
    const id = obviousMove(s);
    if (id === null) return false;
    const r = dispatch(s, id);
    if (!r || typeof r !== 'object') return false;
    s = r.next;
  }
}

export function createRush(rng: Rng, difficulty: RushDifficulty): RushState {
  let fallback: RushState | null = null;
  let kept = 0;
  for (let attempt = 0; attempt < 400; attempt++) {
    const s = build(rng, difficulty);
    if (!s) continue;
    fallback ??= s;
    // Easy yards may be cleared by feel; the others take a plan.
    if (difficulty === 'easy' || !obviousWins(s)) return s;
    if (++kept >= PLAN[difficulty].tries) break;
  }
  if (!fallback) throw new Error('rush: could not build a yard');
  return fallback;
}

/* ------------------------------------------------------------------ */
/* Playing                                                             */
/* ------------------------------------------------------------------ */

/** Riders board from the front of the line; full trains depart. Returns departures. */
function board(berths: (Berth | null)[], queue: number[]): { berths: (Berth | null)[]; queue: number[]; departed: number; boarded: number } {
  const b = berths.map((x) => (x ? { ...x } : null));
  let q = 0;
  let departed = 0;
  while (q < queue.length) {
    const line = queue[q];
    // The fullest train of that color first, so trains leave as soon as they can.
    const train = b.filter((x): x is Berth => x !== null && x.line === line).sort((x, y) => capacity(x.len) - x.riders - (capacity(y.len) - y.riders))[0];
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
  if (!canLeave(state, t)) return 'blocked';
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
 * Hint: the first move of a full solution from here, or 'undo' when there
 * isn't one any more. Tries the built-in order first, then searches.
 */
export function rushHint(s: RushState, budget = 6000): number | 'undo' | null {
  if (rushWon(s)) return null;
  const rest = s.order.filter((id) => s.yard.some((t) => t.id === id));
  let probe = s;
  const planned = rest.every((id) => {
    const r = dispatch(probe, id);
    if (!r || typeof r !== 'object') return false;
    probe = r.next;
    return true;
  });
  if (planned && rushWon(probe)) return rest[0] ?? null;

  const seen = new Set<string>();
  let nodes = 0;
  const keyOf = (x: RushState) => `${x.yard.map((t) => t.id).join(',')}|${x.queue.length}`;
  const moves = (x: RushState) => {
    const soon = soonest(x);
    return x.yard.filter((t) => canLeave(x, t)).sort((a, b) => (soon.get(a.line) ?? 999) - (soon.get(b.line) ?? 999));
  };
  const solve = (x: RushState): boolean => {
    if (rushWon(x)) return true;
    if (++nodes > budget) return false;
    const k = keyOf(x);
    if (seen.has(k)) return false;
    seen.add(k);
    return moves(x).some((t) => {
      const r = dispatch(x, t.id);
      return Boolean(r && typeof r === 'object' && !rushStuck(r.next) && solve(r.next));
    });
  };
  for (const t of moves(s)) {
    const r = dispatch(s, t.id);
    if (r && typeof r === 'object' && !rushStuck(r.next) && solve(r.next)) return t.id;
  }
  // Searched everything and nothing works: the honest hint is to step back.
  return nodes <= budget ? 'undo' : obviousMove(s) ?? 'undo';
}
