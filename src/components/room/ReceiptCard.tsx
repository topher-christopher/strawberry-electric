/**
 * The "Be Kind, Rewind" video-store thermal receipt used by both the Stats
 * share card and the Daily receipt, plus a Web Share / copy helper.
 */
import type { ReactNode } from 'react';
import { ProfileIcon } from '@/components/ProfileIcon';
import { shownIcon } from '@/config/decorCatalog';
import type { ProfileIconId } from '@/config/profileIcons';
import { profileName } from '@/config/profiles';
import { useArcadeStore, useProgress } from '@/store/useArcadeStore';
import { toast } from '@/components/ui/Toast';

/** Who the receipt belongs to: goes on the card and into the shared picture. */
export function useSigned(): { name: string; icon: ProfileIconId } {
  const profile = useArcadeStore((s) => s.profile);
  return { name: profileName(profile), icon: shownIcon(profile, useProgress()) };
}

export function ReceiptCard({ title, date, who, children }: { title: string; date: string; who?: { name: string; icon: ProfileIconId }; children: ReactNode }) {
  return (
    <div className="mx-auto max-w-[340px] rotate-[-0.6deg] rounded-md bg-[#fbf7ee] p-4 font-crt text-[#2b2233] shadow-[0_14px_30px_-10px_rgba(0,0,0,0.6)]">
      <div className="text-center">
        <div className="font-display text-[15px] leading-none text-[#ff3d6e]">STRAWBERRY</div>
        <div className="font-display text-[13px] leading-tight text-[#2f5d8a]">⚡ ELECTRIC ⚡</div>
        <div className="mt-1 text-[15px] tracking-[0.3em]">{title}</div>
        <div className="text-[14px] opacity-70">{date}</div>
        {who && (
          <div className="mt-2 flex items-center justify-center gap-2">
            <ProfileIcon id={who.icon} size={42} />
            <span className="min-w-0 truncate font-display text-[19px] leading-none">{who.name.toUpperCase()}</span>
          </div>
        )}
      </div>
      <ReceiptRule />
      {children}
      <div className="mt-3 flex h-8 items-end justify-center gap-[2px]" aria-hidden="true">
        {Array.from({ length: 42 }, (_, i) => (
          <span key={i} className="bg-[#2b2233]" style={{ width: (i * 7) % 3 === 0 ? 3 : 1, height: (i * 13) % 5 === 0 ? '100%' : '80%' }} />
        ))}
      </div>
      <div className="mt-1 text-center text-[13px] tracking-[0.2em] opacity-70">BE KIND · REWIND</div>
    </div>
  );
}

export function ReceiptRule() {
  return <div className="my-2 border-t-2 border-dashed border-[#2b2233]/40" />;
}

/** Web Share sheet where available (iOS/Android), else copy to the clipboard. */
export async function shareText(text: string): Promise<void> {
  try {
    if (navigator.share) {
      await navigator.share({ text });
      return;
    }
    if (!navigator.clipboard) throw new Error('clipboard unavailable');
    await navigator.clipboard.writeText(text);
    toast('Copied — paste it anywhere', { icon: 'copy' });
  } catch (err) {
    if ((err as DOMException)?.name === 'AbortError') return; // user closed the share sheet
    toast('Sharing needs HTTPS — screenshot the receipt instead', { tone: 'warn' });
  }
}

export async function copyReceipt(text: string): Promise<void> {
  try {
    if (!navigator.clipboard) throw new Error('clipboard unavailable');
    await navigator.clipboard.writeText(text);
    toast('Copied as text', { icon: 'copy' });
  } catch {
    toast('Copy not available here — screenshot it instead', { tone: 'warn' });
  }
}
