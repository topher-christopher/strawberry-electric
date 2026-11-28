import { useMemo, type CSSProperties } from 'react';
import { resolveTheme, type GameTheme } from '@/config/gamesRegistry';
import { useArcadeStore } from '@/store/useArcadeStore';
import { hexToChannels } from '@/utils/format';

/** CSS variables consumed by the `game-*` Tailwind tokens. */
export function themeStyle(theme: GameTheme): CSSProperties {
  return {
    '--g-bg': hexToChannels(theme.bg),
    '--g-surface': hexToChannels(theme.surface),
    '--g-ink': hexToChannels(theme.ink),
    '--g-muted': hexToChannels(theme.muted),
    '--g-accent': hexToChannels(theme.accent),
    '--g-accent-2': hexToChannels(theme.accent2),
    '--g-line': hexToChannels(theme.line),
    '--g-on-accent': hexToChannels(theme.onAccent ?? theme.surface),
  } as CSSProperties;
}

/** True while the in-game Dark Mode toggle is on (shared by every game). */
export function useGameDark(): boolean {
  return useArcadeStore((s) => s.settings.gameDark);
}

/** The game's palette with Dark Mode applied. */
export function useGameTheme(theme: GameTheme): GameTheme {
  const dark = useGameDark();
  return useMemo(() => resolveTheme(theme, dark), [theme, dark]);
}
