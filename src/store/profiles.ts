/**
 * Signing in, switching and importing (v1.11).
 *
 * The active save always lives under the same key it always has, so an
 * existing player's save is only ever *labelled* with a name, never moved.
 * If a second person uses the same device, the first person's save and
 * in-progress boards are parked under `strawberry-electric:profile:<id>` and
 * come back when they switch back. Nothing is parked unless it was written
 * successfully first, so a full device can't lose anybody's progress.
 */
import { PROFILE_IDS, type ProfileId } from '@/config/profiles';
import { backupNow, claimSnapshots, newestBackupOf } from './backups';
import { summarizeSave, writesBlocked, type SnapshotSummary } from './saveGuard';
import { clearAllSaves } from './saves';
import { ARCADE_STORAGE_KEY, arcade } from './useArcadeStore';

const PARKED = 'strawberry-electric:profile:';
const BOARD = 'strawberry-electric:save:';

interface ParkedSave {
  raw: string;
  boards: Record<string, string>;
}

function boardKeys(): string[] {
  return Object.keys(localStorage).filter((k) => k.startsWith(BOARD));
}

function readParked(id: ProfileId): ParkedSave | null {
  try {
    const p = JSON.parse(localStorage.getItem(PARKED + id) ?? 'null') as ParkedSave | null;
    return p && typeof p.raw === 'string' && summarizeSave(p.raw) ? { raw: p.raw, boards: p.boards ?? {} } : null;
  } catch {
    return null;
  }
}

/** Put the signed-in person's save aside. False (and nothing changed) if there was no room. */
function park(): boolean {
  const id = arcade().profile.id;
  const raw = localStorage.getItem(ARCADE_STORAGE_KEY);
  if (!id || !raw || writesBlocked()) return false;
  const boards: Record<string, string> = {};
  for (const key of boardKeys()) {
    try {
      // Undo history is the bulk of a board; the board itself is what matters.
      boards[key] = JSON.stringify({ ...JSON.parse(localStorage.getItem(key)!), history: [] });
    } catch {
      /* an unreadable board isn't worth keeping */
    }
  }
  const attempt = (b: Record<string, string>) => {
    try {
      localStorage.setItem(PARKED + id, JSON.stringify({ raw, boards: b } satisfies ParkedSave));
      return true;
    } catch {
      return false;
    }
  };
  return attempt(boards) || attempt({});
}

/** What each person has on this device: the signed-in save, or a parked one. */
export function savesOnDevice(): Partial<Record<ProfileId, SnapshotSummary>> {
  const out: Partial<Record<ProfileId, SnapshotSummary>> = {};
  for (const id of PROFILE_IDS) {
    const raw = arcade().profile.id === id ? localStorage.getItem(ARCADE_STORAGE_KEY) : readParked(id)?.raw;
    const sum = raw ? summarizeSave(raw) : null;
    if (sum) out[id] = sum;
  }
  return out;
}

/** Label the save on this device as this person's. Every stat, unlock and letter in it stays. */
export async function signIn(id: ProfileId, name: string): Promise<void> {
  arcade().claimProfile(id, name);
  await claimSnapshots(id).catch(() => undefined);
  void backupNow();
}

/** Open somebody else's save on this device (or start theirs). */
export async function switchProfile(id: ProfileId, name = ''): Promise<boolean> {
  if (arcade().profile.id === id) return true;
  await backupNow();
  if (!park()) return false;
  const theirs = readParked(id);
  const raw = theirs?.raw ?? (await newestBackupOf(id))?.raw;
  clearAllSaves();
  if (!raw || !arcade().importData(raw)) arcade().startFresh();
  if (arcade().profile.id !== id) arcade().claimProfile(id, name);
  for (const [key, value] of Object.entries(theirs?.boards ?? {})) {
    try {
      localStorage.setItem(key, value);
    } catch {
      /* that board starts over */
    }
  }
  localStorage.removeItem(PARKED + id);
  await backupNow();
  return true;
}

export type ImportResult = 'invalid' | 'no-room' | 'loaded' | 'signed-in';

/**
 * Load an exported file. It signs in as whoever exported it; if somebody else
 * is signed in here, their save is parked first instead of being overwritten.
 * Files from before profiles go to whoever is signed in.
 */
export async function importSave(text: string): Promise<ImportResult> {
  const summary = summarizeSave(text);
  if (!summary) return 'invalid';
  const here = arcade().profile.id;
  const switching = Boolean(here && summary.owner && summary.owner !== here);
  await backupNow();
  if (switching) {
    if (!park()) return 'no-room';
    clearAllSaves();
  }
  if (!arcade().importData(text)) return 'invalid';
  if (summary.owner) localStorage.removeItem(PARKED + summary.owner);
  void backupNow();
  return switching || (!here && summary.owner) ? 'signed-in' : 'loaded';
}
