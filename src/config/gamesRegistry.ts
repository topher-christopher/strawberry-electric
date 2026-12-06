/**
 * Games Registry — metadata for every tape on the VHS shelf.
 *
 * The hub only ever imports this file (never the game engines), and each game
 * is lazy-loaded through `load()` so the living room boots instantly. To add a
 * game: add its id to `gameIds.ts`, its art to `artManifest.ts`, an entry here,
 * its modes in `gameModes.ts`, its trophies in `milestones.ts`, and a folder
 * under `src/games/<id>/` with a default-exported component.
 */
import type { ComponentType } from 'react';
import { gameArt, type ArtEntry } from './artManifest';
import { GAME_IDS, type GameId } from './gameIds';

export type ThemeFont = 'display' | 'serif' | 'crt' | 'mono' | 'news' | 'sans';

export interface ThemeColors {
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
}

/** Colours for a tape's spine on the shelf (defaults come from the game theme). */
export interface SpineColors {
  label: string;
  ink: string;
  /** The channel-number tab and the text on it. */
  tab: string;
  tabInk: string;
  stripe: string;
}

export interface GameTheme extends ThemeColors {
  font: ThemeFont;
  /**
   * Low-glare palette used when the in-game Dark Mode toggle is on. Anything
   * left out falls back to the shared dark surfaces (#141318 / #1E1D24).
   */
  dark?: Partial<ThemeColors>;
}

/** A Daily Tape mode: the label shown in the Daily hub + the options it deals with. */
export interface DailyMode {
  label: string;
  options: Record<string, string>;
  /** Relative pick weight (default 1). */
  weight?: number;
}

export interface GameMeta {
  id: GameId;
  title: string;
  /** Fits on a VHS spine. */
  shortTitle: string;
  spine?: SpineColors;
  tagline: string;
  /** Channel number shown on the CRT on-screen display and used as the seed-code prefix. */
  channel: number;
  theme: GameTheme;
  art: { spine: ArtEntry; tvPreview: ArtEntry };
  /** Three-step "How to play" card, auto-shown on first launch. */
  howTo: string[];
  /** Preferred best-metric keys for TV/Stats display (first match wins). */
  metricOrder: string[];
  /**
   * Modes the Daily Tape rotates through (one is picked per calendar day). The
   * Triple Feature picks from the same list. Never list an endless mode here.
   */
  dailyModes: DailyMode[];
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
    spine: { label: '#a8c3b3', ink: '#1e3a2d', tab: '#3c6a54', tabInk: '#f1ead2', stripe: '#c9955a' },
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
      dark: {
        bg: '#071d16',
        surface: '#0c2a20',
        muted: '#86b39b',
        line: '#04120d',
        backdrop: 'radial-gradient(120% 80% at 50% 0%, #11503a 0%, #0a3123 55%, #061a13 100%)',
      },
    },
    howTo: [
      'Tap any face-up card — it auto-moves its run to the best column.',
      'Build K → A runs in a column; full runs clear themselves.',
      'Out of moves? Tap the stock to deal a new row. Undo works, but each one trims your score.',
    ],
    metricOrder: ['fewest-moves', 'best-time'],
    dailyModes: [
      { label: '1 Suit · Chill', options: { suits: '1' } },
    ],
    load: () => import('@/games/spider-solitaire'),
  },
  'drink-sort': {
    title: 'Cafe Fizz',
    shortTitle: 'Cafe Fizz',
    spine: { label: '#efc9ab', ink: '#4a2a1c', tab: '#9a5f4c', tabInk: '#fbeade', stripe: '#7f9a6a' },
    tagline: 'Pour every drink into its own tumbler.',
    channel: 4,
    theme: {
      bg: '#19181e',
      surface: '#23222b',
      ink: '#f4f1f8',
      muted: '#9a95aa',
      accent: '#ff2a5f',
      accent2: '#5ce62e',
      line: '#33313d',
      onAccent: '#ffffff',
      backdrop: 'repeating-linear-gradient(45deg, #19181e 0 18px, #201f27 18px 36px)',
      font: 'display',
      dark: {
        bg: '#111015',
        surface: '#19181f',
        line: '#2a2833',
        backdrop: 'repeating-linear-gradient(45deg, #111015 0 18px, #16151c 18px 36px)',
      },
    },
    howTo: [
      'Tap a tumbler — Smart Pour sends its top drink to the best match.',
      'Drinks only pour onto the same drink or into an empty glass.',
      'Fill every tumbler with a single drink to clear the order.',
    ],
    metricOrder: ['fewest-moves-hard', 'fewest-moves-medium', 'fewest-moves-easy'],
    dailyModes: [
      { label: '5-Drink Order', options: { difficulty: 'medium' } },
      { label: 'Full 6-Drink Menu', options: { difficulty: 'hard' } },
    ],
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
      dark: {
        surface: '#2a2119',
        ink: '#efe4d2',
        muted: '#a8957f',
        line: '#3a3027',
        accent: '#86a873',
        accent2: '#e08a66',
        backdrop: 'radial-gradient(120% 90% at 50% 10%, #2b241d 0%, #1d1915 60%, #141210 100%)',
      },
    },
    howTo: [
      'Tap any uncovered tile to slide it onto the tray.',
      'Three matching tiles on the tray pop away.',
      "Don't fill all 7 tray slots — but Undo is there if you do (it trims your score).",
    ],
    metricOrder: ['best-time-hard', 'best-time-medium', 'best-time-easy'],
    dailyModes: [
      { label: '60 Tiles · Calm', options: { difficulty: 'easy' } },
      { label: '90 Tiles · Classic', options: { difficulty: 'medium' }, weight: 2 },
      { label: '120 Tiles · Tall Stack', options: { difficulty: 'hard' } },
    ],
    load: () => import('@/games/zen-tile-match'),
  },
  tripeaks: {
    title: 'TriPeaks Solitaire',
    shortTitle: 'TriPeaks',
    spine: { label: '#d99c83', ink: '#46190f', tab: '#8f4634', tabInk: '#fbe6da', stripe: '#e3bd72' },
    tagline: 'One higher, one lower. Chain the streak.',
    channel: 6,
    theme: {
      bg: '#eae4d7',
      surface: '#f6f2e9',
      ink: '#3a2f2a',
      muted: '#8c7f72',
      accent: '#c2563f',
      accent2: '#d9a441',
      line: '#d6ccba',
      onAccent: '#ffffff',
      backdrop: '#eae4d7',
      font: 'serif',
      dark: {
        bg: '#191816',
        surface: '#23211e',
        ink: '#ede6da',
        muted: '#9a9083',
        line: '#33302b',
        accent: '#e07a5f',
        accent2: '#e2b65a',
        backdrop: '#191816',
      },
    },
    howTo: [
      'Tap any uncovered card one rank above or below the pile card.',
      'K and A wrap around. Longer streaks score more.',
      'No play? Tap the face-down deck for a new pile card.',
    ],
    metricOrder: ['best-streak'],
    dailyModes: [{ label: 'Classic Peaks', options: {} }],
    load: () => import('@/games/tripeaks'),
  },
  'arrow-tap-away': {
    title: 'Arrow Tap-Away',
    shortTitle: 'Arrows',
    spine: { label: '#c8bfe4', ink: '#33295a', tab: '#675a9c', tabInk: '#efeafd', stripe: '#d996b0' },
    tagline: 'Slide the arrow blocks off, reveal the secret sketch.',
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
      dark: {
        ink: '#ece8f6',
        muted: '#8f89a6',
        line: '#2e2b3a',
        backdrop: 'radial-gradient(110% 80% at 50% 0%, #221f2e 0%, #18161f 60%, #141318 100%)',
      },
    },
    howTo: [
      'Tap an arrow block — if its path is clear the whole piece slides off.',
      'Blocked pieces just bump. There is no way to lose.',
      'Clear every block to reveal the hidden sketch underneath.',
    ],
    metricOrder: ['best-time-large', 'best-time-medium', 'best-time-small'],
    dailyModes: [
      { label: 'Easy Bars · 6×6', options: { size: 'small', difficulty: 'easy' } },
      { label: 'Standard · 8×8', options: { size: 'medium', difficulty: 'standard' }, weight: 2 },
      { label: 'Hard Polyomino · 8×8', options: { size: 'medium', difficulty: 'hard' }, weight: 2 },
      { label: 'Hard Polyomino · 10×10', options: { size: 'large', difficulty: 'hard' } },
    ],
    load: () => import('@/games/arrow-tap-away'),
  },
  'bento-blocks': {
    title: 'Bento Blocks',
    shortTitle: 'Bento',
    spine: { label: '#c4d09c', ink: '#2f3a16', tab: '#5d7038', tabInk: '#f3f6df', stripe: '#cf8a6c' },
    tagline: 'Pack the bento. Clear rows, columns and compartments.',
    channel: 8,
    theme: {
      bg: '#efe3cf',
      surface: '#fbf5ea',
      ink: '#3b2a1e',
      muted: '#8f7a64',
      accent: '#d9493a',
      accent2: '#5c8a4a',
      line: '#d8c3a3',
      onAccent: '#ffffff',
      backdrop: 'radial-gradient(120% 80% at 50% 0%, #f7eedf 0%, #ebdcc4 70%, #e2cfb2 100%)',
      font: 'serif',
      dark: {
        ink: '#f2e9dc',
        muted: '#a3927f',
        line: '#33292a',
        accent: '#e2574a',
        accent2: '#7fae6b',
        backdrop: 'radial-gradient(120% 80% at 50% 0%, #261d1e 0%, #18141a 70%, #141318 100%)',
      },
    },
    howTo: [
      'Endless: tap a piece, then tap the board — it snaps into the smartest spot (or drag it).',
      'Fill a row, column or bento compartment to clear it. Chain clears for combos.',
      'Puzzle mode: pack every piece so the bento box is 100% full. Tap a placed piece to lift it.',
    ],
    metricOrder: ['most-clears', 'best-combo', 'best-time-puzzle-hard', 'best-time-puzzle-medium', 'best-time-puzzle-easy'],
    // Endless never goes on a Daily Tape or a Triple Feature: those always have an ending.
    dailyModes: [
      { label: 'Bento Puzzle · Easy', options: { mode: 'puzzle', difficulty: 'easy' } },
      { label: 'Bento Puzzle · Medium', options: { mode: 'puzzle', difficulty: 'medium' }, weight: 2 },
      { label: 'Bento Puzzle · Hard', options: { mode: 'puzzle', difficulty: 'hard' } },
    ],
    load: () => import('@/games/bento-blocks'),
  },
  'pop-them': {
    title: 'Pop Them!',
    shortTitle: 'Pop Them!',
    spine: { label: '#d7a7b8', ink: '#4a1d31', tab: '#8c546a', tabInk: '#fbeaf0', stripe: '#8fbcb8' },
    tagline: 'Pop big clusters. Stamps keep dropping in.',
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
      dark: {
        ink: '#f1eee5',
        muted: '#8c8a86',
        accent: '#f1eee5',
        accent2: '#2a2930',
        line: '#2e2c35',
        onAccent: '#141318',
        backdrop: 'radial-gradient(#ffffff10 1px, transparent 1.2px) 0 0 / 6px 6px, #141318',
      },
    },
    howTo: [
      'Tap any group of 2+ touching matching stamps to pop it.',
      'Bigger groups score way more: (size − 1)² × 5.',
      'Classic is one quick sheet. Refill, Zen and Hard keep dropping new stamps in from the top — clear the sheet and everything still waiting to finish. Zen has only 3 stamps (huge pops); Hard has a giant reserve for a very long game.',
      'Options → Background hides a secret sketch under the stamps.',
    ],
    metricOrder: ['biggest-pop'],
    dailyModes: [
      { label: 'Classic', options: { mode: 'classic' }, weight: 2 },
      { label: 'Refill', options: { mode: 'refill' } },
      { label: 'Zen', options: { mode: 'zen' } },
    ],
    load: () => import('@/games/pop-them'),
  },
  'ten-crush': {
    title: 'Ten Crush',
    shortTitle: 'Ten Crush',
    spine: { label: '#a9c0d4', ink: '#1c3248', tab: '#486883', tabInk: '#eaf3fb', stripe: '#d9b27c' },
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
      dark: {
        ink: '#ece8dc',
        muted: '#8e8a80',
        accent: '#ece8dc',
        accent2: '#e06c6c',
        line: '#2f2d36',
        onAccent: '#141318',
      },
    },
    howTo: [
      'Tap two equal digits, or two that add up to 10.',
      'They must touch in a line, diagonal, or wrap row-to-row with only gaps between.',
      'Stuck? “+ Rows” copies the remaining digits to the bottom.',
    ],
    metricOrder: ['best-time', 'fewest-adds'],
    dailyModes: [{ label: 'Classic Page', options: {} }],
    load: () => import('@/games/ten-crush'),
  },
  sudoku: {
    title: 'Pocket Sudoku',
    shortTitle: 'Sudoku',
    spine: { label: '#e5d194', ink: '#3a2c07', tab: '#4d5c82', tabInk: '#f4f0dc', stripe: '#c98466' },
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
      dark: {
        ink: '#e3e9f4',
        muted: '#7f8aa0',
        accent: '#7ea6ff',
        accent2: '#ff8e70',
        line: '#2e3240',
        backdrop: 'linear-gradient(#1c1b22 1px, transparent 1px) 0 0 / 100% 22px, #141318',
      },
    },
    howTo: [
      'Chill 6×6: tap a cell to cycle 1–6 (best fits first), then blank. It stays put until you tap again.',
      'Classic 9×9: pick a cell, then a number. Notes mode pencils in options.',
      'Every row, column and box gets each number exactly once.',
    ],
    metricOrder: ['best-time-9x9-hard', 'best-time-9x9-medium', 'best-time-9x9-easy', 'best-time-6x6-hard', 'best-time-6x6-medium', 'best-time-6x6-easy'],
    dailyModes: [
      { label: '6×6 Chill · Easy', options: { mode: '6x6', difficulty: 'easy' } },
      { label: '6×6 Chill · Medium', options: { mode: '6x6', difficulty: 'medium' } },
      { label: '9×9 Classic', options: { mode: '9x9', difficulty: 'easy' } },
      { label: '9×9 Classic · Medium', options: { mode: '9x9', difficulty: 'medium' } },
    ],
    load: () => import('@/games/sudoku'),
  },
  'tape-jam': {
    title: 'Tape Jam',
    shortTitle: 'Tape Jam',
    spine: { label: '#f6c1cf', ink: '#4a0e22', tab: '#c2185b', tabInk: '#fff0f5', stripe: '#ffd23f' },
    tagline: 'Slide the rentals aside. Get the Strawberry Electric tape out.',
    channel: 12,
    theme: {
      bg: '#1d2145',
      surface: '#272c57',
      ink: '#f5f1e8',
      muted: '#a3a6c9',
      accent: '#ff3d6e',
      accent2: '#ffd23f',
      line: '#363c70',
      onAccent: '#ffffff',
      backdrop: 'radial-gradient(#ffffff0d 1.2px, transparent 1.4px) 0 0 / 14px 14px, radial-gradient(120% 90% at 50% 0%, #2c3270 0%, #1d2145 60%, #151834 100%)',
      font: 'display',
      dark: {
        bg: '#101226',
        surface: '#171a33',
        muted: '#8d90b3',
        line: '#252a4d',
        backdrop: 'radial-gradient(#ffffff09 1.2px, transparent 1.4px) 0 0 / 14px 14px, radial-gradient(120% 90% at 50% 0%, #1a1e45 0%, #101226 60%, #0b0c1b 100%)',
      },
    },
    howTo: [
      'Drag a tape along its track, or tap one end of it to slide it all the way that way.',
      'Clear a path so the glowing Strawberry Electric tape can slide out of the return slot on the right.',
      'Fewer moves score more: matching the par (the fewest possible) earns a big bonus.',
    ],
    metricOrder: ['fewest-moves-hard', 'fewest-moves-medium', 'fewest-moves-easy'],
    dailyModes: [
      { label: 'Easy Rewind', options: { difficulty: 'easy' } },
      { label: 'Late Fee', options: { difficulty: 'medium' }, weight: 2 },
      { label: 'Overnight Return', options: { difficulty: 'hard' } },
    ],
    load: () => import('@/games/tape-jam'),
  },
  'next-train': {
    title: 'Next Train',
    shortTitle: 'Next Train',
    spine: { label: '#dcd6c8', ink: '#2b2622', tab: '#5a4632', tabInk: '#fff8ee', stripe: '#bf0d3e' },
    tagline: 'Dispatch trains to the platform. Riders board their own line.',
    channel: 13,
    theme: {
      bg: '#e7e3da',
      surface: '#f8f6f1',
      ink: '#2a2826',
      muted: '#8a857c',
      accent: '#009cde',
      accent2: '#bf0d3e',
      line: '#d3cdc1',
      onAccent: '#ffffff',
      // The waffle-vault station ceiling.
      backdrop:
        'radial-gradient(closest-side, #00000010, transparent) 0 0 / 46px 46px, linear-gradient(90deg, #00000012 2px, transparent 2px) 0 0 / 46px 46px, linear-gradient(#00000012 2px, transparent 2px) 0 0 / 46px 46px, linear-gradient(180deg, #ece8df 0%, #ddd7cb 100%)',
      font: 'sans',
      dark: {
        bg: '#16171a',
        surface: '#202226',
        ink: '#ecebe7',
        muted: '#8e8b85',
        line: '#2e3035',
        accent: '#33b4ec',
        accent2: '#e0315f',
        backdrop:
          'radial-gradient(closest-side, #00000040, transparent) 0 0 / 46px 46px, linear-gradient(90deg, #ffffff08 2px, transparent 2px) 0 0 / 46px 46px, linear-gradient(#ffffff08 2px, transparent 2px) 0 0 / 46px 46px, linear-gradient(180deg, #1c1d21 0%, #121316 100%)',
      },
    },
    howTo: [
      'Rush Hour: tap a train whose way out of the yard is clear (nothing in front of its nose) and it pulls into a free platform berth.',
      'Riders board from the front of the line, only onto a train of their own color. A full train departs. Four berths full with nobody able to board? Undo.',
      'Flow: an endless shift at a busy interlocking. Tap switches to send each train to its own platform. Off-peak, trains wait on their own. At PEAK they don\'t: tap a signal red to hold one while another crosses, or they collide.',
    ],
    metricOrder: ['best-time-rush-hard', 'best-time-rush-medium', 'best-time-rush-easy', 'most-trains', 'best-streak'],
    // Flow is endless, so it never goes on a Daily Tape or a Triple Feature.
    dailyModes: [
      { label: 'Rush Hour · Easy', options: { mode: 'rush', difficulty: 'easy' } },
      { label: 'Rush Hour · Medium', options: { mode: 'rush', difficulty: 'medium' }, weight: 2 },
      { label: 'Rush Hour · Hard', options: { mode: 'rush', difficulty: 'hard' } },
    ],
    load: () => import('@/games/next-train'),
  },
  'butter-melt': {
    title: 'Butter Melt',
    shortTitle: 'Butter Melt',
    spine: { label: '#ffe7a3', ink: '#5a3a12', tab: '#b5651d', tabInk: '#fff7e0', stripe: '#3a3a3a' },
    tagline: 'Roll the butter stick across the board. Stand it up to drop it in the skillet.',
    channel: 14,
    theme: {
      bg: '#f3e7cf',
      surface: '#fffaf0',
      ink: '#4a3420',
      muted: '#9a7f62',
      accent: '#d9902a',
      accent2: '#c44b2b',
      line: '#e2cfae',
      onAccent: '#ffffff',
      backdrop: 'repeating-conic-gradient(#efe0c3 0% 25%, #f7eedb 0% 50%) 0 0 / 48px 48px',
      font: 'serif',
      dark: {
        bg: '#1b1612',
        surface: '#251e18',
        ink: '#f3e6d0',
        muted: '#a8927a',
        line: '#3a3027',
        accent: '#f0b04a',
        accent2: '#e0613c',
        backdrop: 'repeating-conic-gradient(#211b16 0% 25%, #1a1511 0% 50%) 0 0 / 48px 48px',
      },
    },
    howTo: [
      'Swipe (or use the pad) to roll the stick of butter one way. It tips over, rolls along, or stands back up.',
      'Stand it upright on the round hole and it slides down into the hot skillet.',
      "The board edge stops the stick (it just wobbles), and so do moves onto a cracker while standing: saltines crack under an upright stick. Pats of butter press soft buttons; the heavy scale needs the whole stick standing on it. The knife slices the stick in two: tap Switch to move the other pat, and push the pats together to make a stick again.",
    ],
    metricOrder: ['fewest-moves-hard', 'fewest-moves-medium', 'fewest-moves-easy'],
    dailyModes: [
      { label: 'Soft Butter', options: { difficulty: 'easy' } },
      { label: 'Room Temp', options: { difficulty: 'medium' }, weight: 2 },
      { label: 'Straight From the Fridge', options: { difficulty: 'hard' } },
    ],
    load: () => import('@/games/butter-melt'),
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

/** The game on a given VHS channel (03–14), if any. */
export function gameForChannel(channel: number): GameMeta | undefined {
  return GAMES.find((g) => g.channel === channel);
}

/** Two-digit channel label, e.g. `03`. */
export function channelLabel(channel: number): string {
  return String(channel).padStart(2, '0');
}

/** `03–14`: the channels there are tapes on (for error messages). */
export function channelRange(): string {
  const chans = GAMES.map((g) => g.channel);
  return `${channelLabel(Math.min(...chans))}–${channelLabel(Math.max(...chans))}`;
}

const DARK_BASE: Required<Omit<ThemeColors, 'onAccent' | 'backdrop'>> = {
  bg: '#141318',
  surface: '#1e1d24',
  ink: '#f1eef6',
  muted: '#9a95a8',
  accent: '#ff8fbf',
  accent2: '#7fcfc1',
  line: '#2f2d38',
};

/** The colors a game should render with, honoring the in-game Dark Mode toggle. */
export function resolveTheme(theme: GameTheme, dark: boolean): GameTheme {
  if (!dark) return theme;
  const d = theme.dark ?? {};
  return {
    ...theme,
    bg: d.bg ?? DARK_BASE.bg,
    surface: d.surface ?? DARK_BASE.surface,
    ink: d.ink ?? DARK_BASE.ink,
    muted: d.muted ?? DARK_BASE.muted,
    accent: d.accent ?? theme.accent,
    accent2: d.accent2 ?? theme.accent2,
    line: d.line ?? DARK_BASE.line,
    onAccent: d.onAccent ?? theme.onAccent,
    backdrop: d.backdrop ?? d.bg ?? DARK_BASE.bg,
  };
}
