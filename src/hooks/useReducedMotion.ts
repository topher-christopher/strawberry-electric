import { useSyncExternalStore } from 'react';
import { useArcadeStore } from '@/store/useArcadeStore';

const QUERY = '(prefers-reduced-motion: reduce)';

function subscribe(cb: () => void) {
  const mq = window.matchMedia(QUERY);
  mq.addEventListener('change', cb);
  return () => mq.removeEventListener('change', cb);
}

/** True when the OS asks for reduced motion OR the in-app setting is on. */
export function useReducedMotion(): boolean {
  const system = useSyncExternalStore(
    subscribe,
    () => window.matchMedia(QUERY).matches,
    () => false,
  );
  const setting = useArcadeStore((s) => s.settings.reduceMotion);
  return system || setting;
}
