/**
 * Save safety (v1.10). The arcade save lives in one localStorage key, which
 * makes two failure modes dangerous:
 *
 *  1. The save can't be read at launch (unreadable JSON, a throw while
 *     upgrading it). zustand then runs on a fresh profile, and its very next
 *     write quietly replaces the real save with that empty one.
 *  2. The key comes back empty (iOS cleared it, storage glitch).
 *
 * This module is the storage adapter the store persists through. It records
 * what launch found (`boot`), refuses every write after a failed read so the
 * original save is never overwritten, and keeps a rescue copy of what it could
 * not read. The pure helpers at the bottom decide which automatic backup to
 * keep and which one to restore (`backups.ts` does the IndexedDB side).
 *
 * No imports from the store, so both the store and `backups.ts` can use it.
 */
import type { StateStorage } from 'zustand/middleware';

export const RESCUE_PREFIX = 'strawberry-electric:rescue:';
const SAVE_PREFIX = 'strawberry-electric:save:';

/** What the launch read found. */
export const boot = {
  /** The save key was missing entirely (brand-new device, or the data was cleared). */
  startedEmpty: false,
  /** The save existed but couldn't be loaded; writes are blocked so it stays as it was. */
  failed: false,
  error: null as unknown,
};

const guard = {
  writesBlocked: false,
  /** A deliberate reset or import may make the save smaller; backups follow it until then. */
  allowShrinkUntil: 0,
  quotaWarned: false,
};

function ls(): Storage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
}

/** Board saves keep up to 40 undo steps; dropping those frees most of the space. */
function trimBoardSaves(storage: Storage): void {
  for (let i = 0; i < storage.length; i++) {
    const key = storage.key(i);
    if (!key?.startsWith(SAVE_PREFIX)) continue;
    try {
      const save = JSON.parse(storage.getItem(key) ?? 'null') as { history?: unknown[] } | null;
      if (save?.history?.length) storage.setItem(key, JSON.stringify({ ...save, history: [] }));
    } catch {
      /* leave it */
    }
  }
}

/** Called once by `onRehydrateStorage` when the save could not be loaded. */
export function blockWrites(error: unknown): void {
  boot.failed = true;
  boot.error = error;
  guard.writesBlocked = true;
}

export function writesBlocked(): boolean {
  return guard.writesBlocked;
}

/** Let the backups follow a smaller save for the next minute (Reset all stats, Import). */
export function allowShrink(ms = 60_000): void {
  guard.allowShrinkUntil = Date.now() + ms;
}

export function shrinkAllowed(now = Date.now()): boolean {
  return now < guard.allowShrinkUntil;
}

/** Once a backup has been restored or imported on purpose, saving works again. */
export function unblockWrites(): void {
  guard.writesBlocked = false;
}

/** Rescue copies kept at most (a save that stays unreadable mustn't fill the device). */
const RESCUE_KEEP = 3;

/** Keep a copy of a save that couldn't be read, so nothing is lost while it's sorted out. */
export function stashRescue(raw: string): void {
  const storage = ls();
  if (!storage) return;
  try {
    const keys: string[] = [];
    for (let i = 0; i < storage.length; i++) {
      const key = storage.key(i);
      if (key?.startsWith(RESCUE_PREFIX)) keys.push(key);
    }
    if (keys.some((k) => storage.getItem(k) === raw)) return;
    keys.sort().slice(0, Math.max(0, keys.length - RESCUE_KEEP + 1)).forEach((k) => storage.removeItem(k));
    storage.setItem(`${RESCUE_PREFIX}${Date.now()}`, raw);
  } catch {
    /* no room: the original key is untouched anyway */
  }
}

let pendingRaw: string | null = null;
let onQuota: (() => void) | null = null;

/** localStorage, guarded: the store persists through this. */
export const guardedLocalStorage: StateStorage = {
  getItem(name) {
    const storage = ls();
    const raw = storage ? storage.getItem(name) : null;
    boot.startedEmpty = raw === null;
    // Remembered so a save that fails to load can be copied somewhere safe.
    pendingRaw = raw;
    return raw;
  },
  setItem(name, value) {
    if (guard.writesBlocked) return;
    const storage = ls();
    if (!storage) return;
    try {
      storage.setItem(name, value);
    } catch {
      // Full: drop undo histories from board saves and try once more.
      try {
        trimBoardSaves(storage);
        storage.setItem(name, value);
      } catch (err) {
        if (!guard.quotaWarned) {
          guard.quotaWarned = true;
          console.warn('[Strawberry Electric] storage is full; progress is not being saved', err);
          onQuota?.();
        }
      }
    }
  },
  removeItem(name) {
    if (guard.writesBlocked) return;
    ls()?.removeItem(name);
  },
};

/** The raw save launch tried to load (for the rescue copy). */
export function bootRaw(): string | null {
  return pendingRaw;
}

export function onStorageFull(cb: () => void): void {
  onQuota = cb;
}

/* ------------------------------------------------------------------ */
/* Automatic backups: pure rules (tested)                              */
/* ------------------------------------------------------------------ */

export interface SnapshotSummary {
  /** Games started, all tapes. */
  plays: number;
  wins: number;
  /** Days with play. */
  days: number;
  /** Who it belongs to (null before profiles). */
  owner?: string | null;
}

export interface Snapshot extends SnapshotSummary {
  /** `2026-12-25@lynn` (one per day and person); plain `2026-12-25` before v1.11. */
  day: string;
  /** Whose save it is (missing on snapshots nobody has claimed yet). */
  profile?: string;
  savedAt: number;
  /** The save exactly as it sits in localStorage (`{ state, version }`), so Import reads it. */
  raw: string;
}

/** Totals from a raw save (export file format, or a bare state). Null when it isn't a save. */
export function summarizeSave(raw: string): SnapshotSummary | null {
  try {
    const parsed = JSON.parse(raw) as { state?: unknown } | null;
    const data = (parsed && typeof parsed === 'object' && 'state' in parsed ? parsed.state : parsed) as {
      stats?: Record<string, { timesPlayed?: number; timesCleared?: number }>;
      days?: { total?: number };
      profile?: { id?: string | null };
    } | null;
    if (!data || typeof data !== 'object' || !data.stats) return null;
    const list = Object.values(data.stats);
    return {
      plays: list.reduce((n, s) => n + (s?.timesPlayed ?? 0), 0),
      wins: list.reduce((n, s) => n + (s?.timesCleared ?? 0), 0),
      days: data.days?.total ?? 0,
      owner: data.profile?.id ?? null,
    };
  } catch {
    return null;
  }
}

/**
 * Whether a new snapshot may replace the one already kept for the same day.
 * A save that suddenly has fewer games than the backup is exactly what a wipe
 * looks like, so it only wins after a deliberate Reset or Import.
 */
export function shouldReplace(existing: Snapshot | null | undefined, next: SnapshotSummary, allowShrinking: boolean): boolean {
  if (!existing) return true;
  if (allowShrinking) return true;
  return next.plays >= existing.plays;
}

/** The backup to bring back after a launch that found no save: the newest one with any play. */
export function pickRestore(snapshots: Snapshot[]): Snapshot | null {
  const usable = snapshots.filter((s) => s.plays > 0).sort((a, b) => b.savedAt - a.savedAt);
  return usable[0] ?? null;
}

/** Days kept (newest first); older snapshots are dropped. */
export const SNAPSHOT_DAYS = 10;

/** The person part of a snapshot key (`''` for one from before profiles). */
export const snapshotOwner = (key: string): string => key.split('@')[1] ?? '';
export const snapshotKey = (day: string, owner: string | null | undefined): string => (owner ? `${day}@${owner}` : day);

/** Every person on the device keeps their own `keep` days. */
export function snapshotsToDrop(keys: string[], keep = SNAPSHOT_DAYS): string[] {
  const byOwner = new Map<string, string[]>();
  for (const k of [...keys].sort().reverse()) byOwner.set(snapshotOwner(k), [...(byOwner.get(snapshotOwner(k)) ?? []), k]);
  return [...byOwner.values()].flatMap((list) => list.slice(keep));
}
