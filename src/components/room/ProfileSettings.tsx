/** Settings → Profile: your name and icon, and opening someone else's save on this device. */
import { useEffect, useState } from 'react';
import { NAME_MAX, PROFILES, PROFILE_IDS, cleanName, type ProfileId } from '@/config/profiles';
import { shownIcon } from '@/config/decorCatalog';
import { ProfileIcon } from '@/components/ProfileIcon';
import { Icon } from '@/components/ui/Icon';
import { toast } from '@/components/ui/Toast';
import { savesOnDevice, signIn, switchProfile } from '@/store/profiles';
import { useArcadeStore, useProgress } from '@/store/useArcadeStore';

export function ProfileSettings({ open, onPickIcon }: { open: boolean; onPickIcon: () => void }) {
  const profile = useArcadeStore((s) => s.profile);
  const setProfileName = useArcadeStore((s) => s.setProfileName);
  const progress = useProgress();
  const [name, setName] = useState(profile.name);
  const [switching, setSwitching] = useState(false);
  const [target, setTarget] = useState<ProfileId | null>(null);
  useEffect(() => {
    if (!open) return;
    setName(profile.name);
    setSwitching(false);
    setTarget(null);
  }, [open, profile.name]);

  const save = () => {
    if (cleanName(name) !== profile.name) {
      setProfileName(name);
      toast('Name saved', { tone: 'success' });
    }
  };
  const go = async (id: ProfileId) => {
    const ok = await switchProfile(id);
    toast(ok ? `Hi, ${useArcadeStore.getState().profile.name}!` : "There isn't enough room on this device to keep both saves, so nothing changed. Export first, then try again.", { tone: ok ? 'success' : 'warn' });
  };
  const saves = switching ? savesOnDevice() : {};

  return (
    <div className="py-3">
      <div className="flex items-center gap-3">
        <button type="button" onClick={onPickIcon} aria-label="Change your icon" className="relative shrink-0 rounded-full active:scale-95">
          <ProfileIcon id={shownIcon(profile, progress)} size={58} />
          <span className="absolute -bottom-0.5 -right-0.5 grid h-6 w-6 place-items-center rounded-full bg-room-accent text-white ring-2 ring-room-panel">
            <Icon name="pencil" size={12} />
          </span>
        </button>
        <form
          className="flex min-w-0 flex-1 gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            save();
          }}
        >
          <input
            value={name}
            onChange={(e) => setName(e.target.value.slice(0, NAME_MAX))}
            onBlur={save}
            maxLength={NAME_MAX}
            aria-label="Your name"
            autoComplete="off"
            className="h-12 min-w-0 flex-1 rounded-xl bg-black/20 px-3 text-lg font-bold outline-none ring-1 ring-room-line/60 focus:ring-2 focus:ring-room-accent"
          />
        </form>
      </div>
      <p className="mt-1.5 text-xs leading-snug opacity-65">Your name and icon go on your Daily receipts. Exported files remember who you are, so importing one on another device signs you in there.</p>

      {!switching ? (
        <button type="button" onClick={() => setSwitching(true)} className="mt-2 flex h-11 w-full items-center justify-center rounded-xl bg-room-ink/10 text-sm font-semibold active:translate-y-px">
          Switch profile
        </button>
      ) : (
        <ul className="mt-2 space-y-1.5 animate-fade-up">
          {PROFILE_IDS.filter((id) => id !== profile.id).map((id) => {
            const theirs = saves[id];
            return (
              <li key={id} className="rounded-xl bg-room-ink/5 p-2 ring-1 ring-room-line/50">
                <button type="button" onClick={() => setTarget(target === id ? null : id)} className="flex w-full items-center gap-2.5 text-left" aria-expanded={target === id}>
                  <ProfileIcon id={PROFILES[id].icon} size={36} />
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-bold">{PROFILES[id].defaultName}</span>
                    <span className="block text-[11px] opacity-65">{theirs ? `${theirs.plays} games saved on this device` : 'Nothing saved on this device yet'}</span>
                  </span>
                </button>
                {target === id && (
                  <div className="mt-2 space-y-1.5">
                    <p className="text-[11px] leading-snug opacity-75">{profile.name}&apos;s progress is put aside safely and comes back when you switch back.</p>
                    <button type="button" onClick={() => void go(id)} className="h-11 w-full rounded-lg bg-room-accent text-sm font-bold text-white active:translate-y-px">
                      {theirs ? `Open ${PROFILES[id].defaultName}'s save` : `Start fresh as ${PROFILES[id].defaultName}`}
                    </button>
                    {!theirs && (
                      <button
                        type="button"
                        onClick={() => {
                          void signIn(id, '').then(() => toast(`This progress now belongs to ${PROFILES[id].defaultName}`, { tone: 'success' }));
                        }}
                        className="h-10 w-full rounded-lg text-xs font-semibold ring-1 ring-room-line/60"
                      >
                        Picked the wrong name? Make this {PROFILES[id].defaultName}&apos;s progress
                      </button>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
