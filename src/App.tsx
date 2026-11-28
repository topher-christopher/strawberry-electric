import { useEffect } from 'react';
import { useRoute } from '@/app/router';
import { GameHost } from '@/app/GameHost';
import { LivingRoom } from '@/components/room/LivingRoom';
import { Toaster } from '@/components/ui/Toast';
import { useArcadeStore } from '@/store/useArcadeStore';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { purgeSavesExcept } from '@/store/saves';
import { GAME_IDS } from '@/config/gameIds';

const THEME_COLOR = { 'late-night': '#120d1f', afternoon: '#f3d9bd' } as const;

export default function App() {
  const route = useRoute();
  const lighting = useArcadeStore((s) => s.settings.lighting);
  const reduced = useReducedMotion();

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.light = lighting;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEME_COLOR[lighting]);
  }, [lighting]);

  useEffect(() => {
    document.documentElement.toggleAttribute('data-reduce-motion', reduced);
  }, [reduced]);

  // v1.1 replaced the Stamps tape (channel 08) with Bento Blocks: drop orphaned boards.
  useEffect(() => purgeSavesExcept(GAME_IDS), []);

  return (
    <>
      {route.name === 'play' ? <GameHost key={route.gameId} gameId={route.gameId} intent={route.intent} /> : <LivingRoom />}
      <Toaster />
    </>
  );
}
