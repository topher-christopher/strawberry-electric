/**
 * Builds `src/games/butter-melt/library.ts`: the Butter Melt board library.
 *
 * Run from the repo root:
 *   npx esbuild scripts/gen-butter-melt.ts --bundle --platform=node --format=esm --outfile=/tmp/gen-butter-melt.mjs
 *   node /tmp/gen-butter-melt.mjs
 *
 * Hill climb: start from a few butcher-block patches joined by strips, keep
 * nudging the board (add/remove tiles, move the skillet or the start, lay
 * saltines, add a button + bridge, a heavy scale or a knife) and keep every
 * nudge that makes the shortest solution at least as long. The game's own
 * solver scores each board, and a board only counts when:
 *   - it is solvable and has NO dead ends (every reachable position can still
 *     reach the skillet), so a run can never get stuck;
 *   - every button / scale / knife on it is needed (with it turned into a
 *     plain tile the board gets impossible or shorter), so nothing is decoration.
 * Seeded, so re-running it writes the same file.
 */
import { writeFileSync } from 'node:fs';
import { Rng } from '../src/utils/seededRandom';
import { DIRS, analyze, blockCells, isWin, levelToCode, startPose, step, type Level, type Pose } from '../src/games/butter-melt/engine';

type Difficulty = 'easy' | 'medium' | 'hard';

interface Plan {
  w: number;
  h: number;
  par: [number, number];
  maxTiles: number;
  count: number;
  crackers: boolean;
  buttons: number;
  heavy: boolean;
  knife: boolean;
}

const PLAN: Record<Difficulty, Plan> = {
  easy: { w: 8, h: 6, par: [8, 14], maxTiles: 28, count: 60, crackers: true, buttons: 0, heavy: false, knife: false },
  medium: { w: 9, h: 7, par: [15, 26], maxTiles: 38, count: 60, crackers: true, buttons: 1, heavy: false, knife: false },
  hard: { w: 10, h: 7, par: [24, 44], maxTiles: 46, count: 60, crackers: true, buttons: 2, heavy: true, knife: true },
};

const CLIMB_STEPS = 700;
const PATIENCE = 160;

interface Board {
  w: number;
  h: number;
  t: string[];
  start: number;
  split?: [number, number];
}

const toLevel = (b: Board): Level => ({ w: b.w, h: b.h, tiles: b.t.join(''), start: b.start, ...(b.split ? { split: b.split } : {}) });
const clone = (b: Board): Board => ({ ...b, t: b.t.slice(), ...(b.split ? { split: [...b.split] as [number, number] } : {}) });
const tileCount = (b: Board) => b.t.filter((ch) => ch !== '.').length;
const neighbours = (b: Board, i: number) => {
  const r = Math.floor(i / b.w);
  const c = i % b.w;
  return [r > 0 ? i - b.w : -1, c < b.w - 1 ? i + 1 : -1, r < b.h - 1 ? i + b.w : -1, c > 0 ? i - 1 : -1].filter((x) => x >= 0);
};
const plainCells = (b: Board) => b.t.map((ch, i) => (ch === '#' && i !== b.start && !(b.split && b.split.includes(i)) ? i : -1)).filter((i) => i >= 0);

function fillRect(b: Board, r0: number, c0: number, hh: number, ww: number) {
  for (let r = r0; r < Math.min(b.h, r0 + hh); r++) for (let c = c0; c < Math.min(b.w, c0 + ww); c++) if (b.t[r * b.w + c] === '.') b.t[r * b.w + c] = '#';
}

function strip(b: Board, from: number, to: number) {
  let r = Math.floor(from / b.w);
  let c = from % b.w;
  const tr = Math.floor(to / b.w);
  const tc = to % b.w;
  while (c !== tc) {
    if (b.t[r * b.w + c] === '.') b.t[r * b.w + c] = '#';
    c += Math.sign(tc - c);
  }
  while (r !== tr) {
    if (b.t[r * b.w + c] === '.') b.t[r * b.w + c] = '#';
    r += Math.sign(tr - r);
  }
  if (b.t[r * b.w + c] === '.') b.t[r * b.w + c] = '#';
}

function randomBoard(rng: Rng, p: Plan): Board {
  const b: Board = { w: p.w, h: p.h, t: new Array(p.w * p.h).fill('.'), start: 0 };
  const centers: number[] = [];
  const patches = rng.int(2, 4);
  for (let i = 0; i < patches; i++) {
    const hh = rng.int(2, 3);
    const ww = rng.int(2, 3);
    const r0 = rng.int(0, p.h - hh);
    const c0 = rng.int(0, p.w - ww);
    fillRect(b, r0, c0, hh, ww);
    centers.push((r0 + 1) * p.w + c0 + 1);
  }
  for (let i = 1; i < centers.length; i++) strip(b, centers[i - 1], centers[i]);
  const tiles = b.t.map((ch, i) => (ch === '#' ? i : -1)).filter((i) => i >= 0);
  b.start = rng.pick(tiles);
  const far = tiles.filter((i) => Math.abs(Math.floor(i / p.w) - Math.floor(b.start / p.w)) + Math.abs((i % p.w) - (b.start % p.w)) >= 4);
  b.t[rng.pick(far.length ? far : tiles.filter((i) => i !== b.start))] = 'G';
  return b;
}

function mutate(rng: Rng, src: Board, p: Plan): Board | null {
  const b = clone(src);
  const roll = rng.int(0, 11);
  const plain = plainCells(b);
  switch (roll) {
    case 0:
    case 1: {
      // grow a tile next to the board
      const edge = b.t.map((ch, i) => (ch === '.' && neighbours(b, i).some((n) => b.t[n] !== '.') ? i : -1)).filter((i) => i >= 0);
      if (!edge.length) return null;
      b.t[rng.pick(edge)] = '#';
      return b;
    }
    case 2:
    case 3: {
      // knock out a plain tile
      if (!plain.length) return null;
      b.t[rng.pick(plain)] = '.';
      return b;
    }
    case 4: {
      // move the skillet
      const g = b.t.indexOf('G');
      if (!plain.length) return null;
      b.t[g] = '#';
      b.t[rng.pick(plain)] = 'G';
      return b;
    }
    case 5: {
      if (!plain.length) return null;
      b.start = rng.pick(plain);
      return b;
    }
    case 6: {
      if (!p.crackers) return null;
      const crackers = b.t.map((ch, i) => (ch === '%' ? i : -1)).filter((i) => i >= 0);
      if (crackers.length && rng.bool(0.4)) b.t[rng.pick(crackers)] = '#';
      else if (plain.length) b.t[rng.pick(plain)] = '%';
      return b;
    }
    case 7:
    case 8: {
      // a button + a bridge over a gap (or take one away)
      if (!p.buttons) return null;
      const groups = new Set(b.t.filter((ch) => ch >= '1' && ch <= '8').map((ch) => (ch.charCodeAt(0) - 49) % 4));
      if (groups.size && rng.bool(0.35)) {
        const g = rng.pick([...groups]);
        b.t = b.t.map((ch) => (ch >= '1' && ch <= '8' && (ch.charCodeAt(0) - 49) % 4 === g ? '#' : ch.toLowerCase() === String.fromCharCode(97 + g) ? '.' : ch));
        return b;
      }
      if (groups.size >= p.buttons || !plain.length) return null;
      const g = [0, 1, 2, 3].find((x) => !groups.has(x))!;
      const gaps = b.t.map((ch, i) => (ch === '.' && neighbours(b, i).filter((n) => b.t[n] !== '.').length >= 2 ? i : -1)).filter((i) => i >= 0);
      if (!gaps.length) return null;
      const first = rng.pick(gaps);
      const startsUp = rng.bool(0.25);
      const bridge = startsUp ? String.fromCharCode(65 + g) : String.fromCharCode(97 + g);
      b.t[first] = bridge;
      const more = neighbours(b, first).filter((n) => b.t[n] === '.');
      if (more.length && rng.bool(0.5)) b.t[rng.pick(more)] = bridge;
      const heavy = p.heavy && rng.bool(0.4);
      b.t[rng.pick(plain)] = String.fromCharCode((heavy ? 53 : 49) + g);
      return b;
    }
    case 9: {
      // move a button
      const buttons = b.t.map((ch, i) => (ch >= '1' && ch <= '8' ? i : -1)).filter((i) => i >= 0);
      if (!buttons.length || !plain.length) return null;
      const from = rng.pick(buttons);
      const to = rng.pick(plain);
      b.t[to] = b.t[from];
      b.t[from] = '#';
      return b;
    }
    case 10:
    case 11: {
      // the knife: place it, move its drop spots, or take it away
      if (!p.knife) return null;
      const k = b.t.indexOf('K');
      if (k >= 0 && rng.bool(0.25)) {
        b.t[k] = '#';
        delete b.split;
        return b;
      }
      if (plain.length < 3) return null;
      if (k < 0) b.t[rng.pick(plain)] = 'K';
      const spots = plainCells(b).filter((i) => b.t[i] === '#');
      const a = rng.pick(spots);
      const rest = spots.filter((i) => i !== a && Math.abs(Math.floor(i / b.w) - Math.floor(a / b.w)) + Math.abs((i % b.w) - (a % b.w)) >= 3);
      if (!rest.length) return null;
      b.split = [a, rng.pick(rest)];
      return b;
    }
  }
  return null;
}

/** Is this button group / the knife needed? Turn it into plain tiles and re-solve. */
function needed(b: Board, par: number, which: 'knife' | number): boolean {
  const plain = clone(b);
  if (which === 'knife') {
    plain.t = plain.t.map((ch) => (ch === 'K' ? '#' : ch));
    delete plain.split;
  } else {
    plain.t = plain.t.map((ch) => (ch >= '1' && ch <= '8' && (ch.charCodeAt(0) - 49) % 4 === which ? '#' : ch));
  }
  const a = analyze(toLevel(plain));
  return a.par < 0 || a.par > par;
}

function allNeeded(b: Board, par: number): boolean {
  const groups = new Set(b.t.filter((ch) => ch >= '1' && ch <= '8').map((ch) => (ch.charCodeAt(0) - 49) % 4));
  return [...groups].every((g) => needed(b, par, g)) && (!b.split || needed(b, par, 'knife'));
}

/** Fitness: the par, or -1 when the board breaks a rule. */
function score(b: Board, p: Plan): number {
  if (b.t[b.start] !== '#' || !b.t.includes('G')) return -1;
  const tiles = tileCount(b);
  if (tiles > p.maxTiles) return -1;
  if (b.t.includes('K') !== Boolean(b.split)) return -1;
  const a = analyze(toLevel(b));
  if (a.par <= 0 || a.deadEnds !== 0) return -1;
  let fit = a.par;
  const groups = new Set(b.t.filter((ch) => ch >= '1' && ch <= '8').map((ch) => (ch.charCodeAt(0) - 49) % 4));
  for (const g of groups) {
    if (!needed(b, a.par, g)) return -1;
    fit += 2;
  }
  if (b.split) {
    if (!needed(b, a.par, 'knife')) return -1;
    fit += 4;
  }
  return fit;
}

function climb(rng: Rng, p: Plan): Board | null {
  let current = randomBoard(rng, p);
  let fit = score(current, p);
  let stale = 0;
  for (let i = 0; i < CLIMB_STEPS && stale < PATIENCE; i++) {
    const next = mutate(rng, current, p);
    if (!next) continue;
    const f = score(next, p);
    stale++;
    if (f < 0 || f < fit) continue;
    if (f > fit) stale = 0;
    current = next;
    fit = f;
  }
  if (fit < 0) return null;
  const a = analyze(toLevel(current));
  if (a.par < p.par[0] || a.par > p.par[1]) return null;
  return current;
}

/** Every cell the butter can ever touch from the start. */
function touched(b: Board): Set<number> {
  const l = toLevel(b);
  const cells = new Set<number>();
  const seen = new Set<string>();
  const queue: Pose[] = [startPose(l)];
  while (queue.length) {
    const pose = queue.pop()!;
    const k = JSON.stringify([pose.block.kind === 'pats' ? [Math.min(pose.block.a, pose.block.b), Math.max(pose.block.a, pose.block.b)] : pose.block, pose.toggled]);
    if (seen.has(k)) continue;
    seen.add(k);
    blockCells(l, pose.block).forEach((c) => cells.add(c));
    if (isWin(l, pose)) continue;
    for (const dir of DIRS) for (const pat of pose.block.kind === 'pats' ? ([0, 1] as const) : [undefined]) {
      const n = step(l, pose, dir, pat);
      if (n) queue.push(n);
    }
  }
  return cells;
}

/**
 * Tidy a finished board: drop tiles the butter can never reach (bridges and
 * buttons included: if nothing can touch them they do nothing), then turn
 * saltines that change nothing back into butcher block, one at a time.
 */
function tidy(b: Board): Board {
  const out = clone(b);
  const used = touched(out);
  out.t = out.t.map((ch, i) => (ch === '.' || used.has(i) ? ch : '.'));
  const base = analyze(toLevel(out));
  for (let i = 0; i < out.t.length; i++) {
    if (out.t[i] !== '%') continue;
    out.t[i] = '#';
    const a = analyze(toLevel(out));
    if (a.par !== base.par || a.deadEnds !== 0 || !allNeeded(out, a.par)) out.t[i] = '%';
  }
  return out;
}

/** Crop empty rows/columns so the board is drawn as big as it can be. */
function crop(b: Board): Board {
  const rows = [...Array(b.h).keys()].filter((r) => b.t.slice(r * b.w, (r + 1) * b.w).some((ch) => ch !== '.'));
  const cols = [...Array(b.w).keys()].filter((c) => rows.some((r) => b.t[r * b.w + c] !== '.'));
  const r0 = rows[0];
  const c0 = cols[0];
  const w = cols[cols.length - 1] - c0 + 1;
  const h = rows[rows.length - 1] - r0 + 1;
  const map = (i: number) => (Math.floor(i / b.w) - r0) * w + ((i % b.w) - c0);
  const t: string[] = [];
  for (let r = r0; r < r0 + h; r++) for (let c = c0; c < c0 + w; c++) t.push(b.t[r * b.w + c]);
  return { w, h, t, start: map(b.start), ...(b.split ? { split: [map(b.split[0]), map(b.split[1])] as [number, number] } : {}) };
}

const out: Record<Difficulty, string[]> = { easy: [], medium: [], hard: [] };
const pars: Record<Difficulty, number[]> = { easy: [], medium: [], hard: [] };
for (const diff of ['easy', 'medium', 'hard'] as Difficulty[]) {
  const p = PLAN[diff];
  const rng = new Rng(0xb077e5 + diff.length * 131);
  const seen = new Set<string>();
  const started = Date.now();
  let climbs = 0;
  while (out[diff].length < p.count) {
    climbs++;
    const b = climb(rng, p);
    if (!b) continue;
    if (diff === 'medium' && !b.t.some((ch) => ch >= '1' && ch <= '8')) continue;
    if (diff === 'hard' && !b.split && !b.t.some((ch) => ch >= '5' && ch <= '8')) continue;
    const tidied = tidy(b);
    const check = analyze(toLevel(tidied));
    if (check.par < p.par[0] || check.par > p.par[1] || check.deadEnds !== 0 || !allNeeded(tidied, check.par)) continue;
    pars[diff].push(check.par);
    const code = levelToCode(toLevel(crop(tidied)));
    if (seen.has(code)) continue;
    seen.add(code);
    out[diff].push(code);
    if (out[diff].length % 10 === 0) console.log(`${diff}: ${out[diff].length}/${p.count} (${climbs} climbs, ${((Date.now() - started) / 1000).toFixed(1)}s)`);
  }
}

const lines = (list: string[]) => list.map((b) => `    '${b}',`).join('\n');
writeFileSync(
  'src/games/butter-melt/library.ts',
  `/**
 * Butter Melt board library — generated by \`scripts/gen-butter-melt.ts\`;
 * don't edit by hand. Each board: rows joined by \`/\`, then \`|start cell\`, then
 * \`|knife drop cells\` when it has a knife (tile key in \`engine.ts\`). Every board
 * is solvable with no dead ends. Pars: easy ${PLAN.easy.par.join('–')}, medium
 * ${PLAN.medium.par.join('–')}, hard ${PLAN.hard.par.join('–')} moves.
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
for (const d of ['easy', 'medium', 'hard'] as Difficulty[]) console.log(d, 'pars', [...pars[d]].sort((a, b) => a - b).join(','));
console.log('wrote library.ts');
