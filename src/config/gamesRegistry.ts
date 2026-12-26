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
import { GAME_IDS, isShelved, type GameId } from './gameIds';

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
    tagline: 'Sort the drinks, or build a Tall Order.',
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
      'Classic Sort: tap a tumbler and Smart Pour sends its top drink to the best match. Fill every tumbler with a single drink.',
      'Drinks only pour onto the same drink or into an empty glass.',
      'Tall Order: fill the tall glass to the top with one drink. Tap a cup to pick it up, then tap where it goes: another cup (same drink on top, or empty) to dig your drink out, or the tall glass when your drink is on top.',
    ],
    metricOrder: ['fewest-moves-hard', 'fewest-moves-medium', 'fewest-moves-easy', 'fewest-moves-tall-hard', 'fewest-moves-tall-medium', 'fewest-moves-tall-easy'],
    dailyModes: [
      { label: '5-Drink Order', options: { difficulty: 'medium' } },
      { label: 'Full 6-Drink Menu', options: { difficulty: 'hard' } },
      { label: 'Tall Order · 5 drinks', options: { mode: 'tall', difficulty: 'medium' } },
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
      'Pick two numbers that are the same, or that add up to 10 (like 3 and 7). You choose both: the page never pairs for you.',
      'They connect in a straight line: sideways, up and down, or diagonally. Dots are gaps, and a line can reach right across them. Any number in between blocks it.',
      'A line can also run off the end of a row and carry on at the start of the next one. A red line shows how every pair joined.',
      'The top of the page counts the pairs still out there. At zero, “+ Rows” copies the remaining numbers to the bottom. Reaching across gaps and a clean streak score extra.',
    ],
    metricOrder: ['best-time', 'fewest-adds'],
    dailyModes: [{ label: 'Classic Page', options: {} }],
    load: () => import('@/games/ten-crush'),
  },
  sudoku: {
    title: 'Pocket Sudoku',
    shortTitle: 'Sudoku',
    spine: { label: '#e5d194', ink: '#3a2c07', tab: '#4d5c82', tabInk: '#f4f0dc', stripe: '#c98466' },
    tagline: 'Quick 6×6 or classic 9×9 sudoku.',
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
      'Pick a square, then a number from the pad. Tap the same number again to clear it.',
      'Chill 6×6 uses 1–6 in boxes of 2×3; Classic 9×9 uses 1–9 in boxes of 3×3. Both play the same way.',
      'Every row, column and box gets each number exactly once. Notes pencils in options; Check marks clashes.',
      'Hint fills (or fixes) one square and rings it so you can see exactly what changed.',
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
  'tape-return': {
    title: 'Tape Return',
    shortTitle: 'Tape Return',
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
    load: () => import('@/games/tape-return'),
  },
  'next-train': {
    title: 'Next Train',
    shortTitle: 'Next Train',
    spine: { label: '#dcd6c8', ink: '#2b2622', tab: '#5a4632', tabInk: '#fff8ee', stripe: '#bf0d3e' },
    tagline: 'Untangle the rail yard jam. Riders board their own line.',
    channel: 13,
    theme: {
      bg: '#e7e3da',
      surface: '#f8f6f1',
      ink: '#2a2826',
      muted: '#69645b',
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
        muted: '#a9a6a0',
        line: '#2e3035',
        accent: '#33b4ec',
        accent2: '#e0315f',
        backdrop:
          'radial-gradient(closest-side, #00000040, transparent) 0 0 / 46px 46px, linear-gradient(90deg, #ffffff08 2px, transparent 2px) 0 0 / 46px 46px, linear-gradient(#ffffff08 2px, transparent 2px) 0 0 / 46px 46px, linear-gradient(180deg, #1c1d21 0%, #121316 100%)',
      },
    },
    howTo: [
      'Tap a train to drive it straight out the way its arrow points. If something is in front of it, it bumps and stays, so free that one first.',
      'It pulls into one of five berths. Riders board from the front of the line, only onto their own color. A full train leaves and frees the berth.',
      'Look down the line before you tap: every train you move to reach another one takes a berth. Five berths full with nobody able to board means a jam, so step back with Undo.',
    ],
    metricOrder: ['best-time-rush-hard', 'best-time-rush-medium', 'best-time-rush-easy'],
    dailyModes: [
      { label: 'Rail yard · Easy', options: { difficulty: 'easy' } },
      { label: 'Rail yard · Medium', options: { difficulty: 'medium' }, weight: 2 },
      { label: 'Rail yard · Hard', options: { difficulty: 'hard' } },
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
      'Careful near the edge: rolling off the board drops the butter, and so does standing it up on a saltine (it cracks). It pops back where it was, but every fall costs 75 points. Pats of butter press soft buttons; the heavy scale needs the whole stick standing on it. The knife slices the stick in two: tap Switch to move the other pat, and push the pats together to make a stick again.',
    ],
    metricOrder: ['fewest-moves-hard', 'fewest-moves-medium', 'fewest-moves-easy'],
    dailyModes: [
      { label: 'Soft Butter', options: { difficulty: 'easy' } },
      { label: 'Room Temp', options: { difficulty: 'medium' }, weight: 2 },
      { label: 'Straight From the Fridge', options: { difficulty: 'hard' } },
    ],
    load: () => import('@/games/butter-melt'),
  },
  'pop-them-2': {
    title: 'Pop Them! 2',
    shortTitle: 'Pop Them! 2',
    spine: { label: 'linear-gradient(100deg, #ffd6ec 0%, #d9ceff 38%, #c4f5ee 68%, #ffe9b8 100%)', ink: '#2a2238', tab: '#2a2238', tabInk: '#ffd1ec', stripe: '#ff4fa3' },
    tagline: 'Swap stickers to fill the order. Plan ahead, build power-ups, mix them for a bang.',
    channel: 15,
    theme: {
      bg: '#ece7f2',
      surface: '#f8f5fb',
      ink: '#2a2238',
      muted: '#655b78',
      accent: '#ff4fa3',
      accent2: '#22b8a6',
      line: '#d9d0e6',
      onAccent: '#ffffff',
      backdrop: 'radial-gradient(120% 80% at 50% 0%, #f7f3fb 0%, #ece7f2 55%, #e1d9ec 100%)',
      font: 'display',
      dark: {
        bg: '#161320',
        surface: '#1f1b2c',
        ink: '#f1ecfa',
        muted: '#a89fbd',
        line: '#2e2840',
        accent: '#ff6fb5',
        accent2: '#4fe3d1',
        onAccent: '#161320',
        backdrop: 'radial-gradient(120% 80% at 50% 0%, #251f36 0%, #161320 60%, #100d18 100%)',
      },
    },
    howTo: [
      'Swipe a sticker (or tap it, then a neighbor) to swap the two. Line up 3 or more of a pattern to pop them. A swap that lines nothing up slides back for free.',
      'Fill the order at the top before your swaps run out: collect the patterns it asks for, and peel the gold foil by popping stickers on top of it. There is always a way to finish.',
      'Power-ups: 4 in a row leaves a Zapper (clears a row or column), an L or T shape a Sticker Bomb (3×3), 5 in a row an Electric Bolt (a whole pattern). Tap one twice to set it off, or swap two together for a much bigger blast.',
      'Shimmery white stickers are wild and match anything. In a 3-Sheet Run, unused swaps and power-ups carry over to the next sheet.',
    ],
    metricOrder: ['swaps-left', 'biggest-pop', 'longest-cascade'],
    dailyModes: [
      { label: 'One Sheet', options: { mode: 'classic', features: 'both' }, weight: 2 },
      { label: '3-Sheet Run', options: { mode: 'waves', features: 'both' }, weight: 2 },
      { label: 'One Sheet · Power-ups only', options: { mode: 'classic', features: 'boosters' } },
      { label: '3-Sheet Run · Wilds only', options: { mode: 'waves', features: 'chameleon' } },
    ],
    load: () => import('@/games/pop-them-2'),
  },
  'track-operator': {
    title: 'Track Operator',
    shortTitle: 'Track Op',
    spine: { label: '#2f3b2c', ink: '#f3efe1', tab: '#ffd23f', tabInk: '#2a2826', stripe: '#bf0d3e' },
    tagline: 'Throw the switches. Every train to its own platform.',
    channel: 16,
    theme: {
      bg: '#1f2a2e',
      surface: '#2a373b',
      ink: '#eef2ee',
      muted: '#9fb0aa',
      accent: '#3ee07a',
      accent2: '#ff5a4f',
      line: '#3a4a4f',
      onAccent: '#10201a',
      backdrop: 'radial-gradient(#ffffff08 1px, transparent 1.3px) 0 0 / 12px 12px, linear-gradient(180deg, #24313a 0%, #1a2327 100%)',
      font: 'sans',
      dark: {
        bg: '#111719',
        surface: '#182024',
        muted: '#8a9a95',
        line: '#28343a',
        backdrop: 'radial-gradient(#ffffff06 1px, transparent 1.3px) 0 0 / 12px 12px, linear-gradient(180deg, #151c20 0%, #0e1315 100%)',
      },
    },
    howTo: [
      'Trains roll out of the two tunnels. Tap a switch to flip it and send each train to its own line’s platform (the platform’s color and shape match the train’s stripe).',
      'Missed the first switch? The yellow recovery switches lower down can still cross it over: it crawls across the SLOW crossover and arrives late for half points, but it gets home.',
      'Off-peak trains wait for each other. At PEAK they don’t: tap a signal red to hold one while another crosses. Short (20 trains) and Full (40) shifts end after 5 wrong platforms or a crash; Endless runs until you clock out.',
    ],
    metricOrder: ['fewest-wrong-full', 'fewest-wrong-short', 'most-trains', 'best-streak'],
    // Endless never goes on a Daily Tape or a Triple Feature.
    dailyModes: [
      { label: 'Short Shift · Metro Center', options: { shift: 'short', station: 'metro-center' }, weight: 2 },
      { label: 'Short Shift · Rosslyn', options: { shift: 'short', station: 'rosslyn' } },
      { label: 'Full Shift · Metro Center', options: { shift: 'full', station: 'metro-center' } },
    ],
    load: () => import('@/games/track-operator'),
  },
  mahjong: {
    title: 'Pocket Mahjong',
    shortTitle: 'Mahjong',
    spine: { label: '#f6efd9', ink: '#1f4a3a', tab: '#2e7d5b', tabInk: '#f6efd9', stripe: '#c4302b' },
    tagline: 'A cozy four-player table. Draw, discard, learn the hands.',
    channel: 18,
    theme: {
      bg: '#e6d6ab',
      surface: '#f6efd9',
      ink: '#2d2a1f',
      muted: '#6a6047',
      accent: '#2e7d5b',
      accent2: '#c4302b',
      line: '#d6c393',
      onAccent: '#ffffff',
      // A woven bamboo mat.
      backdrop:
        'repeating-linear-gradient(0deg, #00000010 0 1px, transparent 1px 22px), repeating-linear-gradient(90deg, #d9c48e 0 7px, #e6d5a6 7px 9px, #dcc895 9px 16px, #e9dab0 16px 18px)',
      font: 'serif',
      dark: {
        // Deep velvet, midnight teal.
        bg: '#0c2629',
        surface: '#113236',
        ink: '#eef4ee',
        muted: '#8fb3ad',
        line: '#1d474b',
        accent: '#5fd0a0',
        accent2: '#ff6a5c',
        backdrop: 'radial-gradient(120% 90% at 50% 20%, #17484d 0%, #0e2f33 55%, #08191b 100%)',
      },
    },
    howTo: [
      'Your draw is automatic: each turn is just one tap on the tile you want to throw away. Your rack sorts itself by suit.',
      'When someone throws a tile you can use, play pauses: Chow (a run like 2-3-4, only from the player on your left), Pong (three alike), Kong (four alike), Mahjong! or Pass. No timers.',
      'Any 4 sets + 1 pair wins. All Chows, All Pongs, a Full Straight, Half / Full Flush, Dragon Pongs and Flowers multiply the score.',
      'With the Coach you pick a suggested hand, and every tip helps you get there. The plan bar shows how far off you are, and how far the other hands are, so you can switch.',
      'Menu switches between the Coach, Drills, Hand Quest (land one special hand), Free Play and East Round (four hands for points). Free Play and East Round let you choose how sharp the others are.',
    ],
    metricOrder: ['best-hand', 'fewest-turns', 'best-round', 'quest-turns', 'best-drills'],
    dailyModes: [
      // Still learning: Daily Tapes (and Triple Features) deal the Guided Table or the Drills, never the Open Table.
      { label: 'Guided Table', options: { mode: 'coach' }, weight: 2 },
      { label: 'Strategy Drills', options: { mode: 'drills' } },
    ],
    load: () => import('@/games/mahjong'),
  },
  'tape-jam': {
    title: 'Tape Jam',
    shortTitle: 'Tape Jam',
    spine: { label: '#1d1830', ink: '#ffd23f', tab: '#ff3d6e', tabInk: '#ffffff', stripe: '#38d6c4' },
    tagline: 'After hours at the video store: slide every tape into its own return slot.',
    channel: 17,
    theme: {
      bg: '#14101f',
      surface: '#1d1830',
      ink: '#f6f0ff',
      muted: '#a399c2',
      accent: '#ffd23f',
      accent2: '#ff3d6e',
      line: '#2d2645',
      onAccent: '#1d1830',
      // 90s multiplex carpet.
      backdrop:
        'radial-gradient(circle at 25% 25%, #2c2350 0 3px, transparent 3.5px) 0 0 / 28px 28px, radial-gradient(circle at 75% 70%, #3a1f3f 0 2.5px, transparent 3px) 0 0 / 28px 28px, radial-gradient(circle at 70% 20%, #1f3a44 0 1.5px, transparent 2px) 0 0 / 28px 28px, linear-gradient(160deg, #1b1530 0%, #120e1f 100%)',
      font: 'display',
      dark: {
        bg: '#0d0a15',
        surface: '#15111f',
        muted: '#8e86ab',
        line: '#241e36',
        backdrop:
          'radial-gradient(circle at 25% 25%, #211a3d 0 3px, transparent 3.5px) 0 0 / 28px 28px, radial-gradient(circle at 75% 70%, #2a1730 0 2.5px, transparent 3px) 0 0 / 28px 28px, linear-gradient(160deg, #130f22 0%, #0b0913 100%)',
      },
    },
    howTo: [
      'Every tape has to go back through the return slot of its own color. Drag a tape any direction (it can turn corners); it can’t pass through other tapes.',
      'A tape only fits a slot as wide as its side: a long tape goes in end first, a box set needs a double slot. Tap a tape and it drives itself to its slot if the way is clear.',
      'Stuck? Move a tape out of the way first. Fewer moves score more, and matching par (the fewest possible) earns a big bonus.',
    ],
    metricOrder: ['fewest-moves-hard', 'fewest-moves-medium', 'fewest-moves-easy'],
    dailyModes: [
      { label: 'Easy Returns', options: { difficulty: 'easy' } },
      { label: 'Late Fees', options: { difficulty: 'medium' }, weight: 2 },
      { label: 'Overnight Crunch', options: { difficulty: 'hard' } },
    ],
    load: () => import('@/games/tape-jam'),
  },
  wordberry: {
    title: 'Wordberry',
    shortTitle: 'Wordberry',
    spine: { label: '#ffe3ea', ink: '#7a0f33', tab: '#ff2d55', tabInk: '#ffffff', stripe: '#3fbf6a' },
    tagline: 'Find the five-letter word in six tries. Some of them are ours.',
    channel: 19,
    theme: {
      bg: '#fdeef1',
      surface: '#fffafb',
      ink: '#3b0d1e',
      muted: '#86525f',
      accent: '#e11d48',
      accent2: '#1f8a4c',
      line: '#f0cdd5',
      onAccent: '#ffffff',
      backdrop: 'radial-gradient(#e11d4814 1.6px, transparent 2px) 0 0 / 22px 22px, linear-gradient(180deg, #fff5f7 0%, #fde6eb 100%)',
      font: 'sans',
      dark: {
        bg: '#1d0f15',
        surface: '#2a161e',
        ink: '#ffeef2',
        muted: '#c597a4',
        line: '#46262f',
        accent: '#ff5c7f',
        accent2: '#5fd08d',
        onAccent: '#2a0812',
        backdrop: 'radial-gradient(#ff5c7f12 1.6px, transparent 2px) 0 0 / 22px 22px, linear-gradient(180deg, #25131b 0%, #170b10 100%)',
      },
    },
    howTo: [
      'Find the five-letter word in six tries. Type a word and tap Enter.',
      'Green: right letter, right place. Gold: in the word, but somewhere else. Gray: not in the word.',
      'With one guess left, a clue turns up by itself. Hint gives away a letter sooner (two at most).',
      'Solve it in 3 tries or fewer and you unlock the Strawberry Electric Lightning Round: one bonus word, 60 seconds, as many guesses as you can fit in.',
      'The first game each day is the Word of the Day, the same word for all of us. After that, play as many as you like.',
    ],
    metricOrder: ['fewest-tries', 'best-time'],
    dailyModes: [{ label: 'Five Letters', options: {} }],
    load: () => import('@/games/wordberry'),
  },
  dots: {
    title: 'Berry Chords',
    shortTitle: 'Berry Chords',
    spine: { label: '#fffaf2', ink: '#3a3340', tab: '#ef3e5b', tabInk: '#ffffff', stripe: '#2fa8e6' },
    tagline: 'Connect the dots. Every line is a melody, every good one a chord.',
    channel: 20,
    theme: {
      bg: '#fbf7f0',
      surface: '#fffdf9',
      ink: '#3a3340',
      muted: '#857c8b',
      accent: '#e23656',
      accent2: '#1f8fcc',
      line: '#e9e1d6',
      onAccent: '#ffffff',
      backdrop: 'radial-gradient(120% 80% at 50% 0%, #fffdf9 0%, #fbf7f0 60%, #f4eee4 100%)',
      font: 'sans',
      dark: {
        bg: '#16141b',
        surface: '#1f1c26',
        ink: '#f3eef6',
        muted: '#a197ab',
        line: '#302b39',
        accent: '#ff6a83',
        accent2: '#58bdf0',
        onAccent: '#1c0a10',
        backdrop: 'radial-gradient(120% 80% at 50% 0%, #211d29 0%, #16141b 60%, #100e14 100%)',
      },
    },
    howTo: [
      'Drag through two or more touching dots of the same kind: up, down or sideways, never diagonally. Slide back a step to undo part of a line.',
      'Let go and they clear, and new ones drop in. Fill all four goals at the top before your 30 moves run out.',
      'Draw a closed loop to clear every dot of that kind on the board. Dots fenced in by a loop burst and take their neighbors along.',
      'Each dot plays the next piano note, and three or more dots land with a chord. Two dots stay quiet. The Piano button turns the notes on or off (on iPhone, the silent switch mutes them too).',
    ],
    metricOrder: ['moves-left-35', 'moves-left-25', 'moves-left-15', 'biggest-connection'],
    dailyModes: [
      { label: '15 of each', options: { goal: '15' }, weight: 2 },
      { label: '25 of each', options: { goal: '25' }, weight: 2 },
      { label: '35 of each', options: { goal: '35' } },
    ],
    load: () => import('@/games/dots'),
  },
  'paper-moon': {
    title: 'Paper Moon',
    shortTitle: 'Paper Moon',
    spine: { label: '#f2e8d5', ink: '#33292a', tab: '#d9532f', tabInk: '#fff6e8', stripe: '#2e6f73' },
    tagline: 'Fold the paper until the whole sheet is one color.',
    channel: 21,
    theme: {
      bg: '#ece4d6',
      surface: '#f8f3e9',
      ink: '#35302c',
      muted: '#7d7266',
      accent: '#c9502f',
      accent2: '#2e6f73',
      line: '#d9cdb9',
      onAccent: '#ffffff',
      backdrop: 'repeating-linear-gradient(90deg, #00000006 0 1px, transparent 1px 5px), linear-gradient(180deg, #efe8db 0%, #e4dac8 100%)',
      font: 'serif',
      dark: {
        bg: '#191714',
        surface: '#23201c',
        ink: '#f1e9dc',
        muted: '#a59a8b',
        line: '#38332c',
        accent: '#ef7c58',
        accent2: '#6fb7b4',
        onAccent: '#22100a',
        backdrop: 'repeating-linear-gradient(90deg, #ffffff05 0 1px, transparent 1px 5px), linear-gradient(180deg, #1f1c18 0%, #151310 100%)',
      },
    },
    howTo: [
      'Pick a paper color from the strips at the bottom, then tap a patch of the design. The whole patch folds over into that color and joins any matching patch it touches.',
      'Turn the whole sheet one color. Best is the fewest folds it can be done in: match it for a Perfect.',
      'Patches only touch along an edge, not at a point. Working outward from a patch in the middle usually saves folds.',
    ],
    metricOrder: ['fewest-extra-hard', 'fewest-extra-medium', 'fewest-extra-easy'],
    dailyModes: [
      { label: 'Easy', options: { difficulty: 'easy' } },
      { label: 'Medium', options: { difficulty: 'medium' }, weight: 2 },
      { label: 'Hard', options: { difficulty: 'hard' } },
    ],
    load: () => import('@/games/paper-moon'),
  },
  'strawberry-fade': {
    title: 'Strawberry Fade',
    shortTitle: 'Berry Fade',
    spine: { label: 'linear-gradient(90deg, #fbe3ec 0%, #f0a3c0 40%, #b073c9 72%, #5a4a9c 100%)', ink: '#3b1f3f', tab: '#3d2f6b', tabInk: '#fbe3ec', stripe: '#f0a3c0' },
    tagline: 'Put the shades back in order, light to deep.',
    channel: 22,
    theme: {
      bg: '#f3f1f4',
      surface: '#fdfcfe',
      ink: '#2f2a38',
      muted: '#7b7488',
      accent: '#8a4fb8',
      accent2: '#c94f82',
      line: '#e0dbe6',
      onAccent: '#ffffff',
      backdrop: 'linear-gradient(180deg, #f7f5f8 0%, #ebe8ee 100%)',
      font: 'sans',
      dark: {
        bg: '#111014',
        surface: '#1b1920',
        ink: '#f0ecf5',
        muted: '#9a93a7',
        line: '#2c2934',
        accent: '#c792ea',
        accent2: '#f08bb1',
        onAccent: '#1d0f28',
        backdrop: 'linear-gradient(180deg, #161419 0%, #0d0c10 100%)',
      },
    },
    howTo: [
      'You see the finished blend for a moment, then the loose tiles get mixed up. Put them back so every shade flows smoothly into the next.',
      'Tap one tile, then another, and they trade places. You can also drag a tile onto the one it should swap with.',
      'Tiles with a dot are already home and never move. Compare against them.',
      'No rush and no way to lose. Fewer swaps score more.',
    ],
    metricOrder: ['fewest-extra-hard', 'fewest-extra-medium', 'fewest-extra-easy'],
    dailyModes: [
      { label: 'Small 5×6', options: { difficulty: 'easy' }, weight: 2 },
      { label: 'Medium 7×8', options: { difficulty: 'medium' }, weight: 2 },
      { label: 'Large 9×10', options: { difficulty: 'hard' } },
    ],
    load: () => import('@/games/strawberry-fade'),
  },
  'triple-berry': {
    title: 'Triple Berry',
    shortTitle: 'Triple Berry',
    spine: { label: '#fff3e6', ink: '#5a2338', tab: '#c93a62', tabInk: '#ffffff', stripe: '#6b4a9e' },
    tagline: '1 and 2 make 3. After that, only twins.',
    channel: 23,
    theme: {
      bg: '#fbf4ef',
      surface: '#fffcf9',
      ink: '#47202f',
      muted: '#8b6a74',
      accent: '#c93a62',
      accent2: '#6b4a9e',
      line: '#eedcd5',
      onAccent: '#ffffff',
      backdrop: 'linear-gradient(180deg, #fdf8f3 0%, #f6e6e2 100%)',
      font: 'sans',
      dark: {
        bg: '#181115',
        surface: '#231920',
        ink: '#f8ebee',
        muted: '#ab929b',
        line: '#392a33',
        accent: '#f2789a',
        accent2: '#b49be0',
        onAccent: '#2a0a16',
        backdrop: 'linear-gradient(180deg, #1f161b 0%, #130d11 100%)',
      },
    },
    howTo: [
      'Swipe to slide the tiles. Everything that can move goes exactly one space, and you can peek: drag slowly to see what would happen, slide back to change your mind.',
      '1 and 2 add up to 3. From 3 up, only twins join: 3 and 3 make 6, 6 and 6 make 12, and so on.',
      'Every swipe brings in one new tile from the side you swiped away from. Next, above the board, shows what it will be: a 1, a 2, a 3, or + for a bonus tile.',
      'The game ends when nothing can move. Bigger tiles are worth far more, and reaching 192 counts as a win. There is no Undo and no Hint.',
    ],
    metricOrder: ['highest-card'],
    dailyModes: [{ label: 'Classic', options: {} }],
    load: () => import('@/games/triple-berry'),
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

/** The tapes you can play (shelved ones left out), in channel order. */
export const PLAYABLE_GAMES: GameMeta[] = GAMES.filter((g) => !isShelved(g.id));

/** The game on a given VHS channel (03–23), if any (a shelved tape's channel has none). */
export function gameForChannel(channel: number): GameMeta | undefined {
  return PLAYABLE_GAMES.find((g) => g.channel === channel);
}

/** Two-digit channel label, e.g. `03`. */
export function channelLabel(channel: number): string {
  return String(channel).padStart(2, '0');
}

/** `03–23`: the channels there are tapes on (for error messages). */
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
