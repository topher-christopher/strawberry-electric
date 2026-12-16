/**
 * Cafe Fizz · Tall Order (v1.10). One tall, empty bottle stands in the middle
 * with an order ticket: the drinks it must hold, bottom → top. Small cups
 * (`CUP` sips each) stand left and right of it.
 *
 *  - Tap a cup whose top drink is the one the ticket needs next: it pours into
 *    the bottle (as much as the ticket wants of that drink, in a row).
 *  - Otherwise the tap pours cup → cup by the usual Cafe Fizz rules (onto the
 *    same drink or into an empty cup), to dig out what the order needs.
 *  - The bottle full = order served (win).
 *
 * Deals are built backwards from a served order (bottle full, cups empty) by
 * undoing legal moves one at a time, so every deal can be won; `solveTall`
 * gives hints and checks that a deal needs some digging.
 */
import type { Rng } from '@/utils/seededRandom';
import { applyPour, canPour, isUniform, rankTargets, topRun } from '@/games/shared/sortCore';

/** Sips a small cup holds. */
export const CUP = 3;

export type TallSize = 'easy' | 'medium' | 'hard';

/** Drinks on the menu, bottle size (sips) and cups, per menu size. */
export const TALL_SHAPE: Record<TallSize, { kinds: number; bottle: number; cups: number; digs: number }> = {
  easy: { kinds: 4, bottle: 12, cups: 6, digs: 2 },
  medium: { kinds: 5, bottle: 15, cups: 7, digs: 3 },
  hard: { kinds: 6, bottle: 18, cups: 8, digs: 5 },
};

export interface TallOrder {
  /** Drink kinds the bottle must hold, bottom → top. */
  recipe: number[];
  /** Sips already in the bottle (`recipe.slice(0, filled)`). */
  filled: number;
}

/** The part of the state Tall Order needs (DrinkState has it). */
export interface TallLike {
  tubes: number[][];
  capacity: number;
  moves: number;
  order?: TallOrder;
}

export type TallMove = { kind: 'serve'; from: number } | { kind: 'pour'; from: number; to: number };

const top = (t: number[]) => t[t.length - 1];

/** The drink the ticket needs next (undefined once the order is served). */
export function nextKind(s: TallLike): number | undefined {
  return s.order ? s.order.recipe[s.order.filled] : undefined;
}

export function orderServed(s: TallLike): boolean {
  return Boolean(s.order) && s.order!.filled >= s.order!.recipe.length;
}

/** Sips a serve from this cup would pour (0 = its top isn't what the ticket needs). */
export function serveAmount(s: TallLike, from: number): number {
  const want = nextKind(s);
  const cup = s.tubes[from];
  if (want === undefined || !cup?.length || top(cup) !== want) return 0;
  const { recipe, filled } = s.order!;
  let slots = 0;
  while (filled + slots < recipe.length && recipe[filled + slots] === want) slots++;
  return Math.min(topRun(cup), slots);
}

export function serve<T extends TallLike>(s: T, from: number): T | null {
  const n = serveAmount(s, from);
  if (!n) return null;
  const tubes = s.tubes.slice();
  tubes[from] = tubes[from].slice(0, tubes[from].length - n);
  return { ...s, tubes, order: { ...s.order!, filled: s.order!.filled + n }, moves: s.moves + 1 };
}

/** One-tap: serve if this cup has what the order needs, else Smart Pour to the best cup. */
export function tapCup<T extends TallLike>(s: T, from: number): { next: T; move: TallMove } | null {
  const served = serve(s, from);
  if (served) return { next: served, move: { kind: 'serve', from } };
  const [to] = rankTargets(s, from, true);
  if (to === undefined) return null;
  const next = applyPour(s, { from, to }, true);
  return next ? { next, move: { kind: 'pour', from, to } } : null;
}

/** Cup → cup pours worth trying (no pure stack into an empty cup; one empty cup is as good as another). */
function pours(tubes: number[][], capacity: number): { from: number; to: number }[] {
  const out: { from: number; to: number }[] = [];
  for (let f = 0; f < tubes.length; f++) {
    let emptyTried = false;
    for (let t = 0; t < tubes.length; t++) {
      if (!canPour(tubes, capacity, f, t)) continue;
      if (tubes[t].length === 0) {
        if (emptyTried || isUniform(tubes[f])) continue;
        emptyTried = true;
      }
      out.push({ from: f, to: t });
    }
  }
  return out;
}

export function tallStuck(s: TallLike): boolean {
  if (orderServed(s)) return false;
  return !s.tubes.some((_, i) => serveAmount(s, i) > 0) && pours(s.tubes, s.capacity).length === 0;
}

const keyOf = (s: TallLike) => `${s.order!.filled}#${s.tubes.map((t) => t.join(',')).sort().join('|')}`;

/**
 * A winning line from here (serves first: pouring what the order needs right
 * away never hurts), `null` when there is none, `undefined` if the search gave up.
 */
export function solveTall(s: TallLike, limit = 30000): TallMove[] | null | undefined {
  const seen = new Set<string>();
  const path: TallMove[] = [];
  let aborted = false;
  const dfs = (cur: TallLike): boolean => {
    if (orderServed(cur)) return true;
    if (seen.size >= limit) {
      aborted = true;
      return false;
    }
    const k = keyOf(cur);
    if (seen.has(k)) return false;
    seen.add(k);
    const sv = cur.tubes.findIndex((_, i) => serveAmount(cur, i) > 0);
    if (sv !== -1) {
      path.push({ kind: 'serve', from: sv });
      if (dfs(serve(cur, sv)!)) return true;
      path.pop();
      return false;
    }
    // Prefer pours that uncover the drink the order needs next.
    const want = nextKind(cur);
    const moves = pours(cur.tubes, cur.capacity)
      .map((m) => {
        const from = cur.tubes[m.from];
        const below = from[from.length - 1 - topRun(from)];
        return { m, score: (below === want ? 10 : 0) + (cur.tubes[m.to].length ? 3 : 0) };
      })
      .sort((a, b) => b.score - a.score);
    for (const { m } of moves) {
      path.push({ kind: 'pour', ...m });
      if (dfs(applyPour(cur, m, true)!)) return true;
      path.pop();
      if (aborted) return false;
    }
    return false;
  };
  if (dfs(s)) return path.slice();
  return aborted ? undefined : null;
}

/** The next good move (hint), or null when nothing wins from here (Undo). */
export function tallHint(s: TallLike): TallMove | null {
  const line = solveTall(s, 20000);
  return line?.[0] ?? null;
}

/* ------------------------------------------------------------------ */
/* Deals                                                               */
/* ------------------------------------------------------------------ */

/** The order ticket: layers of 1–3 sips, no drink twice in a row, every drink on the menu used. */
function makeRecipe(rng: Rng, kinds: number, size: number): number[] {
  for (;;) {
    const recipe: number[] = [];
    let prev = -1;
    while (recipe.length < size) {
      const left = size - recipe.length;
      const len = Math.min(left, rng.pick([1, 2, 2, 3, 3]));
      let kind = rng.int(0, kinds - 1);
      if (kind === prev) kind = (kind + 1 + rng.int(0, kinds - 2)) % kinds;
      for (let i = 0; i < len; i++) recipe.push(kind);
      prev = kind;
    }
    // Merging two equal neighbours (from a 1-sip tail) is fine; every drink must show up.
    if (new Set(recipe).size === kinds) return recipe;
  }
}

/**
 * Undo random moves from a served order until the bottle is empty and the cups
 * are mixed. Each undo is checked to be the exact reverse of a legal move, so
 * replaying them forwards wins.
 */
function unbuild(rng: Rng, recipe: number[], cups: number, steps: number): number[][] | null {
  const tubes: number[][] = Array.from({ length: cups }, () => []);
  let filled = recipe.length;
  let shuffles = 0;
  for (let guard = 0; guard < 600 && (filled > 0 || shuffles < steps); guard++) {
    const unserve: (() => void)[] = [];
    if (filled > 0) {
      const c = recipe[filled - 1];
      let run = 1;
      while (run < filled && recipe[filled - 1 - run] === c) run++;
      for (let k = 1; k <= Math.min(run, CUP); k++) {
        tubes.forEach((t, i) => {
          if (t.length + k <= CUP && (t.length === 0 || top(t) !== c)) {
            unserve.push(() => {
              for (let j = 0; j < k; j++) tubes[i].push(c);
              filled -= k;
            });
          }
        });
      }
    }
    const unpour: (() => void)[] = [];
    tubes.forEach((b, bi) => {
      if (!b.length) return;
      const c = top(b);
      const r = topRun(b);
      for (let m = 1; m <= r; m++) {
        if (m === r && m !== b.length) continue; // B before the pour must end in c (or be empty)
        tubes.forEach((a, ai) => {
          if (ai === bi || a.length + m > CUP) return;
          const aTopC = a.length > 0 && top(a) === c;
          if (a.length + m === CUP && (a.length === 0 || isUniform(a)) && (a.length === 0 || top(a) === c)) return; // A would be a finished cup
          if (aTopC && b.length !== CUP) return; // the pour would have moved more than m
          unpour.push(() => {
            tubes[bi] = b.slice(0, b.length - m);
            tubes[ai] = [...a, ...Array<number>(m).fill(c)];
            shuffles++;
          });
        });
      }
    });
    const preferServe = filled > 0 && (shuffles >= steps || rng.next() < 0.5);
    const pool = preferServe && unserve.length ? unserve : unpour.length ? unpour : unserve;
    if (!pool.length) return null;
    rng.pick(pool)();
  }
  return filled === 0 && shuffles >= steps ? tubes : null;
}

/** A Tall Order deal: the ticket and the cups (bottle empty). Always winnable. */
export function generateTall(rng: Rng, size: TallSize): { recipe: number[]; tubes: number[][] } {
  const shape = TALL_SHAPE[size];
  // The deal that takes the most digging so far (any winnable deal beats none).
  let best: { recipe: number[]; tubes: number[][]; digs: number } | null = null;
  for (let attempt = 0; attempt < 120; attempt++) {
    const recipe = makeRecipe(rng, shape.kinds, shape.bottle);
    const tubes = unbuild(rng, recipe, shape.cups, Math.round(shape.bottle * 1.5));
    if (!tubes) continue;
    const line = solveTall({ tubes, capacity: CUP, moves: 0, order: { recipe, filled: 0 } }, 20000);
    if (!line) continue;
    const digs = line.filter((m) => m.kind === 'pour').length;
    if (!best || digs > best.digs) best = { recipe, tubes, digs };
    if (digs >= shape.digs) break;
  }
  if (best) return { recipe: best.recipe, tubes: best.tubes };
  // Practically unreachable: serve the ticket from cups that already hold it in order.
  const recipe = makeRecipe(rng, shape.kinds, shape.bottle);
  const tubes: number[][] = Array.from({ length: shape.cups }, () => []);
  recipe.forEach((k, i) => tubes[Math.floor((recipe.length - 1 - i) / CUP) % shape.cups].push(k));
  return { recipe, tubes: tubes.map((t) => t.reverse()) };
}
