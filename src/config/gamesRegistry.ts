/**
 * Games Registry — metadata for every tape on the VHS shelf.
 *
 * The hub only ever imports this file (never the game engines), and each game
 * is lazy-loaded through `load()` so the living room boots instantly. To add a
 * tenth game: add its id to `gameIds.ts`, its art to `artManifest.ts`, an entry
 * here, and a folder under `src/games/<id>/` with a default-exported component.
 */
import type { ComponentType } from 'react';
import { gameArt, type ArtEntry } from './artManifest';
import { GAME_IDS, type GameId } from './gameIds';

export type ThemeFont = 'display' | 'serif' | 'crt' | 'mono' | 'news' | 'sans';

export interface GameTheme {
  /** Hex colors — converted to CSS variables by MiniGameShell. */
  bg: string;
  surface: string;
  ink: string;
  muted: string;
  accent: string;
  accent2: string;
  line: string;
  /** Text/icon color used on accent-colored buttons (defaults to `surface`). */
  onAccent?: string;
  /** Optional CSS background for the play-field (gradients, felt, paper…). */
  backdrop?: string;
  font: ThemeFont;
}

export interface GameMeta {
  id: GameId;
  title: string;
  /** Fits on a VHS spine. */
  shortTitle: string;
  tagline: string;
  /** Channel number shown on the CRT on-screen display. */
  channel: number;
  theme: GameTheme;
  art: { spine: ArtEntry; tvPreview: ArtEntry };
  /** Three-step "How to play" card, auto-shown on first launch. */
  howTo: string[];
  /** Preferred best-metric keys for TV/Stats display (first match wins). */
  metricOrder: string[];
  load: () => Promise<{ default: ComponentType }>;
}

export const FONT_CLASS: Record<ThemeFont, string> = {
  display: 'font-display',
  serif: 'font-serif',
  crt: 'font-crt',
  mono: 'font-mono',
  news: 'font-news',
  sans: 'font-sans',
};

const registry: Record<GameId, Omit<GameMeta, 'id' | 'art'>> = {
  'spider-solitaire': {
    title: 'Spider Solitaire',
    shortTitle: 'Spider',
    tagline: 'One-suit chill. Tap a card, it finds a home.',
    channel: 3,
    theme: {
      bg: '#0d3a2b',
      surface: '#155c43',
      ink: '#f4efe1',
      muted: '#9fc8b1',
      accent: '#f2c14e',
      accent2: '#d9534f',
      line: '#0a281e',
      backdrop: 'radial-gradient(120% 80% at 50% 0%, #1d7553 0%, #0f4632 55%, #0a2c20 100%)',
      font: 'serif',
    },
    howTo: [
      'Tap any face-up card — it auto-moves its run to the best column.',
      'Build K → A runs in a column; full runs clear themselves.',
      'Out of moves? Tap the stock to deal a new row. Undo is always free.',
    ],
    metricOrder: ['fewest-moves', 'best-time'],
    load: () => import('@/games/spider-solitaire'),
  },
  'drink-sort': {
    title: 'Café & Fizz Sort',
    shortTitle: 'Café Fizz',
    tagline: 'Pour every drink into its own tumbler.',
    channel: 4,
    theme: {
      bg: '#f5e6cf',
      surface: '#fff8ee',
      ink: '#3b2417',
      muted: '#9a7b63',
      accent: '#d63c55',
      accent2: '#3fb8af',
      line: '#e1c7a7',
      onAccent: '#ffffff',
      backdrop: 'repeating-linear-gradient(45deg, #f5e6cf 0 18px, #f1dfc4 18px 36px)',
      font: 'display',
    },
    howTo: [
      'Tap a tumbler — Smart Pour sends its top drink to the best match.',
      'Drinks only pour onto the same drink or into an empty glass.',
      'Fill every tumbler with a single drink to clear the order.',
    ],
    metricOrder: ['fewest-moves-hard', 'fewest-moves-medium', 'fewest-moves-easy'],
    load: () => import('@/games/drink-sort'),
  },
  'zen-tile-match': {
    title: 'Zen Tile Match',
    shortTitle: 'Zen Tiles',
    tagline: 'Collect three of a kind on the tea tray.',
    channel: 5,
    theme: {
      bg: '#ead9bd',
      surface: '#c99a63',
      ink: '#3e2a1c',
      muted: '#8a6a4f',
      accent: '#5f7f4e',
      accent2: '#d1734f',
      line: '#b88654',
      onAccent: '#fffaf0',
      backdrop: 'radial-gradient(120% 90% at 50% 10%, #f3e6cf 0%, #e6d0ad 60%, #d8bd93 100%)',
      font: 'serif',
    },
    howTo: [
      'Tap any uncovered tile to slide it onto the tray.',
      'Three matching tiles on the tray pop away.',
      "Don't fill all 7 tray slots — but Undo is there if you do.",
    ],
    metricOrder: ['best-time-hard', 'best-time-medium', 'best-time-easy'],
    load: () => import('@/games/zen-tile-match'),
  },
  tripeaks: {
    title: 'TriPeaks Solitaire',
    shortTitle: 'TriPeaks',
    tagline: 'One higher, one lower. Chain the streak.',
    channel: 6,
    theme: {
      bg: '#ffb27d',
      surface: '#fff4e6',
      ink: '#3a1f3d',
      muted: '#8c5a7a',
      accent: '#f04f72',
      accent2: '#ffd166',
      line: '#f0b48a',
      onAccent: '#ffffff',
      backdrop: 'linear-gradient(180deg, #ffcf8b 0%, #ff9a76 38%, #f0718d 70%, #8d5b9e 100%)',
      font: 'serif',
    },
    howTo: [
      'Tap any uncovered card one rank above or below the pile card.',
      'K and A wrap around. Longer streaks score more.',
      'No play? Tap the stock for a new pile card.',
    ],
    metricOrder: ['best-streak'],
    load: () => import('@/games/tripeaks'),
  },
  'arrow-tap-away': {
    title: 'Arrow Tap-Away',
    shortTitle: 'Arrows',
    tagline: 'Pop the arrows, reveal the secret sketch.',
    channel: 7,
    theme: {
      bg: '#f3eefe',
      surface: '#ffffff',
      ink: '#3d3553',
      muted: '#9a93b3',
      accent: '#ff8fbf',
      accent2: '#7fcfc1',
      line: '#e0d8f2',
      onAccent: '#3d3553',
      backdrop: 'radial-gradient(110% 80% at 50% 0%, #fdf8ff 0%, #efe7fd 60%, #e4dbf8 100%)',
      font: 'sans',
    },
    howTo: [
      'Tap an arrow — if its path is clear it zips off the board.',
      'Blocked arrows just bump. There is no way to lose.',
      'Clear every arrow to reveal the hidden sketch underneath.',
    ],
    metricOrder: ['best-time-large', 'best-time-medium', 'best-time-small'],
    load: () => import('@/games/arrow-tap-away'),
  },
  'symbol-sort': {
    title: 'Symbol Stack Sort',
    shortTitle: 'Stamps',
    tagline: 'Sort the ink stamps, one tap at a time.',
    channel: 8,
    theme: {
      bg: '#dcc9a9',
      surface: '#efe4cf',
      ink: '#2d2a26',
      muted: '#7c6f5c',
      accent: '#c8412f',
      accent2: '#2f5d8a',
      line: '#b9a27f',
      backdrop: 'linear-gradient(180deg, #e2d1b3 0%, #d4bf9c 100%)',
      font: 'mono',
    },
    howTo: [
      'Tap a tube — its top stamp jumps to the smartest matching tube.',
      'Stamps stack only on the same stamp or in an empty tube.',
      'Fill each tube with four identical stamps to finish the print run.',
    ],
    metricOrder: ['fewest-moves-hard', 'fewest-moves-medium', 'fewest-moves-easy'],
    load: () => import('@/games/symbol-sort'),
  },
  'pop-them': {
    title: 'Pop Them!',
    shortTitle: 'Pop Them!',
    tagline: 'Pop big clusters. Watch them cascade.',
    channel: 9,
    theme: {
      bg: '#f1eee5',
      surface: '#ffffff',
      ink: '#111111',
      muted: '#6b6b6b',
      accent: '#111111',
      accent2: '#e7e2d4',
      line: '#d8d3c4',
      backdrop: 'radial-gradient(#00000014 1px, transparent 1.2px) 0 0 / 6px 6px, #f1eee5',
      font: 'display',
    },
    howTo: [
      'Tap any group of 2+ touching matching stamps to pop it.',
      'Bigger groups score way more: (size − 2)².',
      'Clear the whole sheet for a 1,000-point bonus.',
    ],
    metricOrder: ['biggest-pop'],
    load: () => import('@/games/pop-them'),
  },
  'ten-crush': {
    title: 'Ten Crush',
    shortTitle: 'Ten Crush',
    tagline: 'Match pairs or tens. Clear the page.',
    channel: 10,
    theme: {
      bg: '#f2efe6',
      surface: '#fbfaf5',
      ink: '#1a1a1a',
      muted: '#77746b',
      accent: '#1a1a1a',
      accent2: '#b33a3a',
      line: '#d8d3c4',
      font: 'news',
    },
    howTo: [
      'Tap two equal digits, or two that add up to 10.',
      'They must touch in a line, diagonal, or wrap row-to-row with only gaps between.',
      'Stuck? “+ Rows” copies the remaining digits to the bottom.',
    ],
    metricOrder: ['best-time', 'fewest-adds'],
    load: () => import('@/games/ten-crush'),
  },
  sudoku: {
    title: 'Pocket Sudoku',
    shortTitle: 'Sudoku',
    tagline: 'Chill 6×6 tap mode or classic 9×9.',
    channel: 11,
    theme: {
      bg: '#f6f2e8',
      surface: '#fffdf7',
      ink: '#23324a',
      muted: '#8792a6',
      accent: '#3d6bd8',
      accent2: '#e86f51',
      line: '#cfd6e3',
      backdrop: 'linear-gradient(#e9e4d6 1px, transparent 1px) 0 0 / 100% 22px, #f6f2e8',
      font: 'serif',
    },
    howTo: [
      'Chill 6×6: tap a cell to cycle through the numbers that fit.',
      'Classic 9×9: pick a cell, then a number. Notes mode pencils in options.',
      'Every row, column and box gets each number exactly once.',
    ],
    metricOrder: ['best-time-9x9-hard', 'best-time-9x9-medium', 'best-time-9x9-easy', 'best-time-6x6-hard', 'best-time-6x6-medium', 'best-time-6x6-easy'],
    load: () => import('@/games/sudoku'),
  },
};

export const GAMES: GameMeta[] = GAME_IDS.map((id) => ({
  id,
  ...registry[id],
  art: { spine: gameArt[id].spine, tvPreview: gameArt[id].tvPreview },
}));

export const GAMES_BY_ID = Object.fromEntries(GAMES.map((g) => [g.id, g])) as Record<GameId, GameMeta>;

export function getGame(id: GameId): GameMeta {
  return GAMES_BY_ID[id];
}
