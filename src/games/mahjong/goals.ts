/**
 * Suggested hands (v1.11, pure): which special hands your tiles could become,
 * how many steps away each one is, and what the finished hand would look like.
 *
 * These are the hands Pocket Mahjong scores (4 sets + a pair), not the National
 * Mah Jongg League's yearly card, so nothing here goes out of date.
 *
 * "Steps" means the same as everywhere else in the game: useful tiles you still
 * need before you're Ready (one tile from winning). For the plain "any hand"
 * goal it equals `shanten` (tested).
 */
import { countsOf, isDragon, isHonor, KINDS, kindOf, rankOf, SUITED, type Meld, type Pattern } from './tiles';

export type GoalFamily = 'any' | 'all-chows' | 'all-pongs' | 'half-flush' | 'full-flush' | 'straight' | 'dragon';
/** A family, plus the suit (0 Dots, 1 Bamboo, 2 Characters) or Dragon (31–33) when it needs one. */
export type GoalId = 'any' | 'all-chows' | 'all-pongs' | `half-flush:${number}` | `full-flush:${number}` | `straight:${number}` | `dragon:${number}`;

const SUITS = ['Dots', 'Bamboo', 'Characters'];
const DRAGONS: Record<number, string> = { 31: 'Red Dragon', 32: 'Green Dragon', 33: 'White Dragon' };

export const ALL_GOALS: GoalId[] = [
  'all-chows',
  'all-pongs',
  ...[0, 1, 2].map((s) => `straight:${s}` as const),
  ...[0, 1, 2].map((s) => `half-flush:${s}` as const),
  ...[0, 1, 2].map((s) => `full-flush:${s}` as const),
  ...[31, 32, 33].map((d) => `dragon:${d}` as const),
];

export const familyOf = (g: GoalId) => g.split(':')[0] as GoalFamily;
const partOf = (g: GoalId) => Number(g.split(':')[1] ?? 0);
export const isGoalId = (g: unknown): g is GoalId => g === 'any' || ALL_GOALS.includes(g as GoalId);

export interface HandInfo {
  family: GoalFamily;
  name: string;
  /** What the pattern alone multiplies a win by. */
  times: number;
  /** One line: what the hand is. */
  what: string;
  /** How to chase it. */
  how: string;
  /** An example hand (kinds). */
  example: number[];
}

export const HANDS: HandInfo[] = [
  { family: 'all-chows', name: 'All Chows', times: 1.5, what: 'Four runs and any pair.', how: 'Keep middle numbers and side-by-side tiles. Chow freely, skip Pongs.', example: [1, 2, 3, 5, 6, 7, 12, 13, 14, 20, 21, 22, 16, 16] },
  { family: 'dragon', name: 'Dragon Set', times: 1.5, what: 'Any win with three of one Dragon in it.', how: 'Hold a pair of one Dragon and Pong the third from anybody.', example: [1, 2, 3, 12, 13, 14, 20, 20, 20, 32, 32, 32, 7, 7] },
  { family: 'straight', name: 'Full Straight', times: 2, what: '1 to 9 in one suit, plus any set and any pair.', how: 'Count how many of the nine you already have. The last set and pair can be anything.', example: [0, 1, 2, 3, 4, 5, 6, 7, 8, 13, 13, 13, 20, 20] },
  { family: 'all-pongs', name: 'All Pongs', times: 2.5, what: 'Four sets of three identical tiles and a pair. No runs.', how: 'Start from 4 or more pairs. Pong everything you can, never Chow.', example: [2, 2, 2, 13, 13, 13, 24, 24, 24, 27, 27, 27, 6, 6] },
  { family: 'half-flush', name: 'Half Flush', times: 2.5, what: 'One suit only, plus Winds and Dragons.', how: 'Pick your biggest suit and throw the other two. Winds and Dragons may stay.', example: [9, 10, 11, 13, 14, 15, 17, 17, 17, 31, 31, 31, 27, 27] },
  { family: 'full-flush', name: 'Full Flush', times: 4, what: 'Every tile from one suit. No Winds, no Dragons.', how: 'Like Half Flush, but the Winds and Dragons go too. Worth it with 9 or more of a suit.', example: [18, 18, 18, 19, 20, 21, 21, 22, 23, 24, 25, 26, 25, 25] },
];

export const infoOf = (g: GoalId) => HANDS.find((h) => h.family === familyOf(g));

/** `All Pongs`, `Half Flush in Bamboo`, `Red Dragon Set`. */
export function goalName(g: GoalId): string {
  const f = familyOf(g);
  if (f === 'any') return 'Fastest win';
  if (f === 'dragon') return `${DRAGONS[partOf(g)]} Set`;
  const name = infoOf(g)!.name;
  return f === 'all-chows' || f === 'all-pongs' ? name : `${name} in ${SUITS[partOf(g)]}`;
}

/* ------------------------------------------------------------------ */
/* One suit (or the honors): the best way to place some sets and a pair */
/* ------------------------------------------------------------------ */

const NO = -60;
const memo = new Map<string, Block>();

interface Block {
  /** Most of your tiles that fit, by [sets][pair]; NO when it can't be done. */
  best: number[][];
  /** The tiles that arrangement wants, per rank. */
  want: (sets: number, pair: number) => number[];
}

/**
 * `c` your tiles, `base` tiles already demanded (a Dragon set, the straight),
 * `cap` the most of each tile the hand could ever hold.
 */
function solveBlock(c: number[], base: number[], cap: number[], runs: boolean, pongs: boolean, open: boolean): Block {
  const key = `${c.join('')}|${base.join('')}|${cap.join('')}|${runs ? 1 : 0}${pongs ? 1 : 0}${open ? 1 : 0}`;
  const hit = memo.get(key);
  if (hit) return hit;
  const n = c.length;
  // f(i, a, b, sets, pair): best fit from rank i on, with `a` / `b` runs started two / one ranks back.
  const seen = new Int8Array(n * 250).fill(-128);
  const step = (i: number, a: number, b: number, sets: number, pair: number, visit?: (r: number, t: number, p: number, value: number) => void): number => {
    let best = NO;
    const fixed = base[i] + a + b;
    const maxR = open && runs && i <= n - 3 ? sets : 0;
    for (let r = 0; r <= maxR && fixed + r <= cap[i]; r++) {
      for (let t = 0; t <= (open && pongs && sets - r > 0 ? 1 : 0); t++) {
        for (let p = 0; p <= (open ? pair : 0); p++) {
          const d = fixed + r + 3 * t + 2 * p;
          if (d > cap[i]) continue;
          const rest = f(i + 1, b, r, sets - r - t, pair - p);
          if (rest <= NO) continue;
          const v = Math.min(d, c[i]) + rest;
          visit?.(r, t, p, v);
          if (v > best) best = v;
        }
      }
    }
    return best;
  };
  const f = (i: number, a: number, b: number, sets: number, pair: number): number => {
    if (i === n) return sets === 0 && pair === 0 && a === 0 && b === 0 ? 0 : NO;
    const at = i * 250 + a * 50 + b * 10 + sets * 2 + pair;
    if (seen[at] !== -128) return seen[at];
    const v = step(i, a, b, sets, pair);
    seen[at] = v;
    return v;
  };
  const block: Block = {
    best: Array.from({ length: 5 }, (_, s) => [f(0, 0, 0, s, 0), f(0, 0, 0, s, 1)]),
    want(sets, pair) {
      const out: number[] = [];
      let a = 0;
      let b = 0;
      let s = sets;
      let p = pair;
      for (let i = 0; i < n; i++) {
        const target = f(i, a, b, s, p);
        let pick: [number, number, number] = [0, 0, 0];
        let found = false;
        step(i, a, b, s, p, (r, t, q, v) => {
          if (!found && v === target) {
            pick = [r, t, q];
            found = true;
          }
        });
        const [r, t, q] = pick;
        out.push(base[i] + a + b + r + 3 * t + 2 * q);
        a = b;
        b = r;
        s -= r + t;
        p -= q;
      }
      return out;
    },
  };
  if (memo.size > 20000) memo.clear();
  memo.set(key, block);
  return block;
}

/* ------------------------------------------------------------------ */
/* A whole hand against a goal                                          */
/* ------------------------------------------------------------------ */

export interface GoalFit {
  /** Steps from Ready (0 = Ready for this hand, -1 = you have it). */
  steps: number;
  /** The finished concealed tiles this is aiming at (kinds, sorted). */
  target: number[];
  /** Of those, the ones you still need (one entry per missing tile). */
  missing: number[];
}

const RANGES: [number, number][] = [
  [0, 9],
  [9, 18],
  [18, 27],
  [27, 34],
];

/**
 * How close `c` (your concealed tiles by kind) is to a goal, or null when it
 * can no longer happen: a called set doesn't fit, or tiles it needs are gone.
 * `left` = unseen copies of each kind; leave it out to ignore what's been thrown.
 */
export function fitGoal(c: readonly number[], melds: readonly Meld[], goal: GoalId, left?: readonly number[]): GoalFit | null {
  const family = familyOf(goal);
  const part = partOf(goal);
  const base = new Array<number>(KINDS).fill(0);
  let need = 4 - melds.length;
  let runs = true;
  let pongs = true;
  const open = [true, true, true, true];

  if (family === 'all-chows') {
    pongs = false;
    if (melds.some((m) => m.kind !== 'chow')) return null;
  } else if (family === 'all-pongs') {
    runs = false;
    if (melds.some((m) => m.kind === 'chow')) return null;
  } else if (family === 'half-flush' || family === 'full-flush') {
    for (let s = 0; s < 3; s++) open[s] = s === part;
    open[3] = family === 'half-flush';
    for (const m of melds) {
      const k = kindOf(m.tiles[0]);
      if (isHonor(k) ? family === 'full-flush' : Math.floor(k / 9) !== part) return null;
    }
  } else if (family === 'dragon') {
    if (!melds.some((m) => m.kind !== 'chow' && kindOf(m.tiles[0]) === part)) {
      if (need < 1) return null;
      base[part] = 3;
      need--;
    }
  } else if (family === 'straight') {
    for (const start of [0, 3, 6]) {
      const first = part * 9 + start;
      if (melds.some((m) => m.kind === 'chow' && Math.min(...m.tiles.map(kindOf)) === first)) continue;
      if (need < 1) return null;
      for (let d = 0; d < 3; d++) base[first + d]++;
      need--;
    }
  }

  const cap = c.map((n, k) => Math.min(4, left ? n + Math.max(0, left[k]) : 4));
  for (let k = 0; k < KINDS; k++) if (base[k] > cap[k]) return null;
  const blocks = RANGES.map(([a, b], i) => solveBlock(c.slice(a, b), base.slice(a, b), cap.slice(a, b), runs && i < 3, pongs, open[i]));

  // Share the sets (and the one pair) out between the suits and the honors.
  let best = NO;
  let split: [number, number][] = [];
  const rec = (i: number, sets: number, pair: number, sum: number, acc: [number, number][]) => {
    if (i === 3) {
      const v = blocks[3].best[sets][pair];
      if (v > NO && sum + v > best) {
        best = sum + v;
        split = [...acc, [sets, pair]];
      }
      return;
    }
    for (let s = 0; s <= sets; s++) {
      for (let p = 0; p <= pair; p++) {
        const v = blocks[i].best[s][p];
        if (v > NO) rec(i + 1, sets - s, pair - p, sum + v, [...acc, [s, p]]);
      }
    }
  };
  rec(0, need, 1, 0, []);
  if (best <= NO) return null;

  const target: number[] = [];
  const missing: number[] = [];
  blocks.forEach((b, i) =>
    b.want(...split[i]).forEach((n, r) => {
      const k = RANGES[i][0] + r;
      for (let j = 0; j < n; j++) {
        target.push(k);
        if (j >= c[k]) missing.push(k);
      }
    }),
  );
  return { steps: missing.length - 1, target, missing };
}

/** Unseen tiles that would bring a goal one step closer. */
export function goalDraws(c: number[], melds: readonly Meld[], goal: GoalId, left: readonly number[]): { kind: number; left: number }[] {
  const now = fitGoal(c, melds, goal, left);
  if (!now) return [];
  const out: { kind: number; left: number }[] = [];
  for (let k = 0; k < KINDS; k++) {
    if (left[k] <= 0 || c[k] >= 4) continue;
    c[k]++;
    const after = left.slice();
    after[k]--;
    const next = fitGoal(c, melds, goal, after);
    c[k]--;
    if (next && next.steps < now.steps) out.push({ kind: k, left: left[k] });
  }
  return out;
}

export interface GoalDiscard {
  kind: number;
  steps: number;
  /** Unseen tiles that would help after this throw. */
  helpful: number;
  draws: number[];
}

/** Every throw from a 14-tile hand, best for the goal first. Null when the goal is out of reach. */
export function rankForGoal(hand: readonly number[], melds: readonly Meld[], goal: GoalId, left: readonly number[]): GoalDiscard[] | null {
  const c = countsOf(hand);
  const out: GoalDiscard[] = [];
  for (let k = 0; k < KINDS; k++) {
    if (!c[k]) continue;
    c[k]--;
    const fit = fitGoal(c, melds, goal, left);
    if (fit) out.push({ kind: k, steps: fit.steps, helpful: 0, draws: [] });
    c[k]++;
  }
  if (!out.length) return null;
  const best = Math.min(...out.map((o) => o.steps));
  for (const o of out) {
    if (o.steps > best) continue;
    c[o.kind]--;
    const draws = goalDraws(c, melds, goal, left);
    c[o.kind]++;
    o.helpful = draws.reduce((n, d) => n + d.left, 0);
    o.draws = draws.map((d) => d.kind);
  }
  const loose = (k: number) => (isHonor(k) ? 2 : rankOf(k) === 1 || rankOf(k) === 9 ? 1 : 0);
  return out.sort((a, b) => a.steps - b.steps || b.helpful - a.helpful || loose(b.kind) - loose(a.kind) || a.kind - b.kind);
}

/* ------------------------------------------------------------------ */
/* What to suggest                                                      */
/* ------------------------------------------------------------------ */

export interface Suggestion extends GoalFit {
  goal: GoalId;
  name: string;
  times: number;
  /** Steps more than the fastest plain win. */
  extra: number;
  fit: 'great' | 'possible' | 'long shot';
  /** Why your tiles point this way. */
  why: string;
}

const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? '' : 's'}`;

function reason(goal: GoalId, c: readonly number[], melds: readonly Meld[], fit: GoalFit): string {
  const part = partOf(goal);
  const all = [...c.flatMap((n, k) => new Array<number>(n).fill(k)), ...melds.flatMap((m) => m.tiles.slice(0, 3)).map(kindOf)];
  switch (familyOf(goal)) {
    case 'all-pongs':
      return `You hold ${plural(c.filter((n) => n >= 2).length + melds.length, 'pair or triple').replace('pair or triples', 'pairs and triples')}.`;
    case 'all-chows':
      return 'Your tiles sit side by side, so runs come easily.';
    case 'half-flush':
      return `${all.filter((k) => isHonor(k) || Math.floor(k / 9) === part).length} of your ${all.length} tiles are ${SUITS[part]}, Winds or Dragons.`;
    case 'full-flush':
      return `${all.filter((k) => k < SUITED && Math.floor(k / 9) === part).length} of your ${all.length} tiles are ${SUITS[part]}.`;
    case 'straight':
      return `You have ${new Set(all.filter((k) => k < SUITED && Math.floor(k / 9) === part)).size} of the nine ${SUITS[part]}.`;
    case 'dragon':
      return `You hold ${plural(all.filter((k) => k === part).length, DRAGONS[part])}.`;
    default:
      return `Any 4 sets and a pair. ${plural(fit.missing.length, 'tile')} to go.`;
  }
}

/**
 * Every hand still possible, best idea first: what it pays against how much
 * longer it takes than simply going for the quickest win. One per family (the
 * suit or Dragon you're closest to), unless `keep` asks for another.
 */
export function suggestHands(hand: readonly number[], melds: readonly Meld[], left: readonly number[], keep?: GoalId): { fastest: Suggestion | null; hands: Suggestion[] } {
  const c = countsOf(hand);
  const any = fitGoal(c, melds, 'any', left);
  if (!any) return { fastest: null, hands: [] };
  const make = (goal: GoalId, fit: GoalFit): Suggestion => {
    const extra = fit.steps - any.steps;
    return {
      ...fit,
      goal,
      name: goalName(goal),
      times: infoOf(goal)?.times ?? 1,
      extra,
      fit: extra <= 1 && fit.steps <= 3 ? 'great' : extra <= 2 && fit.steps <= 4 ? 'possible' : 'long shot',
      why: reason(goal, c, melds, fit),
    };
  };
  // A Dragon set needs a pair to start from; with one tile it's just hope.
  const thin = (s: Suggestion) => (familyOf(s.goal) === 'dragon' && s.missing.filter((k) => k === partOf(s.goal)).length >= 2 ? 0.55 : 1);
  const worth = (s: Suggestion) => (thin(s) * s.times * 0.62 ** s.extra) / (1 + Math.max(0, s.steps) * 0.05);
  const byFamily = new Map<GoalFamily, Suggestion>();
  for (const goal of ALL_GOALS) {
    const fit = fitGoal(c, melds, goal, left);
    if (!fit) continue;
    const s = make(goal, fit);
    const f = familyOf(goal);
    const cur = byFamily.get(f);
    if (cur?.goal === keep && keep) continue;
    if (!cur || goal === keep || s.steps < cur.steps) byFamily.set(f, s);
  }
  return { fastest: make('any', any), hands: [...byFamily.values()].sort((a, b) => worth(b) - worth(a) || a.steps - b.steps) };
}

/** Did a finished hand land the goal? (A Full Flush is also a Half Flush, only better.) */
export function goalMet(goal: GoalId, patterns: readonly Pattern[]): boolean {
  const has = (id: Pattern['id']) => patterns.some((p) => p.id === id);
  switch (familyOf(goal)) {
    case 'any':
      return true;
    case 'dragon':
      return has('dragon-pong');
    case 'half-flush':
      return has('half-flush') || has('full-flush');
    default:
      return has(familyOf(goal) as Pattern['id']);
  }
}

/** The suit or Dragon tiles a goal cares about, for a small picture. */
export function goalTile(goal: GoalId): number {
  const f = familyOf(goal);
  const p = partOf(goal);
  if (f === 'dragon' && isDragon(p)) return p;
  if (f === 'all-pongs') return 13;
  if (f === 'all-chows') return 3;
  return p * 9 + (f === 'straight' ? 8 : 4);
}
