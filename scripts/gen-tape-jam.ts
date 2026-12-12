/**
 * Builds `src/games/tape-jam/library.ts`: the Tape Jam room library.
 *
 * Run from the repo root:
 *   npx esbuild scripts/gen-tape-jam.ts --bundle --platform=node --format=esm --outfile=/tmp/gen-tape-jam.mjs
 *   node /tmp/gen-tape-jam.mjs
 *
 * Each room is built backwards from an empty floor: tapes come in through
 * their own return slot (the last one home comes in first) and wander to a
 * resting spot, and now and then a tape already inside is shoved somewhere
 * else. Played forwards that is a solution, so every room is solvable. The
 * game's own search then proves the exact par (each tape's exit plus the
 * fewest out-of-the-way drags) and keeps rooms in each difficulty's range.
 * Seeded, so re-running it writes the same file.
 */
import { writeFileSync } from 'node:fs';
import { Rng } from '../src/utils/seededRandom';
import { closure, encodeRoom, exitPath, exitSlot, movePiece, occupancy, reachable, solve, type Piece, type Room, type Side, type Slot } from '../src/games/tape-jam/engine';

type Difficulty = 'easy' | 'medium' | 'hard';

interface Plan {
  W: number;
  H: number;
  colors: number;
  pieces: [number, number];
  walls: [number, number];
  /** Shoves of tapes already inside (an upper bound on the relocations needed). */
  shoves: [number, number];
  /** Relocations the room must need (exact). */
  relocations: [number, number];
  /** At most this share of the tapes can leave right away. */
  openShare: number;
  count: number;
}

const PLAN: Record<Difficulty, Plan> = {
  easy: { W: 6, H: 6, colors: 3, pieces: [6, 7], walls: [0, 0], shoves: [0, 1], relocations: [0, 1], openShare: 0.5, count: 120 },
  medium: { W: 6, H: 6, colors: 4, pieces: [8, 9], walls: [0, 1], shoves: [1, 3], relocations: [1, 2], openShare: 0.35, count: 120 },
  hard: { W: 7, H: 7, colors: 5, pieces: [10, 12], walls: [1, 2], shoves: [3, 5], relocations: [2, 3], openShare: 0.3, count: 120 },
};

/** Tape shapes (w × h) and how often they come up. */
const SHAPES: { w: number; h: number; weight: number }[] = [
  { w: 2, h: 1, weight: 4 },
  { w: 1, h: 2, weight: 4 },
  { w: 3, h: 1, weight: 1.5 },
  { w: 1, h: 3, weight: 1.5 },
  { w: 2, h: 2, weight: 1.2 },
];
const SIDES: Side[] = ['n', 'e', 's', 'w'];

function weighted<T extends { weight: number }>(rng: Rng, list: T[]): T {
  let roll = rng.next() * list.reduce((s, x) => s + x.weight, 0);
  for (const x of list) {
    roll -= x.weight;
    if (roll < 0) return x;
  }
  return list[list.length - 1];
}

function makeSlots(rng: Rng, plan: Plan): Slot[] | null {
  const slots: Slot[] = [];
  for (let color = 0; color < plan.colors; color++) {
    let placed = false;
    for (let attempt = 0; attempt < 40 && !placed; attempt++) {
      const side = rng.pick(SIDES);
      const span = side === 'n' || side === 's' ? plan.W : plan.H;
      const len = rng.pick([1, 1, 2, 2, 2, 3]);
      const at = rng.int(0, span - len);
      // Keep slots on one wall apart, so each reads as its own opening.
      if (slots.some((s) => s.side === side && at < s.at + s.len + 1 && s.at < at + len + 1)) continue;
      slots.push({ side, at, len, color });
      placed = true;
    }
    if (!placed) return null;
  }
  return slots;
}

/** Spots right against a slot where a tape of this shape could leave. */
function entries(room: Room, shape: { w: number; h: number; color: number }): number[] {
  const out: number[] = [];
  for (let r = 0; r + shape.h <= room.H; r++) for (let c = 0; c + shape.w <= room.W; c++) if (exitSlot(room, shape, r, c) >= 0) out.push(r * room.W + c);
  return out;
}

function fitsFree(room: Room, shape: { w: number; h: number }, anchor: number): boolean {
  const g = occupancy(room);
  const r = Math.floor(anchor / room.W);
  const c = anchor % room.W;
  for (let y = r; y < r + shape.h; y++) for (let x = c; x < c + shape.w; x++) if (g[y * room.W + x] !== -1) return false;
  return true;
}

/** A random spot the piece can slide to that isn't against its own slot, preferring far ones. */
function wander(rng: Rng, room: Room, i: number): number | null {
  const p = room.pieces[i];
  const spots = [...reachable(room, i).keys()].filter((a) => exitSlot(room, p, Math.floor(a / room.W), a % room.W) < 0 && a !== p.r * room.W + p.c);
  if (!spots.length) return null;
  const here = [p.r, p.c];
  spots.sort((a, b) => {
    const da = Math.abs(Math.floor(a / room.W) - here[0]) + Math.abs((a % room.W) - here[1]);
    const db = Math.abs(Math.floor(b / room.W) - here[0]) + Math.abs((b % room.W) - here[1]);
    return db - da;
  });
  return spots[Math.min(spots.length - 1, Math.floor(rng.next() * rng.next() * spots.length))];
}

function build(rng: Rng, plan: Plan): { room: Room; par: number } | null {
  const slots = makeSlots(rng, plan);
  if (!slots) return null;
  const walls: number[] = [];
  const wallCount = rng.int(plan.walls[0], plan.walls[1]);
  while (walls.length < wallCount) {
    const cell = rng.int(1, plan.H - 2) * plan.W + rng.int(1, plan.W - 2);
    if (!walls.includes(cell)) walls.push(cell);
  }
  let room: Room = { W: plan.W, H: plan.H, walls, pieces: [], slots };
  const target = rng.int(plan.pieces[0], plan.pieces[1]);
  const shoves = rng.int(plan.shoves[0], plan.shoves[1]);
  // Spread the shoves over the build (after a few tapes are in).
  const shoveAt = new Set<number>();
  while (shoveAt.size < shoves) shoveAt.add(rng.int(Math.min(3, target - 1), target - 1));
  let id = 0;
  for (let k = 0; k < target; k++) {
    const color = k < plan.colors ? k : rng.int(0, plan.colors - 1);
    const slot = slots.find((s) => s.color === color)!;
    const along = slot.side === 'n' || slot.side === 's' ? 'w' : 'h';
    const shapes = SHAPES.filter((s) => s[along] <= slot.len);
    let placed = false;
    for (let attempt = 0; attempt < 12 && !placed; attempt++) {
      const shape = { ...weighted(rng, shapes), color };
      const doors = entries(room, shape).filter((a) => fitsFree(room, shape, a));
      if (!doors.length) continue;
      const door = rng.pick(doors);
      const piece: Piece = { id: id++, r: Math.floor(door / room.W), c: door % room.W, w: shape.w, h: shape.h, color };
      const withIt: Room = { ...room, pieces: [...room.pieces, piece] };
      const spot = wander(rng, withIt, withIt.pieces.length - 1);
      if (spot === null) continue;
      room = movePiece(withIt, withIt.pieces.length - 1, spot);
      placed = true;
    }
    if (!placed) return null;
    if (shoveAt.has(k)) {
      const i = rng.int(0, room.pieces.length - 1);
      const spot = wander(rng, room, i);
      if (spot !== null) room = movePiece(room, i, spot);
    }
  }
  // Fresh ids in reading order.
  room = { ...room, pieces: room.pieces.map((p, i) => ({ ...p, id: i })) };
  const open = room.pieces.filter((_, i) => exitPath(room, i)).length;
  if (open > Math.max(1, Math.round(room.pieces.length * plan.openShare))) return null;
  // Easy rooms that clear with no relocations still need some ordering.
  if (plan.relocations[1] === 0 && closure(room).room.pieces.length) return null;
  const sol = solve(room, plan.relocations[1], 400000);
  if (!sol || sol.relocations < plan.relocations[0]) return null;
  return { room, par: room.pieces.length + sol.relocations };
}

const out: Record<Difficulty, string[]> = { easy: [], medium: [], hard: [] };
for (const diff of ['easy', 'medium', 'hard'] as Difficulty[]) {
  const plan = PLAN[diff];
  const rng = new Rng(0x4e64 + diff.length * 7919);
  const seen = new Set<string>();
  const started = Date.now();
  let tries = 0;
  const byRelocations: Record<number, number> = {};
  while (out[diff].length < plan.count) {
    tries++;
    const built = build(rng, plan);
    if (!built) continue;
    const code = encodeRoom(built.room, built.par);
    if (seen.has(code)) continue;
    seen.add(code);
    out[diff].push(code);
    const rel = built.par - built.room.pieces.length;
    byRelocations[rel] = (byRelocations[rel] ?? 0) + 1;
    if (out[diff].length % 20 === 0) console.log(`${diff}: ${out[diff].length}/${plan.count} (${tries} tries, ${((Date.now() - started) / 1000).toFixed(1)}s)`, JSON.stringify(byRelocations));
  }
}

const lines = (list: string[]) => list.map((b) => `    '${b}',`).join('\n');
writeFileSync(
  'src/games/tape-jam/library.ts',
  `/**
 * Tape Jam room library — generated by \`scripts/gen-tape-jam.ts\`; don't edit
 * by hand. Each room is \`WxH;walls;pieces;slots;par\` (see \`decodeRoom\`).
 * Relocations needed beyond one move per tape: easy ${PLAN.easy.relocations.join('–')},
 * medium ${PLAN.medium.relocations.join('–')}, hard ${PLAN.hard.relocations.join('–')}.
 */
export const LIBRARY: Record<'easy' | 'medium' | 'hard', readonly string[]> = {
  easy: [
${lines(out.easy)}
  ],
  medium: [
${lines(out.medium)}
  ],
  hard: [
${lines(out.hard)}
  ],
};
`,
);
console.log('wrote library.ts');
