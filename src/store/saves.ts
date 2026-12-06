/**
 * In-progress board saves. One localStorage key per save slot:
 *   strawberry-electric:save:<gameId>            (single-mode games)
 *   strawberry-electric:save:<gameId>:<variant>  (e.g. sudoku:6x6, sudoku:9x9)
 */
import type { GameId } from '@/config/gameIds';

const PREFIX = 'strawberry-electric:save:';

export interface SaveFile<S = unknown> {
  gameId: GameId;
  slot: string;
  version: number;
  options: Record<string, string>;
  seedCode: string;
  daily: boolean;
  state: S;
  /** Previous states for Undo after a resume (oldest first, capped). */
  history: { state: S; moves: number }[];
  moves: number;
  /** Hints used so far this run (v1.2+). */
  hints?: number;
  /** Undos used on the run so far (v1.3+). */
  undos?: number;
  seconds: number;
  counted: boolean;
  updatedAt: number;
  /** Shareable channel-prefixed code for this board, e.g. `03-WMT7` (v1.1+). */
  shareCode?: string;
  /** The Triple Feature tape this board belongs to (v1.6+). */
  circuit?: { seed: string; leg: number };
}

export function slotKey(gameId: GameId, variant?: string): string {
  return variant ? `${gameId}:${variant}` : gameId;
}

function safeStorage(): Storage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
}

export function readSave<S>(slot: string): SaveFile<S> | null {
  const ls = safeStorage();
  if (!ls) return null;
  try {
    const raw = ls.getItem(PREFIX + slot);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SaveFile<S>;
    return parsed && typeof parsed === 'object' && 'state' in parsed ? parsed : null;
  } catch {
    return null;
  }
}

export function writeSave<S>(save: SaveFile<S>): void {
  const ls = safeStorage();
  if (!ls) return;
  const payload = { ...save, updatedAt: Date.now() };
  try {
    ls.setItem(PREFIX + save.slot, JSON.stringify(payload));
  } catch {
    // Quota exceeded — retry without undo history, which is the bulk of the size.
    try {
      ls.setItem(PREFIX + save.slot, JSON.stringify({ ...payload, history: [] }));
    } catch {
      /* give up silently; the game still plays */
    }
  }
}

export function clearSave(slot: string): void {
  safeStorage()?.removeItem(PREFIX + slot);
}

/** Every save belonging to a game (any variant), newest first. */
export function listSaves(gameId: GameId): SaveFile[] {
  const ls = safeStorage();
  if (!ls) return [];
  const out: SaveFile[] = [];
  for (let i = 0; i < ls.length; i++) {
    const key = ls.key(i);
    if (!key || !key.startsWith(PREFIX)) continue;
    const slot = key.slice(PREFIX.length);
    if (slot !== gameId && !slot.startsWith(`${gameId}:`)) continue;
    const save = readSave(slot);
    if (save) out.push(save);
  }
  return out.sort((a, b) => b.updatedAt - a.updatedAt);
}

export function latestSave(gameId: GameId): SaveFile | null {
  return listSaves(gameId)[0] ?? null;
}

/** Remove saves belonging to games that no longer exist (e.g. v1.0's Stamps tape). */
export function purgeSavesExcept(validIds: readonly string[]): void {
  const ls = safeStorage();
  if (!ls) return;
  const stale: string[] = [];
  for (let i = 0; i < ls.length; i++) {
    const key = ls.key(i);
    if (!key?.startsWith(PREFIX)) continue;
    const gameId = key.slice(PREFIX.length).split(':')[0];
    if (!validIds.includes(gameId)) stale.push(key);
  }
  stale.forEach((k) => ls.removeItem(k));
}

export function clearAllSaves(): void {
  const ls = safeStorage();
  if (!ls) return;
  const keys: string[] = [];
  for (let i = 0; i < ls.length; i++) {
    const key = ls.key(i);
    if (key?.startsWith(PREFIX)) keys.push(key);
  }
  keys.forEach((k) => ls.removeItem(k));
}
