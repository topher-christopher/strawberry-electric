import { createContext, useContext } from 'react';
import type { GameId } from '@/config/gameIds';
import type { GameOptions } from './types';

/** How the room asked the game to start. */
export type LaunchIntent =
  | { kind: 'resume' }
  | { kind: 'new'; seedCode?: string; daily?: boolean; options?: GameOptions };

export interface GameLaunch {
  gameId: GameId;
  intent: LaunchIntent;
  exitToRoom: () => void;
}

export const GameLaunchContext = createContext<GameLaunch | null>(null);

export function useGameLaunch(): GameLaunch {
  const ctx = useContext(GameLaunchContext);
  if (!ctx) throw new Error('useGameLaunch must be used inside <GameHost>');
  return ctx;
}
