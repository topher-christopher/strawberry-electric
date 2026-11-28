/**
 * Shareable seed codes: `<channel>-<seed>[-<options>]`, e.g. `03-WMT7` (Spider,
 * default options) or `11-K9P2-9M` (Sudoku, 9×9 Medium). The channel prefix
 * picks the game, so a code typed on the home screen knows which tape to load.
 * The optional suffix pins non-default options so the board is identical on
 * every device. Plain 4-character codes still work inside a game.
 *
 * This file is engine-free (the hub uses it); option encoding lives in
 * `src/games/shareCode.ts` because it needs each engine's option list.
 */
import { channelLabel } from '@/config/gamesRegistry';
import { isValidSeedCode } from './seededRandom';

export interface ShareCode {
  /** null when only a bare 4-character seed was typed. */
  channel: number | null;
  seed: string;
  /** Option suffix ('' = the game's default options). */
  opts: string;
}

export function formatShareCode(channel: number, seed: string, opts = ''): string {
  return `${channelLabel(channel)}-${seed}${opts ? `-${opts}` : ''}`;
}

/** Accepts `03-WMT7`, `03 wmt7`, `03WMT7`, `11-K9P2-9M` or a bare `WMT7`. */
export function parseShareCode(input: string): ShareCode | null {
  const raw = input
    .toUpperCase()
    .replace(/[–—]/g, '-')
    .replace(/[\s_.]+/g, '');
  const m = raw.match(/^(?:(\d{2})-?)?([A-Z0-9]{4})(?:-?([A-Z0-9]{1,4}))?$/);
  if (!m || !isValidSeedCode(m[2])) return null;
  return { channel: m[1] ? Number(m[1]) : null, seed: m[2], opts: m[3] ?? '' };
}
