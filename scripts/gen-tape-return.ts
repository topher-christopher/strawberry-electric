/**
 * Builds `src/games/tape-return/library.ts`: the Tape Return puzzle library.
 *
 * Run from the repo root:
 *   npx esbuild scripts/gen-tape-return.ts --bundle --platform=node --format=esm --outfile=/tmp/gen-tape-return.mjs
 *   node /tmp/gen-tape-return.mjs
 *
 * Hill climb: start from a random board, keep nudging it (add a tape, take
 * one away, swap one) and keep every nudge that leaves the puzzle at least as
 * long, restarting from scratch when it stalls. Each board is scored by
 * mapping its whole space with the game's own solver, so every saved board is
 * a proven position exactly `par` moves from free. Seeded, so re-running it
 * writes the same file.
 */
import { writeFileSync } from 'node:fs';
import { Rng } from '../src/utils/seededRandom';
import { EXIT_ROW, HERO_GOAL_COL, SIZE, SPACE_CAP, boardToString, cellsOf, mapSpace, type Tape } from '../src/games/tape-return/engine';

type Difficulty = 'easy' | 'medium' | 'hard';

const PLAN: Record<Difficulty, { par: [number, number]; count: number; pieces: [number, number] }> = {
  easy: { par: [5, 8], count: 300, pieces: [7, 9] },
  medium: { par: [11, 16], count: 300, pieces: [9, 11] },
  hard: { par: [19, 32], count: 300, pieces: [11, 13] },
};
const MAX_TAPES = 14;
const PATIENCE = 80;
const CLIMB_BUDGET = 3_000_000;

function addTape(rng: Rng, tapes: Tape[], id: number): Tape[] | null {
  const grid = new Array<boolean>(SIZE * SIZE).fill(false);
  for (const t of tapes) for (const [r, c] of cellsOf(t)) grid[r * SIZE + c] = true;
  for (let attempt = 0; attempt < 60; attempt++) {
    const dir = rng.bool(0.55) ? 'v' : 'h';
    const len = rng.bool(0.28) ? 3 : 2;
    const row = dir === 'h' ? rng.int(0, SIZE - 1) : rng.int(0, SIZE - len);
    const col = dir === 'h' ? rng.int(0, SIZE - len) : rng.int(0, SIZE - 1);
    if (dir === 'h' && row === EXIT_ROW) continue;
    const t: Tape = { id, dir, len, row, col, label: 0 };
    if (cellsOf(t).some(([r, c]) => grid[r * SIZE + c])) continue;
    return [...tapes, t];
  }
  return null;
}

function randomBoard(rng: Rng, count: number): Tape[] {
  let tapes: Tape[] = [{ id: 0, dir: 'h', len: 2, row: EXIT_ROW, col: HERO_GOAL_COL, label: 0, hero: true }];
  for (let i = 1; i <= count; i++) tapes = addTape(rng, tapes, i) ?? tapes;
  return tapes;
}

function mutate(rng: Rng, tapes: Tape[], nextId: number): Tape[] | null {
  const others = tapes.length - 1;
  const roll = rng.next();
  if ((roll < 0.34 && others < MAX_TAPES) || others < 4) return addTape(rng, tapes, nextId);
  const victim = rng.int(1, others);
  const without = tapes.filter((_, i) => i !== victim);
  if (roll < 0.6) return without;
  return addTape(rng, without, nextId);
}

/** One climb: a board somewhere in [lo, hi] moves from free, or null if it stalls. */
function climb(rng: Rng, plan: (typeof PLAN)[Difficulty]): string | null {
  const [lo, hi] = plan.par;
  let current: { tapes: Tape[]; par: number } | null = null;
  let stale = 0;
  let spent = 0;
  let nextId = 100;
  while (spent < CLIMB_BUDGET && stale < PATIENCE) {
    const candidate = current ? mutate(rng, current.tapes, nextId++) : randomBoard(rng, rng.int(plan.pieces[0], plan.pieces[1]));
    stale++;
    if (!candidate) continue;
    const space = mapSpace(candidate, SPACE_CAP);
    spent += space ? space.codes.length : SPACE_CAP;
    if (!space) continue;
    const top = Math.max(...space.dist);
    if (top === 0 || (current && top < current.par)) continue;
    if (!current || top > current.par) stale = 0;
    const at = space.dist.indexOf(top);
    current = { tapes: candidate.map((t) => t), par: top };
    // Re-anchor the board at its hardest position so later nudges start there.
    current.tapes = positionAt(candidate, space.codes[at]);
    if (top >= lo) {
      const want = Math.min(top, rng.int(lo, hi));
      const idx = space.dist.indexOf(want);
      return boardToString(positionAt(candidate, space.codes[idx]));
    }
  }
  return null;
}

function positionAt(tapes: Tape[], code: number): Tape[] {
  return tapes.map((t, i) => {
    const v = Math.floor(code / 5 ** i) % 5;
    return t.dir === 'h' ? { ...t, col: v } : { ...t, row: v };
  });
}

const out: Record<Difficulty, string[]> = { easy: [], medium: [], hard: [] };
for (const diff of ['easy', 'medium', 'hard'] as Difficulty[]) {
  const plan = PLAN[diff];
  const rng = new Rng(0x7a9e + diff.length * 977);
  const seen = new Set<string>();
  const started = Date.now();
  let climbs = 0;
  while (out[diff].length < plan.count) {
    climbs++;
    const board = climb(rng, plan);
    if (!board || seen.has(board)) continue;
    seen.add(board);
    out[diff].push(board);
    if (out[diff].length % 20 === 0) console.log(`${diff}: ${out[diff].length}/${plan.count} (${climbs} climbs, ${((Date.now() - started) / 1000).toFixed(1)}s)`);
  }
}

const lines = (list: string[]) => list.map((b) => `    '${b}',`).join('\n');
writeFileSync(
  'src/games/tape-return/library.ts',
  `/**
 * Tape Return puzzle library — generated by \`scripts/gen-tape-return.ts\`; don't edit
 * by hand. Each board is 36 characters, row by row: \`.\` empty, \`A\` the
 * Strawberry Electric tape (exit row ${EXIT_ROW}), \`B\`… rentals. Pars: easy
 * ${PLAN.easy.par.join('–')}, medium ${PLAN.medium.par.join('–')}, hard ${PLAN.hard.par.join('–')} moves.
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
