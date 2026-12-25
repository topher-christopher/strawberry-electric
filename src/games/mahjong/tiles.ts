/**
 * Pocket Mahjong tiles and hand math (pure, no React).
 *
 * 136 tiles: Dots, Bamboo and Characters 1–9 (four of each), the four Winds
 * and three Dragons (four of each); plus 4 bonus Flower tiles. A tile id is
 * 0–139; its *kind* (0–37) is what matters for matching:
 *   0–8 Dots · 9–17 Bamboo · 18–26 Characters · 27–30 E S W N · 31–33 Red, Green, White Dragon · 34–37 Flowers
 */

export const SUITED = 27;
export const KINDS = 34;
export const FLOWER_IDS = [136, 137, 138, 139];
export const TILE_COUNT = 140;

export type Suit = 'dots' | 'bamboo' | 'characters' | 'winds' | 'dragons' | 'flowers';

export const kindOf = (id: number) => (id >= 136 ? 34 + (id - 136) : Math.floor(id / 4));
export const isFlower = (id: number) => id >= 136;
export const suitOf = (k: number): Suit => (k < 9 ? 'dots' : k < 18 ? 'bamboo' : k < 27 ? 'characters' : k < 31 ? 'winds' : k < 34 ? 'dragons' : 'flowers');
export const rankOf = (k: number) => (k % 9) + 1;
export const isHonor = (k: number) => k >= 27 && k < 34;
export const isTerminal = (k: number) => k < 27 && (rankOf(k) === 1 || rankOf(k) === 9);
export const isDragon = (k: number) => k >= 31 && k < 34;

const SUIT_NAME: Record<Suit, string> = { dots: 'Dots', bamboo: 'Bamboo', characters: 'Characters', winds: 'Winds', dragons: 'Dragons', flowers: 'Flowers' };
const HONOR_NAME = ['East Wind', 'South Wind', 'West Wind', 'North Wind', 'Red Dragon', 'Green Dragon', 'White Dragon'];

export function kindName(k: number): string {
  if (k < SUITED) return `${rankOf(k)} ${SUIT_NAME[suitOf(k)]}`;
  if (k < KINDS) return HONOR_NAME[k - SUITED];
  return `Flower ${k - 33}`;
}
export const suitName = (s: Suit) => SUIT_NAME[s];

/** Counts per kind (0–33) for a list of tile ids (flowers ignored). */
export function countsOf(ids: readonly number[]): number[] {
  const c = new Array<number>(KINDS).fill(0);
  for (const id of ids) if (!isFlower(id)) c[kindOf(id)]++;
  return c;
}

/** Sort a hand by suit, then rank. */
export const sortTiles = (ids: number[]) => [...ids].sort((a, b) => kindOf(a) - kindOf(b) || a - b);

/** Every (sets, partial sets, pair) a block of counts can be split into (memoized: hands repeat a lot). */
type Split = [sets: number, partials: number, pair: number];
const blockMemo = new Map<string, Split[]>();

function blockSplits(c: number[], suited: boolean): Split[] {
  const key = (suited ? 's' : 'h') + c.join('');
  const hit = blockMemo.get(key);
  if (hit) return hit;
  const seen = new Set<string>();
  const out: Split[] = [];
  const n = c.length;
  const rec = (i: number, sets: number, part: number, pair: number) => {
    while (i < n && c[i] === 0) i++;
    if (i >= n) {
      const k = `${sets},${part},${pair}`;
      if (!seen.has(k)) {
        seen.add(k);
        out.push([sets, part, pair]);
      }
      return;
    }
    if (!pair && c[i] >= 2) {
      c[i] -= 2;
      rec(i, sets, part, 1);
      c[i] += 2;
    }
    if (c[i] >= 3) {
      c[i] -= 3;
      rec(i, sets + 1, part, pair);
      c[i] += 3;
    }
    if (suited && i <= 6 && c[i + 1] > 0 && c[i + 2] > 0) {
      c[i]--, c[i + 1]--, c[i + 2]--;
      rec(i, sets + 1, part, pair);
      c[i]++, c[i + 1]++, c[i + 2]++;
    }
    if (c[i] >= 2) {
      c[i] -= 2;
      rec(i, sets, part + 1, pair);
      c[i] += 2;
    }
    if (suited && i <= 7 && c[i + 1] > 0) {
      c[i]--, c[i + 1]--;
      rec(i, sets, part + 1, pair);
      c[i]++, c[i + 1]++;
    }
    if (suited && i <= 6 && c[i + 2] > 0) {
      c[i]--, c[i + 2]--;
      rec(i, sets, part + 1, pair);
      c[i]++, c[i + 2]++;
    }
    c[i]--;
    rec(i, sets, part, pair);
    c[i]++;
  };
  rec(0, 0, 0, 0);
  if (blockMemo.size > 20000) blockMemo.clear();
  blockMemo.set(key, out);
  return out;
}

/**
 * Shanten: how many tiles away from ready a hand is (0 = ready/tenpai, −1 =
 * complete) for the standard 4 sets + 1 pair. `melds` = sets already called.
 * Each suit (and the honors) is split on its own, then the best mix is taken.
 */
export function shanten(c: number[], melds: number): number {
  const blocks = [blockSplits(c.slice(0, 9), true), blockSplits(c.slice(9, 18), true), blockSplits(c.slice(18, 27), true), blockSplits(c.slice(27, 34), false)];
  const need = 4 - melds;
  let best = 8;
  const rec = (b: number, sets: number, part: number, pair: number) => {
    if (b === blocks.length) {
      if (sets > need) return;
      const s = 8 - 2 * (sets + melds) - Math.min(part, need - sets) - pair;
      if (s < best) best = s;
      return;
    }
    for (const [m, t, p] of blocks[b]) {
      if (pair + p > 1) continue;
      rec(b + 1, sets + m, part + t, pair + p);
    }
  };
  rec(0, 0, 0, 0);
  return best;
}

/** The plain recursive version (kept for the tests to check the fast one against). */
export function shantenSlow(c: number[], melds: number): number {
  const need = 4 - melds;
  let best = 8;
  const rec = (i: number, sets: number, part: number, pair: number) => {
    while (i < KINDS && c[i] === 0) i++;
    if (i >= KINDS) {
      const s = 8 - 2 * (sets + melds) - Math.min(part, need - sets) - pair;
      if (s < best) best = s;
      return;
    }
    const suited = i < SUITED;
    const r = suited ? rankOf(i) : 0;
    if (!pair && c[i] >= 2) {
      c[i] -= 2;
      rec(i, sets, part, 1);
      c[i] += 2;
    }
    if (c[i] >= 3 && sets < need) {
      c[i] -= 3;
      rec(i, sets + 1, part, pair);
      c[i] += 3;
    }
    if (suited && r <= 7 && c[i + 1] > 0 && c[i + 2] > 0 && sets < need) {
      c[i]--, c[i + 1]--, c[i + 2]--;
      rec(i, sets + 1, part, pair);
      c[i]++, c[i + 1]++, c[i + 2]++;
    }
    if (sets + part < need) {
      if (c[i] >= 2) {
        c[i] -= 2;
        rec(i, sets, part + 1, pair);
        c[i] += 2;
      }
      if (suited && r <= 8 && c[i + 1] > 0) {
        c[i]--, c[i + 1]--;
        rec(i, sets, part + 1, pair);
        c[i]++, c[i + 1]++;
      }
      if (suited && r <= 7 && c[i + 2] > 0) {
        c[i]--, c[i + 2]--;
        rec(i, sets, part + 1, pair);
        c[i]++, c[i + 2]++;
      }
    }
    c[i]--;
    rec(i, sets, part, pair);
    c[i]++;
  };
  rec(0, 0, 0, 0);
  return best;
}

export const isComplete = (c: number[], melds: number) => shanten(c, melds) === -1;

/** For a 13-tile (ready) hand: the kinds that would win it. */
export function winningKinds(c: number[], melds: number): number[] {
  const out: number[] = [];
  for (let k = 0; k < KINDS; k++) {
    if (c[k] >= 4) continue;
    c[k]++;
    if (shanten(c, melds) === -1) out.push(k);
    c[k]--;
  }
  return out;
}

/** Kinds that would improve a hand (lower its shanten), and how many of each are still unseen. */
export function improvingKinds(c: number[], melds: number, seen: number[]): { kind: number; left: number }[] {
  const s0 = shanten(c, melds);
  const out: { kind: number; left: number }[] = [];
  for (let k = 0; k < KINDS; k++) {
    const left = 4 - seen[k];
    if (left <= 0) continue;
    c[k]++;
    if (shanten(c, melds) < s0) out.push({ kind: k, left });
    c[k]--;
  }
  return out;
}

export interface DiscardOption {
  kind: number;
  shanten: number;
  /** Unseen tiles that would improve the hand after this discard. */
  ukeire: number;
  /** When it leaves the hand ready: the winning kinds. */
  waits: number[];
}

/**
 * Every distinct discard from a 14-tile hand, best first. Helpful-tile counts
 * (`ukeire`) are worked out for the discards that keep the hand closest to
 * ready; `full` works them out for every discard (drills explain them all).
 */
export function rankDiscards(hand: readonly number[], melds: number, seen: number[], full = false): DiscardOption[] {
  const c = countsOf(hand);
  const out: DiscardOption[] = [];
  const firstPass: { kind: number; shanten: number }[] = [];
  for (let k = 0; k < KINDS; k++) {
    if (!c[k]) continue;
    c[k]--;
    firstPass.push({ kind: k, shanten: shanten(c, melds) });
    c[k]++;
  }
  const bestS = Math.min(...firstPass.map((x) => x.shanten));
  for (const { kind: k, shanten: s } of firstPass) {
    if (!full && s > bestS) {
      out.push({ kind: k, shanten: s, ukeire: 0, waits: [] });
      continue;
    }
    c[k]--;
    const seenAfter = seen.slice();
    seenAfter[k]++;
    const imp = improvingKinds(c, melds, seenAfter);
    out.push({ kind: k, shanten: s, ukeire: imp.reduce((n, x) => n + x.left, 0), waits: s === 0 ? winningKinds(c, melds) : [] });
    c[k]++;
  }
  // Ties: let go of honors and terminals first (they connect to the least).
  const loose = (k: number) => (isHonor(k) ? 2 : isTerminal(k) ? 1 : 0);
  return out.sort((a, b) => a.shanten - b.shanten || b.ukeire - a.ukeire || loose(b.kind) - loose(a.kind) || a.kind - b.kind);
}

/** Split concealed counts into sets + one pair, using only triplets (pongs) or only runs (chows). */
function splitsAll(c: number[], kind: 'pongs' | 'chows'): boolean {
  for (let p = 0; p < KINDS; p++) {
    if (c[p] < 2) continue;
    const r = c.slice();
    r[p] -= 2;
    let ok = true;
    for (let i = 0; i < KINDS && ok; i++) {
      while (r[i] > 0 && ok) {
        if (kind === 'pongs') {
          if (r[i] >= 3) r[i] -= 3;
          else ok = false;
        } else if (i < SUITED && rankOf(i) <= 7 && r[i + 1] > 0 && r[i + 2] > 0) {
          r[i]--, r[i + 1]--, r[i + 2]--;
        } else ok = false;
      }
    }
    if (ok) return true;
  }
  return false;
}

export interface Meld {
  kind: 'chow' | 'pong' | 'kong';
  tiles: number[];
  /** Seat it was claimed from (undefined: concealed kong). */
  from?: number;
}

export interface Pattern {
  id: 'all-chows' | 'all-pongs' | 'straight' | 'half-flush' | 'full-flush' | 'self-drawn' | 'concealed' | 'dragon-pong' | 'flowers';
  name: string;
  fan: number;
}

/** 1-2-3, 4-5-6 and 7-8-9 of one suit as three of the four sets (called or not). */
function hasStraight(c: readonly number[], melds: readonly Meld[]): boolean {
  return [0, 9, 18].some((suit) => {
    const rest = c.slice();
    let made = melds.length;
    for (const start of [0, 3, 6]) {
      const first = suit + start;
      if (melds.some((m) => m.kind === 'chow' && Math.min(...m.tiles.map(kindOf)) === first)) continue;
      for (let d = 0; d < 3; d++) if (--rest[first + d] < 0) return false;
      made++;
    }
    return made <= 4 && isComplete(rest, made);
  });
}

/** The scoring patterns in a winning hand. */
export function patternsOf(hand: readonly number[], melds: readonly Meld[], flowers: number, selfDrawn: boolean): Pattern[] {
  const out: Pattern[] = [];
  const c = countsOf(hand);
  const all = [...hand, ...melds.flatMap((m) => m.tiles)].map(kindOf).filter((k) => k < KINDS);
  const suits = new Set(all.filter((k) => k < SUITED).map(suitOf));
  const honors = all.some(isHonor);
  if (melds.every((m) => m.kind === 'chow') && splitsAll(c, 'chows')) out.push({ id: 'all-chows', name: 'All Chows', fan: 1 });
  if (melds.every((m) => m.kind !== 'chow') && splitsAll(c, 'pongs')) out.push({ id: 'all-pongs', name: 'All Pongs', fan: 3 });
  if (hasStraight(c, melds)) out.push({ id: 'straight', name: 'Full Straight', fan: 2 });
  if (suits.size === 1 && !honors) out.push({ id: 'full-flush', name: 'Full Flush', fan: 6 });
  else if (suits.size === 1 && honors) out.push({ id: 'half-flush', name: 'Half Flush', fan: 3 });
  else if (suits.size === 0) out.push({ id: 'half-flush', name: 'All Honors', fan: 6 });
  if (selfDrawn) out.push({ id: 'self-drawn', name: 'Self-Drawn', fan: 1 });
  if (melds.every((m) => m.from === undefined)) out.push({ id: 'concealed', name: 'Concealed Hand', fan: 1 });
  const dragonSets = melds.filter((m) => m.kind !== 'chow' && isDragon(kindOf(m.tiles[0]))).length + [31, 32, 33].filter((k) => c[k] >= 3).length;
  for (let i = 0; i < dragonSets; i++) out.push({ id: 'dragon-pong', name: 'Dragon Pong', fan: 1 });
  for (let i = 0; i < flowers; i++) out.push({ id: 'flowers', name: 'Flower', fan: 1 });
  return out;
}

/** The score multiplier for a hand's patterns: ×1, then +½ per fan. */
export const multiplierOf = (patterns: readonly Pattern[]) => 1 + patterns.reduce((n, p) => n + p.fan, 0) * 0.5;
