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
/** Trains delivered in one Next Train Flow shift that make it a "big shift". */
export const BIG_SHIFT = 60;

export type FeatId = 'noUndoWin' | 'quickWin' | 'chain' | 'bigPop' | 'bentoClears' | 'bentoCombo' | 'noBump' | 'cleanSolve' | 'pureWin' | 'parSolve' | 'bigShift';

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
    // Tape Jam / Butter Melt: solved in the fewest possible moves.
    ['parSolve', (id === 'tape-jam' || id === 'butter-melt') && r.cleared && r.flags.includes('par')],
    ['bigShift', id === 'next-train' && metric('most-trains') >= BIG_SHIFT],
  ];
  return checks.filter(([, hit]) => hit).map(([feat]) => feat);
}
