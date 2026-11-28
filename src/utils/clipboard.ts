import { toast } from '@/components/ui/Toast';

/**
 * Copy text, falling back to showing it in a toast. (The async Clipboard API
 * only exists on HTTPS/localhost — e.g. not on an iPad hitting the Mac's LAN
 * dev server — so the fallback matters.)
 */
export async function copyText(text: string, okMessage = 'Copied'): Promise<void> {
  try {
    if (!navigator.clipboard) throw new Error('clipboard unavailable');
    await navigator.clipboard.writeText(text);
    toast(okMessage, { icon: 'copy' });
  } catch {
    toast(text, { icon: 'copy' });
  }
}
