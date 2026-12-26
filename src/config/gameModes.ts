/**
 * Game modes for per-mode stats and milestones. Pure data (no engine imports)
 * so the living room can use it without loading any game.
 *
 * Targets came from bot play-throughs and each engine's scoring formula: a
 * solid, mostly hint-free finish reaches them.
 */
import type { GameId } from './gameIds';

export interface GameModeDef {
  key: string;
  label: string;
  /** Score the "master" milestone asks for in this mode. */
  target: number;
  /**
   * Added after the tape's master milestone was set: has its own stats and
   * warm-ups, counts for Mode Hopper, but isn't required for the master (so a
   * new mode never takes back an earned trophy).
   */
  extra?: boolean;
}

/** Finished runs per mode that set the personal "warm-up average". */
export const WARMUP_RUNS = 5;

export const GAME_MODES: Record<GameId, GameModeDef[]> = {
  'spider-solitaire': [
    { key: '1', label: '1 suit', target: 1300 },
    { key: '2', label: '2 suits', target: 1100 },
  ],
  'drink-sort': [
    { key: 'easy', label: '4 drinks', target: 650 },
    { key: 'medium', label: '5 drinks', target: 900 },
    { key: 'hard', label: '6 drinks', target: 1100 },
    { key: 'tall-easy', label: 'Tall Order · 4 drinks', target: 450, extra: true },
    { key: 'tall-medium', label: 'Tall Order · 5 drinks', target: 700, extra: true },
    { key: 'tall-hard', label: 'Tall Order · 6 drinks', target: 950, extra: true },
  ],
  'zen-tile-match': [
    { key: 'easy', label: '60 tiles', target: 3400 },
    { key: 'medium', label: '90 tiles', target: 5200 },
    { key: 'hard', label: '120 tiles', target: 8000 },
  ],
  tripeaks: [{ key: 'classic', label: 'Classic', target: 6000 }],
  'arrow-tap-away': [
    { key: 'small', label: '6×6', target: 800 },
    { key: 'medium', label: '8×8', target: 1100 },
    { key: 'large', label: '10×10', target: 1500 },
  ],
  'bento-blocks': [
    { key: 'endless', label: 'Endless', target: 2000 },
    { key: 'puzzle-easy', label: 'Puzzle Easy', target: 400 },
    { key: 'puzzle-medium', label: 'Puzzle Medium', target: 700 },
    { key: 'puzzle-hard', label: 'Puzzle Hard', target: 1100 },
  ],
  'pop-them': [
    // Classic keeps its old '4' key so earlier warm-up history carries over.
    { key: '4', label: 'Classic', target: 1800 },
    { key: 'refill', label: 'Refill', target: 4500 },
    { key: 'zen', label: 'Zen', target: 16000 },
    { key: 'hard', label: 'Hard', target: 18000 },
  ],
  'ten-crush': [{ key: 'classic', label: 'Classic', target: 2000 }],
  sudoku: [
    { key: '6x6-easy', label: '6×6 Easy', target: 400 },
    { key: '6x6-medium', label: '6×6 Medium', target: 600 },
    { key: '6x6-hard', label: '6×6 Hard', target: 800 },
    { key: '9x9-easy', label: '9×9 Easy', target: 1300 },
    { key: '9x9-medium', label: '9×9 Medium', target: 2100 },
    { key: '9x9-hard', label: '9×9 Hard', target: 3100 },
  ],
  'tape-return': [
    { key: 'easy', label: 'Easy', target: 1300 },
    { key: 'medium', label: 'Medium', target: 1800 },
    { key: 'hard', label: 'Hard', target: 2400 },
  ],
  'next-train': [
    { key: 'rush-easy', label: 'Rush Easy', target: 1100 },
    { key: 'rush-medium', label: 'Rush Medium', target: 1600 },
    { key: 'rush-hard', label: 'Rush Hard', target: 2200 },
  ],
  'butter-melt': [
    { key: 'easy', label: 'Easy', target: 1200 },
    { key: 'medium', label: 'Medium', target: 1700 },
    { key: 'hard', label: 'Hard', target: 2300 },
  ],
  'pop-them-2': [
    { key: 'classic', label: 'One Sheet', target: 3800 },
    { key: 'waves', label: '3-Sheet Run', target: 10000 },
  ],
  // Next Train's old 'flow' mode carries over as Endless (see the v6 store migration).
  'track-operator': [
    { key: 'short', label: 'Short Shift', target: 3500 },
    { key: 'full', label: 'Full Shift', target: 8000 },
    { key: 'endless', label: 'Endless', target: 3000 },
  ],
  mahjong: [
    { key: 'coach', label: 'Guided Table', target: 1200 },
    { key: 'drills', label: 'Strategy Drills', target: 1050 },
    { key: 'free', label: 'Open Table', target: 1500 },
    { key: 'match', label: 'East Round', target: 2200, extra: true },
    { key: 'quest', label: 'Hand Quest', target: 1500, extra: true },
  ],
  wordberry: [{ key: 'classic', label: 'Classic', target: 1200 }],
  'tape-jam': [
    { key: 'easy', label: 'Easy', target: 1300 },
    { key: 'medium', label: 'Medium', target: 1900 },
    { key: 'hard', label: 'Hard', target: 2600 },
  ],
  dots: [
    { key: '15', label: '15 of each', target: 2200 },
    { key: '25', label: '25 of each', target: 3200 },
    { key: '35', label: '35 of each', target: 4500 },
  ],
  'paper-moon': [
    { key: 'easy', label: 'Easy', target: 1700 },
    { key: 'medium', label: 'Medium', target: 2200 },
    { key: 'hard', label: 'Hard', target: 2700 },
  ],
  'strawberry-fade': [
    { key: 'easy', label: 'Small', target: 1400 },
    { key: 'medium', label: 'Medium', target: 2000 },
    { key: 'hard', label: 'Large', target: 2900 },
  ],
  'triple-berry': [{ key: 'classic', label: 'Classic', target: 5000 }],
};

/** Which mode a run belongs to, from the options it was dealt with. */
export function modeKeyFor(id: GameId, options: Record<string, string>): string {
  switch (id) {
    case 'spider-solitaire':
      return options.suits ?? '1';
    case 'drink-sort':
      return options.mode === 'tall' ? `tall-${options.difficulty ?? 'medium'}` : options.difficulty ?? 'easy';
    case 'zen-tile-match':
      return options.difficulty ?? 'easy';
    case 'tape-return':
    case 'butter-melt':
    case 'tape-jam':
      return options.difficulty ?? 'medium';
    case 'dots':
      return options.goal ?? '15';
    case 'paper-moon':
    case 'strawberry-fade':
      return options.difficulty ?? 'easy';
    case 'next-train':
      return `rush-${options.difficulty ?? 'medium'}`;
    case 'track-operator':
      return options.shift === 'full' || options.shift === 'endless' ? options.shift : 'short';
    case 'mahjong':
      return ['drills', 'free', 'match', 'quest'].includes(options.mode) ? options.mode : 'coach';
    case 'pop-them-2':
      return options.mode === 'waves' ? 'waves' : 'classic';
    case 'arrow-tap-away':
      return options.size ?? 'medium';
    case 'bento-blocks':
      return options.mode === 'puzzle' ? `puzzle-${options.difficulty ?? 'medium'}` : 'endless';
    case 'pop-them':
      return options.mode === 'refill' || options.mode === 'zen' || options.mode === 'hard' ? options.mode : '4';
    case 'sudoku':
      return `${options.mode ?? '6x6'}-${options.difficulty ?? 'easy'}`;
    default:
      return 'classic';
  }
}
