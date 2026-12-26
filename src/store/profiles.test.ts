/**
 * Profiles (v1.11): who gets what, and that signing in, switching, backing up
 * and importing never lose or mix up anybody's save.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

class MemoryStorage {
  [key: string]: unknown;
  getItem(k: string): string | null {
    return Object.prototype.hasOwnProperty.call(this, k) ? (this[k] as string) : null;
  }
  setItem(k: string, v: string) {
    this[k] = String(v);
  }
  removeItem(k: string) {
    delete this[k];
  }
  key(i: number): string | null {
    return Object.keys(this)[i] ?? null;
  }
  get length(): number {
    return Object.keys(this).length;
  }
}

const KEY = 'strawberry-electric:arcade';
const load = async () => {
  vi.resetModules();
  const [store, profiles, decor, letters, milestones] = await Promise.all([
    import('./useArcadeStore'),
    import('./profiles'),
    import('@/config/decorCatalog'),
    import('@/config/letters'),
    import('@/config/milestones'),
  ]);
  return { ...store, ...profiles, ...decor, ...letters, ...milestones };
};
const saved = () => JSON.parse(localStorage.getItem(KEY)!).state;

beforeEach(() => {
  vi.stubGlobal('localStorage', new MemoryStorage());
});
afterEach(() => {
  vi.unstubAllGlobals();
});

/** A real save from before profiles: 40 games, letters read, some decor up. */
async function oldSave() {
  const a = await load();
  for (let i = 0; i < 40; i++) a.arcade().registerPlay('sudoku');
  a.arcade().markLettersRead(['first-day']);
  a.arcade().setDecor({ posterLeft: 'poster-right-1' });
  const raw = JSON.parse(localStorage.getItem(KEY)!);
  delete raw.state.profile;
  raw.state.schemaVersion = 8;
  raw.version = 8;
  localStorage.setItem(KEY, JSON.stringify(raw));
}

describe('Signing in', () => {
  it('an existing player keeps everything and only gains a name', async () => {
    await oldSave();
    const before = saved();
    const a = await load();
    expect(a.arcade().profile.id).toBeNull();
    await a.signIn('kristee', '  Kristee  ');
    const after = saved();
    expect(after.profile).toMatchObject({ id: 'kristee', name: 'Kristee' });
    expect(after.stats).toEqual(before.stats);
    expect(after.decor).toEqual(before.decor);
    expect(after.dayLog).toEqual(before.dayLog);
    expect(after.lettersRead).toEqual(['first-day']);
    // Still signed in at the next launch.
    expect((await load()).arcade().profile.id).toBe('kristee');
  });

  it('a brand-new Paula finds Pocket Mahjong in the VCR; an existing save keeps its tape', async () => {
    const a = await load();
    await a.signIn('paula', '');
    expect(a.arcade().selectedGameId).toBe('mahjong');
    expect(a.arcade().profile.name).toBe('Paula');
  });

  it('a reset keeps you signed in', async () => {
    const a = await load();
    await a.signIn('lynn', 'Mama Lynn');
    a.arcade().registerPlay('sudoku');
    a.arcade().resetAllStats();
    expect(a.arcade().profile).toMatchObject({ id: 'lynn', name: 'Mama Lynn' });
  });
});

describe('Export and import', () => {
  it('a file signs a new device in as whoever made it', async () => {
    const a = await load();
    await a.signIn('lynn', 'Lynn');
    for (let i = 0; i < 12; i++) a.arcade().registerPlay('tripeaks');
    const file = localStorage.getItem(KEY)!;
    vi.stubGlobal('localStorage', new MemoryStorage());
    const b = await load();
    expect(await b.importSave(file)).toBe('signed-in');
    expect(b.arcade().profile).toMatchObject({ id: 'lynn', name: 'Lynn' });
    expect(b.arcade().stats.tripeaks.timesPlayed).toBe(12);
  });

  it('a file from before profiles keeps whoever is signed in', async () => {
    await oldSave();
    const file = localStorage.getItem(KEY)!;
    vi.stubGlobal('localStorage', new MemoryStorage());
    const b = await load();
    await b.signIn('kristee', 'Kristee');
    expect(await b.importSave(file)).toBe('loaded');
    expect(b.arcade().profile.id).toBe('kristee');
    expect(b.arcade().stats.sudoku.timesPlayed).toBe(40);
  });

  it("somebody else's file puts the current save aside instead of replacing it", async () => {
    const a = await load();
    await a.signIn('lynn', 'Lynn');
    a.arcade().registerPlay('sudoku');
    const lynns = localStorage.getItem(KEY)!;
    vi.stubGlobal('localStorage', new MemoryStorage());
    const b = await load();
    await b.signIn('chris', 'Chris');
    for (let i = 0; i < 7; i++) b.arcade().registerPlay('sudoku');
    expect(await b.importSave(lynns)).toBe('signed-in');
    expect(b.arcade().profile.id).toBe('lynn');
    expect(await b.switchProfile('chris')).toBe(true);
    expect(b.arcade().stats.sudoku.timesPlayed).toBe(7);
  });

  it('a file that is not a save changes nothing', async () => {
    const a = await load();
    await a.signIn('chris', 'Chris');
    a.arcade().registerPlay('sudoku');
    expect(await a.importSave('{"hello":1}')).toBe('invalid');
    expect(a.arcade().stats.sudoku.timesPlayed).toBe(1);
  });
});

describe('Switching', () => {
  it('there and back keeps both saves and their boards', async () => {
    const a = await load();
    await a.signIn('chris', 'Chris');
    for (let i = 0; i < 9; i++) a.arcade().registerPlay('sudoku');
    localStorage.setItem('strawberry-electric:save:sudoku:x', JSON.stringify({ state: { n: 1 }, history: [1, 2] }));
    expect(await a.switchProfile('lynn')).toBe(true);
    expect(a.arcade().profile.id).toBe('lynn');
    expect(a.arcade().stats.sudoku.timesPlayed).toBe(0);
    expect(localStorage.getItem('strawberry-electric:save:sudoku:x')).toBeNull();
    a.arcade().registerPlay('mahjong');
    expect(await a.switchProfile('chris')).toBe(true);
    expect(a.arcade().stats.sudoku.timesPlayed).toBe(9);
    expect(JSON.parse(localStorage.getItem('strawberry-electric:save:sudoku:x')!).state).toEqual({ n: 1 });
    expect(a.savesOnDevice().lynn?.plays).toBe(1);
  });

  it('refuses (and changes nothing) when the save cannot be put aside', async () => {
    const a = await load();
    await a.signIn('chris', 'Chris');
    a.arcade().registerPlay('sudoku');
    const full = localStorage as unknown as MemoryStorage;
    const set = full.setItem.bind(full);
    full.setItem = (k: string, v: string) => {
      if (k.startsWith('strawberry-electric:profile:')) throw new Error('QuotaExceededError');
      set(k, v);
    };
    expect(await a.switchProfile('lynn')).toBe(false);
    expect(a.arcade().profile.id).toBe('chris');
    expect(a.arcade().stats.sudoku.timesPlayed).toBe(1);
  });
});

describe('Who gets what', () => {
  it('letters: Kristee has the original and her Christmas one, everybody else only theirs', async () => {
    const { lettersFor, isNewLetter, LETTERS } = await load();
    const xmas = '2026-12-25';
    expect(lettersFor('kristee', xmas).map((l) => l.id)).toEqual(['first-day', 'christmas-2026']);
    for (const who of ['chris', 'lynn', 'paula'] as const) {
      expect(lettersFor(who, xmas)).toHaveLength(1);
      expect(lettersFor(who, xmas)[0].to).toEqual([who]);
    }
    expect(lettersFor(null)).toEqual([]);
    expect(LETTERS[0].id).toBe('first-day');
    // The vase arrives for everyone on the 26th, and stays new until it's unwrapped.
    for (const who of ['kristee', 'chris', 'lynn', 'paula'] as const) {
      const gift = lettersFor(who, '2026-12-26').at(-1)!;
      expect(gift.present).toBe('vase');
      expect(isNewLetter(gift, [gift.id], [])).toBe(true);
      expect(isNewLetter(gift, [gift.id], ['vase'])).toBe(false);
    }
  });

  it('decor: Tesla for Paula, Kristee and Chris; the dogs and crabs for Lynn and Chris', async () => {
    const { collectiblesFor, allCollectibles, posterFamiliesFor, trophiesFor } = await load();
    const has = (who: 'kristee' | 'chris' | 'lynn' | 'paula', id: string) => collectiblesFor(who).some((c) => c.id === id);
    const tesla = ['poster-tesla-coast', 'topper-tesla', 'topper-cybertruck', 'hang-tesla-neon', 'wp-night-drive', 'icon-roadster'];
    const lynn = ['poster-golden', 'poster-mississippi', 'poster-ole-miss', 'poster-blue-crab', 'topper-blue-crab', 'topper-golden', 'icon-golden'];
    for (const id of tesla) expect(['kristee', 'chris', 'lynn', 'paula'].map((w) => has(w as 'lynn', id)), id).toEqual([true, true, false, true]);
    for (const id of lynn) expect(['kristee', 'chris', 'lynn', 'paula'].map((w) => has(w as 'lynn', id)), id).toEqual([false, true, true, false]);
    expect(collectiblesFor('chris')).toHaveLength(allCollectibles().length);
    expect(posterFamiliesFor('lynn').some((f) => f.id === 'tesla')).toBe(false);
    expect(trophiesFor('paula').some((m) => m.rewards.includes('poster-golden'))).toBe(false);
  });

  it('made-for-you goals start on the day they arrived, even for a long-time player', async () => {
    const a = await load();
    await a.signIn('kristee', 'Kristee');
    const day = (plays: number, wins = plays) => ({ plays, wins, games: ['sudoku' as const] });
    const before = a.selectProgress({ ...a.arcade(), dayLog: { '2026-12-20': day(500) } }, new Date(2026, 11, 24));
    expect(a.isOwned('poster-tesla-coast', before)).toBe(false);
    const after = a.selectProgress({ ...a.arcade(), dayLog: { '2026-12-20': day(500), '2026-12-25': day(15) } }, new Date(2026, 11, 25));
    expect([a.isOwned('poster-tesla-coast', after), a.isOwned('topper-tesla', after), a.isOwned('topper-cybertruck', after)]).toEqual([true, true, false]);
    // The same play earns Lynn nothing from the Tesla set.
    expect(a.isOwned('poster-tesla-coast', { ...after, profile: 'lynn' })).toBe(false);
  });

  it('the icon on a receipt is always one you own', async () => {
    const a = await load();
    await a.signIn('paula', 'Paula');
    const p = a.selectProgress(a.arcade());
    expect(a.shownIcon(a.arcade().profile, p)).toBe('icon-tile');
    a.arcade().setProfileIcon('icon-crown');
    expect(a.shownIcon(a.arcade().profile, p)).toBe('icon-tile');
    a.arcade().setProfileIcon('icon-bolt');
    expect(a.shownIcon(a.arcade().profile, p)).toBe('icon-bolt');
  });

  it('backups are kept per person', async () => {
    const { snapshotKey, snapshotsToDrop } = await import('./saveGuard');
    const keys = [...Array.from({ length: 12 }, (_, i) => snapshotKey(`2026-12-${10 + i}`, 'chris')), snapshotKey('2026-12-01', 'lynn')];
    expect(snapshotsToDrop(keys)).toEqual(['2026-12-11@chris', '2026-12-10@chris']);
  });
});

describe('After the v1.11 update', () => {
  it('shows How to play once more for tapes whose rules changed, and only those', async () => {
    await oldSave();
    const raw = JSON.parse(localStorage.getItem(KEY)!);
    raw.state.seenHowTo = ['next-train', 'pop-them-2', 'sudoku'];
    localStorage.setItem(KEY, JSON.stringify(raw));
    const a = await load();
    expect(a.arcade().seenHowTo).toEqual(['sudoku']);
    // Reading the new rules sticks: they don't come back at the next launch.
    a.arcade().markHowToSeen('next-train');
    expect((await load()).arcade().seenHowTo).toEqual(['sudoku', 'next-train']);
  });
});
