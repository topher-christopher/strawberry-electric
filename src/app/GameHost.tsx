import { Component, lazy, Suspense, useEffect, useState, type ComponentType, type LazyExoticComponent, type ReactNode } from 'react';
import { getGame, FONT_CLASS, type GameMeta } from '@/config/gamesRegistry';
import { isShelved, type GameId } from '@/config/gameIds';
import { GameLaunchContext, type LaunchIntent } from '@/games/launch';
import { listSaves, clearSave } from '@/store/saves';
import { themeStyle, useGameTheme } from '@/components/shell/theme';
import { consumeIntent, exitToRoom } from './router';

const RELOAD_FLAG = 'strawberry-electric:chunk-reload';
const lazyGames = new Map<GameId, LazyExoticComponent<ComponentType>>();

/** Lazy game component. A stale chunk after an update triggers one silent reload. */
function lazyGame(id: GameId) {
  let cached = lazyGames.get(id);
  if (!cached) {
    cached = lazy(() =>
      getGame(id)
        .load()
        .then((mod) => {
          sessionStorage.removeItem(RELOAD_FLAG);
          return mod;
        })
        .catch((err: unknown) => {
          if (!sessionStorage.getItem(RELOAD_FLAG)) {
            sessionStorage.setItem(RELOAD_FLAG, '1');
            window.location.reload();
          }
          throw err;
        }),
    );
    lazyGames.set(id, cached);
  }
  return cached;
}

function TuningScreen({ meta }: { meta: GameMeta }) {
  const theme = useGameTheme(meta.theme);
  return (
    <div className="fixed inset-0 grid place-items-center bg-game-bg text-game-ink" style={themeStyle(theme)}>
      <div className="text-center">
        <div className="font-crt text-2xl tracking-widest text-game-muted animate-pulse-soft">CH {String(meta.channel).padStart(2, '0')} · TUNING…</div>
        <div className={`mt-2 text-3xl ${FONT_CLASS[meta.theme.font]}`}>{meta.title}</div>
      </div>
    </div>
  );
}

class GameErrorBoundary extends Component<{ meta: GameMeta; children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  componentDidCatch(error: Error) {
    console.error('[Strawberry Electric] game crashed', error);
  }

  render() {
    const { meta } = this.props;
    if (!this.state.error) return this.props.children;
    return (
      <div className="fixed inset-0 grid place-items-center bg-zinc-950 p-6 text-zinc-100">
        <div className="w-full max-w-sm text-center">
          <div className="font-crt text-3xl tracking-widest text-pink-300">TAPE JAMMED</div>
          <p className="mt-2 text-sm text-zinc-400">{meta.title} hit a snag. Your stats are safe.</p>
          <div className="mt-6 grid gap-2">
            <button type="button" className="h-12 rounded-xl bg-pink-500 font-bold" onClick={() => window.location.reload()}>
              Try again
            </button>
            <button
              type="button"
              className="h-12 rounded-xl bg-zinc-800 font-bold"
              onClick={() => {
                listSaves(meta.id).forEach((s) => clearSave(s.slot));
                window.location.reload();
              }}
            >
              Clear this game's saved board
            </button>
            <button type="button" className="h-12 rounded-xl bg-zinc-800 font-bold" onClick={() => exitToRoom()}>
              Back to the room
            </button>
          </div>
        </div>
      </div>
    );
  }
}

export function GameHost({ gameId, intent }: { gameId: GameId; intent: LaunchIntent }) {
  // A shelved tape (old link, bookmark) just goes back to the room.
  if (isShelved(gameId)) return <ShelvedRedirect />;
  return <GameHostInner gameId={gameId} intent={intent} />;
}

function ShelvedRedirect() {
  useEffect(() => exitToRoom(), []);
  return null;
}

function GameHostInner({ gameId, intent }: { gameId: GameId; intent: LaunchIntent }) {
  const meta = getGame(gameId);
  // Capture the launch intent once (host is keyed by gameId); the URL is then cleaned so reloads resume.
  const [launch] = useState(() => ({ gameId, intent, exitToRoom }));
  const Game = lazyGame(gameId);

  useEffect(() => {
    if (launch.intent.kind === 'new') consumeIntent(gameId);
  }, [gameId, launch.intent.kind]);

  return (
    <GameLaunchContext.Provider value={launch}>
      <GameErrorBoundary meta={meta}>
        <Suspense fallback={<TuningScreen meta={meta} />}>
          <Game />
        </Suspense>
      </GameErrorBoundary>
    </GameLaunchContext.Provider>
  );
}
