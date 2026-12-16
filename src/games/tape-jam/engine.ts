/**
 * Tape Jam (CH 17) — after hours at the video store: slide every tape into
 * the return slot of its own genre color.
 *
 * Unlike Tape Return, tapes aren't stuck to a track: drag one any direction (it
 * can turn corners) through empty floor. It can't pass other tapes or shelf
 * posts, and it never rotates. A tape leaves through a slot of its color that
 * is at least as wide as the side it faces the slot with: a long tape goes in
 * end first, a box set needs a double slot. One move = one drag (or one tap,
 * which drives a tape to its slot when the way is clear).
 *
 * Boards come from a library built offline by `scripts/gen-tape-jam.ts`:
 * each is built backwards from an empty room (so it is always solvable) and
 * its par is exact: every tape's exit plus the fewest "move it out of the
 * way" drags, proven by the search below. Exits never hurt (they only make
 * room), so a run can never get stuck. At deal time the seed picks a board,
 * one of its 8 rotations/mirrors (4 on a non-square room) and shuffles which
 * genre wears which color.
 */
import type { GameEngine } from '@/games/types';
import { timeBonus } from '@/games/types';
import type { Rng } from '@/utils/seededRandom';
import { LIBRARY } from './library';
import { dealTitles } from '@/games/shared/movies';

export type Side = 'n' | 'e' | 's' | 'w';

export interface Piece {
  id: number;
  r: number;
  c: number;
  w: number;
  h: number;
  /** Shelf / genre (0–5): which slots it fits. */
  color: number;
  /** The movie or show on its label (index into `MOVIES`; cosmetic, added at deal time). */
  title?: number;
}

export interface Slot {
  side: Side;
  /** First row (e/w) or column (n/s) it spans. */
  at: number;
  len: number;
  color: number;
}

export interface Room {
  W: number;
  H: number;
  /** Shelf posts: cells nothing can enter. */
  walls: number[];
  pieces: Piece[];
  slots: Slot[];
}

export type TapeJamOptions = { difficulty: 'easy' | 'medium' | 'hard' };

export interface TapeJamState extends Room {
  difficulty: TapeJamOptions['difficulty'];
  /** Fewest possible moves from the deal. */
  par: number;
  /** Tapes dealt / returned so far. */
  total: number;
  returned: number;
}

export const GENRES = 6;

/* ------------------------------------------------------------------ */
/* Board helpers                                                       */
/* ------------------------------------------------------------------ */

/** Cell → piece index (−1 empty, −2 shelf post), leaving out `skip`. */
export function occupancy(room: Room, skip = -1): Int16Array {
  const g = new Int16Array(room.W * room.H).fill(-1);
  for (const w of room.walls) g[w] = -2;
  room.pieces.forEach((p, i) => {
    if (i === skip) return;
    for (let y = p.r; y < p.r + p.h; y++) for (let x = p.c; x < p.c + p.w; x++) g[y * room.W + x] = i;
  });
  return g;
}

function fits(room: Room, g: Int16Array, p: Pick<Piece, 'w' | 'h'>, r: number, c: number): boolean {
  if (r < 0 || c < 0 || r + p.h > room.H || c + p.w > room.W) return false;
  for (let y = r; y < r + p.h; y++) for (let x = c; x < c + p.w; x++) if (g[y * room.W + x] !== -1) return false;
  return true;
}

/** The slot a piece at (r, c) would leave through, or −1. */
export function exitSlot(room: Room, p: Pick<Piece, 'w' | 'h' | 'color'>, r: number, c: number): number {
  return room.slots.findIndex((s) => {
    if (s.color !== p.color) return false;
    if (s.side === 'n') return r === 0 && c >= s.at && c + p.w <= s.at + s.len;
    if (s.side === 's') return r + p.h === room.H && c >= s.at && c + p.w <= s.at + s.len;
    if (s.side === 'w') return c === 0 && r >= s.at && r + p.h <= s.at + s.len;
    return c + p.w === room.W && r >= s.at && r + p.h <= s.at + s.len;
  });
}

const DIRS: [number, number][] = [
  [-1, 0],
  [0, 1],
  [1, 0],
  [0, -1],
];

/** Every spot piece `i` can slide to (anchor = r * W + c), with the step it came from (for paths). */
export function reachable(room: Room, i: number): Map<number, number> {
  const p = room.pieces[i];
  const g = occupancy(room, i);
  const start = p.r * room.W + p.c;
  const prev = new Map<number, number>([[start, -1]]);
  const queue = [start];
  for (let q = 0; q < queue.length; q++) {
    const a = queue[q];
    const r = Math.floor(a / room.W);
    const c = a % room.W;
    for (const [dr, dc] of DIRS) {
      const nr = r + dr;
      const nc = c + dc;
      const na = nr * room.W + nc;
      if (nc < 0 || nc >= room.W || prev.has(na) || !fits(room, g, p, nr, nc)) continue;
      prev.set(na, a);
      queue.push(na);
    }
  }
  return prev;
}

/** The way out for piece `i`: the spots it passes through to its slot, or null. */
export function exitPath(room: Room, i: number): { path: number[]; slot: number } | null {
  const p = room.pieces[i];
  const prev = reachable(room, i);
  let best: number | null = null;
  let bestSlot = -1;
  let bestLen = Infinity;
  for (const a of prev.keys()) {
    const s = exitSlot(room, p, Math.floor(a / room.W), a % room.W);
    if (s < 0) continue;
    let len = 0;
    for (let x = a; x !== -1; x = prev.get(x)!) len++;
    if (len < bestLen) {
      best = a;
      bestSlot = s;
      bestLen = len;
    }
  }
  if (best === null) return null;
  const path: number[] = [];
  for (let x = best; x !== -1; x = prev.get(x)!) path.unshift(x);
  return { path, slot: bestSlot };
}

export function withoutPiece<T extends Room>(room: T, i: number): T {
  return { ...room, pieces: room.pieces.filter((_, k) => k !== i) };
}

export function movePiece<T extends Room>(room: T, i: number, anchor: number): T {
  const r = Math.floor(anchor / room.W);
  const c = anchor % room.W;
  return { ...room, pieces: room.pieces.map((p, k) => (k === i ? { ...p, r, c } : p)) };
}

/* ------------------------------------------------------------------ */
/* Search                                                              */
/* ------------------------------------------------------------------ */

function keyOf(room: Room): string {
  return room.pieces
    .map((p) => `${p.r * room.W + p.c}.${p.w}${p.h}${p.color}`)
    .sort()
    .join('|');
}

/** Send home every tape that can go (exits only ever make room, so order doesn't matter). */
export function closure<T extends Room>(room: T): { room: T; exits: number } {
  let cur = room;
  let exits = 0;
  for (let changed = true; changed; ) {
    changed = false;
    for (let i = 0; i < cur.pieces.length; i++) {
      if (exitPath(cur, i)) {
        cur = withoutPiece(cur, i);
        exits++;
        changed = true;
        i--;
      }
    }
  }
  return { room: cur, exits };
}

export type NDMove = { kind: 'exit'; id: number } | { kind: 'move'; id: number; anchor: number };

/**
 * Fewest "out of the way" drags needed to clear the room (exits come free in
 * between), and the first move of such a plan. Null past `maxDepth` / `cap`.
 */
export function solve(room: Room, maxDepth = 4, cap = 60000): { relocations: number; first: NDMove | null } | null {
  const exitable = room.pieces.findIndex((_, i) => exitPath(room, i));
  if (exitable >= 0) {
    const rest = solve(withoutPiece(room, exitable), maxDepth, cap);
    return rest ? { relocations: rest.relocations, first: { kind: 'exit', id: room.pieces[exitable].id } } : null;
  }
  if (!room.pieces.length) return { relocations: 0, first: null };
  type Node = { room: Room; first: NDMove | null };
  let frontier: Node[] = [{ room, first: null }];
  const seen = new Set([keyOf(room)]);
  for (let depth = 1; depth <= maxDepth && frontier.length; depth++) {
    const next: Node[] = [];
    for (const node of frontier) {
      for (let i = 0; i < node.room.pieces.length; i++) {
        const p = node.room.pieces[i];
        for (const a of reachable(node.room, i).keys()) {
          if (a === p.r * node.room.W + p.c) continue;
          const moved = movePiece(node.room, i, a);
          const done = closure(moved).room;
          const first = node.first ?? { kind: 'move' as const, id: p.id, anchor: a };
          if (!done.pieces.length) return { relocations: depth, first };
          const k = keyOf(done);
          if (seen.has(k)) continue;
          seen.add(k);
          if (seen.size > cap) return null;
          next.push({ room: done, first });
        }
      }
    }
    frontier = next;
  }
  return null;
}

/** Par: one move per tape plus the fewest relocations. */
export function parOf(room: Room, maxDepth = 4, cap = 60000): number | null {
  const s = solve(room, maxDepth, cap);
  return s ? room.pieces.length + s.relocations : null;
}

/* ------------------------------------------------------------------ */
/* Library codec + symmetry                                            */
/* ------------------------------------------------------------------ */

const B36 = (n: number) => n.toString(36);

/**
 * `WxH;walls;pieces;slots;par` — walls as base-36 cell numbers, pieces as
 * `r c w h color` and slots as `side at len color`, one base-36 digit each.
 */
export function encodeRoom(room: Room, par: number): string {
  const walls = room.walls.map(B36).join(',');
  const pieces = room.pieces.map((p) => [p.r, p.c, p.w, p.h, p.color].map(B36).join('')).join(',');
  const slots = room.slots.map((s) => `${s.side}${B36(s.at)}${B36(s.len)}${B36(s.color)}`).join(',');
  return `${room.W}x${room.H};${walls};${pieces};${slots};${par}`;
}

export function decodeRoom(code: string): { room: Room; par: number } {
  const [dims, walls, pieces, slots, par] = code.split(';');
  const [W, H] = dims.split('x').map(Number);
  const n = (ch: string) => parseInt(ch, 36);
  return {
    room: {
      W,
      H,
      walls: walls ? walls.split(',').map((w) => parseInt(w, 36)) : [],
      pieces: pieces.split(',').map((p, id) => ({ id, r: n(p[0]), c: n(p[1]), w: n(p[2]), h: n(p[3]), color: n(p[4]) })),
      slots: slots.split(',').map((s) => ({ side: s[0] as Side, at: n(s[1]), len: n(s[2]), color: n(s[3]) })),
    },
    par: Number(par),
  };
}

const SIDE_TURN: Record<Side, Side> = { n: 'e', e: 's', s: 'w', w: 'n' };
const SIDE_MIRROR: Record<Side, Side> = { n: 'n', s: 's', e: 'w', w: 'e' };

/** Quarter turn clockwise. */
function turn(room: Room): Room {
  const { W, H } = room;
  // (r, c) → (c, H - 1 - r); the new room is H wide, W tall.
  return {
    W: H,
    H: W,
    walls: room.walls.map((cell) => {
      const r = Math.floor(cell / W);
      const c = cell % W;
      return c * H + (H - 1 - r);
    }),
    pieces: room.pieces.map((p) => ({ ...p, r: p.c, c: H - p.r - p.h, w: p.h, h: p.w })),
    slots: room.slots.map((s) => {
      const side = SIDE_TURN[s.side];
      // n/s slots ran along columns (now rows, same order); e/w ran along rows (now columns, reversed).
      const at = s.side === 'n' || s.side === 's' ? s.at : H - s.at - s.len;
      return { ...s, side, at };
    }),
  };
}

function mirror(room: Room): Room {
  const { W } = room;
  return {
    ...room,
    walls: room.walls.map((cell) => Math.floor(cell / W) * W + (W - 1 - (cell % W))),
    pieces: room.pieces.map((p) => ({ ...p, c: W - p.c - p.w })),
    slots: room.slots.map((s) => ({ ...s, side: SIDE_MIRROR[s.side], at: s.side === 'n' || s.side === 's' ? W - s.at - s.len : s.at })),
  };
}

/** One of the 8 rotations/mirrors (0 = as stored). */
export function transformRoom(room: Room, t: number): Room {
  let out = t >= 4 ? mirror(room) : room;
  for (let i = 0; i < t % 4; i++) out = turn(out);
  return out;
}

/* ------------------------------------------------------------------ */
/* Engine                                                              */
/* ------------------------------------------------------------------ */

export function deal(rng: Rng, difficulty: TapeJamOptions['difficulty']): { room: Room; par: number } {
  const { room, par } = decodeRoom(rng.pick(LIBRARY[difficulty]));
  // Square rooms take all 8 symmetries; others only the four that keep them upright.
  const t = room.W === room.H ? rng.int(0, 7) : rng.pick([0, 2, 4, 6]);
  const turned = transformRoom(room, t);
  const colors = rng.shuffle(Array.from({ length: GENRES }, (_, i) => i));
  const pieces = turned.pieces.map((p) => ({ ...p, color: colors[p.color] }));
  const titles = dealTitles(pieces.map((p) => p.color), (n) => rng.int(0, n - 1));
  return {
    room: { ...turned, pieces: pieces.map((p, i) => ({ ...p, title: titles[i] })), slots: turned.slots.map((s) => ({ ...s, color: colors[s.color] })) },
    par,
  };
}

/** Drag result: the tape's new spot (and whether it went home). */
export function relocate(state: TapeJamState, id: number, anchor: number): TapeJamState | null {
  const i = state.pieces.findIndex((p) => p.id === id);
  if (i < 0) return null;
  const p = state.pieces[i];
  if (p.r * state.W + p.c === anchor || !reachable(state, i).has(anchor)) return null;
  const moved = movePiece(state, i, anchor);
  // Landing against its own slot sends it home.
  if (exitSlot(moved, p, Math.floor(anchor / state.W), anchor % state.W) >= 0) return { ...withoutPiece(moved, i), returned: state.returned + 1 };
  return moved;
}

/** Tap: drive the tape home if its way out is clear. */
export function sendHome(state: TapeJamState, id: number): { next: TapeJamState; path: number[]; slot: number } | null {
  const i = state.pieces.findIndex((p) => p.id === id);
  if (i < 0) return null;
  const way = exitPath(state, i);
  if (!way) return null;
  return { next: { ...withoutPiece(state, i), returned: state.returned + 1 }, path: way.path, slot: way.slot };
}

/** Hint: the first move of a best plan (an exit when one is open). */
export function tapeJamHint(state: TapeJamState): NDMove | null {
  return solve(state, 3, 25000)?.first ?? null;
}

const BASE = { easy: 450, medium: 650, hard: 850 } as const;
const PAR_POINTS = 40;
const PERFECT = 500;
const OVER_PAR = 45;
const LABEL = { easy: 'Easy', medium: 'Medium', hard: 'Hard' } as const;

export const tapeJamEngine: GameEngine<TapeJamState, TapeJamOptions> = {
  id: 'tape-jam',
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
    const { room, par } = deal(rng, difficulty);
    return { ...room, difficulty, par, total: room.pieces.length, returned: 0 };
  },
  status: (s) => (s.pieces.length === 0 ? 'won' : 'playing'),
  score: (s) => s.returned * 25,
  finalize(s, { seconds, moves, cleared }) {
    if (!cleared) return { score: s.returned * 25, metrics: [], headline: { label: 'Moves', value: moves, format: 'int' } };
    const over = Math.max(0, moves - s.par);
    const efficiency = over === 0 ? PERFECT : Math.max(0, PERFECT - 100 - over * OVER_PAR);
    const score = BASE[s.difficulty] + s.par * PAR_POINTS + efficiency + timeBonus(seconds, 30 + s.par * 8, 300);
    return {
      score,
      metrics: [{ key: `fewest-moves-${s.difficulty}`, label: `Fewest Moves (${LABEL[s.difficulty]})`, value: moves, better: 'lower', format: 'int' }],
      flags: over === 0 ? ['par'] : [],
      headline: { label: 'Moves', value: moves, format: 'int', detail: over === 0 ? 'par ✓' : `par ${s.par}` },
    };
  },
};
