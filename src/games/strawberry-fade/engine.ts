/**
 * Strawberry Fade (CH 22) — put a scrambled gradient back in order. The board is one
 * smooth blend between four corner colors (light on the left, deep on the
 * right, drifting as it goes down). Tiles with a dot are pinned in place; swap
 * the others, two at a time, until every shade is home.
 *
 * Colors are blended in OKLab, so neighboring steps look even to the eye.
 */
import { timeBonus, type GameEngine } from '@/games/types';
import type { Rng } from '@/utils/seededRandom';

export type Lab = [L: number, a: number, b: number];

export interface FadeState {
  w: number;
  h: number;
  /** slot → the tile lying there (a tile's number is its home slot). */
  order: number[];
  /** Pinned slots. */
  fixed: boolean[];
  /** Top left, top right, bottom left, bottom right. */
  corners: [Lab, Lab, Lab, Lab];
  /** The fewest swaps that solve the starting board. */
  best: number;
  difficulty: FadeOptions['difficulty'];
}

export type FadeOptions = { difficulty: 'easy' | 'medium' | 'hard' };

export const SIZES: Record<FadeOptions['difficulty'], { w: number; h: number }> = {
  easy: { w: 5, h: 6 },
  medium: { w: 7, h: 8 },
  hard: { w: 9, h: 10 },
};

/* ------------------------------------------------------------------ */
/* Color                                                               */
/* ------------------------------------------------------------------ */

function toLinear([L, a, b]: Lab): [number, number, number] {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s];
}

const inGamut = (lab: Lab) => toLinear(lab).every((v) => v >= -0.0005 && v <= 1.0005);

export function labToRgb(lab: Lab): [number, number, number] {
  return toLinear(lab).map((v) => {
    const x = Math.min(1, Math.max(0, v));
    return Math.round(255 * (x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055));
  }) as [number, number, number];
}

/** Lightness, colorfulness, hue in degrees → OKLab, toned down until a screen can show it. */
function lch(L: number, C: number, H: number): Lab {
  const h = (H * Math.PI) / 180;
  let c = C;
  while (c > 0.01 && !inGamut([L, c * Math.cos(h), c * Math.sin(h)])) c -= 0.004;
  return [L, c * Math.cos(h), c * Math.sin(h)];
}

export const labDistance = (p: Lab, q: Lab) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);

/** The color that belongs in a slot. */
export function homeColor(s: Pick<FadeState, 'w' | 'h' | 'corners'>, slot: number): Lab {
  const x = (slot % s.w) / (s.w - 1);
  const y = Math.floor(slot / s.w) / (s.h - 1);
  const [tl, tr, bl, br] = s.corners;
  return [0, 1, 2].map((k) => (tl[k] * (1 - x) + tr[k] * x) * (1 - y) + (bl[k] * (1 - x) + br[k] * x) * y) as Lab;
}

/** The two most alike tiles on the board, as a color distance. */
export function closestPair(s: Pick<FadeState, 'w' | 'h' | 'corners'>): number {
  const labs = Array.from({ length: s.w * s.h }, (_, i) => homeColor(s, i));
  let min = Infinity;
  for (let i = 0; i < labs.length; i++) for (let j = i + 1; j < labs.length; j++) min = Math.min(min, labDistance(labs[i], labs[j]));
  return min;
}

/** Four corners: usually shades of one color, now and then a blend into a second one. */
function mixCorners(rng: Rng): FadeState['corners'] {
  const hue = rng.next() * 360;
  const drift = (rng.bool() ? 1 : -1) * (rng.bool(0.7) ? 28 + rng.next() * 30 : 70 + rng.next() * 50);
  const light = 0.9 + rng.next() * 0.05;
  const deep = 0.4 + rng.next() * 0.1;
  return [lch(light, 0.03 + rng.next() * 0.03, hue), lch(deep + 0.1, 0.19, hue), lch(light - 0.14, 0.15 + rng.next() * 0.04, hue + drift), lch(deep - 0.06, 0.12 + rng.next() * 0.06, hue + drift)];
}

function dealCorners(rng: Rng, w: number, h: number): FadeState['corners'] {
  let best = mixCorners(rng);
  let bestGap = closestPair({ w, h, corners: best });
  const enough = 0.24 / Math.max(w, h);
  for (let n = 0; n < 24 && bestGap < enough; n++) {
    const corners = mixCorners(rng);
    const gap = closestPair({ w, h, corners });
    if (gap > bestGap) {
      best = corners;
      bestGap = gap;
    }
  }
  return best;
}

/* ------------------------------------------------------------------ */
/* Pins                                                                */
/* ------------------------------------------------------------------ */

type Pins = (x: number, y: number, w: number, h: number) => boolean;
const corner: Pins = (x, y, w, h) => (x === 0 || x === w - 1) && (y === 0 || y === h - 1);
const PINS: Record<string, Pins> = {
  corners: corner,
  sides: (x, _y, w) => x === 0 || x === w - 1,
  ends: (_x, y, _w, h) => y === 0 || y === h - 1,
  frame: (x, y, w, h) => x === 0 || y === 0 || x === w - 1 || y === h - 1,
  checks: (x, y, w, h) => corner(x, y, w, h) || (x + y) % 2 === 0,
  stripes: (x, y, w, h) => corner(x, y, w, h) || y % 2 === 0,
  columns: (x, y, w, h) => corner(x, y, w, h) || x % 2 === 0,
  spine: (x, y, w, h) => corner(x, y, w, h) || x === (w - 1) / 2,
  studs: (x, y, w, h) => corner(x, y, w, h) || (x % 2 === 0 && y % 2 === 0),
  dashes: (x, y, w, h) => corner(x, y, w, h) || ((x === 0 || x === w - 1) && y % 2 === 0) || ((y === 0 || y === h - 1) && x % 2 === 0),
};
const LAYOUTS: Record<FadeOptions['difficulty'], (keyof typeof PINS)[]> = {
  easy: ['sides', 'ends', 'frame', 'checks', 'stripes', 'columns'],
  medium: ['sides', 'ends', 'frame', 'studs', 'checks', 'spine'],
  hard: ['frame', 'studs', 'dashes', 'spine', 'sides'],
};

/* ------------------------------------------------------------------ */
/* Play                                                                */
/* ------------------------------------------------------------------ */

/** Fewest swaps that bring every tile home: tiles out of place minus the closed rings they form. */
export function swapsNeeded(order: number[]): number {
  const seen = new Array<boolean>(order.length).fill(false);
  let swaps = 0;
  for (let i = 0; i < order.length; i++) {
    let len = 0;
    for (let j = i; !seen[j]; j = order[j]) {
      seen[j] = true;
      len++;
    }
    if (len > 1) swaps += len - 1;
  }
  return swaps;
}

export const isHome = (s: FadeState) => s.order.every((t, i) => t === i);
export const tilesHome = (s: FadeState) => s.order.reduce((n, t, i) => n + (t === i && !s.fixed[i] ? 1 : 0), 0);
export const looseTiles = (s: FadeState) => s.fixed.reduce((n, f) => n + (f ? 0 : 1), 0);

export function swapTiles(s: FadeState, a: number, b: number): FadeState | null {
  if (a === b || s.fixed[a] !== false || s.fixed[b] !== false) return null;
  const order = s.order.slice();
  [order[a], order[b]] = [order[b], order[a]];
  return { ...s, order };
}

/** A swap that brings a tile home (both of them, when it can). */
export function fadeHint(s: FadeState): { from: number; to: number } | null {
  let pick: { from: number; to: number } | null = null;
  for (let from = 0; from < s.order.length; from++) {
    const to = s.order[from];
    if (to === from) continue;
    if (s.order[to] === from) return { from, to };
    pick ??= { from, to };
  }
  return pick;
}

const BASE = { easy: 400, medium: 700, hard: 1100 } as const;
const PER_TILE = 12;
const EFFICIENCY = 600;
const LABEL = { easy: 'Easy', medium: 'Medium', hard: 'Hard' } as const;

export const fadeEngine: GameEngine<FadeState, FadeOptions> = {
  id: 'strawberry-fade',
  saveVersion: 1,
  defaultOptions: { difficulty: 'easy' },
  optionDefs: [
    {
      key: 'difficulty',
      label: 'Board',
      choices: [
        { value: 'easy', label: 'Small 5×6' },
        { value: 'medium', label: 'Medium 7×8' },
        { value: 'hard', label: 'Large 9×10' },
      ],
    },
  ],
  create(rng, { difficulty }) {
    const { w, h } = SIZES[difficulty];
    const corners = dealCorners(rng, w, h);
    const pins = PINS[rng.pick(LAYOUTS[difficulty])];
    const fixed = Array.from({ length: w * h }, (_, i) => pins(i % w, Math.floor(i / w), w, h));
    const loose = fixed.flatMap((f, i) => (f ? [] : [i]));
    // Shuffle the loose tiles until (nearly) all of them are away from home.
    let mixed = loose;
    for (let n = 0; n < 30; n++) {
      mixed = rng.shuffle(loose);
      if (mixed.filter((t, i) => t === loose[i]).length <= 1) break;
    }
    const order = Array.from({ length: w * h }, (_, i) => i);
    loose.forEach((slot, i) => (order[slot] = mixed[i]));
    return { w, h, order, fixed, corners, best: swapsNeeded(order), difficulty };
  },
  status: (s) => (isHome(s) ? 'won' : 'playing'),
  score: (s) => tilesHome(s) * PER_TILE,
  finalize(s, { seconds, moves, cleared }) {
    const headline = { label: 'Swaps', value: moves, format: 'int' as const, detail: moves <= s.best ? 'fewest possible ✓' : `best ${s.best}` };
    if (!cleared) return { score: tilesHome(s) * PER_TILE, metrics: [], headline };
    const over = Math.max(0, moves - s.best);
    const score = BASE[s.difficulty] + looseTiles(s) * PER_TILE + Math.round(EFFICIENCY * Math.max(0, 1 - over / s.best)) + timeBonus(seconds, s.best * 9, 300);
    return {
      score,
      metrics: [
        { key: `fewest-extra-${s.difficulty}`, label: `Fewest Extra Swaps (${LABEL[s.difficulty]})`, value: over, better: 'lower', format: 'int' },
        { key: `best-time-${s.difficulty}`, label: `Fastest Win (${LABEL[s.difficulty]})`, value: seconds, better: 'lower', format: 'time' },
      ],
      flags: over === 0 ? ['par'] : [],
      headline,
    };
  },
};
