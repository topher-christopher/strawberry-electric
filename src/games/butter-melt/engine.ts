/**
 * Butter Melt — a rolling-block puzzle. A 1×1×2 stick of butter tips, rolls
 * and stands back up across floating butcher-block tiles; stand it upright on
 * the skillet hole to win.
 *
 * Falls (v1.7): a roll that tips the stick off the board, stands it on a
 * saltine (it cracks) or pulls a bridge out from under it drops the butter.
 * There's no fail screen: the stick pops back where it was, the fall counts as
 * a move, and each one takes `FALL_COST` points off the finish. (v1.6 simply
 * refused those rolls.) A pat bumping into the other pat still just wobbles.
 *
 * Boards come from a library built offline by `scripts/gen-butter-melt.ts`.
 * Every library board is proven by the solver below: solvable, with an exact
 * par, and with no dead ends (every position you can reach can still reach
 * the skillet), so a run can never get stuck. At deal time the seed picks a
 * board and one of its eight rotations/mirrors.
 */
import type { GameEngine } from '@/games/types';
import { timeBonus } from '@/games/types';
import type { Rng } from '@/utils/seededRandom';
import { LIBRARY } from './library';

/*
 * Tiles, one character per cell, row by row:
 *   .  empty           #  butcher block      G  skillet hole (goal)
 *   %  saltine (no standing)                  K  butter knife (splits the stick)
 *   1–4 soft button: anything pressing it toggles bridge group 1–4
 *   5–8 heavy scale: only the whole stick standing on it toggles group 1–4
 *   A–D bridge in group 1–4, there at the start   a–d  bridge, missing at the start
 */
export interface Level {
  w: number;
  h: number;
  tiles: string;
  /** Cell the stick starts on, standing. */
  start: number;
  /** Where the knife drops the two pats. */
  split?: [number, number];
}

export type Dir = 'n' | 'e' | 's' | 'w';
export const DIRS: Dir[] = ['n', 'e', 's', 'w'];
const DR: Record<Dir, number> = { n: -1, e: 0, s: 1, w: 0 };
const DC: Record<Dir, number> = { n: 0, e: 1, s: 0, w: -1 };

/** `x`: lying east–west over (r,c)+(r,c+1). `y`: lying north–south over (r,c)+(r+1,c). */
export interface Stick {
  kind: 'stick';
  r: number;
  c: number;
  o: 'up' | 'x' | 'y';
}
/** Two 1×1 pats after the knife; `active` is the one the pad moves. */
export interface Pats {
  kind: 'pats';
  a: number;
  b: number;
  active: 0 | 1;
}
export interface Pose {
  block: Stick | Pats;
  /** Bridge groups flipped from their starting state (bit g = group g+1). */
  toggled: number;
}

export type ButterOptions = { difficulty: 'easy' | 'medium' | 'hard' };

export interface ButterState {
  level: Level;
  pose: Pose;
  /** Cells the butter has touched (the glossy sheen trail). */
  visited: number[];
  par: number;
  difficulty: ButterOptions['difficulty'];
  won: boolean;
  /** Times the butter fell off (or through) the board this run. */
  falls: number;
}

/* ------------------------------------------------------------------ */
/* Rules                                                               */
/* ------------------------------------------------------------------ */

export function parseLevel(code: string): Level {
  const [rows, start, split] = code.split('|');
  const lines = rows.split('/');
  const w = lines[0].length;
  const level: Level = { w, h: lines.length, tiles: lines.join(''), start: Number(start) };
  if (split) {
    const [a, b] = split.split(',').map(Number);
    level.split = [a, b];
  }
  return level;
}

export function levelToCode(l: Level): string {
  const rows = Array.from({ length: l.h }, (_, r) => l.tiles.slice(r * l.w, (r + 1) * l.w)).join('/');
  return `${rows}|${l.start}${l.split ? `|${l.split.join(',')}` : ''}`;
}

const isSoft = (ch: string) => ch >= '1' && ch <= '4';
const isHeavy = (ch: string) => ch >= '5' && ch <= '8';
export const switchGroup = (ch: string) => (isSoft(ch) ? ch.charCodeAt(0) - 49 : isHeavy(ch) ? ch.charCodeAt(0) - 53 : -1);
export const bridgeGroup = (ch: string) => (ch >= 'A' && ch <= 'D' ? ch.charCodeAt(0) - 65 : ch >= 'a' && ch <= 'd' ? ch.charCodeAt(0) - 97 : -1);
export const tileKind = (ch: string): 'void' | 'block' | 'goal' | 'cracker' | 'knife' | 'soft' | 'heavy' | 'bridge' =>
  ch === '.' ? 'void' : ch === 'G' ? 'goal' : ch === '%' ? 'cracker' : ch === 'K' ? 'knife' : isSoft(ch) ? 'soft' : isHeavy(ch) ? 'heavy' : bridgeGroup(ch) >= 0 ? 'bridge' : 'block';

/** Is a bridge tile there right now? */
export function bridgeUp(ch: string, toggled: number): boolean {
  const g = bridgeGroup(ch);
  if (g < 0) return false;
  const startsUp = ch <= 'D';
  return startsUp !== Boolean(toggled & (1 << g));
}

function solid(l: Level, cell: number, toggled: number): boolean {
  if (cell < 0) return false;
  const ch = l.tiles[cell];
  if (ch === undefined || ch === '.') return false;
  return bridgeGroup(ch) < 0 || bridgeUp(ch, toggled);
}

const cellAt = (l: Level, r: number, c: number) => (r < 0 || c < 0 || r >= l.h || c >= l.w ? -1 : r * l.w + c);

export function stickCells(l: Level, s: Stick): number[] {
  if (s.o === 'up') return [cellAt(l, s.r, s.c)];
  if (s.o === 'x') return [cellAt(l, s.r, s.c), cellAt(l, s.r, s.c + 1)];
  return [cellAt(l, s.r, s.c), cellAt(l, s.r + 1, s.c)];
}

export function blockCells(l: Level, b: Stick | Pats): number[] {
  return b.kind === 'stick' ? stickCells(l, b) : [b.a, b.b];
}

function rollStick(s: Stick, d: Dir): Stick {
  const { r, c } = s;
  if (s.o === 'up') {
    if (d === 'n') return { kind: 'stick', r: r - 2, c, o: 'y' };
    if (d === 's') return { kind: 'stick', r: r + 1, c, o: 'y' };
    if (d === 'e') return { kind: 'stick', r, c: c + 1, o: 'x' };
    return { kind: 'stick', r, c: c - 2, o: 'x' };
  }
  if (s.o === 'x') {
    if (d === 'n') return { kind: 'stick', r: r - 1, c, o: 'x' };
    if (d === 's') return { kind: 'stick', r: r + 1, c, o: 'x' };
    if (d === 'e') return { kind: 'stick', r, c: c + 2, o: 'up' };
    return { kind: 'stick', r, c: c - 1, o: 'up' };
  }
  if (d === 'n') return { kind: 'stick', r: r - 1, c, o: 'up' };
  if (d === 's') return { kind: 'stick', r: r + 2, c, o: 'up' };
  if (d === 'e') return { kind: 'stick', r, c: c + 1, o: 'y' };
  return { kind: 'stick', r, c: c - 1, o: 'y' };
}

/** Bridge groups toggled by a block arriving on `cells` (each group at most once). */
function pressed(l: Level, cells: number[], standing: boolean): number {
  let mask = 0;
  for (const cell of cells) {
    const ch = l.tiles[cell];
    if (isSoft(ch) || (standing && isHeavy(ch))) mask |= 1 << switchGroup(ch);
  }
  return mask;
}

/** Why a roll ended in a fall: off the board, through a saltine, or a bridge pulled away underneath. */
export type FallKind = 'edge' | 'cracker' | 'bridge';

/** Where the butter was when it fell (grid coordinates; can sit partly off the board). */
export type FallGhost = Stick | { kind: 'pat'; r: number; c: number };

export type StepOutcome = { kind: 'ok'; pose: Pose } | { kind: 'fall'; why: FallKind; ghost: FallGhost } | { kind: 'blocked' };

/**
 * One move, with what happened. For pats, `pat` picks which one moves
 * (default: the active one). `blocked` only when a pat would bump into the
 * other pat; every other illegal roll is a fall.
 */
export function stepOutcome(l: Level, pose: Pose, d: Dir, pat?: 0 | 1): StepOutcome {
  const b = pose.block;
  if (b.kind === 'stick') {
    const next = rollStick(b, d);
    const cells = stickCells(l, next);
    if (cells.some((cell) => !solid(l, cell, pose.toggled))) return { kind: 'fall', why: 'edge', ghost: next };
    const standing = next.o === 'up';
    if (standing && l.tiles[cells[0]] === '%') return { kind: 'fall', why: 'cracker', ghost: next };
    const toggled = pose.toggled ^ pressed(l, cells, standing);
    if (cells.some((cell) => !solid(l, cell, toggled))) return { kind: 'fall', why: 'bridge', ghost: next };
    if (standing && l.tiles[cells[0]] === 'K' && l.split) {
      const [a, c2] = l.split;
      if (!solid(l, a, toggled) || !solid(l, c2, toggled)) return { kind: 'fall', why: 'bridge', ghost: next };
      return { kind: 'ok', pose: { block: { kind: 'pats', a, b: c2, active: 0 }, toggled } };
    }
    return { kind: 'ok', pose: { block: next, toggled } };
  }
  const who = pat ?? b.active;
  const from = who === 0 ? b.a : b.b;
  const other = who === 0 ? b.b : b.a;
  const r = Math.floor(from / l.w) + DR[d];
  const c = (from % l.w) + DC[d];
  const to = cellAt(l, r, c);
  const ghost: FallGhost = { kind: 'pat', r, c };
  if (to === other) return { kind: 'blocked' };
  if (to < 0 || !solid(l, to, pose.toggled)) return { kind: 'fall', why: 'edge', ghost };
  const toggled = pose.toggled ^ pressed(l, [to], false);
  if (!solid(l, to, toggled) || !solid(l, other, toggled)) return { kind: 'fall', why: 'bridge', ghost };
  // Pats side by side squish back into one stick.
  const tr = Math.floor(to / l.w);
  const tc = to % l.w;
  const or = Math.floor(other / l.w);
  const oc = other % l.w;
  if (tr === or && Math.abs(tc - oc) === 1) return { kind: 'ok', pose: { block: { kind: 'stick', r: tr, c: Math.min(tc, oc), o: 'x' }, toggled } };
  if (tc === oc && Math.abs(tr - or) === 1) return { kind: 'ok', pose: { block: { kind: 'stick', r: Math.min(tr, or), c: tc, o: 'y' }, toggled } };
  return { kind: 'ok', pose: { block: who === 0 ? { kind: 'pats', a: to, b: other, active: 0 } : { kind: 'pats', a: other, b: to, active: 1 }, toggled } };
}

/** One legal move (what the solver walks): null when it would fall or bump. */
export function step(l: Level, pose: Pose, d: Dir, pat?: 0 | 1): Pose | null {
  const out = stepOutcome(l, pose, d, pat);
  return out.kind === 'ok' ? out.pose : null;
}

export function isWin(l: Level, pose: Pose): boolean {
  const b = pose.block;
  return b.kind === 'stick' && b.o === 'up' && l.tiles[cellAt(l, b.r, b.c)] === 'G';
}

/* ------------------------------------------------------------------ */
/* Solver                                                              */
/* ------------------------------------------------------------------ */

export interface Move {
  dir: Dir;
  /** For pats: which one moves. */
  pat?: 0 | 1;
}

/** A number per position (the active pat doesn't matter: switching is free). */
function keyOf(l: Level, p: Pose): number {
  const n = l.w * l.h;
  const b = p.block;
  const inner = b.kind === 'stick' ? cellAt(l, b.r, b.c) * 3 + (b.o === 'up' ? 0 : b.o === 'x' ? 1 : 2) : 3 * n + Math.min(b.a, b.b) * n + Math.max(b.a, b.b);
  return p.toggled * (3 * n + n * n) + inner;
}

function movesFrom(p: Pose): Move[] {
  if (p.block.kind === 'stick') return DIRS.map((dir) => ({ dir }));
  return DIRS.flatMap((dir) => [{ dir, pat: 0 as const }, { dir, pat: 1 as const }]);
}

/** Shortest solution from `pose`: its length and first move. */
export function solveFrom(l: Level, pose: Pose, limit = 200000): { moves: number; first: Move | null } | null {
  if (isWin(l, pose)) return { moves: 0, first: null };
  const seen = new Set<number>([keyOf(l, pose)]);
  let frontier: { pose: Pose; first: Move | null }[] = [{ pose, first: null }];
  for (let depth = 1; frontier.length && seen.size < limit; depth++) {
    const next: typeof frontier = [];
    for (const f of frontier) {
      for (const m of movesFrom(f.pose)) {
        const n = step(l, f.pose, m.dir, m.pat);
        if (!n) continue;
        const k = keyOf(l, n);
        if (seen.has(k)) continue;
        seen.add(k);
        const first = f.first ?? m;
        if (isWin(l, n)) return { moves: depth, first };
        next.push({ pose: n, first });
      }
    }
    frontier = next;
  }
  return null;
}

export const startPose = (l: Level): Pose => ({ block: { kind: 'stick', r: Math.floor(l.start / l.w), c: l.start % l.w, o: 'up' }, toggled: 0 });

/**
 * Map every position reachable from the start. `par`: fewest moves to win
 * (-1: unsolvable). `deadEnds`: reachable positions that can no longer win.
 */
export function analyze(l: Level, cap = 60000): { par: number; deadEnds: number; states: number } {
  const start = startPose(l);
  const index = new Map<number, number>([[keyOf(l, start), 0]]);
  const poses: Pose[] = [start];
  const preds: number[][] = [[]];
  const wins: number[] = [];
  const dist: number[] = [0];
  for (let i = 0; i < poses.length; i++) {
    if (poses.length > cap) return { par: -1, deadEnds: -1, states: poses.length };
    if (isWin(l, poses[i])) {
      wins.push(i);
      continue; // the run ends here
    }
    for (const m of movesFrom(poses[i])) {
      const n = step(l, poses[i], m.dir, m.pat);
      if (!n) continue;
      const k = keyOf(l, n);
      let j = index.get(k);
      if (j === undefined) {
        j = poses.length;
        index.set(k, j);
        poses.push(n);
        preds.push([]);
        dist.push(dist[i] + 1);
      }
      preds[j].push(i);
    }
  }
  if (!wins.length) return { par: -1, deadEnds: poses.length, states: poses.length };
  const canWin = new Uint8Array(poses.length);
  const queue = [...wins];
  wins.forEach((i) => (canWin[i] = 1));
  while (queue.length) {
    const i = queue.pop()!;
    for (const j of preds[i]) if (!canWin[j]) {
      canWin[j] = 1;
      queue.push(j);
    }
  }
  let deadEnds = 0;
  for (let i = 0; i < poses.length; i++) if (!canWin[i]) deadEnds++;
  return { par: Math.min(...wins.map((i) => dist[i])), deadEnds, states: poses.length };
}

/* ------------------------------------------------------------------ */
/* Symmetry                                                            */
/* ------------------------------------------------------------------ */

/** One of the 8 rotations/mirrors of a board (0 = as stored). */
export function transformLevel(l: Level, t: number): Level {
  const turn = t % 4;
  const mirror = t >= 4;
  const w = turn % 2 ? l.h : l.w;
  const h = turn % 2 ? l.w : l.h;
  const map = (cell: number) => {
    let r = Math.floor(cell / l.w);
    let c = cell % l.w;
    if (mirror) c = l.w - 1 - c;
    let rr = r;
    let cc = c;
    let W = l.w;
    let H = l.h;
    for (let i = 0; i < turn; i++) {
      // rotate 90° clockwise
      const nr = cc;
      const nc = H - 1 - rr;
      rr = nr;
      cc = nc;
      const tmp = W;
      W = H;
      H = tmp;
    }
    r = rr;
    c = cc;
    return r * w + c;
  };
  const tiles = new Array<string>(w * h).fill('.');
  for (let i = 0; i < l.tiles.length; i++) tiles[map(i)] = l.tiles[i];
  return { w, h, tiles: tiles.join(''), start: map(l.start), ...(l.split ? { split: [map(l.split[0]), map(l.split[1])] as [number, number] } : {}) };
}

/* ------------------------------------------------------------------ */
/* Engine                                                              */
/* ------------------------------------------------------------------ */

export type Attempt = { kind: 'moved'; next: ButterState } | { kind: 'fell'; next: ButterState; why: FallKind; ghost: FallGhost };

/**
 * Try a roll. A fall counts (one move, `FALL_COST` points off at the end) and
 * the butter comes back right where it was. Null when nothing happens (a pat
 * bumping the other pat, or the board is already won).
 */
export function attempt(state: ButterState, d: Dir): Attempt | null {
  if (state.won) return null;
  const out = stepOutcome(state.level, state.pose, d);
  if (out.kind === 'blocked') return null;
  if (out.kind === 'fall') return { kind: 'fell', next: { ...state, falls: (state.falls ?? 0) + 1 }, why: out.why, ghost: out.ghost };
  const pose = out.pose;
  const cells = blockCells(state.level, pose.block);
  const visited = cells.some((c) => !state.visited.includes(c)) ? [...new Set([...state.visited, ...cells])] : state.visited;
  return { kind: 'moved', next: { ...state, pose, visited, won: isWin(state.level, pose) } };
}

/** A safe roll only (null for a fall or a bump). */
export function move(state: ButterState, d: Dir): ButterState | null {
  const a = attempt(state, d);
  return a?.kind === 'moved' ? a.next : null;
}

/** Swap which pat the pad moves (free: not a move). */
export function switchPat(state: ButterState): ButterState | null {
  const b = state.pose.block;
  if (b.kind !== 'pats') return null;
  return { ...state, pose: { ...state.pose, block: { ...b, active: b.active ? 0 : 1 } } };
}

export function selectPat(state: ButterState, which: 0 | 1): ButterState | null {
  const b = state.pose.block;
  if (b.kind !== 'pats' || b.active === which) return null;
  return { ...state, pose: { ...state.pose, block: { ...b, active: which } } };
}

const BASE = { easy: 500, medium: 700, hard: 900 } as const;
const PAR_POINTS = 30;
const PERFECT = 500;
const OVER_PAR = 30;
/** Points off the finish for every fall. */
export const FALL_COST = 75;
const LABEL = { easy: 'Easy', medium: 'Medium', hard: 'Hard' } as const;

export const butterEngine: GameEngine<ButterState, ButterOptions> = {
  id: 'butter-melt',
  saveVersion: 2,
  defaultOptions: { difficulty: 'medium' },
  optionDefs: [
    {
      key: 'difficulty',
      label: 'Butter',
      choices: [
        { value: 'easy', label: 'Soft' },
        { value: 'medium', label: 'Room temp' },
        { value: 'hard', label: 'Fridge cold' },
      ],
    },
  ],
  create(rng: Rng, { difficulty }) {
    const level = transformLevel(parseLevel(rng.pick(LIBRARY[difficulty])), rng.int(0, 7));
    const par = solveFrom(level, startPose(level))?.moves ?? 0;
    return { level, pose: startPose(level), visited: [level.start], par, difficulty, won: false, falls: 0 };
  },
  status: (s) => (s.won ? 'won' : 'playing'),
  score: (s) => (s.won ? Math.max(0, BASE[s.difficulty] + s.par * PAR_POINTS - (s.falls ?? 0) * FALL_COST) : 0),
  finalize(s, { seconds, moves, cleared }) {
    if (!cleared) return { score: 0, metrics: [], headline: { label: 'Moves', value: moves, format: 'int', detail: `par ${s.par}`, hintCheck: true } };
    const over = Math.max(0, moves - s.par);
    const efficiency = over === 0 ? PERFECT : Math.max(0, PERFECT - 100 - over * OVER_PAR);
    const falls = s.falls ?? 0;
    const score = Math.max(0, BASE[s.difficulty] + s.par * PAR_POINTS + efficiency + timeBonus(seconds, 30 + s.par * 6, 300) - falls * FALL_COST);
    return {
      score,
      metrics: [{ key: `fewest-moves-${s.difficulty}`, label: `Fewest Moves (${LABEL[s.difficulty]})`, value: moves, better: 'lower', format: 'int' }],
      flags: [...(over === 0 ? ['par'] : []), ...(falls === 0 ? ['no-fall'] : [])],
      headline: { label: 'Moves', value: moves, format: 'int', detail: `par ${s.par}`, hintCheck: true },
    };
  },
};
