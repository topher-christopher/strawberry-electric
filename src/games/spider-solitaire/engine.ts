/**
 * Spider Solitaire — 104 cards, 10 columns, 5 stock deals, 8 runs to win.
 * Chill rules: dealing is allowed even with empty columns.
 * Scoring (classic): start 500, −1 per move, +100 per completed K→A run.
 */
import type { Card, Suit } from '@/games/shared/cards';
import type { GameEngine } from '@/games/types';
import { timeBonus } from '@/games/types';

export interface SpiderState {
  cols: Card[][];
  stock: Card[];
  /** Completed K→A runs, in completion order. */
  done: Card[][];
  score: number;
}

export type SpiderOptions = { suits: '1' | '2' };

export interface SpiderMove {
  from: number;
  index: number;
  to: number;
}

const COLS = 10;

function buildDeck(suits: number): Card[] {
  const suitList: Suit[] = suits === 1 ? ['S'] : ['S', 'H'];
  const setsPerSuit = 8 / suitList.length;
  const cards: Card[] = [];
  let id = 0;
  for (const suit of suitList) for (let s = 0; s < setsPerSuit; s++) for (let rank = 1; rank <= 13; rank++) cards.push({ id: id++, rank, suit, faceUp: false });
  return cards;
}

/** Index where the movable same-suit descending run at the bottom of a column starts. */
export function runStart(col: Card[]): number {
  if (col.length === 0) return 0;
  let i = col.length - 1;
  while (i > 0) {
    const a = col[i - 1];
    const b = col[i];
    if (!a.faceUp || a.suit !== b.suit || a.rank !== b.rank + 1) break;
    i--;
  }
  return i;
}

export function canMoveFrom(col: Card[], index: number): boolean {
  return index < col.length && col[index].faceUp && index >= runStart(col);
}

function canPlace(card: Card, dest: Card[]): boolean {
  if (dest.length === 0) return true;
  return dest[dest.length - 1].rank === card.rank + 1;
}

function flipTop(col: Card[]): Card[] {
  if (col.length === 0) return col;
  const top = col[col.length - 1];
  if (top.faceUp) return col;
  return [...col.slice(0, -1), { ...top, faceUp: true }];
}

/** Remove a completed K→A same-suit run from the bottom of column `c`, if present. */
function collapse(state: SpiderState, c: number): SpiderState {
  const col = state.cols[c];
  if (col.length < 13) return state;
  const run = col.slice(-13);
  const suit = run[0].suit;
  for (let k = 0; k < 13; k++) {
    if (!run[k].faceUp || run[k].suit !== suit || run[k].rank !== 13 - k) return state;
  }
  const cols = state.cols.slice();
  cols[c] = flipTop(col.slice(0, -13));
  return { ...state, cols, done: [...state.done, run], score: state.score + 100 };
}

export function moveRun(state: SpiderState, m: SpiderMove): SpiderState | null {
  const src = state.cols[m.from];
  if (m.from === m.to || !canMoveFrom(src, m.index)) return null;
  const run = src.slice(m.index);
  if (!canPlace(run[0], state.cols[m.to])) return null;
  const cols = state.cols.slice();
  cols[m.from] = flipTop(src.slice(0, m.index));
  cols[m.to] = [...state.cols[m.to], ...run];
  return collapse({ ...state, cols, score: state.score - 1 }, m.to);
}

/**
 * How "charged" the board is, 0..1 — drives the glowing logo on the felt.
 * Counts cards sitting in ordered same-suit runs (finished runs count in full),
 * so it climbs as the board comes together, and a long run near K→A lights it up.
 */
export function spiderCharge(state: SpiderState): number {
  let ordered = state.done.length * 13;
  let longest = 0;
  for (const col of state.cols) {
    if (col.length === 0) continue;
    const len = col.length - runStart(col);
    if (len >= 2) ordered += len;
    longest = Math.max(longest, len);
  }
  const base = Math.sqrt(Math.min(1, ordered / 104));
  const nearRun = longest >= 7 ? longest / 13 : 0;
  return Math.min(1, Math.max(base, nearRun));
}

/** Face-down cards left on the tableau (a flip is always a good move). */
export function faceDownCount(state: SpiderState): number {
  let n = 0;
  for (const col of state.cols) for (const c of col) if (!c.faceUp) n++;
  return n;
}

export function dealRow(state: SpiderState): SpiderState | null {
  if (state.stock.length === 0) return null;
  const n = Math.min(COLS, state.stock.length);
  const dealt = state.stock.slice(-n).reverse();
  let next: SpiderState = {
    ...state,
    stock: state.stock.slice(0, -n),
    cols: state.cols.map((col, i) => (i < n ? [...col, { ...dealt[i], faceUp: true }] : col)),
    score: state.score - 1,
  };
  for (let c = 0; c < COLS; c++) next = collapse(next, c);
  return next;
}

/** Ranked legal destinations for the run starting at (from, index). Best first. */
export function rankDestinations(state: SpiderState, from: number, index: number): number[] {
  const src = state.cols[from];
  if (!canMoveFrom(src, index)) return [];
  const card = src[index];
  const scored: { to: number; score: number }[] = [];
  for (let to = 0; to < COLS; to++) {
    if (to === from) continue;
    const dest = state.cols[to];
    if (!canPlace(card, dest)) continue;
    let score: number;
    if (dest.length === 0) {
      if (index === 0) continue; // moving a whole column into an empty one does nothing
      score = 10;
    } else {
      const top = dest[dest.length - 1];
      score = top.suit === card.suit ? 40 : 25;
      // Prefer extending longer natural runs.
      score += dest.length - runStart(dest);
    }
    scored.push({ to, score });
  }
  return scored.sort((a, b) => b.score - a.score || a.to - b.to).map((s) => s.to);
}

export function smartMove(state: SpiderState, from: number, index: number): SpiderState | null {
  const [best] = rankDestinations(state, from, index);
  return best === undefined ? null : moveRun(state, { from, index, to: best });
}

/**
 * Moves that make visible progress (used for hints and the stuck check).
 *
 * Pure shuffles are left out: moving a run off a card it already sits on
 * naturally, to an equally good spot, and back again. A split is kept when it
 * builds a longer same-suit run than the one it leaves (that includes finishing
 * a K→A run: before v1.7 those were skipped, so the stuck banner could claim
 * "no moves" with a whole run one move from done).
 */
export function usefulMoves(state: SpiderState): (SpiderMove & { value: number })[] {
  const out: (SpiderMove & { value: number })[] = [];
  state.cols.forEach((col, from) => {
    if (col.length === 0) return;
    const start = runStart(col);
    const srcRun = col.length - start;
    for (let index = start; index < col.length; index++) {
      if (!col[index].faceUp) continue;
      const card = col[index];
      const parent = index > 0 ? col[index - 1] : null;
      for (const to of rankDestinations(state, from, index)) {
        const dest = state.cols[to];
        const reveals = parent !== null && !parent.faceUp;
        const sameSuit = dest.length > 0 && dest[dest.length - 1].suit === card.suit;
        const breaksNatural = index > start;
        const freesColumn = index === 0 && dest.length > 0;
        // The same-suit run the moved cards join at the destination.
        const newRun = sameSuit ? dest.length - runStart(dest) + (col.length - index) : 0;
        const completes = newRun >= 13;
        const alreadyNatural = parent !== null && parent.faceUp && parent.rank === card.rank + 1;
        if (alreadyNatural) {
          // On a same-suit parent (inside a run): only worth it if the new run is longer.
          // On an other-suit parent: only worth it onto its own suit. Parking it in an
          // empty column is a last resort (it can open up a longer build), so it stays, ranked last.
          const better = parent.suit === card.suit ? sameSuit && newRun > srcRun : sameSuit;
          if (!better && dest.length > 0) continue;
        }
        let value = 1;
        if (completes) value += 20;
        if (sameSuit) value += 4;
        if (reveals) value += 3;
        if (freesColumn) value += 2;
        if (breaksNatural && !sameSuit) value -= 2;
        if (dest.length === 0 && !reveals) value -= 1;
        out.push({ from, index, to, value });
      }
    }
  });
  return out.sort((a, b) => b.value - a.value);
}

export const spiderEngine: GameEngine<SpiderState, SpiderOptions> = {
  id: 'spider-solitaire',
  saveVersion: 1,
  defaultOptions: { suits: '1' },
  optionDefs: [
    {
      key: 'suits',
      label: 'Suits',
      choices: [
        { value: '1', label: '1 suit · chill' },
        { value: '2', label: '2 suits' },
      ],
    },
  ],
  create(rng, options) {
    const deck = rng.shuffle(buildDeck(Number(options.suits)));
    const cols: Card[][] = Array.from({ length: COLS }, () => []);
    let k = 0;
    for (let c = 0; c < COLS; c++) {
      const n = c < 4 ? 6 : 5;
      for (let i = 0; i < n; i++) cols[c].push({ ...deck[k++], faceUp: i === n - 1 });
    }
    return { cols, stock: deck.slice(k), done: [], score: 500 };
  },
  status: (s) => (s.done.length === 8 ? 'won' : 'playing'),
  score: (s) => Math.max(0, s.score),
  isStuck: (s) => s.stock.length === 0 && usefulMoves(s).length === 0 && s.done.length < 8,
  finalize(s, { seconds, moves, options, cleared }) {
    const bonus = cleared ? timeBonus(seconds, 1200, 400) : 0;
    const suffix = options.suits === '2' ? '-2s' : '';
    const label = options.suits === '2' ? ' (2 suits)' : '';
    return {
      score: Math.max(0, s.score) + bonus,
      metrics: cleared
        ? [
            { key: `fewest-moves${suffix}`, label: `Fewest Moves${label}`, value: moves, better: 'lower', format: 'int' },
            { key: `best-time${suffix}`, label: `Fastest Win${label}`, value: seconds, better: 'lower', format: 'time' },
          ]
        : [],
      headline: { label: 'Time', value: seconds, format: 'time', hintCheck: true },
    };
  },
};
