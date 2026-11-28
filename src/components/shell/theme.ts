import type { CSSProperties } from 'react';
import type { GameTheme } from '@/config/gamesRegistry';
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
