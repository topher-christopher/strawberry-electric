/**
 * Pop Them! 2 (CH 15) — the holographic sticker-sheet sequel. Same one-tap,
 * zero-timer cluster pop and gravity as Pop Them! (which stays untouched),
 * plus:
 *
 *  - Hoard multiplier: a group of 6+ is worth 2× / 4× / 8× / 12× MEGA, shown
 *    live on the board before it's tapped.
 *  - Boosters (Features: Boosters or Both): a 6–8 pop leaves a Zapper (↔ row
 *    or ↕ column) where it was tapped, 9–12 a 3×3 Sticker Bomb, 13+ a
 *    Strawberry Electric Bolt that zaps every sticker of its pattern. Tap a
 *    booster to set it off; a blast that reaches another booster sets that one
 *    off too.
 *  - Chameleon (Features: Chameleon or Both): 5–7 iridescent blank stickers.
 *    A group popped right next to one turns it into that group's pattern.
 *  - Refills: like Pop Them!'s Refill mode, every tap tops the
 *    columns back up from the top out of a seeded reserve, so a game lasts
 *    several minutes instead of seconds.
 *  - Board: Classic Clear (one sheet + a 320-sticker reserve; finish with as
 *    few left as possible) or 3-Wave Cascade (each wave brings a full sheet and
 *    its own 160-sticker reserve; once a wave's reserve is spent, the next wave
 *    drops in on top of what was saved when the sheet drops under 25% full,
 *    after a 15+ pop, or when nothing is left to tap; three waves in all).
 *
 * Pure and deterministic: waves come from a seeded sequence (`seed` + wave +
 * index), so Undo, saves and shared seeds stay exact.
 */
import type { GameEngine } from '@/games/types';
import { mulberry32 } from '@/utils/seededRandom';

export type Booster = 'zap-h' | 'zap-v' | 'bomb' | 'bolt';
export type P2Mode = 'classic' | 'waves';
export type P2Features = 'both' | 'boosters' | 'chameleon';
export type P2Options = { mode: P2Mode; features: P2Features };

export interface P2Tile {
  id: number;
  /** Pattern 0…kinds-1; −1 = a blank Chameleon sticker. Boosters keep the pattern that made them. */
  kind: number;
  fx?: Booster;
}

export interface P2State {
  width: number;
  height: number;
  /** Columns left → right; each lists tiles bottom → top. */
  cols: P2Tile[][];
  score: number;
  /** Most stickers cleared by a single tap (pop + every blast it set off). */
  biggest: number;
  /** Boosters set off this run. */
  boosters: number;
  /** Longest chain of boosters one tap set off. */
  bestChain: number;
  kinds: number;
  /** Which of the 5 sticker designs each pattern wears. */
  palette: number[];
  mode: P2Mode;
  features: P2Features;
  /** Current wave (1–3; Classic stays on 1). */
  wave: number;
  /** Stickers still waiting to drop in from the top (this wave's, in a Cascade). */
  reserve: number;
  seed: number;
  nextId: number;
}

export const P2_SIZE = { width: 8, height: 10 };
export const KINDS = 4;
export const DESIGNS = 5;
export const WAVES = 3;
/** A 3-Wave Cascade sheet under this many stickers (25% full) brings the next wave. */
export const WAVE_FLOOR = Math.round(P2_SIZE.width * P2_SIZE.height * 0.25);
/** A pop this big brings the next wave right away. */
export const MEGA_WAVE_POP = 15;
/** Finishing with this many stickers or fewer counts as a win. */
export const WIN_LEFT = 5;
const BLANKS: [number, number] = [5, 7];
const WAVE_BLANKS = 2;
/** Stickers waiting above the sheet: Classic Clear's one reserve, and each Cascade wave's. */
export const RESERVE: Record<P2Mode, number> = { classic: 320, waves: 160 };
/** Now and then a refill sticker comes in blank (Chameleon). */
const RESERVE_BLANK_CHANCE = 0.03;

export const hasBoosters = (s: Pick<P2State, 'features'>) => s.features !== 'chameleon';
export const hasChameleon = (s: Pick<P2State, 'features'>) => s.features !== 'boosters';

/** Hoard multiplier for a group of `n` (1 below six). */
export function hoardMultiplier(n: number): number {
  if (n >= 18) return 12;
  if (n >= 13) return 8;
  if (n >= 9) return 4;
  if (n >= 6) return 2;
  return 1;
}

/** Points for popping a group of `n`. Small pops follow Pop Them!'s curve; 6+ get the multiplier. */
export function popPoints(n: number): number {
  if (n < 2) return 0;
  if (n < 6) return (n - 1) * (n - 1) * 5;
  return n * 10 * hoardMultiplier(n);
}

/** Points per sticker a blast clears, and per booster set off. */
export const BLAST_POINTS = 15;
export const BOOSTER_POINTS = 60;

/** The booster a pop of `n` leaves behind (none under six). */
export function boosterFor(n: number, wide: boolean): Booster | null {
  if (n >= 13) return 'bolt';
  if (n >= 9) return 'bomb';
  if (n >= 6) return wide ? 'zap-h' : 'zap-v';
  return null;
}

const rand = (seed: number, salt: number) => mulberry32((seed ^ Math.imul(salt + 1, 0x9e3779b1)) >>> 0)();

export function tileAt(s: P2State, c: number, r: number): P2Tile | undefined {
  return s.cols[c]?.[r];
}

const matchable = (t: P2Tile | undefined): t is P2Tile => Boolean(t && !t.fx && t.kind >= 0);

export function groupAt(s: P2State, c: number, r: number): [number, number][] {
  const start = tileAt(s, c, r);
  if (!matchable(start)) return [];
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
      if (matchable(t) && t.kind === start.kind) {
        seen.add(k);
        stack.push([nx, ny]);
      }
    }
  }
  return out;
}

/** Every group of `min`+ on the sheet (for the live multiplier pills and hints). */
export function groupsOf(s: P2State, min = 2): [number, number][][] {
  const seen = new Set<number>();
  const out: [number, number][][] = [];
  s.cols.forEach((col, c) =>
    col.forEach((t, r) => {
      if (seen.has(t.id) || !matchable(t)) return;
      const g = groupAt(s, c, r);
      g.forEach(([x, y]) => seen.add(s.cols[x][y].id));
      if (g.length >= min) out.push(g);
    }),
  );
  return out;
}

export function hasMove(s: P2State): boolean {
  for (let c = 0; c < s.width; c++) {
    const col = s.cols[c];
    for (let r = 0; r < col.length; r++) {
      const t = col[r];
      if (t.fx) return true;
      if (t.kind < 0) continue;
      const up = col[r + 1];
      const right = s.cols[c + 1]?.[r];
      if ((up && !up.fx && up.kind === t.kind) || (right && !right.fx && right.kind === t.kind)) return true;
    }
  }
  return false;
}

export function remainingTiles(s: P2State): number {
  return s.cols.reduce((n, col) => n + col.length, 0);
}

/** Everything left to clear: the sheet plus the reserve still to drop in. */
export function tilesToGo(s: P2State): number {
  return remainingTiles(s) + (s.reserve ?? 0);
}

/** The sticker that comes in `index`th out of this wave's reserve. */
function reserveKind(s: Pick<P2State, 'seed' | 'wave' | 'kinds' | 'features'>, index: number): number {
  const salt = 50000 + s.wave * 10007 + index;
  if (hasChameleon(s) && rand(s.seed, salt + 777777) < RESERVE_BLANK_CHANCE) return -1;
  return Math.floor(rand(s.seed, salt) * s.kinds);
}

/**
 * Top every column back up from the reserve, left to right. A refill never
 * leaves a dead sheet: if nothing can be tapped, one new sticker copies the
 * one under it (like Pop Them!).
 */
function refill(s: P2State): { next: P2State; from: number | null } {
  const reserve = s.reserve ?? 0;
  if (reserve <= 0) return { next: s, from: null };
  const total = RESERVE[s.mode];
  let used = 0;
  let id = s.nextId;
  let cols = s.cols.map((col) => {
    const take = Math.min(s.height - col.length, reserve - used);
    if (take <= 0) return col;
    const add: P2Tile[] = [];
    for (let k = 0; k < take; k++) add.push({ id: id++, kind: reserveKind(s, total - reserve + used++) });
    return [...col, ...add];
  });
  if (!used) return { next: s, from: null };
  let next: P2State = { ...s, cols, reserve: reserve - used, nextId: id };
  if (!hasMove(next)) {
    const fix = cols.findIndex((col) => {
      const top = col.length - 1;
      return top >= 1 && col[top].id >= s.nextId && col[top - 1].kind >= 0 && !col[top - 1].fx && col[top - 1].kind !== col[top].kind;
    });
    if (fix >= 0) {
      cols = cols.map((col, i) => (i === fix ? [...col.slice(0, -1), { ...col[col.length - 1], kind: col[col.length - 2].kind }] : col));
      next = { ...next, cols };
    }
  }
  return { next, from: s.nextId };
}

/** Cells a booster at (c, r) blasts (not counting chain reactions). */
export function blastCells(s: P2State, c: number, r: number): [number, number][] {
  const t = tileAt(s, c, r);
  if (!t?.fx) return [];
  const out: [number, number][] = [];
  if (t.fx === 'zap-h') {
    for (let x = 0; x < s.width; x++) if (s.cols[x][r]) out.push([x, r]);
  } else if (t.fx === 'zap-v') {
    for (let y = 0; y < s.cols[c].length; y++) out.push([c, y]);
  } else if (t.fx === 'bomb') {
    for (let x = c - 1; x <= c + 1; x++) for (let y = r - 1; y <= r + 1; y++) if (s.cols[x]?.[y]) out.push([x, y]);
  } else {
    s.cols.forEach((col, x) => col.forEach((u, y) => (x === c && y === r) || (!u.fx && u.kind === t.kind) ? out.push([x, y]) : undefined));
  }
  return out;
}

export interface BlastEvent {
  fx: Booster;
  c: number;
  r: number;
  kind: number;
  /** Cells this booster cleared (before gravity). */
  cells: [number, number][];
}

export interface TapResult {
  next: P2State;
  /** Every tile that left the sheet, with where it was. */
  cleared: { tile: P2Tile; c: number; r: number }[];
  /** 'pop' when a group was tapped, 'blast' when a booster was. */
  kind: 'pop' | 'blast';
  /** Size of the tapped group (pops only). */
  group: number;
  blasts: BlastEvent[];
  /** The booster a pop left behind. */
  spawned: { id: number; fx: Booster } | null;
  /** Blank stickers that took on the popped pattern. */
  transformed: number[];
  /** Points this tap scored. */
  points: number;
  /** A new wave dropped in (tiles with an id at or above `freshFrom` are new). */
  wave: { number: number; freshFrom: number } | null;
  /** Refill stickers dropped in from the reserve: ids at or above this are new. */
  refilledFrom: number | null;
}

/** Set off the booster at (c, r) and every booster its blast reaches. */
function chainBlast(s: P2State, c: number, r: number): { removed: Set<string>; blasts: BlastEvent[] } {
  const removed = new Set<string>();
  const blasts: BlastEvent[] = [];
  const queue: [number, number][] = [[c, r]];
  const fired = new Set<string>();
  while (queue.length) {
    const [x, y] = queue.shift()!;
    const key = `${x},${y}`;
    if (fired.has(key)) continue;
    fired.add(key);
    const t = tileAt(s, x, y)!;
    const cells = blastCells(s, x, y);
    removed.add(key);
    blasts.push({ fx: t.fx!, c: x, r: y, kind: t.kind, cells });
    for (const [bx, by] of cells) {
      const k = `${bx},${by}`;
      removed.add(k);
      if (s.cols[bx][by].fx && !fired.has(k)) queue.push([bx, by]);
    }
  }
  return { removed, blasts };
}

/** Columns that still hold stickers slide in toward the middle (like Pop Them!). */
function center(cols: P2Tile[][], width: number): P2Tile[][] {
  const nonEmpty = cols.filter((col) => col.length > 0);
  const start = Math.floor((width - nonEmpty.length) / 2);
  return Array.from({ length: width }, (_, i) => (i >= start && i < start + nonEmpty.length ? nonEmpty[i - start] : []));
}

/** Drop the next wave on top of whatever is still on the sheet. */
export function dropWave(s: P2State): P2State {
  const wave = s.wave + 1;
  let id = s.nextId;
  let n = 0;
  const salt = wave * 1009;
  const cols = s.cols.map((col) => {
    const add: P2Tile[] = [];
    for (let k = col.length; k < s.height; k++) add.push({ id: id++, kind: Math.floor(rand(s.seed, salt + n++) * s.kinds) });
    return [...col, ...add];
  });
  // A couple of fresh blank stickers ride in with every wave.
  if (hasChameleon(s)) {
    const fresh: [number, number][] = [];
    cols.forEach((col, c) => col.forEach((t, r) => t.id >= s.nextId && fresh.push([c, r])));
    for (let b = 0; b < WAVE_BLANKS && fresh.length; b++) {
      const [c, r] = fresh.splice(Math.floor(rand(s.seed, salt + 500 + b) * fresh.length), 1)[0];
      cols[c][r] = { ...cols[c][r], kind: -1 };
    }
  }
  return { ...s, cols, wave, nextId: id, reserve: RESERVE.waves };
}

function needsWave(s: P2State, cleared: number): boolean {
  if (s.mode !== 'waves' || s.wave >= WAVES || (s.reserve ?? 0) > 0) return false;
  return remainingTiles(s) < WAVE_FLOOR || cleared >= MEGA_WAVE_POP || !hasMove(s);
}

/** One tap: pop a group of 2+, or set off a booster. Null when nothing happens. */
export function tap(s: P2State, c: number, r: number): TapResult | null {
  const t = tileAt(s, c, r);
  if (!t) return null;
  let removed: Set<string>;
  let blasts: BlastEvent[] = [];
  let spawned: TapResult['spawned'] = null;
  let points = 0;
  let group = 0;
  const transformed = new Set<number>();
  let id = s.nextId;
  let cols = s.cols.map((col) => col.slice());

  if (t.fx) {
    const res = chainBlast(s, c, r);
    removed = res.removed;
    blasts = res.blasts;
    points = (removed.size - blasts.length) * BLAST_POINTS + blasts.length * BOOSTER_POINTS;
  } else {
    const g = groupAt(s, c, r);
    if (g.length < 2) return null;
    group = g.length;
    removed = new Set(g.map(([x, y]) => `${x},${y}`));
    points = popPoints(g.length);
    // Chameleon: blank stickers touching the group take on its pattern.
    if (hasChameleon(s)) {
      for (const [x, y] of g) {
        for (const [nx, ny] of [
          [x + 1, y],
          [x - 1, y],
          [x, y + 1],
          [x, y - 1],
        ]) {
          const n = s.cols[nx]?.[ny];
          if (n && n.kind < 0 && !n.fx) transformed.add(n.id);
        }
      }
    }
    // Boosters: a big pop leaves one where it was tapped.
    if (hasBoosters(s)) {
      const xs = g.map(([x]) => x);
      const ys = g.map(([, y]) => y);
      const wide = Math.max(...xs) - Math.min(...xs) >= Math.max(...ys) - Math.min(...ys);
      const fx = boosterFor(g.length, wide);
      if (fx) {
        spawned = { id: id++, fx };
        removed.delete(`${c},${r}`);
        cols[c][r] = { id: spawned.id, kind: t.kind, fx };
      }
    }
  }

  const cleared: TapResult['cleared'] = [];
  for (const key of removed) {
    const [x, y] = key.split(',').map(Number);
    cleared.push({ tile: s.cols[x][y], c: x, r: y });
  }
  cols = cols.map((col, x) =>
    col
      .filter((_, y) => !removed.has(`${x},${y}`))
      .map((u) => (transformed.has(u.id) ? { ...u, kind: t.kind } : u)),
  );
  const popped: P2State = {
    ...s,
    cols,
    score: s.score + points,
    biggest: Math.max(s.biggest, cleared.length),
    boosters: s.boosters + blasts.length,
    bestChain: Math.max(s.bestChain, blasts.length),
    nextId: id,
  };
  // Refill from the top first (columns emptied while the reserve lasts get refilled too), then close gaps.
  const filled = refill(popped);
  let next: P2State = { ...filled.next, cols: center(filled.next.cols, s.width) };
  let wave: TapResult['wave'] = null;
  if (needsWave(next, cleared.length)) {
    const freshFrom = next.nextId;
    next = dropWave(next);
    wave = { number: next.wave, freshFrom };
  }
  return { next, cleared, kind: t.fx ? 'blast' : 'pop', group, blasts, spawned, transformed: [...transformed], points, wave, refilledFrom: filled.from };
}

/** Hint: the tap that clears the most right now (a booster or the biggest group). */
export function bestTap(s: P2State): { c: number; r: number; size: number } | null {
  let best: { c: number; r: number; size: number } | null = null;
  for (const g of groupsOf(s, 2)) {
    // A group that would spawn a booster is worth a little more than its size.
    const size = g.length + (hasBoosters(s) && g.length >= 6 ? 2 : 0);
    if (!best || size > best.size) best = { c: g[0][0], r: g[0][1], size };
  }
  s.cols.forEach((col, c) =>
    col.forEach((t, r) => {
      if (!t.fx) return;
      const size = chainBlast(s, c, r).removed.size;
      if (!best || size > best.size) best = { c, r, size };
    }),
  );
  return best;
}

/** Bonus for how little is left when a sheet ends. */
export function leftBonus(left: number): number {
  if (left === 0) return 2500;
  if (left <= WIN_LEFT) return 1400 - left * 180;
  if (left <= 10) return 350 - (left - WIN_LEFT - 1) * 70;
  return 0;
}

const WAVES_BONUS = 1500;

export const popThem2Engine: GameEngine<P2State, P2Options> = {
  id: 'pop-them-2',
  // v2: the refill reserve.
  saveVersion: 2,
  defaultOptions: { mode: 'classic', features: 'both' },
  optionDefs: [
    {
      key: 'mode',
      label: 'Board',
      choices: [
        { value: 'classic', label: 'Classic Clear' },
        { value: 'waves', label: '3-Wave Cascade' },
      ],
    },
    {
      key: 'features',
      label: 'Special stickers',
      choices: [
        { value: 'both', label: 'Both' },
        { value: 'boosters', label: 'Boosters' },
        { value: 'chameleon', label: 'Chameleon' },
      ],
    },
  ],
  create(rng, { mode, features }) {
    const designs = rng.shuffle(Array.from({ length: DESIGNS }, (_, i) => i)).slice(0, KINDS);
    let id = 0;
    const cols: P2Tile[][] = Array.from({ length: P2_SIZE.width }, () => Array.from({ length: P2_SIZE.height }, () => ({ id: id++, kind: rng.int(0, KINDS - 1) })));
    if (features !== 'boosters') {
      const cells = rng.shuffle(Array.from({ length: P2_SIZE.width * P2_SIZE.height }, (_, i) => i)).slice(0, rng.int(BLANKS[0], BLANKS[1]));
      for (const i of cells) {
        const c = i % P2_SIZE.width;
        const r = Math.floor(i / P2_SIZE.width);
        cols[c][r] = { ...cols[c][r], kind: -1 };
      }
    }
    const state: P2State = {
      width: P2_SIZE.width,
      height: P2_SIZE.height,
      cols,
      score: 0,
      biggest: 0,
      boosters: 0,
      bestChain: 0,
      kinds: KINDS,
      palette: designs,
      mode,
      features,
      wave: 1,
      reserve: RESERVE[mode],
      seed: rng.int(0, 0x3fffffff),
      nextId: id,
    };
    // Never open on a dead sheet.
    if (!hasMove(state)) state.cols[0][1] = { ...state.cols[0][1], kind: state.cols[0][0].kind < 0 ? 0 : state.cols[0][0].kind };
    if (state.cols[0][0].kind < 0) state.cols[0][0] = { ...state.cols[0][0], kind: state.cols[0][1].kind };
    return state;
  },
  status(s) {
    if (hasMove(s)) return 'playing';
    return tilesToGo(s) <= WIN_LEFT ? 'won' : 'lost';
  },
  score: (s) => s.score,
  isStuck: () => false,
  finalize(s, { cleared }) {
    const left = tilesToGo(s);
    const bonus = leftBonus(left) + (cleared && s.mode === 'waves' && s.wave >= WAVES ? WAVES_BONUS : 0);
    return {
      score: s.score + bonus,
      metrics: [
        { key: 'biggest-pop', label: 'Biggest Pop (blasts count)', value: s.biggest, better: 'higher', format: 'int' },
        { key: 'most-boosters', label: 'Most Boosters in a Game', value: s.boosters, better: 'higher', format: 'int' },
        { key: 'best-chain', label: 'Longest Booster Chain', value: s.bestChain, better: 'higher', format: 'int' },
        { key: `fewest-left-${s.mode}`, label: `Fewest Left (${s.mode === 'waves' ? 'Waves' : 'Classic'})`, value: left, better: 'lower', format: 'int' },
      ],
      flags: left === 0 ? ['perfect-clear'] : [],
      headline: { label: 'Biggest pop', value: s.biggest, format: 'int' },
    };
  },
};
