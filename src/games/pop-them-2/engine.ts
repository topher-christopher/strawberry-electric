/**
 * Pop Them! 2 (CH 15) — the holographic sticker-swap puzzle (v1.11). Pop
 * Them! stays the "just pop" game; this one is about planning:
 *
 *  - Swap two neighbors to line up 3+ of a pattern. A swap that lines nothing
 *    up slides back and costs nothing.
 *  - Every sheet has an order (collect these patterns, peel these foil
 *    squares) and only so many swaps to fill it.
 *  - Power-ups (Features: Boosters or Both) come from bigger lines: 4 in a row
 *    leaves a Zapper (↔ row / ↕ column), an L or T a 3×3 Sticker Bomb, 5 in a
 *    row a Strawberry Electric Bolt. Tap one to set it off where it is, or swap
 *    it: a Bolt takes the pattern it's swapped with, and two power-ups swapped
 *    together combine. Blasts set off other power-ups.
 *  - Chameleons (Features: Chameleon or Both): blank stickers are wild.
 *  - Board: Classic (one sheet) or a 3-Sheet Run (key `waves`), where unused
 *    swaps and any power-ups on the sheet carry on to the next one.
 *
 * Fair by construction: `planSwaps` plays the sheet with a simple planner (it
 * can't see what will drop in) and the player gets the swaps it needed plus
 * some spare, so every sheet can be finished. New stickers come from a seeded
 * sequence (`seed` + `drawn`), so Undo, saves and shared seeds stay exact.
 */
import type { GameEngine } from '@/games/types';
import { mulberry32 } from '@/utils/seededRandom';

export type Booster = 'zap-h' | 'zap-v' | 'bomb' | 'bolt';
export type P2Mode = 'classic' | 'waves';
export type P2Features = 'both' | 'boosters' | 'chameleon';
export type P2Options = { mode: P2Mode; features: P2Features };

export interface P2Tile {
  id: number;
  /** Pattern 0…kinds-1; −1 = a wild Chameleon. Boosters keep the pattern that made them. */
  kind: number;
  fx?: Booster;
}

/** One line of the order: a pattern to collect, or foil squares to peel. */
export interface P2Goal {
  kind: number | 'foil';
  need: number;
  got: number;
}

export interface P2State {
  width: number;
  height: number;
  /** Columns left → right; each lists tiles bottom → top. Always full between moves. */
  cols: P2Tile[][];
  /** Foil layers left under each square, `foil[c][r]`. */
  foil: number[][];
  goals: P2Goal[];
  /** Swaps left. */
  swaps: number;
  score: number;
  /** Most stickers cleared by one move (cascades and blasts count). */
  biggest: number;
  /** Boosters set off this run. */
  boosters: number;
  /** Longest cascade one move set off. */
  bestChain: number;
  kinds: number;
  /** Which of the 5 sticker designs each pattern wears. */
  palette: number[];
  mode: P2Mode;
  features: P2Features;
  /** Current sheet (1–3 in a run; Classic stays on 1). */
  wave: number;
  seed: number;
  /** Stickers drawn so far (the next one is `drawn` in the seeded sequence). */
  drawn: number;
  nextId: number;
}

export type Cell = [number, number];
/** A swap of two neighbors, or a tap on a power-up (`to` left out). */
export interface P2Move {
  from: Cell;
  to?: Cell;
}

export const P2_SIZE = { width: 7, height: 8 };
export const KINDS = 5;
export const DESIGNS = 5;
export const WAVES = 3;

/** What each sheet asks for, and how generous its swaps are (× what the planner needed, plus `spare`). */
interface SheetPlan {
  patterns: number;
  need: number;
  foil: number;
  layers: number;
  slack: number;
  spare: number;
  /** A sheet the planner needs more swaps than this for is a slog: deal another order instead. */
  most: number;
  /** Never fewer swaps than this, however lucky the planner got. */
  least: number;
}
const SHEETS: Record<P2Mode, SheetPlan[]> = {
  classic: [{ patterns: 2, need: 22, foil: 16, layers: 1, slack: 1.15, spare: 4, most: 24, least: 18 }],
  waves: [
    { patterns: 2, need: 14, foil: 8, layers: 1, slack: 1.2, spare: 3, most: 15, least: 11 },
    { patterns: 2, need: 18, foil: 14, layers: 1, slack: 1.15, spare: 3, most: 20, least: 14 },
    { patterns: 3, need: 18, foil: 12, layers: 2, slack: 1.15, spare: 3, most: 26, least: 16 },
  ],
};
export const sheetsIn = (mode: P2Mode) => SHEETS[mode].length;

const START_BLANKS = 2;
const BLANK_CHANCE = 0.025;
const MAX_CASCADE = 25;

export const STICKER_POINTS = 10;
export const BOOSTER_POINTS = 60;
const SPAWN_POINTS: Record<Booster, number> = { 'zap-h': 40, 'zap-v': 40, bomb: 80, bolt: 160 };
export const SHEET_POINTS = 500;
export const SWAP_POINTS = 100;

export const hasBoosters = (s: Pick<P2State, 'features'>) => s.features !== 'chameleon';
export const hasChameleon = (s: Pick<P2State, 'features'>) => s.features !== 'boosters';

const rand = (seed: number, salt: number) => mulberry32((seed ^ Math.imul(salt + 1, 0x9e3779b1)) >>> 0)();
const keyOf = (c: number, r: number) => c * 100 + r;
const cellOf = (k: number): Cell => [Math.floor(k / 100), k % 100];

export const goalLeft = (g: P2Goal) => Math.max(0, g.need - g.got);
export const orderFilled = (s: Pick<P2State, 'goals'>) => s.goals.every((g) => goalLeft(g) === 0);

function drawKind(s: Pick<P2State, 'seed' | 'kinds' | 'features'>, index: number): number {
  if (hasChameleon(s) && rand(s.seed, 900001 + index) < BLANK_CHANCE) return -1;
  return Math.floor(rand(s.seed, 1000 + index) * s.kinds);
}

/* ------------------------------------------------------------------ */
/* Matches                                                             */
/* ------------------------------------------------------------------ */

export interface Match {
  cells: number[];
  kind: number;
  fx: Booster | null;
}

const plain = (t: P2Tile | undefined): t is P2Tile => Boolean(t && !t.fx);

/** Straight runs of 3+ of one pattern (wild stickers join in; at least two must be the real thing). */
function runs(cols: P2Tile[][], width: number, height: number): { cells: number[]; kind: number; across: boolean }[] {
  const out: { cells: number[]; kind: number; across: boolean }[] = [];
  const scan = (n: number, at: (i: number) => number, across: boolean) => {
    let i = 0;
    while (i < n) {
      const cells: number[] = [];
      let kind = -1;
      let real = 0;
      let j = i;
      for (; j < n; j++) {
        const k = at(j);
        const [c, r] = cellOf(k);
        const t = cols[c][r];
        if (!plain(t) || (t.kind >= 0 && kind >= 0 && t.kind !== kind)) break;
        if (t.kind >= 0) {
          kind = t.kind;
          real++;
        }
        cells.push(k);
      }
      if (cells.length >= 3 && real >= 2) out.push({ cells, kind, across });
      if (j === i) i++;
      else {
        // A wild at the end of this run may also start the next one.
        let back = j;
        while (back > i + 1 && cols[cellOf(at(back - 1))[0]][cellOf(at(back - 1))[1]].kind < 0) back--;
        i = back > i ? back : j;
      }
    }
  };
  for (let r = 0; r < height; r++) scan(width, (c) => keyOf(c, r), true);
  for (let c = 0; c < width; c++) scan(height, (r) => keyOf(c, r), false);
  return out;
}

/** Every match on the sheet: crossing runs of one pattern join up, and big ones say which power-up they earn. */
export function matchesOf(s: Pick<P2State, 'cols' | 'width' | 'height' | 'features'>): Match[] {
  const all = runs(s.cols, s.width, s.height);
  const groups: { cells: Set<number>; kind: number; longest: number; across: boolean; down: boolean }[] = [];
  for (const run of all) {
    const touching = groups.filter((g) => g.kind === run.kind && run.cells.some((k) => g.cells.has(k)));
    const merged = { cells: new Set(run.cells), kind: run.kind, longest: run.cells.length, across: run.across, down: !run.across };
    for (const g of touching) {
      g.cells.forEach((k) => merged.cells.add(k));
      merged.longest = Math.max(merged.longest, g.longest);
      merged.across ||= g.across;
      merged.down ||= g.down;
      groups.splice(groups.indexOf(g), 1);
    }
    groups.push(merged);
  }
  return groups.map((g) => ({
    cells: [...g.cells],
    kind: g.kind,
    fx: !hasBoosters(s) ? null : g.longest >= 5 ? 'bolt' : g.across && g.down ? 'bomb' : g.longest === 4 ? (g.across ? 'zap-h' : 'zap-v') : null,
  }));
}

function swapped(cols: P2Tile[][], [ac, ar]: Cell, [bc, br]: Cell): P2Tile[][] {
  const next = cols.slice();
  next[ac] = next[ac].slice();
  if (bc !== ac) next[bc] = next[bc].slice();
  const t = next[ac][ar];
  next[ac][ar] = next[bc][br];
  next[bc][br] = t;
  return next;
}

export const adjacent = (a: Cell, b: Cell) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) === 1;

/* ------------------------------------------------------------------ */
/* Blasts                                                              */
/* ------------------------------------------------------------------ */

export interface BlastEvent {
  fx: Booster;
  c: number;
  r: number;
  kind: number;
  /** Squares this blast cleared (before gravity). */
  cells: Cell[];
  /** Bombs: how many squares out the blast reaches (1 = 3×3). */
  reach?: number;
}

type Board = Pick<P2State, 'cols' | 'width' | 'height'>;

const rowOf = (s: Board, r: number): Cell[] => (r < 0 || r >= s.height ? [] : Array.from({ length: s.width }, (_, c) => [c, r] as Cell));
const colOf = (s: Board, c: number): Cell[] => (c < 0 || c >= s.width ? [] : Array.from({ length: s.height }, (_, r) => [c, r] as Cell));
function around(s: Board, c: number, r: number, reach: number): Cell[] {
  const out: Cell[] = [];
  for (let x = c - reach; x <= c + reach; x++) for (let y = r - reach; y <= r + reach; y++) if (s.cols[x]?.[y]) out.push([x, y]);
  return out;
}
const allOf = (s: Board, kind: number): Cell[] => s.cols.flatMap((col, c) => col.flatMap((t, r) => (plain(t) && t.kind === kind ? [[c, r] as Cell] : [])));

function commonKind(s: Board & Pick<P2State, 'kinds'>): number {
  const n = Array.from({ length: s.kinds }, (_, k) => allOf(s, k).length);
  return n.indexOf(Math.max(...n));
}

/** What one power-up blasts by itself at (c, r). */
function blastOf(s: Board, c: number, r: number, t: P2Tile): BlastEvent {
  const cells = t.fx === 'zap-h' ? rowOf(s, r) : t.fx === 'zap-v' ? colOf(s, c) : t.fx === 'bomb' ? around(s, c, r, 1) : ([[c, r], ...allOf(s, t.kind)] as Cell[]);
  return { fx: t.fx!, c, r, kind: t.kind, cells, ...(t.fx === 'bomb' ? { reach: 1 } : {}) };
}

/** Set off these blasts and every power-up they reach (`spent` = power-ups already used up by the move). */
function chain(s: Board, first: BlastEvent[], spent: Cell[]): { removed: Set<number>; blasts: BlastEvent[]; fired: number } {
  const removed = new Set<number>(spent.map(([c, r]) => keyOf(c, r)));
  const done = new Set<number>(removed);
  const blasts: BlastEvent[] = [];
  const queue = first.slice();
  while (queue.length) {
    const b = queue.shift()!;
    blasts.push(b);
    for (const [c, r] of b.cells) {
      const k = keyOf(c, r);
      removed.add(k);
      const t = s.cols[c][r];
      if (t.fx && !done.has(k)) {
        done.add(k);
        queue.push(blastOf(s, c, r, t));
      }
    }
  }
  return { removed, blasts, fired: done.size };
}

/** Two power-ups swapped together, landing on (c, r). */
function combo(s: Board & Pick<P2State, 'kinds'>, c: number, r: number, a: P2Tile, b: P2Tile): BlastEvent[] {
  const zap = (t: P2Tile) => t.fx === 'zap-h' || t.fx === 'zap-v';
  const kind = b.kind;
  if (a.fx === 'bolt' && b.fx === 'bolt') return [{ fx: 'bolt', c, r, kind, cells: s.cols.flatMap((col, x) => col.map((_, y) => [x, y] as Cell)) }];
  if (a.fx === 'bolt' || b.fx === 'bolt') {
    // The Bolt turns every sticker of the most common pattern into the other power-up and sets them all off.
    const other = a.fx === 'bolt' ? b : a;
    const k = commonKind(s);
    const targets = allOf(s, k);
    return [
      { fx: 'bolt', c, r, kind: k, cells: [[c, r], ...targets] },
      ...targets.map(([x, y], i) => blastOf(s, x, y, { id: -1, kind: k, fx: zap(other) ? (i % 2 ? 'zap-v' : 'zap-h') : other.fx })),
    ];
  }
  if (zap(a) && zap(b)) return [{ fx: 'zap-h', c, r, kind, cells: rowOf(s, r) }, { fx: 'zap-v', c, r, kind, cells: colOf(s, c) }];
  if (zap(a) || zap(b)) {
    const out: BlastEvent[] = [];
    for (const d of [-1, 0, 1]) {
      if (r + d >= 0 && r + d < s.height) out.push({ fx: 'zap-h', c, r: r + d, kind, cells: rowOf(s, r + d) });
      if (c + d >= 0 && c + d < s.width) out.push({ fx: 'zap-v', c: c + d, r, kind, cells: colOf(s, c + d) });
    }
    return out;
  }
  return [{ fx: 'bomb', c, r, kind, cells: around(s, c, r, 2), reach: 2 }];
}

/* ------------------------------------------------------------------ */
/* Playing a move                                                      */
/* ------------------------------------------------------------------ */

/** One beat of a move, for the view: what cleared, then how the sheet stands after everything fell. */
export interface P2Step {
  cleared: { tile: P2Tile; c: number; r: number }[];
  blasts: BlastEvent[];
  spawned: { id: number; fx: Booster; c: number; r: number }[];
  /** Squares whose foil came off. */
  peeled: Cell[];
  points: number;
  cols: P2Tile[][];
  foil: number[][];
  goals: P2Goal[];
  /** Stickers with an id at or above this just dropped in. */
  freshFrom: number;
}

export interface P2Result {
  next: P2State;
  /** The sheet right after the swap, before anything pops. */
  start: P2Tile[][];
  steps: P2Step[];
  /** Stickers cleared in all. */
  cleared: number;
  /** Nothing could be swapped any more, so the sheet was shuffled. */
  shuffled: boolean;
  /** The order was filled and the next sheet of a run came up. */
  sheet: number | null;
}

/** What the first beat of a move clears, before anything falls. Null when the move does nothing. */
function opening(s: P2State, m: P2Move): { cols: P2Tile[][]; matches: Match[]; removed: Set<number>; blasts: BlastEvent[]; fired: number } | null {
  const a = s.cols[m.from[0]]?.[m.from[1]];
  if (!a) return null;
  if (!m.to) {
    if (!a.fx) return null;
    const res = chain(s, [blastOf(s, m.from[0], m.from[1], a)], [m.from]);
    return { cols: s.cols, matches: [], ...res };
  }
  const b = s.cols[m.to[0]]?.[m.to[1]];
  if (!b || !adjacent(m.from, m.to)) return null;
  const cols = swapped(s.cols, m.from, m.to);
  const board = { ...s, cols };
  if (a.fx && b.fx) return { cols, matches: [], ...chain(board, combo(board, m.to[0], m.to[1], a, b), [m.from, m.to]) };
  const matches = matchesOf(board);
  if (a.fx || b.fx) {
    const [fc, fr] = a.fx ? m.to : m.from;
    const boost = (a.fx ? a : b)!;
    const other = a.fx ? b : a;
    // A Bolt zaps the pattern it was swapped with.
    const lit = boost.fx === 'bolt' ? { ...boost, kind: other.kind >= 0 ? other.kind : commonKind(board) } : boost;
    return { cols, matches, ...chain(board, [blastOf(board, fc, fr, lit)], [[fc, fr]]) };
  }
  if (!matches.length) return null;
  return { cols, matches, removed: new Set(), blasts: [], fired: 0 };
}

export function hasMove(s: P2State): boolean {
  for (let c = 0; c < s.width; c++)
    for (let r = 0; r < s.height; r++) {
      if (s.cols[c][r].fx) return true;
      for (const to of [[c + 1, r], [c, r + 1]] as Cell[]) if (s.cols[to[0]]?.[to[1]] && matchesOf({ ...s, cols: swapped(s.cols, [c, r], to) }).length) return true;
    }
  return false;
}

/** Shuffle the plain stickers until something can be swapped and nothing is already lined up. */
function shuffle(s: P2State): P2State {
  const cells: Cell[] = [];
  s.cols.forEach((col, c) => col.forEach((t, r) => !t.fx && cells.push([c, r])));
  for (let tryNo = 0; ; tryNo++) {
    const tiles = cells.map(([c, r]) => s.cols[c][r]);
    for (let i = tiles.length - 1; i > 0; i--) {
      const j = Math.floor(rand(s.seed, 500000 + s.drawn * 97 + tryNo * 131 + i) * (i + 1));
      [tiles[i], tiles[j]] = [tiles[j], tiles[i]];
    }
    const cols = s.cols.map((col) => col.slice());
    cells.forEach(([c, r], i) => (cols[c][r] = tiles[i]));
    // Practically never needed: a sheet that won't mix gets one fresh pair of patterns.
    if (tryNo > 200) cells.forEach(([c, r], i) => (cols[c][r] = { ...cols[c][r], kind: (c * 2 + r + (i % 7 === 0 ? 1 : 0)) % s.kinds }));
    const next = { ...s, cols };
    if (tryNo > 260 || (!matchesOf(next).length && hasMove(next))) return next;
  }
}

/** Play a swap or set off a power-up. Null when it lines nothing up (free: nothing changes). */
export function play(s: P2State, m: P2Move): P2Result | null {
  if (s.swaps <= 0 || orderFilled(s)) return null;
  const open = opening(s, m);
  if (!open) return null;
  let { cols } = open;
  let foil = s.foil;
  let goals = s.goals;
  let { drawn, nextId } = s;
  let score = s.score;
  let cleared = 0;
  let fired = 0;
  const steps: P2Step[] = [];
  let beat: { matches: Match[]; removed: Set<number>; blasts: BlastEvent[]; fired: number } = open;
  const moved = m.to ? [keyOf(...m.to), keyOf(...m.from)] : [];

  for (let n = 0; n < MAX_CASCADE; n++) {
    const removed = new Set(beat.removed);
    const spawnAt = new Map<number, P2Tile>();
    let points = beat.fired * BOOSTER_POINTS;
    fired += beat.fired;
    for (const g of beat.matches) {
      g.cells.forEach((k) => removed.add(k));
      if (g.fx) {
        // The power-up lands where the swap went, or in the middle of a line that fell together.
        const at = moved.find((k) => n === 0 && g.cells.includes(k)) ?? g.cells[Math.floor(g.cells.length / 2)];
        if (!spawnAt.has(at)) {
          spawnAt.set(at, { id: nextId++, kind: g.kind, fx: g.fx });
          points += SPAWN_POINTS[g.fx];
        }
      }
    }
    const wildKind = new Map<number, number>();
    beat.matches.forEach((g) => g.cells.forEach((k) => wildKind.set(k, g.kind)));
    const step: P2Step = { cleared: [], blasts: beat.blasts, spawned: [], peeled: [], points: 0, cols, foil, goals, freshFrom: nextId };
    const got = new Map<number | 'foil', number>();
    foil = foil.map((col) => col.slice());
    for (const k of removed) {
      const [c, r] = cellOf(k);
      const tile = cols[c][r];
      step.cleared.push({ tile, c, r });
      // A wild sticker counts as the pattern it helped line up.
      const kind = tile.fx ? -1 : tile.kind >= 0 ? tile.kind : wildKind.get(k) ?? -1;
      if (kind >= 0) got.set(kind, (got.get(kind) ?? 0) + 1);
      if (foil[c][r] > 0) {
        foil[c][r]--;
        step.peeled.push([c, r]);
        got.set('foil', (got.get('foil') ?? 0) + 1);
      }
    }
    goals = goals.map((g) => (got.has(g.kind) ? { ...g, got: Math.min(g.need, g.got + got.get(g.kind)!) } : g));
    points += removed.size * STICKER_POINTS * Math.min(n + 1, 5);
    // Gravity, then fresh stickers from the top.
    cols = cols.map((col, c) => {
      const kept = col.flatMap((t, r) => {
        const k = keyOf(c, r);
        return spawnAt.has(k) ? [spawnAt.get(k)!] : removed.has(k) ? [] : [t];
      });
      while (kept.length < s.height) kept.push({ id: nextId++, kind: drawKind(s, drawn++) });
      return kept;
    });
    cols.forEach((col, c) => col.forEach((t, r) => t.fx && [...spawnAt.values()].includes(t) && step.spawned.push({ id: t.id, fx: t.fx, c, r })));
    score += points;
    cleared += removed.size;
    steps.push({ ...step, points, cols, foil, goals });
    const matches = matchesOf({ ...s, cols });
    if (!matches.length) break;
    beat = { matches, removed: new Set(), blasts: [], fired: 0 };
  }

  let next: P2State = {
    ...s,
    cols,
    foil,
    goals,
    drawn,
    nextId,
    score,
    swaps: s.swaps - 1,
    biggest: Math.max(s.biggest, cleared),
    boosters: s.boosters + fired,
    bestChain: Math.max(s.bestChain, steps.length),
  };
  let sheet: number | null = null;
  if (orderFilled(next) && next.wave < sheetsIn(s.mode)) {
    next = newSheet({ ...next, score: next.score + SHEET_POINTS, wave: next.wave + 1 });
    sheet = next.wave;
  }
  let shuffled = false;
  if (!orderFilled(next) && !hasMove(next)) {
    next = shuffle(next);
    shuffled = true;
  }
  return { next, start: open.cols, steps, cleared, shuffled, sheet };
}

/* ------------------------------------------------------------------ */
/* Planning (hints and how many swaps a sheet gets)                    */
/* ------------------------------------------------------------------ */

/** Every move that does something. */
export function movesOf(s: P2State): P2Move[] {
  const out: P2Move[] = [];
  for (let c = 0; c < s.width; c++)
    for (let r = 0; r < s.height; r++) {
      if (s.cols[c][r].fx) out.push({ from: [c, r] });
      for (const to of [[c + 1, r], [c, r + 1]] as Cell[]) {
        const m: P2Move = { from: [c, r], to };
        if (s.cols[to[0]]?.[to[1]] && opening(s, m)) out.push(m);
      }
    }
  return out;
}

/** How much a move helps the order, going only by what can be seen now. */
function worth(s: P2State, m: P2Move): number {
  const o = opening(s, m)!;
  const cells = new Set(o.removed);
  let v = 0;
  for (const g of o.matches) {
    g.cells.forEach((k) => cells.add(k));
    if (g.fx) v += g.fx === 'bolt' ? 9 : g.fx === 'bomb' ? 5 : 3;
  }
  const left = new Map(s.goals.map((g) => [g.kind, goalLeft(g)]));
  const foiled = s.foil.map((col) => col.some((n) => n > 0));
  for (const k of cells) {
    const [c, r] = cellOf(k);
    const t = o.cols[c][r];
    const kind = t.fx ? null : t.kind;
    if (kind !== null && (left.get(kind) ?? 0) > 0) {
      v += 2;
      left.set(kind, left.get(kind)! - 1);
    }
    if (s.foil[c][r] > 0) v += 3;
    // Stirring a column that still has foil brings new chances there.
    v += foiled[c] ? 0.5 : 0.2;
  }
  // Power-ups are worth keeping until they do real work.
  return v - o.fired * 5;
}

/** The hint: the move that does the most for the order right now. */
export function bestMove(s: P2State): P2Move | null {
  let best: P2Move | null = null;
  let top = -Infinity;
  for (const m of movesOf(s)) {
    const v = worth(s, m);
    if (v > top) {
      top = v;
      best = m;
    }
  }
  return best;
}

/** Swaps a simple planner needs to fill this sheet's order (it gives up at `most`). */
export function planSwaps(s: P2State, most = 60): number {
  // `wave` is pinned to the last sheet so the plan stops when this order is filled.
  let cur: P2State = { ...s, swaps: 999, wave: sheetsIn(s.mode) };
  let n = 0;
  while (!orderFilled(cur) && n < most) {
    const m = bestMove(cur);
    const res = m && play(cur, m);
    if (!res) break;
    cur = res.next;
    n++;
  }
  return orderFilled(cur) ? n : most + 1;
}

/* ------------------------------------------------------------------ */
/* Sheets                                                              */
/* ------------------------------------------------------------------ */

/** Foil layouts, bottom row first (`#` = foil). Picked by seed, trimmed or padded to the sheet's count. */
const FOIL_ART: string[][] = [
  // corners
  ['##...##', '#.....#', '.......', '.......', '.......', '.......', '#.....#', '##...##'],
  // heart
  ['.......', '...#...', '..###..', '.##.##.', '.#...#.', '.##.##.', '.......', '.......'],
  // ring
  ['.......', '..###..', '.#...#.', '.#...#.', '.#...#.', '.#...#.', '..###..', '.......'],
  // bolt
  ['..#....', '..##...', '...##..', '.####..', '..####.', '..##...', '...##..', '....#..'],
  // floor
  ['#######', '#.#.#.#', '.#...#.', '.......', '.......', '.......', '.......', '.......'],
  // pillars
  ['.#...#.', '.#...#.', '.#...#.', '.#...#.', '.#...#.', '.#...#.', '.#...#.', '.#...#.'],
  // cross
  ['...#...', '...#...', '...#...', '#######', '...#...', '...#...', '...#...', '...#...'],
];

/** A fresh order (and its foil and swaps) for the sheet `s.wave`. Swaps left over from the last one carry on. */
function newSheet(s: P2State): P2State {
  const plan = SHEETS[s.mode][s.wave - 1];
  let best = { sheet: s, needs: Infinity };
  for (let deal = 0; deal < 8 && best.needs > plan.most; deal++) {
    const sheet = writeOrder(s, plan, deal);
    const needs = planSwaps(sheet, Math.min(60, best.needs === Infinity ? 60 : best.needs));
    if (needs < best.needs) best = { sheet, needs };
  }
  return { ...best.sheet, swaps: s.swaps + Math.max(plan.least, Math.ceil(best.needs * plan.slack) + plan.spare) };
}

function writeOrder(s: P2State, plan: SheetPlan, deal: number): P2State {
  const salt = 70000 + s.wave * 1009 + deal * 101;
  const pick = (n: number, k: number) => Math.floor(rand(s.seed, salt + k) * n);
  const kinds = Array.from({ length: s.kinds }, (_, i) => i);
  const wanted: number[] = [];
  for (let i = 0; i < plan.patterns; i++) wanted.push(kinds.splice(pick(kinds.length, i), 1)[0]);
  const drawn = FOIL_ART[pick(FOIL_ART.length, 20)];
  const on: Cell[] = [];
  const off: Cell[] = [];
  for (let r = 0; r < s.height; r++) for (let c = 0; c < s.width; c++) (drawn[r]?.[c] === '#' ? on : off).push([c, r]);
  // Trim from (or pad next to) the drawing in mirrored pairs, so it still reads as a shape.
  const center = (s.width - 1) / 2;
  const edge = (cells: Cell[]) => cells.sort((a, b) => a[1] - b[1] || Math.abs(a[0] - center) - Math.abs(b[0] - center) || a[0] - b[0]);
  edge(on);
  edge(off);
  while (on.length > plan.foil) on.pop();
  while (on.length < plan.foil && off.length) on.push(off.shift()!);
  const foil = s.cols.map((col) => col.map(() => 0));
  on.forEach(([c, r]) => (foil[c][r] = plan.layers));
  const goals: P2Goal[] = [...wanted.map((kind) => ({ kind, need: plan.need, got: 0 })), { kind: 'foil' as const, need: on.length * plan.layers, got: 0 }];
  return { ...s, foil, goals };
}

export const popThem2Engine: GameEngine<P2State, P2Options> = {
  id: 'pop-them-2',
  // v3 (v1.11): the swap puzzle.
  saveVersion: 3,
  defaultOptions: { mode: 'classic', features: 'both' },
  optionDefs: [
    {
      key: 'mode',
      label: 'Board',
      choices: [
        { value: 'classic', label: 'One Sheet' },
        { value: 'waves', label: '3-Sheet Run' },
      ],
    },
    {
      key: 'features',
      label: 'Special stickers',
      choices: [
        { value: 'both', label: 'Both' },
        { value: 'boosters', label: 'Power-ups' },
        { value: 'chameleon', label: 'Wilds' },
      ],
    },
  ],
  create(rng, { mode, features }) {
    const palette = rng.shuffle(Array.from({ length: DESIGNS }, (_, i) => i)).slice(0, KINDS);
    const { width, height } = P2_SIZE;
    let id = 0;
    const cols: P2Tile[][] = Array.from({ length: width }, () => []);
    for (let r = 0; r < height; r++)
      for (let c = 0; c < width; c++) {
        // Nothing starts lined up.
        const bad = new Set<number>();
        if (c > 1 && cols[c - 1][r].kind === cols[c - 2][r].kind) bad.add(cols[c - 1][r].kind);
        if (r > 1 && cols[c][r - 1].kind === cols[c][r - 2].kind) bad.add(cols[c][r - 1].kind);
        const ok = Array.from({ length: KINDS }, (_, k) => k).filter((k) => !bad.has(k));
        cols[c].push({ id: id++, kind: rng.pick(ok) });
      }
    const base: P2State = {
      width,
      height,
      cols,
      foil: [],
      goals: [],
      swaps: 0,
      score: 0,
      biggest: 0,
      boosters: 0,
      bestChain: 0,
      kinds: KINDS,
      palette,
      mode,
      features,
      wave: 1,
      seed: rng.int(0, 0x3fffffff),
      drawn: 0,
      nextId: id,
    };
    // A couple of wilds to start with, wherever they don't line anything up yet.
    if (hasChameleon(base)) {
      let left = START_BLANKS;
      for (const i of rng.shuffle(Array.from({ length: width * height }, (_, n) => n))) {
        if (!left) break;
        const [c, r] = [i % width, Math.floor(i / width)];
        const was = cols[c][r];
        cols[c][r] = { ...was, kind: -1 };
        if (matchesOf(base).length) cols[c][r] = was;
        else left--;
      }
    }
    return newSheet(hasMove(base) ? base : shuffle(base));
  },
  status(s) {
    if (orderFilled(s) && s.wave >= sheetsIn(s.mode)) return 'won';
    return s.swaps > 0 ? 'playing' : 'lost';
  },
  score: (s) => s.score,
  isStuck: () => false,
  finalize(s, { cleared }) {
    const left = s.goals.reduce((n, g) => n + goalLeft(g), 0);
    return {
      score: s.score + (cleared ? SHEET_POINTS + s.swaps * SWAP_POINTS : 0),
      metrics: [
        { key: 'biggest-pop', label: 'Biggest Pop (one swap)', value: s.biggest, better: 'higher', format: 'int' },
        { key: 'most-boosters', label: 'Most Power-ups in a Game', value: s.boosters, better: 'higher', format: 'int' },
        { key: 'longest-cascade', label: 'Longest Cascade', value: s.bestChain, better: 'higher', format: 'int' },
        ...(cleared ? [{ key: `swaps-left-${s.mode}`, label: `Most Swaps Left (${s.mode === 'waves' ? '3-Sheet Run' : 'One Sheet'})`, value: s.swaps, better: 'higher' as const, format: 'int' as const }] : []),
      ],
      flags: left === 0 ? ['perfect-clear'] : [],
      headline: cleared ? { label: 'Swaps to spare', value: s.swaps, format: 'int' } : { label: 'Biggest pop', value: s.biggest, format: 'int' },
    };
  },
};
