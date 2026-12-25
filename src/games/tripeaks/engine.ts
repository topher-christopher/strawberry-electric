/**
 * TriPeaks — 28 cards in three overlapping peaks, one waste pile, 23-card stock.
 * Play any uncovered card one rank above/below the waste (K↔A wraps).
 * Streak scoring: each chained card is worth more; clearing a peak top pays a bonus.
 */
import { standardDeck, type Card } from '@/games/shared/cards';
import type { GameEngine } from '@/games/types';

export interface TriPeaksState {
  /** 28 slots; null once played. Rows: 3 / 6 / 9 / 10. */
  tableau: (Card | null)[];
  stock: Card[];
  waste: Card[];
  streak: number;
  bestStreak: number;
  score: number;
  peaksCleared: number;
}

export const ROWS = [3, 6, 9, 10];
export const ROW_START = [0, 3, 9, 18];

export interface SlotPos {
  row: number;
  /** x in card-width units from the left of the 10-wide bottom row. */
  x: number;
}

/** Positions + which slots cover each slot. */
export const SLOTS: { pos: SlotPos; coveredBy: number[] }[] = (() => {
  const out: { pos: SlotPos; coveredBy: number[] }[] = [];
  for (let p = 0; p < 3; p++) out.push({ pos: { row: 0, x: p * 3 + 1.5 }, coveredBy: [3 + p * 2, 3 + p * 2 + 1] });
  for (let i = 0; i < 6; i++) {
    const p = Math.floor(i / 2);
    const j = i % 2;
    out.push({ pos: { row: 1, x: p * 3 + j + 1 }, coveredBy: [9 + p * 3 + j, 9 + p * 3 + j + 1] });
  }
  for (let i = 0; i < 9; i++) out.push({ pos: { row: 2, x: i + 0.5 }, coveredBy: [18 + i, 18 + i + 1] });
  for (let i = 0; i < 10; i++) out.push({ pos: { row: 3, x: i }, coveredBy: [] });
  return out;
})();

export function isExposed(tableau: (Card | null)[], slot: number): boolean {
  return tableau[slot] !== null && SLOTS[slot].coveredBy.every((c) => tableau[c] === null);
}

export function isAdjacentRank(a: number, b: number): boolean {
  const d = Math.abs(a - b);
  return d === 1 || d === 12;
}

export function canPlay(state: TriPeaksState, slot: number): boolean {
  const waste = state.waste[state.waste.length - 1];
  const card = state.tableau[slot];
  return !!card && !!waste && isExposed(state.tableau, slot) && isAdjacentRank(card.rank, waste.rank);
}

function revealExposed(tableau: (Card | null)[]): (Card | null)[] {
  return tableau.map((c, i) => (c && !c.faceUp && isExposed(tableau, i) ? { ...c, faceUp: true } : c));
}

export function playCard(state: TriPeaksState, slot: number): TriPeaksState | null {
  if (!canPlay(state, slot)) return null;
  const card = state.tableau[slot]!;
  const tableau = state.tableau.slice();
  tableau[slot] = null;
  const streak = state.streak + 1;
  let score = state.score + 50 + 25 * (streak - 1);
  let peaksCleared = state.peaksCleared;
  if (slot < 3) {
    peaksCleared += 1;
    score += peaksCleared === 3 ? 1500 : 500;
  }
  return {
    ...state,
    tableau: revealExposed(tableau),
    waste: [...state.waste, { ...card, faceUp: true }],
    streak,
    bestStreak: Math.max(state.bestStreak, streak),
    score,
    peaksCleared,
  };
}

export function drawStock(state: TriPeaksState): TriPeaksState | null {
  if (state.stock.length === 0) return null;
  const card = state.stock[state.stock.length - 1];
  return { ...state, stock: state.stock.slice(0, -1), waste: [...state.waste, { ...card, faceUp: true }], streak: 0 };
}

export function playableSlots(state: TriPeaksState): number[] {
  const out: number[] = [];
  for (let i = 0; i < 28; i++) if (canPlay(state, i)) out.push(i);
  return out;
}

/**
 * The best card to play right now: the one that keeps the longest run of
 * plays going before the player has to draw. Ties go to the card that
 * is highest up a peak (clears toward the +500 bonuses). Null if nothing plays.
 */
export function bestPlay(state: TriPeaksState): number | null {
  const first = playableSlots(state);
  if (first.length === 0) return null;
  const memo = new Map<string, number>();
  // Longest chain from a board (bitmask of cleared slots) with `rank` showing on the waste.
  const chain = (tableau: (Card | null)[], mask: number, rank: number): number => {
    const key = `${mask}:${rank}`;
    const hit = memo.get(key);
    if (hit !== undefined) return hit;
    let best = 0;
    for (let i = 0; i < 28; i++) {
      const card = tableau[i];
      if (!card || !isExposed(tableau, i) || !isAdjacentRank(card.rank, rank)) continue;
      const next = tableau.slice();
      next[i] = null;
      best = Math.max(best, 1 + chain(next, mask | (1 << i), card.rank));
    }
    memo.set(key, best);
    return best;
  };
  let pick = first[0];
  let pickLen = -1;
  for (const slot of first) {
    const next = state.tableau.slice();
    const card = next[slot]!;
    next[slot] = null;
    const len = 1 + chain(next, 1 << slot, card.rank);
    if (len > pickLen || (len === pickLen && slot < pick)) {
      pick = slot;
      pickLen = len;
    }
  }
  return pick;
}

export function cardsLeft(state: TriPeaksState): number {
  return state.tableau.filter(Boolean).length;
}

export const tripeaksEngine: GameEngine<TriPeaksState, Record<string, never>> = {
  id: 'tripeaks',
  saveVersion: 1,
  defaultOptions: {},
  create(rng) {
    const deck = rng.shuffle(standardDeck());
    const tableau = revealExposed(deck.slice(0, 28).map((c) => ({ ...c, faceUp: false })));
    const rest = deck.slice(28);
    return {
      tableau,
      waste: [{ ...rest[0], faceUp: true }],
      stock: rest.slice(1),
      streak: 0,
      bestStreak: 0,
      score: 0,
      peaksCleared: 0,
    };
  },
  status(s) {
    if (cardsLeft(s) === 0) return 'won';
    if (s.stock.length === 0 && playableSlots(s).length === 0) return 'lost';
    return 'playing';
  },
  score: (s) => s.score,
  finalize(s, { cleared }) {
    const stockBonus = cleared ? s.stock.length * 100 : 0;
    return {
      score: s.score + stockBonus,
      metrics: [{ key: 'best-streak', label: 'Best Streak', value: s.bestStreak, better: 'higher', format: 'int' }],
      headline: { label: 'Cards left', value: cardsLeft(s), format: 'int', detail: cardsLeft(s) === 0 ? 'all clear ✓' : undefined },
    };
  },
};
