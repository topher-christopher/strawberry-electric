import { useEffect, useRef, useState, type ReactNode } from 'react';
import { allArtEntries, type ArtEntry } from '@/config/artManifest';
import { Sheet } from '@/components/ui/Sheet';
import { Toggle } from '@/components/ui/Controls';
import { Icon } from '@/components/ui/Icon';
import { toast } from '@/components/ui/Toast';
import { useArtStatus } from '@/components/ArtSlot';
import { useArcadeStore } from '@/store/useArcadeStore';
import { setMusic } from '@/utils/music';
import { setPiano } from '@/utils/piano';
import { clearAllSaves } from '@/store/saves';
import { backupDate, exportBackup, lastExportAt, listBackups, restoreBackup } from '@/store/backups';
import { importSave } from '@/store/profiles';
import { ProfileSettings } from './ProfileSettings';
import type { Snapshot } from '@/store/saveGuard';
import { cx } from '@/utils/format';

export function SettingsSheet({ open, onClose, onPickIcon }: { open: boolean; onClose: () => void; onPickIcon: () => void }) {
  const settings = useArcadeStore((s) => s.settings);
  const setSetting = useArcadeStore((s) => s.setSetting);
  const resetAllStats = useArcadeStore((s) => s.resetAllStats);
  const markAllLettersUnread = useArcadeStore((s) => s.markAllLettersUnread);
  const [checklistOpen, setChecklistOpen] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const [exportedAt, setExportedAt] = useState(lastExportAt);
  const exportData = async () => {
    await exportBackup();
    setExportedAt(lastExportAt());
  };

  const onImport = async (file: File | undefined) => {
    if (!file) return;
    const result = await importSave(await file.text());
    if (result === 'invalid') toast("That file isn't a Strawberry Electric backup", { tone: 'warn' });
    else if (result === 'no-room') toast("There isn't enough room on this device to keep both saves, so nothing changed.", { tone: 'warn' });
    else if (result === 'signed-in') toast(`Signed in as ${useArcadeStore.getState().profile.name}, progress and all`, { tone: 'success' });
    else toast('Stats restored from backup', { tone: 'success' });
  };

  return (
    <Sheet open={open} onClose={onClose} tall title={<span className="flex items-center gap-2"><Icon name="sliders" /> Settings</span>}>
      <Section title="Profile">
        <ProfileSettings open={open} onPickIcon={onPickIcon} />
      </Section>

      <Section title="TV & feel">
        <Toggle checked={settings.music} onChange={(v) => setMusic(v)} label="Music" description="A quiet looping soundtrack. Off by default so nothing talks over your show or audiobook." />
        <Toggle checked={settings.piano} onChange={setPiano} label="Piano notes" description="Berry Chords plays a soft piano as you connect dots. Every other game is silent." />
        <Toggle checked={settings.haptics} onChange={(v) => setSetting('haptics', v)} label="Haptic taps" description="Tiny vibrations on supported phones." />
        <Toggle checked={settings.reduceMotion} onChange={(v) => setSetting('reduceMotion', v)} label="Reduce motion" description="Calms the screensaver, confetti and slides." />
      </Section>

      <Section title="Room & art">
        <Toggle checked={settings.showArtFilenames} onChange={(v) => setSetting('showArtFilenames', v)} label="Show art slot filenames" description="Corner badges name the PNG that replaces each placeholder." />
        <button type="button" onClick={() => setChecklistOpen((o) => !o)} className="flex min-h-[52px] w-full items-center justify-between py-2 text-left">
          <span>
            <span className="block text-[15px] font-semibold">Art slot checklist</span>
            <span className="block text-xs opacity-65">Every drop-in image, its filename, aspect ratio and status.</span>
          </span>
          <Icon name="back" className={cx('transition-transform', checklistOpen ? 'rotate-90' : '-rotate-90')} />
        </button>
        {checklistOpen && <ArtChecklist />}
      </Section>

      <Section title="Your data">
        <p className="mb-2 pt-2 text-xs leading-snug opacity-65">
          Everything lives on this device only. Export saves a backup file (Save to Files, AirDrop or text it to yourself); Import brings one back.{' '}
          <span className="font-semibold">{exportedAt ? `Last export: ${backupDate(exportedAt)}.` : 'No backup file saved yet.'}</span>
        </p>
        <div className="grid grid-cols-2 gap-2">
          <button type="button" onClick={() => void exportData()} className="flex h-12 items-center justify-center gap-2 rounded-xl bg-room-ink/10 font-semibold active:translate-y-px">
            <Icon name="download" size={18} /> Export
          </button>
          <button type="button" onClick={() => fileRef.current?.click()} className="flex h-12 items-center justify-center gap-2 rounded-xl bg-room-ink/10 font-semibold active:translate-y-px">
            <Icon name="upload" size={18} /> Import
          </button>
          <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={(e) => void onImport(e.target.files?.[0])} />
        </div>
        <AutoBackups open={open} />
        <button
          type="button"
          onClick={() => {
            markAllLettersUnread();
            toast('Mail marked unread — the sticky note is back on the TV', { icon: 'mail' });
          }}
          className="mt-2 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-room-ink/10 font-semibold active:translate-y-px"
        >
          <Icon name="mail" size={18} /> Mark all mail unread
        </button>
        {confirmReset ? (
          <div className="mt-2 rounded-xl bg-red-500/10 p-3 ring-1 ring-red-500/40">
            <p className="text-sm font-semibold">Erase all stats, high scores, unlocks and saved boards? This can't be undone.</p>
            <div className="mt-2 flex gap-2">
              <button type="button" onClick={() => setConfirmReset(false)} className="h-11 flex-1 rounded-xl bg-room-ink/10 font-semibold">
                Keep them
              </button>
              <button
                type="button"
                onClick={() => {
                  resetAllStats();
                  clearAllSaves();
                  setConfirmReset(false);
                  toast('Fresh start — all stats cleared', { icon: 'trash' });
                }}
                className="h-11 flex-1 rounded-xl bg-red-500 font-semibold text-white"
              >
                Erase everything
              </button>
            </div>
          </div>
        ) : (
          <button type="button" onClick={() => setConfirmReset(true)} className="mt-2 flex h-12 w-full items-center justify-center gap-2 rounded-xl font-semibold text-red-500 ring-1 ring-red-500/40 active:translate-y-px">
            <Icon name="trash" size={18} /> Reset all stats
          </button>
        )}
      </Section>

      <p className="pb-4 pt-2 text-center font-crt text-sm tracking-widest text-room-muted">STRAWBERRY ELECTRIC · v{__APP_VERSION__} · PHASE 1</p>
    </Sheet>
  );
}

/** The daily automatic snapshots kept on this device (IndexedDB), newest first, each one restorable. */
function AutoBackups({ open }: { open: boolean }) {
  const who = useArcadeStore((s) => s.profile.id);
  const [list, setList] = useState<Snapshot[] | null>(null);
  const [confirm, setConfirm] = useState<string | null>(null);
  useEffect(() => {
    if (!open) return;
    let live = true;
    void listBackups().then((l) => live && setList(l.filter((b) => !b.profile || b.profile === who)));
    return () => {
      live = false;
    };
  }, [open, who]);
  if (!list) return null;
  return (
    <div className="mt-3 pb-1">
      <div className="text-[15px] font-semibold">Automatic backups</div>
      <p className="text-xs leading-snug opacity-65">One a day, kept on this device for the last 10 days. If your progress ever goes missing, the newest one comes back on its own.</p>
      {list.length === 0 ? (
        <p className="mt-1.5 text-xs italic opacity-65">The first one is saved a few seconds after you play.</p>
      ) : (
        <ul className="mt-1.5 space-y-1.5">
          {list.map((b) => (
            <li key={b.day} className="rounded-xl bg-room-ink/5 px-3 py-2 ring-1 ring-room-line/50">
              <div className="flex items-center gap-2">
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold">{backupDate(b.savedAt)}</span>
                  <span className="block text-[11px] opacity-65">
                    {b.plays} game{b.plays === 1 ? '' : 's'} · {b.wins} win{b.wins === 1 ? '' : 's'} · saved {new Date(b.savedAt).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}
                  </span>
                </span>
                {confirm !== b.day && (
                  <button type="button" onClick={() => setConfirm(b.day)} className="h-9 shrink-0 rounded-lg bg-room-ink/10 px-3 text-xs font-bold active:translate-y-px">
                    Restore
                  </button>
                )}
              </div>
              {confirm === b.day && (
                <div className="mt-2 flex items-center gap-2">
                  <span className="flex-1 text-[11px] leading-snug">Replace what&apos;s here now with this backup?</span>
                  <button type="button" onClick={() => setConfirm(null)} className="h-9 rounded-lg bg-room-ink/10 px-3 text-xs font-bold">
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const ok = restoreBackup(b);
                      setConfirm(null);
                      toast(ok ? `Restored your progress from ${backupDate(b.savedAt)}` : "That backup couldn't be read", { tone: ok ? 'success' : 'warn', icon: 'download' });
                    }}
                    className="h-9 rounded-lg bg-room-accent px-3 text-xs font-bold text-white"
                  >
                    Restore
                  </button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mb-4">
      <h3 className="mb-1 text-xs font-bold uppercase tracking-[0.2em] text-room-muted">{title}</h3>
      <div className="divide-y divide-room-line/50 rounded-2xl bg-room-ink/5 px-4 ring-1 ring-room-line/50">{children}</div>
    </section>
  );
}

function ArtChecklist() {
  const entries = allArtEntries();
  const groups = entries.reduce<Record<string, ArtEntry[]>>((acc, e) => {
    (acc[e.group] ??= []).push(e);
    return acc;
  }, {});
  return (
    <div className="space-y-3 py-3">
      <p className="text-xs leading-snug opacity-70">
        Drop PNGs into <code className="rounded bg-black/20 px-1">public/</code> at the paths below, then rebuild/redeploy. Green = your art is live.
      </p>
      {Object.entries(groups).map(([group, list]) => (
        <div key={group}>
          <div className="mb-1 text-[11px] font-bold uppercase tracking-wider opacity-70">{group}</div>
          <ul className="space-y-1">
            {list.map((e) => (
              <ChecklistRow key={e.id} entry={e} />
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

function ChecklistRow({ entry }: { entry: ArtEntry }) {
  const status = useArtStatus(entry);
  return (
    <li className="flex items-center gap-2 rounded-lg bg-black/10 px-2 py-1.5">
      <span className={cx('h-2.5 w-2.5 shrink-0 rounded-full', status === 'ok' ? 'bg-emerald-400' : status === 'loading' ? 'bg-amber-300' : 'bg-room-muted/50')} />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-xs font-semibold">{entry.label}</span>
        <span className="block truncate font-mono text-[10px] opacity-70">public/{entry.path}</span>
      </span>
      <span className="shrink-0 rounded bg-black/20 px-1.5 font-mono text-[10px]">{entry.aspect}</span>
    </li>
  );
}
