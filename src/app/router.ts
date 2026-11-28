/**
 * Tiny hash router. `#/` is the living room, `#/play/<gameId>` a game.
 * Launch intents ride along as a query (`?new=1&seed=ABCD&daily=1&opt.mode=9x9`)
 * and are stripped once consumed, so a reload resumes instead of re-dealing.
 * Using real history entries means Android/desktop Back returns to the room.
 */
import { useMemo, useSyncExternalStore } from 'react';
import { isGameId, type GameId } from '@/config/gameIds';
import type { LaunchIntent } from '@/games/launch';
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
  const isNew = params.get('new') === '1' || params.has('seed') || params.get('daily') === '1';
  if (!isNew) return { name: 'play', gameId, intent: { kind: 'resume' } };
  const options: Record<string, string> = {};
  params.forEach((value, key) => {
    if (key.startsWith('opt.')) options[key.slice(4)] = value;
  });
  return {
    name: 'play',
    gameId,
    intent: { kind: 'new', seedCode: params.get('seed') ?? undefined, daily: params.get('daily') === '1', options },
  };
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
  Object.entries(intent.options ?? {}).forEach(([k, v]) => params.set(`opt.${k}`, v));
  return `?${params.toString()}`;
}

export function launchGame(gameId: GameId, intent: LaunchIntent = { kind: 'resume' }): void {
  arcade().registerLaunch(gameId);
  window.history.pushState({ se: 'game' }, '', `#/play/${gameId}${intentQuery(intent)}`);
  emit();
}

export function exitToRoom(): void {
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
