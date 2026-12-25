/**
 * Cafe Fizz · Tall Order (one drink since v1.11). A tall, empty glass stands in
 * the middle and wants ONE drink, all the way to the top. That drink is spread
 * through the small cups (`CUP` sips each), buried under the others.
 *
 *  - Pick up a cup, then pour it into another cup by the usual Cafe Fizz rules
 *    (onto the same drink or into an empty cup) to dig the drink out.
 *  - When the drink is on top of a cup, pour that cup into the tall glass.
 *  - The glass full = order served (win). The other cups can stay a mess.
 *
 * Every deal is checked with `solveTall`, which also gives the hints. Orders
 * saved before v1.11 (several drinks in layers) can still be finished.
 */
import type { Rng } from '@/utils/seededRandom';
import { applyPour, canPour, isUniform, topRun } from '@/games/shared/sortCore';

/** Sips a small cup holds. */
export const CUP = 4;

export type TallSize = 'easy' | 'medium' | 'hard';

/** Drinks on the menu, sips the tall glass takes, cups, and the least digging a deal asks for. */
export const TALL_SHAPE: Record<TallSize, { kinds: number; bottle: number; cups: number; digs: number }> = {
  easy: { kinds: 4, bottle: 8, cups: 6, digs: 5 },
  medium: { kinds: 5, bottle: 10, cups: 8, digs: 8 },
  hard: { kinds: 6, bottle: 12, cups: 9, digs: 11 },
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

/** Pour one cup into another (null when the rules don't allow it). */
export function pourCup<T extends TallLike>(s: T, from: number, to: number): T | null {
  return applyPour(s, { from, to }, true);
}

/** The glass wants one drink only (every order dealt since v1.11). */
export const oneDrink = (s: TallLike) => Boolean(s.order) && s.order!.recipe.every((k) => k === s.order!.recipe[0]);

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

/**
 * A Tall Order deal: which drink the glass wants and the cups (glass empty).
 * Always winnable, and never a gift: the drink starts well buried.
 */
export function generateTall(rng: Rng, size: TallSize): { recipe: number[]; tubes: number[][] } {
  const { kinds, bottle, cups, digs: wanted } = TALL_SHAPE[size];
  const want = rng.int(0, kinds - 1);
  const recipe = new Array<number>(bottle).fill(want);
  const pool = [...recipe];
  for (let k = 0; k < kinds; k++) if (k !== want) for (let i = 0; i < CUP; i++) pool.push(k);
  // The deal that takes the most digging so far (any winnable deal beats none).
  let best: { tubes: number[][]; digs: number } | null = null;
  for (let attempt = 0; attempt < 80; attempt++) {
    const items = rng.shuffle(pool);
    const tubes: number[][] = Array.from({ length: cups }, (_, i) => items.slice(i * CUP, (i + 1) * CUP));
    if (tubes.some((t) => t.length === CUP && isUniform(t)) || tubes.filter((t) => t.length && top(t) === want).length > 2) continue;
    const line = solveTall({ tubes, capacity: CUP, moves: 0, order: { recipe, filled: 0 } }, 6000);
    if (!line) continue;
    const digs = line.filter((m) => m.kind === 'pour').length;
    if (!best || digs > best.digs) best = { tubes, digs };
    if (digs >= wanted) break;
  }
  if (best) return { recipe, tubes: best.tubes };
  // Practically unreachable: every drink already in its own cup.
  const tubes: number[][] = Array.from({ length: cups }, () => []);
  [...pool].sort((a, b) => a - b).forEach((k, i) => tubes[Math.floor(i / CUP) % cups].push(k));
  return { recipe, tubes };
}
