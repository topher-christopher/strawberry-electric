/**
 * Tiny hash router. `#/` is the living room, `#/play/<gameId>` a game.
 * Launch intents ride along as a query (`?new=1&seed=ABCD&daily=1&opt.mode=9x9&share=9M`)
 * and are stripped once consumed, so a reload resumes instead of re-dealing.
 * Using real history entries means Android/desktop Back returns to the room.
 */
import { useMemo, useSyncExternalStore } from 'react';
import { isGameId, type GameId } from '@/config/gameIds';
import type { ExitOptions, LaunchIntent } from '@/games/launch';
import { arcade } from '@/store/useArcadeStore';

export type Route = { name: 'room' } | { name: 'play'; gameId: GameId; intent: LaunchIntent };

const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

if (typeof window !== 'undefined') {
  window.addEventListener('hashchange', emit);
  window.addEventListener('popstate', emit);
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

export function parseRoute(hash: string): Route {
  const match = hash.match(/^#\/play\/([a-z0-9-]+)(?:\?(.*))?$/);
  if (!match || !isGameId(match[1])) return { name: 'room' };
  const gameId = match[1];
  const params = new URLSearchParams(match[2] ?? '');
  const isNew = params.get('new') === '1' || params.has('seed') || params.get('daily') === '1' || params.has('circuit');
  if (!isNew) return { name: 'play', gameId, intent: { kind: 'resume' } };
  const options: Record<string, string> = {};
  params.forEach((value, key) => {
    if (key.startsWith('opt.')) options[key.slice(4)] = value;
  });
  return {
    name: 'play',
    gameId,
    intent: {
      kind: 'new',
      seedCode: params.get('seed') ?? undefined,
      daily: params.get('daily') === '1',
      options,
      shareOpts: params.has('share') ? params.get('share') ?? '' : undefined,
      circuit: parseCircuitParam(params.get('circuit')),
    },
  };
}

/** `K9P2.1` → the Triple Feature `K9P2`, second tape. */
function parseCircuitParam(raw: string | null): { seed: string; leg: number } | undefined {
  const m = raw?.match(/^([A-Z0-9]{4})\.([0-2])$/);
  return m ? { seed: m[1], leg: Number(m[2]) } : undefined;
}

export function useRoute(): Route {
  const hash = useSyncExternalStore(
    subscribe,
    () => window.location.hash,
    () => '',
  );
  return useMemo(() => parseRoute(hash), [hash]);
}

function intentQuery(intent: LaunchIntent): string {
  if (intent.kind === 'resume') return '';
  const params = new URLSearchParams({ new: '1' });
  if (intent.seedCode) params.set('seed', intent.seedCode);
  if (intent.daily) params.set('daily', '1');
  if (intent.shareOpts !== undefined) params.set('share', intent.shareOpts);
  if (intent.circuit) params.set('circuit', `${intent.circuit.seed}.${intent.circuit.leg}`);
  Object.entries(intent.options ?? {}).forEach(([k, v]) => params.set(`opt.${k}`, v));
  return `?${params.toString()}`;
}

/**
 * Open a game. `replace` swaps the current game for another (e.g. typing a
 * different channel's seed code in-game) so Back still returns to the room.
 */
export function launchGame(gameId: GameId, intent: LaunchIntent = { kind: 'resume' }, replace = false): void {
  pendingRoomSheet = null;
  arcade().registerLaunch(gameId);
  const url = `#/play/${gameId}${intentQuery(intent)}`;
  if (replace) window.history.replaceState(window.history.state ?? { se: 'game' }, '', url);
  else window.history.pushState({ se: 'game' }, '', url);
  emit();
}

export type RoomSheet = 'daily' | 'circuit';

/** A sheet the next living-room mount should open straight away (set by `exitToRoom`). */
let pendingRoomSheet: RoomSheet | null = null;

/**
 * What the room should open on mount. Not cleared on read (React StrictMode runs
 * initializers twice); `launchGame` and the next `exitToRoom` reset it.
 */
export function takePendingRoomSheet(): RoomSheet | null {
  return pendingRoomSheet;
}

export type { ExitOptions };

export function exitToRoom(opts?: ExitOptions): void {
  pendingRoomSheet = opts?.openDaily === true ? 'daily' : opts?.openCircuit === true ? 'circuit' : null;
  const state = window.history.state as { se?: string } | null;
  if (state?.se === 'game') {
    window.history.back();
  } else {
    window.history.replaceState(null, '', '#/');
    emit();
  }
}

/** Strip the one-shot launch intent from the URL (no re-render needed). */
export function consumeIntent(gameId: GameId): void {
  window.history.replaceState(window.history.state, '', `#/play/${gameId}`);
}
