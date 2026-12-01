/**
 * Zen Tile Match — layered tiles, 7-slot tray, matching triples pop.
 * Tile coordinates are in half-tile units so upper layers can sit offset.
 * Deals are built backwards from a removal order, so every board is solvable.
 */
import type { GameEngine } from '@/games/types';
import { timeBonus } from '@/games/types';
import type { Rng } from '@/utils/seededRandom';

export interface ZenTile {
  id: number;
  type: number;
  x: number;
  y: number;
  z: number;
}

export interface TrayTile {
  id: number;
  type: number;
}

export interface ZenState {
  tiles: ZenTile[];
  tray: TrayTile[];
  difficulty: ZenOptions['difficulty'];
  total: number;
  score: number;
  combo: number;
  tapsSincePop: number;
}

export type ZenOptions = { difficulty: 'easy' | 'medium' | 'hard' };

export const TRAY_SIZE = 7;
export const TILE_TYPES = 8;

type Layer = { cols: number; rows: number; dx: number; dy: number };

/** Board footprint: 14 × 14 half-units. */
export const BOARD_HALF_UNITS = { w: 14, h: 14 };

const LAYOUTS: Record<ZenOptions['difficulty'], Layer[]> = {
  // 20 + 12 + 4 = 36
  easy: [
    { cols: 5, rows: 4, dx: 0, dy: 0 },
    { cols: 4, rows: 3, dx: 1, dy: 1 },
    { cols: 2, rows: 2, dx: 3, dy: 2 },
  ],
  // 30 + 20 + 9 + 1 = 60
  medium: [
    { cols: 6, rows: 5, dx: 0, dy: 0 },
    { cols: 5, rows: 4, dx: 1, dy: 1 },
    { cols: 3, rows: 3, dx: 3, dy: 2 },
    { cols: 1, rows: 1, dx: 5, dy: 4 },
  ],
  // 42 + 30 + 12 = 84
  hard: [
    { cols: 7, rows: 6, dx: 0, dy: 0 },
    { cols: 6, rows: 5, dx: 1, dy: 1 },
    { cols: 4, rows: 3, dx: 3, dy: 3 },
  ],
};

function layoutPositions(difficulty: ZenOptions['difficulty']): Omit<ZenTile, 'id' | 'type'>[] {
  const layers = LAYOUTS[difficulty];
  const base = layers[0];
  const offX = (BOARD_HALF_UNITS.w - base.cols * 2) / 2;
  const offY = (BOARD_HALF_UNITS.h - base.rows * 2) / 2;
  const out: Omit<ZenTile, 'id' | 'type'>[] = [];
  layers.forEach((l, z) => {
    for (let r = 0; r < l.rows; r++) for (let c = 0; c < l.cols; c++) out.push({ x: offX + l.dx + c * 2, y: offY + l.dy + r * 2, z });
  });
  return out;
}

/** Bounding box of a difficulty's layout in half-units (for sizing the board). */
export function layoutBounds(difficulty: ZenOptions['difficulty']): { x: number; y: number; w: number; h: number; layers: number } {
  const pos = layoutPositions(difficulty);
  const minX = Math.min(...pos.map((p) => p.x));
  const minY = Math.min(...pos.map((p) => p.y));
  const maxX = Math.max(...pos.map((p) => p.x)) + 2;
  const maxY = Math.max(...pos.map((p) => p.y)) + 2;
  return { x: minX, y: minY, w: maxX - minX, h: maxY - minY, layers: LAYOUTS[difficulty].length };
}

function overlaps(a: { x: number; y: number }, b: { x: number; y: number }): boolean {
  return Math.abs(a.x - b.x) < 2 && Math.abs(a.y - b.y) < 2;
}

export function isFree(tiles: Pick<ZenTile, 'x' | 'y' | 'z' | 'id'>[], t: Pick<ZenTile, 'x' | 'y' | 'z' | 'id'>): boolean {
  return !tiles.some((o) => o.id !== t.id && o.z > t.z && overlaps(o, t));
}

function assignTypes(rng: Rng, positions: Omit<ZenTile, 'id' | 'type'>[]): ZenTile[] {
  const tiles = positions.map((p, id) => ({ ...p, id, type: -1 }));
  const triples = tiles.length / 3;
  const typeSeq = rng.shuffle(Array.from({ length: triples }, (_, i) => i % TILE_TYPES));
  let remaining = tiles.slice();
  let seq = 0;
  let current: ZenTile[] = [];
  while (remaining.length) {
    const free = remaining.filter((t) => isFree(remaining, t));
    const need = 3 - current.length;
    const picks = rng.shuffle(free).slice(0, need);
    current.push(...picks);
    const pickedIds = new Set(picks.map((p) => p.id));
    remaining = remaining.filter((t) => !pickedIds.has(t.id));
    if (current.length === 3) {
      const type = typeSeq[seq++];
      current.forEach((t) => (t.type = type));
      current = [];
    }
  }
  return tiles;
}

export function insertIntoTray(tray: TrayTile[], tile: TrayTile): TrayTile[] {
  let idx = -1;
  for (let i = tray.length - 1; i >= 0; i--) {
    if (tray[i].type === tile.type) {
      idx = i;
      break;
    }
  }
  if (idx === -1) return [...tray, tile];
  return [...tray.slice(0, idx + 1), tile, ...tray.slice(idx + 1)];
}

export interface PickResult {
  next: ZenState;
  /** Tray order right after insertion, before any pop (for the fly-in animation). */
  trayBeforePop: TrayTile[];
  popped: TrayTile[];
}

export function pickTile(state: ZenState, id: number): PickResult | null {
  if (state.tray.length >= TRAY_SIZE) return null;
  const tile = state.tiles.find((t) => t.id === id);
  if (!tile || !isFree(state.tiles, tile)) return null;
  const trayBeforePop = insertIntoTray(state.tray, { id: tile.id, type: tile.type });
  const same = trayBeforePop.filter((t) => t.type === tile.type);
  let tray = trayBeforePop;
  let popped: TrayTile[] = [];
  let { score, combo, tapsSincePop } = state;
  if (same.length >= 3) {
    popped = same.slice(0, 3);
    const ids = new Set(popped.map((p) => p.id));
    tray = trayBeforePop.filter((t) => !ids.has(t.id));
    combo = tapsSincePop <= 3 ? combo + 1 : 1;
    score += 30 * combo;
    tapsSincePop = 0;
  } else {
    tapsSincePop += 1;
  }
  return {
    next: { ...state, tiles: state.tiles.filter((t) => t.id !== id), tray, score, combo, tapsSincePop },
    trayBeforePop,
    popped,
  };
}

export function hintTile(state: ZenState): number | null {
  const free = state.tiles.filter((t) => isFree(state.tiles, t));
  const counts = new Map<number, number>();
  state.tray.forEach((t) => counts.set(t.type, (counts.get(t.type) ?? 0) + 1));
  // Complete a pair already on the tray first.
  const byTray = [...counts.entries()].sort((a, b) => b[1] - a[1]);
  for (const [type] of byTray) {
    const f = free.find((t) => t.type === type);
    if (f) return f.id;
  }
  // Otherwise a type with three free tiles.
  const freeCounts = new Map<number, ZenTile[]>();
  free.forEach((t) => freeCounts.set(t.type, [...(freeCounts.get(t.type) ?? []), t]));
  const triple = [...freeCounts.values()].sort((a, b) => b.length - a.length)[0];
  return triple?.[0]?.id ?? null;
}

const PAR = { easy: 180, medium: 320, hard: 480 } as const;
const BONUS = { easy: 200, medium: 400, hard: 600 } as const;
const LABEL = { easy: 'Easy', medium: 'Medium', hard: 'Hard' } as const;

export const zenEngine: GameEngine<ZenState, ZenOptions> = {
  id: 'zen-tile-match',
  saveVersion: 1,
  defaultOptions: { difficulty: 'easy' },
  optionDefs: [
    {
      key: 'difficulty',
      label: 'Tray',
      choices: [
        { value: 'easy', label: '36 tiles' },
        { value: 'medium', label: '60 tiles' },
        { value: 'hard', label: '84 tiles' },
      ],
    },
  ],
  create(rng, { difficulty }) {
    const tiles = assignTypes(rng, layoutPositions(difficulty));
    return { tiles, tray: [], difficulty, total: tiles.length, score: 0, combo: 0, tapsSincePop: 99 };
  },
  status: (s) => (s.tiles.length === 0 && s.tray.length === 0 ? 'won' : 'playing'),
  score: (s) => s.score,
  isStuck: (s) => s.tray.length >= TRAY_SIZE,
  finalize(s, { seconds, cleared }) {
    const bonus = cleared ? BONUS[s.difficulty] + timeBonus(seconds, PAR[s.difficulty], 400) : 0;
    return {
      score: s.score + bonus,
      metrics: cleared ? [{ key: `best-time-${s.difficulty}`, label: `Fastest Win (${LABEL[s.difficulty]})`, value: seconds, better: 'lower', format: 'time' }] : [],
    };
  },
};
