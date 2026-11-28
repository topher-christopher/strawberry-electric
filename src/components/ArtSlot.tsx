/**
 * <ArtSlot /> — renders a custom image from `public/<art.path>` when present,
 * otherwise a polished built-in vector fallback.
 *
 * The build-time art index (`virtual:art-files`) says which files exist, so
 * missing art never costs a request, and a slot accepts .png, .webp or .jpg
 * with the manifest's filename. Load status is shared per file (52 card backs
 * = 1 request).
 */
import { useSyncExternalStore, type CSSProperties, type ReactNode } from 'react';
import artFiles from 'virtual:art-files';
import { aspectToCss, type ArtEntry } from '@/config/artManifest';
import { useArcadeStore } from '@/store/useArcadeStore';
import { cx } from '@/utils/format';

export type ArtStatus = 'loading' | 'ok' | 'error';

const statusByUrl = new Map<string, ArtStatus>();
const listeners = new Map<string, Set<() => void>>();

/** The real public-relative file for a slot, or null when no custom art was added. */
export function resolveArtPath(art: ArtEntry): string | null {
  return artFiles[art.path.replace(/\.[^./]+$/, '')] ?? null;
}

export function artUrl(art: ArtEntry): string {
  return `${import.meta.env.BASE_URL}${resolveArtPath(art) ?? art.path}`;
}

function emit(url: string) {
  listeners.get(url)?.forEach((l) => l());
}

/** Probe a file once; resolves true when the custom art exists and decodes. */
export function probeArt(art: ArtEntry): Promise<boolean> {
  const url = artUrl(art);
  const known = statusByUrl.get(url);
  if (known === 'ok' || known === 'error') return Promise.resolve(known === 'ok');
  if (!resolveArtPath(art) || typeof Image === 'undefined') {
    statusByUrl.set(url, 'error');
    return Promise.resolve(false);
  }
  return new Promise((resolve) => {
    const finish = (ok: boolean) => {
      statusByUrl.set(url, ok ? 'ok' : 'error');
      emit(url);
      resolve(ok);
    };
    if (known !== 'loading') statusByUrl.set(url, 'loading');
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => finish(img.naturalWidth > 0);
    img.onerror = () => finish(false);
    img.src = url;
  });
}

export function useArtStatus(art: ArtEntry): ArtStatus {
  const url = artUrl(art);
  return useSyncExternalStore(
    (onChange) => {
      let set = listeners.get(url);
      if (!set) listeners.set(url, (set = new Set()));
      set.add(onChange);
      if (!statusByUrl.has(url)) void probeArt(art);
      return () => {
        set?.delete(onChange);
      };
    },
    () => statusByUrl.get(url) ?? (resolveArtPath(art) ? 'loading' : 'error'),
    () => 'loading',
  );
}

export interface ArtSlotProps {
  art: ArtEntry;
  /** Built-in illustration shown until custom art is dropped in. */
  fallback: ReactNode;
  alt?: string;
  className?: string;
  style?: CSSProperties;
  /** Fill the parent (absolute inset-0) instead of applying the entry's aspect ratio. */
  fill?: boolean;
  fit?: 'cover' | 'contain';
  /** Allow the filename badge on this instance (still requires the Settings toggle). */
  badge?: boolean;
  badgePosition?: 'tl' | 'tr' | 'bl' | 'br';
}

const BADGE_POS = { tl: 'left-0.5 top-0.5', tr: 'right-0.5 top-0.5', bl: 'left-0.5 bottom-0.5', br: 'right-0.5 bottom-0.5' };

export function ArtSlot({ art, fallback, alt = '', className, style, fill, fit = 'cover', badge = true, badgePosition = 'br' }: ArtSlotProps) {
  const status = useArtStatus(art);
  const showNames = useArcadeStore((s) => s.settings.showArtFilenames);
  const sizing: CSSProperties = fill ? {} : { aspectRatio: aspectToCss(art.aspect) };

  return (
    <div className={cx('overflow-hidden', fill ? 'absolute inset-0' : 'relative', className)} style={{ ...sizing, ...style }} data-art-slot={art.id}>
      {status === 'ok' ? (
        <img
          src={artUrl(art)}
          alt={alt}
          draggable={false}
          className={cx('absolute inset-0 h-full w-full select-none', fit === 'cover' ? 'object-cover' : 'object-contain')}
        />
      ) : (
        <div className="absolute inset-0" aria-hidden={alt ? undefined : true} role={alt ? 'img' : undefined} aria-label={alt || undefined}>
          {fallback}
        </div>
      )}
      {badge && showNames && status !== 'ok' && (
        <span
          className={cx(
            'pointer-events-none absolute z-10 max-w-[calc(100%-4px)] truncate rounded bg-black/70 px-1 py-px font-mono text-[8px] leading-tight text-white/90 ring-1 ring-white/20',
            BADGE_POS[badgePosition],
          )}
        >
          {art.file} · {art.aspect}
        </span>
      )}
    </div>
  );
}
