import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath, URL } from 'node:url';
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf-8')) as { version: string };
const PUBLIC_DIR = fileURLToPath(new URL('./public', import.meta.url));
const ART_DIR = join(PUBLIC_DIR, 'assets');
const ART_EXTENSIONS = ['.png', '.webp', '.jpg', '.jpeg', '.gif', '.svg'];
/** Drop-in audio (v1.10 background music). Listed for the app, but not precached: it's cached the first time it plays. */
const AUDIO_EXTENSIONS = ['.m4a', '.mp3', '.aac'];

/** Every file in public/assets with one of these extensions, as public-relative paths. */
function listAssets(extensions: string[]): string[] {
  if (!existsSync(ART_DIR)) return [];
  const out: string[] = [];
  const walk = (dir: string) => {
    for (const name of readdirSync(dir)) {
      const full = join(dir, name);
      if (statSync(full).isDirectory()) walk(full);
      else if (extensions.some((ext) => name.toLowerCase().endsWith(ext))) out.push(relative(PUBLIC_DIR, full).split(sep).join('/'));
    }
  };
  walk(ART_DIR);
  return out.sort();
}

/** Every custom art file currently in public/assets, as public-relative paths. */
function listArtFiles(): string[] {
  return listAssets(ART_EXTENSIONS);
}

/**
 * `virtual:art-files` — a map of extensionless art path → real file, built from
 * public/assets. ArtSlot only requests images that exist (no 404 probing), and
 * any of PNG / WebP / JPG works for a slot. Dev server live-reloads on changes.
 */
function artIndex(): Plugin {
  const id = 'virtual:art-files';
  const resolved = `\0${id}`;
  return {
    name: 'strawberry-electric-art-index',
    resolveId: (source) => (source === id ? resolved : undefined),
    load(loadId) {
      if (loadId !== resolved) return undefined;
      const map: Record<string, string> = {};
      for (const file of listArtFiles()) {
        const key = file.replace(/\.[^./]+$/, '');
        // Prefer .png when several formats share a name.
        if (!map[key] || file.endsWith('.png')) map[key] = file;
      }
      for (const file of listAssets(AUDIO_EXTENSIONS)) {
        const key = file.replace(/\.[^./]+$/, '');
        // Prefer the compact .m4a (scripts/prep-music.sh) over an original .mp3.
        if (!map[key] || file.endsWith('.m4a')) map[key] = file;
      }
      return `export default ${JSON.stringify(map)};`;
    },
    configureServer(server) {
      server.watcher.add(ART_DIR);
      const onChange = (file: string) => {
        if (!file.startsWith(ART_DIR)) return;
        const mod = server.moduleGraph.getModuleById(resolved);
        if (mod) server.moduleGraph.invalidateModule(mod);
        server.ws.send({ type: 'full-reload' });
      };
      server.watcher.on('add', onChange);
      server.watcher.on('unlink', onChange);
    },
  };
}

/**
 * Emits `sw.js` at build time with every hashed bundle file listed for
 * precaching, so the whole arcade (all 9 lazily-loaded games, fonts, icons)
 * works offline after the first visit — including any custom art that was in
 * `public/assets/` at build time.
 */
function offlineServiceWorker(): Plugin {
  const publicFiles = ['./', 'index.html', 'manifest.webmanifest', 'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png'];
  return {
    name: 'strawberry-electric-offline-sw',
    apply: 'build',
    generateBundle(_options, bundle) {
      const bundled = Object.keys(bundle).filter((f) => !f.endsWith('.map') && f !== 'sw.js');
      const precache = Array.from(new Set([...publicFiles, ...listArtFiles(), ...bundled]));
      const version = createHash('sha1').update(precache.join('|')).digest('hex').slice(0, 10);
      const source = `/* Strawberry Electric offline service worker (generated) */
const VERSION = ${JSON.stringify(version)};
const PRECACHE = 'se-precache-' + VERSION;
const RUNTIME = 'se-runtime';
const PRECACHE_URLS = ${JSON.stringify(precache)};

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(PRECACHE).then((cache) => cache.addAll(PRECACHE_URLS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('se-precache-') && k !== PRECACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(PRECACHE).then((c) => c.put('index.html', copy));
          return res;
        })
        .catch(() => caches.match('index.html', { ignoreSearch: true }))
    );
    return;
  }

  // Music: the app fetches the whole file once (cached below like any asset) and plays it
  // from memory; a media element's own range requests go straight to the network.
  if (url.pathname.includes('/assets/audio/') && req.headers.has('range')) return;

  const isCustomArt = url.pathname.includes('/assets/room/') || url.pathname.includes('/assets/games/');
  if (isCustomArt) {
    // Network-first so freshly dropped-in art shows up; cached copy when offline.
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(RUNTIME).then((c) => c.put(req, copy));
          }
          return res;
        })
        .catch(() => caches.match(req).then((hit) => hit || Response.error()))
    );
    return;
  }

  event.respondWith(
    caches.match(req, { ignoreSearch: true }).then((hit) => {
      if (hit) return hit;
      return fetch(req).then((res) => {
        if (res.ok && res.type === 'basic') {
          const copy = res.clone();
          caches.open(RUNTIME).then((c) => c.put(req, copy));
        }
        return res;
      });
    })
  );
});
`;
      this.emitFile({ type: 'asset', fileName: 'sw.js', source });
    },
  };
}

export default defineConfig({
  // Relative base so the build works from any sub-path (GitHub Pages, Netlify, a phone's local server…).
  base: './',
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
  },
  plugins: [react(), artIndex(), offlineServiceWorker()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    port: 5173,
  },
  build: {
    target: 'es2020',
    chunkSizeWarningLimit: 700,
  },
});
