import { createContext, useContext } from 'react';
import type { GameId } from '@/config/gameIds';
import type { GameOptions } from './types';

/** How the room asked the game to start. */
export type LaunchIntent =
  | { kind: 'resume' }
  | {
      kind: 'new';
      seedCode?: string;
      daily?: boolean;
      options?: GameOptions;
      /**
       * Option suffix from a channel-prefixed share code (`11-K9P2-9M` → `9M`).
       * When present (even ''), the board uses the game's defaults + this suffix
       * instead of the player's last options, so shared codes deal identically.
       */
      shareOpts?: string;
    };

export interface GameLaunch {
  gameId: GameId;
  intent: LaunchIntent;
  exitToRoom: (opts?: { openDaily?: boolean }) => void;
}

export const GameLaunchContext = createContext<GameLaunch | null>(null);

export function useGameLaunch(): GameLaunch {
  const ctx = useContext(GameLaunchContext);
  if (!ctx) throw new Error('useGameLaunch must be used inside <GameHost>');
  return ctx;
}
