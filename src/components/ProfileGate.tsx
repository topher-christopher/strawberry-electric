/**
 * "Who's watching?" (v1.11): shown once per device, before the living room.
 * Tapping a name only labels the save that's already here, so an existing
 * player keeps every stat; on a new device it starts that person's room.
 */
import { useRef, useState } from 'react';
import { PROFILES, PROFILE_IDS, NAME_MAX, type ProfileId } from '@/config/profiles';
import { useArcadeStore } from '@/store/useArcadeStore';
import { importSave, signIn } from '@/store/profiles';
import { Icon } from '@/components/ui/Icon';
import { toast } from '@/components/ui/Toast';
import { feedback } from '@/utils/feedback';
import { formatNumber } from '@/utils/format';
import { ProfileIcon } from './ProfileIcon';

export function ProfileGate() {
  const plays = useArcadeStore((s) => Object.values(s.stats).reduce((n, g) => n + g.timesPlayed, 0));
  const [picked, setPicked] = useState<ProfileId | null>(null);
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const enter = async () => {
    if (!picked || busy) return;
    setBusy(true);
    feedback('win');
    await signIn(picked, name);
  };

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    const result = await importSave(await file.text());
    if (result === 'invalid') toast("That file isn't a Strawberry Electric backup", { tone: 'warn' });
    else if (result === 'loaded') toast('Your progress is back. Now tap your name.', { tone: 'success' });
    else toast(`Welcome back, ${useArcadeStore.getState().profile.name}!`, { tone: 'success' });
  };

  return (
    <div className="fixed inset-0 overflow-y-auto text-room-ink" style={{ background: 'radial-gradient(70% 45% at 50% 30%, rgb(var(--room-glow) / 0.35), transparent 70%), linear-gradient(180deg, rgb(var(--room-wall-2)), rgb(var(--room-wall)))' }}>
      <main className="mx-auto flex min-h-full w-full max-w-[460px] flex-col justify-center px-5 pb-[max(env(safe-area-inset-bottom),20px)] pt-[max(env(safe-area-inset-top),20px)]">
        <h1 className="text-center leading-none">
          <span className="block font-display text-[30px] text-[#ff4f8b] [text-shadow:0_0_14px_rgb(255_79_139/0.55)]">Strawberry</span>
          <span className="block font-display text-[22px] text-[#5fe4ff] [text-shadow:0_0_14px_rgb(95_228_255/0.55)]">⚡Electric</span>
        </h1>

        {!picked ? (
          <div className="mt-8 animate-fade-up">
            <h2 className="text-center font-display text-lg">Who&apos;s playing?</h2>
            {plays > 0 && (
              <p className="mt-1 text-center text-[13px] leading-snug text-room-muted">
                Your {formatNumber(plays)} games on this device are safe. Tap your name and carry on.
              </p>
            )}
            <div className="mt-4 grid grid-cols-2 gap-3">
              {PROFILE_IDS.map((id) => {
                const p = PROFILES[id];
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      feedback('select');
                      setPicked(id);
                      setName(p.defaultName);
                    }}
                    className="flex flex-col items-center gap-2.5 rounded-3xl bg-room-panel px-3 pb-4 pt-5 shadow-key ring-2 transition active:translate-y-px active:scale-[0.98]"
                    style={{ ['--tw-ring-color' as string]: p.color }}
                  >
                    <ProfileIcon id={p.icon} size={84} />
                    <span className="font-display text-[17px]">{p.defaultName}</span>
                  </button>
                );
              })}
            </div>
            <button type="button" onClick={() => fileRef.current?.click()} className="mx-auto mt-5 flex h-12 items-center gap-2 rounded-full px-5 text-sm font-semibold text-room-muted ring-1 ring-room-line/60 active:translate-y-px">
              <Icon name="upload" size={16} /> I have a backup file
            </button>
            <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={(e) => void onFile(e.target.files?.[0])} />
          </div>
        ) : (
          <form
            className="mt-8 rounded-3xl bg-room-panel p-5 text-center shadow-key ring-2 animate-pop-in"
            style={{ ['--tw-ring-color' as string]: PROFILES[picked].color }}
            onSubmit={(e) => {
              e.preventDefault();
              void enter();
            }}
          >
            <div className="flex justify-center">
              <ProfileIcon id={PROFILES[picked].icon} size={96} />
            </div>
            <label htmlFor="profile-name" className="mt-3 block text-sm font-semibold">
              What should we call you?
            </label>
            <input
              id="profile-name"
              value={name}
              onChange={(e) => setName(e.target.value.slice(0, NAME_MAX))}
              maxLength={NAME_MAX}
              autoComplete="off"
              autoCorrect="off"
              spellCheck={false}
              className="mt-2 h-14 w-full rounded-2xl bg-black/25 px-3 text-center text-[22px] font-bold outline-none ring-1 ring-room-line focus:ring-2 focus:ring-room-accent"
            />
            <p className="mt-1.5 text-xs text-room-muted">This goes on your Daily receipts. You can change it in Settings.</p>
            <button type="submit" disabled={busy} className="mt-4 flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-room-accent text-base font-bold text-white shadow-key active:translate-y-px">
              <Icon name="play" size={16} /> Come on in
            </button>
            <button type="button" onClick={() => setPicked(null)} className="mt-1 h-11 w-full text-sm font-semibold text-room-muted">
              Not {PROFILES[picked].defaultName}? Go back
            </button>
          </form>
        )}
      </main>
    </div>
  );
}
