/**
 * Triple Berry (CH 23) — a sliding-number game with the rules of Threes, in our own colors:
 *
 *  - 4×4 board, nine cards to start. A swipe moves every card that can move by
 *    exactly one space (it doesn't fly across the board like 2048).
 *  - 1 and 2 make 3. From 3 up, only twins join: 3+3=6, 6+6=12, …
 *  - Cards come from a shuffled deck of twelve (four 1s, four 2s, four 3s),
 *    reshuffled when it runs out. Once a 48 is on the board, one card in 21 is a
 *    bonus card: anything from 6 up to an eighth of your highest card.
 *  - The new card slides in from the side you swiped away from, in one of the
 *    rows (or columns) that moved. You always see what's coming next.
 *  - No moves left: every card from 3 up scores 3 to the power of its rank.
 */
import type { GameEngine, GameOptions } from '@/games/types';
import { mulberry32 } from '@/utils/seededRandom';

export const N = 4;
/** A game that makes this card counts as a win (the original only keeps score). */
export const WIN_CARD = 192;
export const BIG_CARD = 384;
const BONUS_FROM = 48;
const BONUS_CHANCE = 1 / 21;
const START_CARDS = 9;

export type Dir = 'left' | 'right' | 'up' | 'down';
export const DIRS: readonly Dir[] = ['left', 'right', 'up', 'down'];

export interface Card {
  id: number;
  v: number;
}

export interface TripleState {
  /** Row by row. */
  cells: (Card | null)[];
  /** What's left of the deck; the last one is dealt first. */
  deck: number[];
  next: number;
  /** The next card is a bonus card (shown as “+”). */
  bonus: boolean;
  seed: number;
  /** Random numbers used so far. */
  draws: number;
  nextId: number;
}

const roll = (s: { seed: number; draws: number }) => mulberry32((s.seed ^ Math.imul(++s.draws, 0x9e3779b1)) >>> 0)();

function freshDeck(s: { seed: number; draws: number }): number[] {
  const deck = [1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3];
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(roll(s) * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

export const highestCard = (s: TripleState) => s.cells.reduce((m, c) => Math.max(m, c?.v ?? 0), 0);

/** Bonus cards that could turn up while `high` is the best card on the board. */
export function bonusCards(high: number): number[] {
  const out: number[] = [];
  for (let v = 6; v <= high / 8; v *= 2) out.push(v);
  return out;
}

/** Deal the upcoming card (mutates the draft it is given). */
function drawNext(s: TripleState): void {
  const high = highestCard(s);
  if (high >= BONUS_FROM && roll(s) < BONUS_CHANCE) {
    const pool = bonusCards(high);
    s.next = pool[Math.floor(roll(s) * pool.length)];
    s.bonus = true;
    return;
  }
  if (!s.deck.length) s.deck = freshDeck(s);
  else s.deck = s.deck.slice();
  s.next = s.deck.pop()!;
  s.bonus = false;
}

export const joins = (a: number, b: number) => (a + b === 3 ? a !== 0 && b !== 0 : a === b && a >= 3);

/** The four cells of line `n`, starting at the wall the cards move toward. */
export function lineCells(dir: Dir, n: number): number[] {
  return Array.from({ length: N }, (_, k) => {
    if (dir === 'left') return n * N + k;
    if (dir === 'right') return n * N + (N - 1 - k);
    if (dir === 'up') return k * N + n;
    return (N - 1 - k) * N + n;
  });
}

export interface Slide {
  cells: (Card | null)[];
  /** Ids of the cards that move one space. */
  moving: Set<number>;
  /** Joined pairs: the card that stays put (now covered) and the one that slid onto it. */
  joined: { at: number; under: Card; over: Card; v: number }[];
  /** Lines that moved. */
  lines: number[];
}

/** What a swipe does to the cards already on the board, or null when nothing can move. */
export function slide(cells: (Card | null)[], dir: Dir): Slide | null {
  const out = cells.slice();
  const moving = new Set<number>();
  const joined: Slide['joined'] = [];
  const lines: number[] = [];
  for (let n = 0; n < N; n++) {
    const line = lineCells(dir, n);
    let moved = false;
    for (let k = 1; k < N; k++) {
      const card = out[line[k]];
      if (!card) continue;
      const wall = out[line[k - 1]];
      if (wall && !joins(wall.v, card.v)) continue;
      if (wall) joined.push({ at: line[k - 1], under: wall, over: card, v: wall.v + card.v });
      out[line[k - 1]] = wall ? { id: card.id, v: wall.v + card.v } : card;
      out[line[k]] = null;
      moving.add(card.id);
      moved = true;
    }
    if (moved) lines.push(n);
  }
  return lines.length ? { cells: out, moving, joined, lines } : null;
}

export interface SwipeResult {
  next: TripleState;
  slide: Slide;
  /** Where the new card came in. */
  dealt: { at: number; card: Card };
}

export function swipe(s: TripleState, dir: Dir): SwipeResult | null {
  const sl = slide(s.cells, dir);
  if (!sl) return null;
  const next: TripleState = { ...s, cells: sl.cells };
  const line = sl.lines[Math.floor(roll(next) * sl.lines.length)];
  const at = lineCells(dir, line)[N - 1];
  const card: Card = { id: next.nextId++, v: s.next };
  next.cells[at] = card;
  drawNext(next);
  return { next, slide: sl, dealt: { at, card } };
}

export const canMove = (s: TripleState) => DIRS.some((d) => slide(s.cells, d) !== null);

/** 3 → 3, 6 → 9, 12 → 27, … (1s and 2s are worth nothing). */
export function cardPoints(v: number): number {
  return v < 3 ? 0 : 3 ** (Math.round(Math.log2(v / 3)) + 1);
}

export const boardScore = (s: TripleState) => s.cells.reduce((sum, c) => sum + (c ? cardPoints(c.v) : 0), 0);

export const tripleEngine: GameEngine<TripleState, GameOptions> = {
  id: 'triple-berry',
  saveVersion: 1,
  defaultOptions: {},
  create(rng) {
    const s: TripleState = { cells: new Array<Card | null>(N * N).fill(null), deck: [], next: 0, bonus: false, seed: rng.int(0, 0x3fffffff), draws: 0, nextId: 0 };
    s.deck = freshDeck(s);
    const spots = rng.shuffle(Array.from({ length: N * N }, (_, i) => i)).slice(0, START_CARDS);
    for (const at of spots) s.cells[at] = { id: s.nextId++, v: s.deck.pop()! };
    drawNext(s);
    return s;
  },
  status: (s) => (canMove(s) ? 'playing' : highestCard(s) >= WIN_CARD ? 'won' : 'lost'),
  score: boardScore,
  finalize(s) {
    const high = highestCard(s);
    return {
      score: boardScore(s),
      metrics: [{ key: 'highest-card', label: 'Highest Tile', value: high, better: 'higher', format: 'int' }],
      flags: high >= BIG_CARD ? ['big-card'] : [],
      headline: { label: 'Highest tile', value: high, format: 'int' },
    };
  },
};
