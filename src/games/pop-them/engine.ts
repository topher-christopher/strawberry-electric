/**
 * Pop Them! — SameGame-style cluster collapse. Tap a group of 2+ touching
 * matching stamps; tiles fall down, then empty columns close in toward the
 * center. Score per pop = (size − 1)² × 5. Clearing the sheet pays +1,000.
 */
import type { GameEngine } from '@/games/types';

export interface PopTile {
  id: number;
  kind: number;
}

export interface PopState {
  width: number;
  height: number;
  /** Columns left → right; each lists tiles bottom → top. */
  cols: PopTile[][];
  score: number;
  biggest: number;
  kinds: number;
}

export type PopOptions = { kinds: '3' | '4' };

export const POP_SIZE = { width: 8, height: 10 };

export function tileAt(s: PopState, c: number, r: number): PopTile | undefined {
  return s.cols[c]?.[r];
}

export function groupAt(s: PopState, c: number, r: number): [number, number][] {
  const start = tileAt(s, c, r);
  if (!start) return [];
  const seen = new Set<string>([`${c},${r}`]);
  const stack: [number, number][] = [[c, r]];
  const out: [number, number][] = [];
  while (stack.length) {
    const [x, y] = stack.pop()!;
    out.push([x, y]);
    for (const [nx, ny] of [
      [x + 1, y],
      [x - 1, y],
      [x, y + 1],
      [x, y - 1],
    ]) {
      const k = `${nx},${ny}`;
      if (seen.has(k)) continue;
      const t = tileAt(s, nx, ny);
      if (t && t.kind === start.kind) {
        seen.add(k);
        stack.push([nx, ny]);
      }
    }
  }
  return out;
}

export const popPoints = (n: number) => (n < 2 ? 0 : (n - 1) * (n - 1) * 5);

export function popGroup(s: PopState, c: number, r: number): { next: PopState; popped: PopTile[] } | null {
  const group = groupAt(s, c, r);
  if (group.length < 2) return null;
  const remove = new Set(group.map(([x, y]) => s.cols[x][y].id));
  const popped = group.map(([x, y]) => s.cols[x][y]);
  const fallen = s.cols.map((col) => col.filter((t) => !remove.has(t.id)));
  const nonEmpty = fallen.filter((col) => col.length > 0);
  const start = Math.floor((s.width - nonEmpty.length) / 2);
  const cols: PopTile[][] = Array.from({ length: s.width }, (_, i) => (i >= start && i < start + nonEmpty.length ? nonEmpty[i - start] : []));
  return {
    next: { ...s, cols, score: s.score + popPoints(group.length), biggest: Math.max(s.biggest, group.length) },
    popped,
  };
}

export function remainingTiles(s: PopState): number {
  return s.cols.reduce((n, col) => n + col.length, 0);
}

export function largestGroup(s: PopState): [number, number][] {
  let best: [number, number][] = [];
  const seen = new Set<number>();
  s.cols.forEach((col, c) =>
    col.forEach((t, r) => {
      if (seen.has(t.id)) return;
      const g = groupAt(s, c, r);
      g.forEach(([x, y]) => seen.add(s.cols[x][y].id));
      if (g.length > best.length) best = g;
    }),
  );
  return best.length >= 2 ? best : [];
}

function hasMove(s: PopState): boolean {
  for (let c = 0; c < s.width; c++) {
    const col = s.cols[c];
    for (let r = 0; r < col.length; r++) {
      const k = col[r].kind;
      if (col[r + 1]?.kind === k || s.cols[c + 1]?.[r]?.kind === k) return true;
    }
  }
  return false;
}

export const popEngine: GameEngine<PopState, PopOptions> = {
  id: 'pop-them',
  saveVersion: 1,
  defaultOptions: { kinds: '4' },
  optionDefs: [
    {
      key: 'kinds',
      label: 'Stamps',
      choices: [
        { value: '3', label: '3 · chill' },
        { value: '4', label: '4 · classic' },
      ],
    },
  ],
  create(rng, options) {
    const kinds = Number(options.kinds);
    let id = 0;
    const cols = Array.from({ length: POP_SIZE.width }, () => Array.from({ length: POP_SIZE.height }, () => ({ id: id++, kind: rng.int(0, kinds - 1) })));
    return { width: POP_SIZE.width, height: POP_SIZE.height, cols, score: 0, biggest: 0, kinds };
  },
  status(s) {
    if (remainingTiles(s) === 0) return 'won';
    return hasMove(s) ? 'playing' : 'lost';
  },
  score: (s) => s.score,
  finalize(s, { cleared }) {
    const left = remainingTiles(s);
    const bonus = cleared ? 1000 : left <= 5 ? 250 : left <= 10 ? 100 : 0;
    return {
      score: s.score + bonus,
      metrics: [
        { key: 'biggest-pop', label: 'Biggest Pop', value: s.biggest, better: 'higher', format: 'int' },
        { key: 'fewest-left', label: 'Fewest Left', value: left, better: 'lower', format: 'int' },
      ],
    };
  },
};
