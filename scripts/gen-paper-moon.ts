/**
 * Builds `src/games/paper-moon/library.ts`: the Paper Moon design library. Designs are
 * drawn from a handful of folded-paper patterns (rings, chevrons, hexagon
 * fields, diamonds, stars, stacked cubes, mirrored patches), then solved
 * exactly; only designs with a proven fewest-folds count are kept.
 *
 *   npx esbuild scripts/gen-paper-moon.ts --bundle --platform=node --format=esm --outfile=<scratch>/gen-paper-moon.mjs
 *   node <scratch>/gen-paper-moon.mjs            (from the repo root; a few seconds)
 */
import { writeFileSync } from 'node:fs';
import { CELLS, COLS, ROWS, edgeLeft, graphOf, patchAt, solveFolds } from '../src/games/paper-moon/engine';
import { Rng } from '../src/utils/seededRandom';

type Diff = 'easy' | 'medium' | 'hard';
const PLAN: Record<Diff, { count: number; par: [number, number]; colors: [number, number]; patches: [number, number]; budget: number; seconds: number }> = {
  easy: { count: 45, par: [2, 3], colors: [3, 3], patches: [5, 20], budget: 4000, seconds: 10 },
  medium: { count: 60, par: [4, 5], colors: [3, 4], patches: [9, 28], budget: 15000, seconds: 20 },
  hard: { count: 40, par: [6, 6], colors: [4, 5], patches: [13, 31], budget: 60000, seconds: 35 },
};

/** Centered coordinates of a triangle; the three strip distances of the triangle grid all have width 1. */
interface P {
  x: number;
  y: number;
  /** Strip coordinates across the three directions of the grid. */
  a: number;
  b: number;
  c: number;
}
const POINTS: P[] = Array.from({ length: CELLS }, (_, i) => {
  const r = Math.floor(i / COLS);
  const c = i % COLS;
  const x = c + (edgeLeft(c, r) ? 1 / 3 : 2 / 3) - COLS / 2;
  const y = r - (ROWS - 1) / 2;
  return { x, y, a: x, b: (y - x) / 2, c: (y + x) / 2 };
});

type Paint = (p: P) => number;
const hexAt = (p: P, cx: number, cy: number) => Math.max(Math.abs(p.x - cx), Math.abs(p.y - cy - (p.x - cx)) / 2, Math.abs(p.y - cy + (p.x - cx)) / 2);
const mod = (n: number, m: number) => ((n % m) + m) % m;

/** Color numbers with no two neighbors alike. */
function sequence(rng: Rng, n: number, colors: number): number[] {
  const out: number[] = [];
  for (let i = 0; i < n; i++) {
    let k = rng.int(0, colors - 1);
    while (i && k === out[i - 1]) k = rng.int(0, colors - 1);
    out.push(k);
  }
  return out;
}

/** Grid points of the triangle grid have x + y odd (measured from the middle: even). */
const PATTERNS: Record<string, (rng: Rng, colors: number) => Paint> = {
  rings(rng, colors) {
    const seq = sequence(rng, 16, colors);
    const w = rng.pick([1, 1, 2]);
    const cy = rng.pick([0, 0, 0, 4, 8]);
    return (p) => seq[Math.floor(hexAt(p, 0, cy) / w)];
  },
  twinRings(rng, colors) {
    const seq = sequence(rng, 16, colors);
    const gap = rng.pick([4, 6, 8]);
    return (p) => seq[Math.floor(Math.min(hexAt(p, 0, -gap), hexAt(p, 0, gap)))];
  },
  chevrons(rng, colors) {
    const seq = sequence(rng, 30, colors);
    const w = rng.pick([2, 4, 4, 6]);
    const dir = rng.pick([1, -1]);
    return (p) => seq[Math.floor((p.y + dir * Math.abs(p.x) + 20) / w)];
  },
  zigzag(rng, colors) {
    const seq = sequence(rng, 30, colors);
    const w = rng.pick([4, 6]);
    const period = rng.pick([5, 5, 2.5]);
    return (p) => {
      const t = mod(p.x + 5, period * 2);
      const zig = period === 2.5 ? (Math.floor((p.x + 5) / 2) % 2 ? 2 - mod(p.x + 5, 2) : mod(p.x + 5, 2)) : t < period ? t : period * 2 - t;
      return seq[Math.floor((p.y + zig + 20) / w)];
    };
  },
  hexField(rng, colors) {
    const seq = sequence(rng, 30, colors);
    const back = rng.int(0, colors - 1);
    const size = rng.pick([1, 2, 2]);
    const step = size + rng.pick([1, 2]);
    const inner = rng.bool(0.5) && size > 1 ? rng.int(0, colors - 1) : -1;
    const spots: [number, number, number][] = [];
    for (let i = -6; i <= 6; i++) for (let j = -8; j <= 8; j++) spots.push([i * step, (2 * j + mod(i, 2)) * step, Math.abs(i) * 3 + Math.abs(2 * j + mod(i, 2))]);
    return (p) => {
      for (const [x, y, ring] of spots) {
        const d = hexAt(p, x, y);
        if (d < 1 && inner >= 0) return inner;
        if (d < size) return seq[ring % seq.length] === back ? (back + 1) % colors : seq[ring % seq.length];
      }
      return back;
    };
  },
  diamonds(rng, colors) {
    const k = rng.pick([2, 3, 4]);
    const seq = sequence(rng, 40, colors);
    const mirror = rng.bool(0.8);
    return (p) => {
      const u = Math.floor((mirror ? Math.min(p.b, p.c) : p.b) / k);
      const v = Math.floor((mirror ? Math.max(p.b, p.c) : p.c) / k);
      return seq[mod(u * 3 + v * 5, 40)];
    };
  },
  star(rng, colors) {
    const seq = sequence(rng, 12, colors);
    const s = rng.pick([1, 2]);
    const cy = rng.pick([0, 0, 6]);
    return (p) => {
      const q = { ...p, y: p.y - cy, b: (p.y - cy - p.x) / 2, c: (p.y - cy + p.x) / 2 };
      // Star level: the second largest strip distance, so points stick out of a hexagon.
      const d = [Math.abs(q.a), Math.abs(q.b), Math.abs(q.c)].sort((m, n) => m - n);
      return seq[Math.floor((d[1] * 1.0001) / s) + (d[2] > 6 ? 5 : 0)];
    };
  },
  cubes(rng, colors) {
    const s = rng.pick([2, 3, 4]);
    const seq = sequence(rng, 3, colors);
    const alt = sequence(rng, 3, colors);
    const swap = rng.bool(0.6);
    return (p) => {
      let best = 0;
      let bd = Infinity;
      let at: [number, number] = [0, 0];
      for (let i = -5; i <= 5; i++)
        for (let j = -7; j <= 7; j++) {
          const x = i * s;
          const y = (2 * j + mod(i, 2)) * s;
          // Hexagons that tile: centers two strips apart in every direction.
          if (mod(Math.round((y - x) / (2 * s)) - i, 3) !== 0) continue;
          const d = hexAt(p, x, y);
          if (d < bd) {
            bd = d;
            at = [x, y];
            best = Math.abs(i);
          }
        }
      const x = p.x - at[0];
      const y = p.y - at[1];
      const face = y < -Math.abs(x) ? 0 : x < 0 ? 1 : 2;
      return (swap && best % 2 ? alt : seq)[face];
    };
  },
  patches(rng, colors) {
    const n = rng.int(3, 8);
    const seeds = Array.from({ length: n }, () => ({ x: rng.next() * 5, y: rng.next() * 12, k: rng.int(0, colors - 1) }));
    const half = rng.bool(0.35);
    if (half) seeds.forEach((s) => (s.y = s.y * 2 - 12));
    return (p) => {
      let best = Infinity;
      let k = 0;
      for (const s of seeds) {
        const d = hexAt({ ...p, x: Math.abs(p.x), y: half ? p.y : Math.abs(p.y) }, s.x, s.y);
        if (d < best) {
          best = d;
          k = s.k;
        }
      }
      return k;
    };
  },
  petals(rng, colors) {
    const seq = sequence(rng, 10, colors);
    const other = sequence(rng, 10, colors);
    const cy = rng.pick([0, 0, 6]);
    return (p) => {
      const x = p.x;
      const y = p.y - cy;
      const d = Math.floor(hexAt(p, 0, cy) / 1);
      const sector = Math.floor(mod(Math.atan2(y / Math.sqrt(3), x) + Math.PI / 6, Math.PI * 2) / (Math.PI / 3));
      return (sector % 2 ? seq : other)[d];
    };
  },
};

/** Lay one design over another through a simple cut-out. */
function layered(rng: Rng, colors: number): Paint {
  const names = Object.keys(PATTERNS);
  const under = PATTERNS[rng.pick(names)](rng, colors);
  const over = PATTERNS[rng.pick(names)](rng, colors);
  const size = rng.pick([2, 3, 4]);
  const cut = rng.pick(['hex', 'band', 'column', 'sides']);
  return (p) => {
    const inside = cut === 'hex' ? hexAt(p, 0, 0) < size : cut === 'band' ? Math.max(Math.abs(p.b), Math.abs(p.c)) < size + 0.01 : cut === 'column' ? Math.abs(p.x) < size - 1 : Math.abs(p.x) > size;
    return (inside ? over : under)(p);
  };
}

function relabel(cells: number[]): number[] {
  const map = new Map<number, number>();
  return cells.map((c) => {
    if (!map.has(c)) map.set(c, map.size);
    return map.get(c)!;
  });
}

const only = process.argv[2] as Diff | undefined;
const out: Record<Diff, string[]> = { easy: [], medium: [], hard: [] };
for (const diff of Object.keys(PLAN) as Diff[]) {
  if (only && only !== diff) continue;
  const p = PLAN[diff];
  const rng = new Rng(20261226 + diff.length);
  const names = [...Object.keys(PATTERNS), 'layered', 'layered', 'layered'];
  const perPattern = new Map<string, number>();
  const seen = new Set<string>();
  const started = Date.now();
  let tries = 0;
  while (out[diff].length < p.count && Date.now() - started < p.seconds * 1000) {
    tries++;
    const name = names[tries % names.length];
    const cap = name === 'layered' ? p.count * 0.5 : Math.max(8, Math.ceil(p.count / 7));
    if ((perPattern.get(name) ?? 0) >= cap) continue;
    const colors = rng.int(p.colors[0], p.colors[1]);
    const paint = name === 'layered' ? layered(rng, colors) : PATTERNS[name](rng, colors);
    const cells = relabel(POINTS.map(paint));
    if (Math.max(...cells) + 1 !== colors) continue;
    const code = cells.join('');
    if (seen.has(code)) continue;
    seen.add(code);
    const graph = graphOf(cells);
    if (!graph || graph.patches.length < p.patches[0] || graph.patches.length > p.patches[1]) continue;
    // Every patch is big enough to tap (triangles cut by the top or bottom edge are half-size).
    if (graph.cellOf.some((c) => patchAt(cells, c).length < 2)) continue;
    // Every color covers a fair share, so no paper is a throwaway.
    const share = Array.from({ length: colors }, (_, k) => cells.filter((c) => c === k).length);
    if (Math.min(...share) < 12) continue;
    const sol = solveFolds(cells, p.budget, p.par[1]);
    if (!sol?.proven || sol.moves.length < p.par[0] || sol.moves.length > p.par[1]) continue;
    // Counting colors alone shouldn't be the whole answer above Easy.
    if (diff !== 'easy' && sol.moves.length === colors - 1) continue;
    perPattern.set(name, (perPattern.get(name) ?? 0) + 1);
    out[diff].push(`${sol.moves.length}${code}`);
  }
  const pars = out[diff].map((s) => s[0]);
  console.log(`${diff}: ${out[diff].length}/${p.count} from ${tries} tries in ${((Date.now() - started) / 1000).toFixed(1)}s · pars ${[...new Set(p.par)].map((n) => `${n}: ${pars.filter((x) => x === String(n)).length}`).join(', ')} ·`, Object.fromEntries(perPattern));
}

const lines = (list: string[]) => list.map((b) => `    '${b}',`).join('\n');
if (!only)
  writeFileSync(
    'src/games/paper-moon/library.ts',
    `/**
 * Paper Moon design library, generated by \`scripts/gen-paper-moon.ts\`; don't edit by hand.
 * Each design: its par (the proven fewest folds), then one color digit per
 * triangle, row by row (grid in \`engine.ts\`). Pars: easy ${PLAN.easy.par.join('–')}, medium
 * ${PLAN.medium.par.join('–')}, hard ${PLAN.hard.par[0]}.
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
