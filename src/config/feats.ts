/**
 * Feats: things a single finished run can pull off. Each is counted for good in
 * that game's stats, and some milestones ask for a number of them.
 */
import type { GameId } from './gameIds';

export interface RunFacts {
  cleared: boolean;
  seconds: number;
  /** Times Undo was used during the run. */
  undos: number;
  /** Hints used during the run. */
  hints: number;
  /** The run's personal-best metrics, by key. */
  metrics: Record<string, number>;
  /** Extra facts from the game's engine (`no-bump`, `clean`, `par`). */
  flags: string[];
}

export const QUICK_WIN_SECONDS = 180;
export const CHAIN_STREAK = 8;
export const BIG_POP = 15;
export const BENTO_CLEARS = 25;
export const BENTO_COMBO = 4;
/** Trains delivered in one Track Operator Endless shift that make it a "big shift". */
export const BIG_SHIFT = 60;
/** Pop Them! 2: a single pop this big (boosters and chain blasts included) is a "mega pop". */
export const MEGA_POP = 25;
/** Pop Them! 2: boosters set off in one run that make it a "booster party". */
export const BOOSTER_PARTY = 6;

/** Berry Chords: closed loops in one game that make it a "loop show". */
export const LOOP_SHOW = 3;

export type FeatId =
  | 'noUndoWin'
  | 'quickWin'
  | 'chain'
  | 'bigPop'
  | 'bentoClears'
  | 'bentoCombo'
  | 'noBump'
  | 'cleanSolve'
  | 'pureWin'
  | 'parSolve'
  | 'bigShift'
  | 'perfectShift'
  | 'megaPop'
  | 'boosterParty'
  | 'noFall'
  | 'mjPattern'
  | 'drillAce'
  | 'boltWord'
  | 'loopShow'
  | 'bigCard';

export function featsFor(id: GameId, r: RunFacts): FeatId[] {
  const metric = (key: string) => r.metrics[key] ?? 0;
  const checks: [FeatId, boolean][] = [
    ['noUndoWin', r.cleared && r.undos === 0],
    ['pureWin', r.cleared && r.undos === 0 && r.hints === 0],
    ['quickWin', r.cleared && r.seconds < QUICK_WIN_SECONDS],
    ['chain', id === 'tripeaks' && metric('best-streak') >= CHAIN_STREAK],
    ['bigPop', id === 'pop-them' && metric('biggest-pop') >= BIG_POP],
    ['bentoClears', id === 'bento-blocks' && metric('most-clears') >= BENTO_CLEARS],
    ['bentoCombo', id === 'bento-blocks' && metric('best-combo') >= BENTO_COMBO],
    ['noBump', id === 'arrow-tap-away' && r.cleared && r.flags.includes('no-bump')],
    ['cleanSolve', id === 'sudoku' && r.cleared && r.flags.includes('clean')],
    // Tape Return / Butter Melt / Tape Jam / Paper Moon / Strawberry Fade: solved in the fewest possible moves.
    ['parSolve', (id === 'tape-return' || id === 'butter-melt' || id === 'tape-jam' || id === 'paper-moon' || id === 'strawberry-fade') && r.cleared && r.flags.includes('par')],
    ['noFall', id === 'butter-melt' && r.cleared && r.flags.includes('no-fall')],
    ['bigShift', id === 'track-operator' && metric('most-trains') >= BIG_SHIFT],
    ['perfectShift', id === 'track-operator' && r.cleared && r.flags.includes('perfect-shift')],
    ['megaPop', id === 'pop-them-2' && metric('biggest-pop') >= MEGA_POP],
    ['boosterParty', id === 'pop-them-2' && metric('most-boosters') >= BOOSTER_PARTY],
    // Pocket Mahjong: a win with a named pattern (All Chows, All Pongs, a Full Straight, a Flush, a Dragon Pong), and a perfect drill set.
    ['mjPattern', id === 'mahjong' && r.cleared && r.flags.some((f) => ['all-chows', 'all-pongs', 'straight', 'half-flush', 'full-flush', 'dragon-pong'].includes(f))],
    ['drillAce', id === 'mahjong' && r.flags.includes('drill-ace')],
    // Wordberry: the Lightning Round bonus word, solved in time.
    ['boltWord', id === 'wordberry' && r.cleared && r.flags.includes('bolt')],
    // Berry Chords: several closed loops in one game. Triple Berry: a 384 card on the board.
    ['loopShow', id === 'dots' && metric('most-loops') >= LOOP_SHOW],
    ['bigCard', id === 'triple-berry' && r.flags.includes('big-card')],
  ];
  return checks.filter(([, hit]) => hit).map(([feat]) => feat);
}
