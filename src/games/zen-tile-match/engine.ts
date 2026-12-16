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
/** Most tile faces any board uses (Tall Stack). */
export const TILE_TYPES = 12;

type Layer = { cols: number; rows: number; dx: number; dy: number };

/** Board footprint: 14 × 14 half-units. */
export const BOARD_HALF_UNITS = { w: 14, h: 14 };

/*
 * v1.6: longer, trickier boards. Each difficulty is one size up from v1.5
 * (60 / 90 / 120 tiles), uses more tile faces, and the deal spreads every
 * triple out so the three matching tiles are rarely uncovered together.
 */
const LAYOUTS: Record<ZenOptions['difficulty'], Layer[]> = {
  // 30 + 20 + 9 + 1 = 60
  easy: [
    { cols: 6, rows: 5, dx: 0, dy: 0 },
    { cols: 5, rows: 4, dx: 1, dy: 1 },
    { cols: 3, rows: 3, dx: 3, dy: 2 },
    { cols: 1, rows: 1, dx: 5, dy: 4 },
  ],
  // 42 + 30 + 12 + 6 = 90
  medium: [
    { cols: 7, rows: 6, dx: 0, dy: 0 },
    { cols: 6, rows: 5, dx: 1, dy: 1 },
    { cols: 4, rows: 3, dx: 3, dy: 3 },
    { cols: 3, rows: 2, dx: 4, dy: 4 },
  ],
  // 49 + 36 + 25 + 9 + 1 = 120
  hard: [
    { cols: 7, rows: 7, dx: 0, dy: 0 },
    { cols: 6, rows: 6, dx: 1, dy: 1 },
    { cols: 5, rows: 5, dx: 2, dy: 2 },
    { cols: 3, rows: 3, dx: 4, dy: 4 },
    { cols: 1, rows: 1, dx: 6, dy: 6 },
  ],
};

/**
 * How each deal is mixed. `faces`: tile types in play. `open`: the most
 * triples the solution keeps half-collected at once (3 = up to six tiles
 * waiting on the tray, the most a 7-slot tray can hold safely). `spread`:
 * chance of starting another triple instead of finishing one, so matching
 * tiles end up far apart in the stack.
 */
const MIX: Record<ZenOptions['difficulty'], { faces: number; open: number; spread: number }> = {
  easy: { faces: 9, open: 2, spread: 0.55 },
  medium: { faces: 10, open: 3, spread: 0.6 },
  hard: { faces: 12, open: 3, spread: 0.75 },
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

/**
 * Solvable by construction: pick a removal order (always an uncovered tile),
 * then hand out faces along that order while at most `open` triples are
 * half-collected. Following the order never puts more than 2 × open (≤ 6)
 * tiles on the tray, so the 7-slot tray can always finish the board.
 */
function assignTypes(rng: Rng, positions: Omit<ZenTile, 'id' | 'type'>[], difficulty: ZenOptions['difficulty']): ZenTile[] {
  const { faces, open: maxOpen, spread } = MIX[difficulty];
  const tiles = positions.map((p, id) => ({ ...p, id, type: -1 }));
  // 1. Removal order.
  const order: ZenTile[] = [];
  let remaining = tiles.slice();
  while (remaining.length) {
    const free = remaining.filter((t) => isFree(remaining, t));
    const pick = rng.pick(free);
    order.push(pick);
    remaining = remaining.filter((t) => t.id !== pick.id);
  }
  // 2. Faces, dealt evenly from a shuffled bag.
  const triples = tiles.length / 3;
  const bag = rng.shuffle(Array.from({ length: triples }, (_, i) => i % faces));
  const open: { type: number; count: number }[] = [];
  for (let i = 0; i < order.length; i++) {
    const left = order.length - i;
    const owed = open.reduce((sum, g) => sum + (3 - g.count), 0);
    const mustClose = left <= owed;
    const canOpen = open.length < maxOpen && !mustClose && bag.length > 0;
    let group: { type: number; count: number };
    if (open.length === 0 || (canOpen && rng.bool(spread))) {
      // Prefer a face that isn't already waiting, so open triples stay distinct.
      const idx = bag.findIndex((t) => !open.some((g) => g.type === t));
      const [type] = bag.splice(idx >= 0 ? idx : 0, 1);
      group = { type, count: 0 };
      open.push(group);
    } else {
      group = rng.pick(open);
    }
    order[i].type = group.type;
    group.count++;
    if (group.count === 3) open.splice(open.indexOf(group), 1);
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

const PAR = { easy: 300, medium: 480, hard: 720 } as const;
const BONUS = { easy: 400, medium: 650, hard: 900 } as const;
const LABEL = { easy: 'Easy', medium: 'Medium', hard: 'Hard' } as const;

export const zenEngine: GameEngine<ZenState, ZenOptions> = {
  id: 'zen-tile-match',
  saveVersion: 2,
  defaultOptions: { difficulty: 'easy' },
  optionDefs: [
    {
      key: 'difficulty',
      label: 'Tray',
      choices: [
        { value: 'easy', label: '60 tiles' },
        { value: 'medium', label: '90 tiles' },
        { value: 'hard', label: '120 tiles' },
      ],
    },
  ],
  create(rng, { difficulty }) {
    const tiles = assignTypes(rng, layoutPositions(difficulty), difficulty);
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
      headline: { label: 'Time', value: seconds, format: 'time' },
    };
  },
};
