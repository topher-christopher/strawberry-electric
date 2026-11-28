/**
 * Arrow Tap-Away — tap an arrow; if nothing blocks its path to the edge it
 * zips away. Boards are built in reverse removal order (each new arrow gets a
 * direction that is clear among the arrows placed before it), so every board
 * is solvable and there is no fail state.
 */
import type { GameEngine } from '@/games/types';
import { timeBonus } from '@/games/types';

export type Dir = 0 | 1 | 2 | 3; // up, right, down, left
export const DX = [0, 1, 0, -1];
export const DY = [-1, 0, 1, 0];

export interface ArrowState {
  size: number;
  cells: (Dir | null)[];
  total: number;
  bumps: number;
  reveal: number;
  sizeKey: ArrowOptions['size'];
}

export type ArrowOptions = { size: 'small' | 'medium' | 'large' };

const SIZES = { small: 6, medium: 8, large: 10 } as const;
const LABEL = { small: 'Small', medium: 'Medium', large: 'Large' } as const;

export function rayClear(cells: (Dir | null)[], size: number, index: number, dir: Dir): boolean {
  let x = index % size;
  let y = Math.floor(index / size);
  for (;;) {
    x += DX[dir];
    y += DY[dir];
    if (x < 0 || y < 0 || x >= size || y >= size) return true;
    if (cells[y * size + x] !== null) return false;
  }
}

export function canExit(state: ArrowState, index: number): boolean {
  const d = state.cells[index];
  return d !== null && rayClear(state.cells, state.size, index, d);
}

export function tapArrow(state: ArrowState, index: number): { next: ArrowState; exited: boolean } | null {
  if (state.cells[index] === null) return null;
  if (!canExit(state, index)) return { next: { ...state, bumps: state.bumps + 1 }, exited: false };
  const cells = state.cells.slice();
  cells[index] = null;
  return { next: { ...state, cells }, exited: true };
}

export function remaining(state: ArrowState): number {
  return state.cells.reduce<number>((n, c) => n + (c === null ? 0 : 1), 0);
}

export function freeArrows(state: ArrowState): number[] {
  const out: number[] = [];
  state.cells.forEach((c, i) => {
    if (c !== null && canExit(state, i)) out.push(i);
  });
  return out;
}

function arrowScore(s: ArrowState): number {
  return Math.max(0, (s.total - remaining(s)) * 10 - s.bumps * 3);
}

export const arrowEngine: GameEngine<ArrowState, ArrowOptions> = {
  id: 'arrow-tap-away',
  saveVersion: 1,
  defaultOptions: { size: 'medium' },
  optionDefs: [
    {
      key: 'size',
      label: 'Board',
      choices: [
        { value: 'small', label: '6 × 6' },
        { value: 'medium', label: '8 × 8' },
        { value: 'large', label: '10 × 10' },
      ],
    },
  ],
  create(rng, { size: sizeKey }) {
    const size = SIZES[sizeKey];
    const n = size * size;
    // Place arrows ring by ring from the center outward (random within a ring).
    // Every cell's dominant outward ray then only crosses later rings, so at
    // least one direction is always clear → the board fills completely.
    const c = (size - 1) / 2;
    const order = Array.from({ length: n }, (_, i) => i)
      .map((i) => ({ i, k: Math.max(Math.abs((i % size) - c), Math.abs(Math.floor(i / size) - c)) + rng.next() * 0.9 }))
      .sort((a, b) => a.k - b.k)
      .map((o) => o.i);
    const cells: (Dir | null)[] = Array(n).fill(null);
    for (const i of order) {
      const options = ([0, 1, 2, 3] as Dir[]).filter((d) => rayClear(cells, size, i, d));
      if (options.length) cells[i] = rng.pick(options);
    }
    const total = cells.filter((x) => x !== null).length;
    return { size, cells, total, bumps: 0, reveal: rng.int(0, 2), sizeKey };
  },
  status: (s) => (remaining(s) === 0 ? 'won' : 'playing'),
  score: arrowScore,
  finalize(s, { seconds, cleared }) {
    const perfect = s.bumps === 0 ? 200 : 0;
    return {
      score: arrowScore(s) + (cleared ? timeBonus(seconds, s.total * 1.5, 300) + perfect : 0),
      metrics: cleared ? [{ key: `best-time-${s.sizeKey}`, label: `Best Clear (${LABEL[s.sizeKey]})`, value: seconds, better: 'lower', format: 'time' }] : [],
    };
  },
};
