/**
 * Background music (v1.10): the room's and every game's sound button plays
 * one looping track. Off by default, so nothing talks over a show or an
 * audiobook; it pauses while the app is in the background.
 *
 * The track is a drop-in like the art: `public/assets/audio/room-music.m4a`
 * (or .mp3), made small by `scripts/prep-music.sh`. Without it, the button
 * still works and says the file is missing.
 *
 * iPhone rules this follows: `play()` must start inside a tap, so the buttons
 * call `toggleMusic()` straight from their click, and a remembered "on" waits
 * for the first tap after launch. The file is fetched whole (cached for
 * offline by the service worker) and played from memory.
 */
import artFiles from 'virtual:art-files';
import { arcade, useArcadeStore } from '@/store/useArcadeStore';
import { toast } from '@/components/ui/Toast';

/** Where the track goes (extensionless, like the art manifest). */
export const MUSIC_SLOT = 'assets/audio/room-music';
const VOLUME = 0.55;

let audio: HTMLAudioElement | null = null;
let blobUrl: string | null = null;
let prefetching: Promise<void> | null = null;
let armed = false;

/** The track's served path, or null when it hasn't been added. */
export function musicFile(): string | null {
  return (artFiles as Record<string, string>)[MUSIC_SLOT] ?? null;
}

/** Load the whole file once (from the offline cache after the first time). */
function prefetch(): Promise<void> {
  const path = musicFile();
  if (!path || blobUrl || prefetching) return prefetching ?? Promise.resolve();
  prefetching = fetch(path)
    .then((res) => (res.ok ? res.blob() : Promise.reject(new Error(String(res.status)))))
    .then((blob) => {
      blobUrl = URL.createObjectURL(blob);
      // Not playing yet: switch to the in-memory copy (no network needed from here on).
      if (audio && audio.paused) audio.src = blobUrl;
    })
    .catch(() => undefined)
    .finally(() => {
      prefetching = null;
    });
  return prefetching;
}

function element(): HTMLAudioElement | null {
  const path = musicFile();
  if (!path) return null;
  if (!audio) {
    audio = new Audio();
    audio.loop = true;
    audio.preload = 'auto';
    audio.volume = VOLUME;
    audio.src = blobUrl ?? path;
  }
  return audio;
}

function setNowPlaying(): void {
  try {
    const ms = navigator.mediaSession;
    if (!ms) return;
    ms.metadata = new MediaMetadata({ title: 'Strawberry Electric', artist: 'Couch Arcade', artwork: [{ src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' }] });
    ms.setActionHandler('pause', () => setMusic(false));
    ms.setActionHandler('play', () => setMusic(true));
  } catch {
    /* not supported */
  }
}

/** Start playing (call from inside a tap the first time on iPhone). */
function start(): void {
  const el = element();
  if (!el) return;
  void el
    .play()
    .then(setNowPlaying)
    .catch(() => armFirstTap());
  void prefetch();
}

function stop(): void {
  audio?.pause();
}

/** Music on but blocked until a tap: start on the very next one. */
function armFirstTap(): void {
  if (armed || typeof document === 'undefined') return;
  armed = true;
  const go = () => {
    armed = false;
    document.removeEventListener('pointerdown', go, true);
    if (arcade().settings.music && document.visibilityState === 'visible') start();
  };
  document.addEventListener('pointerdown', go, true);
}

export function setMusic(on: boolean): void {
  if (arcade().settings.music !== on) arcade().setSetting('music', on);
  if (on) start();
  else stop();
}

/** The sound buttons (room + every game). Call straight from the click so iPhone allows playback. */
export function toggleMusic(): void {
  const on = !arcade().settings.music;
  setMusic(on);
  if (on && !musicFile()) toast('No music file yet: add public/assets/audio/room-music.m4a (see scripts/prep-music.sh)', { tone: 'warn', icon: 'info' });
}

let started = false;

/** Once at launch (App): resume a remembered "on" at the first tap, pause in the background. */
export function initMusic(): void {
  if (started || typeof document === 'undefined') return;
  started = true;
  if (arcade().settings.music) {
    void prefetch();
    armFirstTap();
  }
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') stop();
    else if (arcade().settings.music) start();
  });
  // Turned off anywhere else (Settings, the lock screen): stop.
  useArcadeStore.subscribe((s, prev) => {
    if (prev.settings.music && !s.settings.music) stop();
  });
}
