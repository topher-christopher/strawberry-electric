/**
 * Automatic backups + export (v1.10).
 *
 * The arcade save lives in localStorage. A copy of it is kept in IndexedDB
 * (a separate database on the device), one snapshot per day for the last
 * `SNAPSHOT_DAYS` days, refreshed a few seconds after every change. If launch
 * finds the save missing but a snapshot exists, the newest one comes back on
 * its own; Settings → Your data lists them all for a manual restore.
 *
 * A snapshot never shrinks by accident: a save with fewer games than the one
 * already kept for the day only replaces it after Reset all stats or Import.
 *
 * What this can't cover: when the phone clears the whole site (every kind of
 * storage at once), only an exported file brings progress back, so the room
 * nudges for an export about once a week.
 */
import { toast } from '@/components/ui/Toast';
import { isProfileId } from '@/config/profiles';
import { dayKey } from '@/utils/seededRandom';
import { ARCADE_STORAGE_KEY, arcade, useArcadeStore } from './useArcadeStore';
import { boot, onStorageFull, pickRestore, shouldReplace, shrinkAllowed, snapshotKey, snapshotsToDrop, summarizeSave, writesBlocked, type Snapshot } from './saveGuard';

const DB_NAME = 'strawberry-electric-backups';
const STORE = 'snapshots';
const LAST_EXPORT_KEY = 'strawberry-electric:last-export';
const NUDGE_KEY = 'strawberry-electric:backup-nudge';
/** Days between export reminders. */
export const EXPORT_EVERY_DAYS = 7;
/** No reminders until there's something worth keeping. */
const NUDGE_MIN_PLAYS = 30;
const DAY_MS = 86_400_000;

let dbPromise: Promise<IDBDatabase | null> | null = null;

function openDb(): Promise<IDBDatabase | null> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve) => {
    try {
      if (typeof indexedDB === 'undefined') return resolve(null);
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        if (!req.result.objectStoreNames.contains(STORE)) req.result.createObjectStore(STORE, { keyPath: 'day' });
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
      req.onblocked = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
  return dbPromise;
}

async function run<T>(mode: IDBTransactionMode, fn: (store: IDBObjectStore) => IDBRequest<T>): Promise<T | null> {
  const db = await openDb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const req = fn(db.transaction(STORE, mode).objectStore(STORE));
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

/** Snapshots taken before anyone signed in belong to whoever claims the save. */
export async function claimSnapshots(owner: string): Promise<void> {
  for (const s of await listBackups()) if (!s.profile) await run('readwrite', (st) => st.put({ ...s, profile: owner }));
}

/** The newest automatic backup of one person's save that has any play in it. */
export async function newestBackupOf(owner: string): Promise<Snapshot | null> {
  return pickRestore((await listBackups()).filter((s) => s.profile === owner));
}

/** Every automatic backup on this device, newest first. */
export async function listBackups(): Promise<Snapshot[]> {
  const all = (await run<Snapshot[]>('readonly', (s) => s.getAll() as IDBRequest<Snapshot[]>)) ?? [];
  return all.filter((s) => s && typeof s.raw === 'string').sort((a, b) => b.savedAt - a.savedAt);
}

function readSaveRaw(): string | null {
  try {
    return localStorage.getItem(ARCADE_STORAGE_KEY);
  } catch {
    return null;
  }
}

let lastWritten: string | null = null;

/** Copy the current save into today's snapshot (if it changed and isn't a sudden shrink). */
export async function backupNow(): Promise<void> {
  if (writesBlocked()) return;
  const raw = readSaveRaw();
  if (!raw || raw === lastWritten) return;
  const summary = summarizeSave(raw);
  if (!summary) return;
  const { owner, ...totals } = summary;
  const day = snapshotKey(dayKey(), owner);
  const existing = await run<Snapshot | undefined>('readonly', (s) => s.get(day) as IDBRequest<Snapshot | undefined>);
  if (!shouldReplace(existing, summary, shrinkAllowed())) return;
  const ok = await run('readwrite', (s) => s.put({ day, savedAt: Date.now(), ...totals, ...(owner ? { profile: owner } : {}), raw } satisfies Snapshot));
  if (ok === null) return;
  lastWritten = raw;
  const days = ((await run<IDBValidKey[]>('readonly', (s) => s.getAllKeys())) ?? []).map(String);
  for (const old of snapshotsToDrop(days)) await run('readwrite', (s) => s.delete(old));
}

/** Put a snapshot back (Settings). */
export function restoreBackup(snapshot: Snapshot): boolean {
  const ok = arcade().importData(snapshot.raw);
  // A snapshot from before profiles, brought back after a wipe: it still knows who claimed it.
  if (ok && !arcade().profile.id && isProfileId(snapshot.profile)) arcade().claimProfile(snapshot.profile, '');
  if (ok) void backupNow();
  return ok;
}

function totalPlays(): number {
  return Object.values(arcade().stats).reduce((n, s) => n + s.timesPlayed, 0);
}

/** "Mon, Dec 14" */
export function backupDate(at: number): string {
  return new Date(at).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
}

/** Ask the browser to keep this site's storage when the phone runs low on space. */
function requestPersistence(): void {
  try {
    const sm = navigator.storage;
    if (!sm?.persist) return;
    void (sm.persisted ? sm.persisted() : Promise.resolve(false)).then((yes) => (yes ? true : sm.persist())).catch(() => undefined);
  } catch {
    /* not supported */
  }
}

let started: Promise<void> | null = null;
/** Never keep the sign-in screen waiting longer than this for a backup check. */
const RESTORE_WAIT_MS = 2500;
let timer: number | undefined;

/** Run once at launch (App): restore a missing save, then keep the backups current. */
export function initSaveSafety(): Promise<void> {
  started ??= typeof window === 'undefined' ? Promise.resolve() : startSaveSafety();
  return Promise.race([started, new Promise<void>((done) => setTimeout(done, RESTORE_WAIT_MS))]);
}

async function startSaveSafety(): Promise<void> {
  requestPersistence();
  onStorageFull(() => toast("This device's storage is full, so progress isn't saving. Free some space, or export a backup in Settings.", { tone: 'warn', sticky: true }));

  if (boot.failed) {
    toast("Your saved progress couldn't be loaded. It's been left untouched and nothing new is being saved over it. Restore a backup in Settings → Your data.", { tone: 'warn', sticky: true });
  } else if (boot.startedEmpty) {
    const best = pickRestore(await listBackups());
    if (best && totalPlays() === 0 && !arcade().profile.id && restoreBackup(best)) {
      toast(`Your progress went missing on this device, so it was restored from the automatic backup of ${backupDate(best.savedAt)} (${best.plays} games).`, { tone: 'success', icon: 'download', sticky: true });
    }
  }

  useArcadeStore.subscribe(() => {
    window.clearTimeout(timer);
    timer = window.setTimeout(() => void backupNow(), 4000);
  });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') void backupNow();
  });
  void backupNow();
}

/* ------------------------------------------------------------------ */
/* Export                                                              */
/* ------------------------------------------------------------------ */

/** Each person on a device has their own export reminder. */
const exportKey = () => `${LAST_EXPORT_KEY}:${arcade().profile.id ?? ''}`;

export function lastExportAt(): number | null {
  try {
    const v = Number(localStorage.getItem(exportKey()) ?? localStorage.getItem(LAST_EXPORT_KEY));
    return Number.isFinite(v) && v > 0 ? v : null;
  } catch {
    return null;
  }
}

function markExported(): void {
  try {
    localStorage.setItem(exportKey(), String(Date.now()));
  } catch {
    /* ignore */
  }
}

/**
 * Save the whole arcade as a file: the share sheet where it takes files (iPhone /
 * iPad: Save to Files, AirDrop, Messages), otherwise a download.
 */
export async function exportBackup(): Promise<void> {
  const raw = readSaveRaw() ?? '{}';
  const name = `strawberry-electric-${arcade().profile.id ?? 'backup'}-${dayKey()}.json`;
  try {
    const file = new File([raw], name, { type: 'application/json' });
    if (navigator.canShare?.({ files: [file] })) {
      await navigator.share({ files: [file], title: 'Strawberry Electric backup' });
      markExported();
      toast('Backup saved', { icon: 'download', tone: 'success' });
      return;
    }
  } catch (err) {
    if ((err as DOMException)?.name === 'AbortError') return; // closed the share sheet
  }
  const url = URL.createObjectURL(new Blob([raw], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
  markExported();
  toast('Backup saved', { icon: 'download', tone: 'success' });
}

/** Whether to nudge for an export now (pure, tested). */
export function exportDue(plays: number, lastExport: number | null, now: number, nudgedToday: boolean): boolean {
  if (nudgedToday || plays < NUDGE_MIN_PLAYS) return false;
  return lastExport === null || now - lastExport >= EXPORT_EVERY_DAYS * DAY_MS;
}

/** At most once a day, and only when the last export is a week old: a tap-to-back-up banner. */
export function maybeNudgeExport(): void {
  try {
    const today = dayKey();
    if (!exportDue(totalPlays(), lastExportAt(), Date.now(), localStorage.getItem(NUDGE_KEY) === today)) return;
    localStorage.setItem(NUDGE_KEY, today);
    const last = lastExportAt();
    toast(last ? `Last backup file: ${backupDate(last)}. Save a fresh one? Your progress only lives on this device.` : 'Save a backup file of your progress? It only lives on this device.', {
      icon: 'download',
      sticky: true,
      onTap: () => void exportBackup(),
      tapLabel: 'Back up',
    });
  } catch {
    /* ignore */
  }
}
