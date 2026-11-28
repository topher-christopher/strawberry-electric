import { useSyncExternalStore } from 'react';
import type { RunTimerHandle } from '@/games/useGameSession';
import { formatTime } from '@/utils/format';

/** Isolated so the 1 Hz tick re-renders only this text, never the board. */
export function HudTimer({ timer }: { timer: RunTimerHandle }) {
  const seconds = useSyncExternalStore(timer.subscribe, timer.get, timer.get);
  return <>{formatTime(seconds)}</>;
}
