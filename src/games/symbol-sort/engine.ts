import type { GameEngine } from '@/games/types';
import { timeBonus } from '@/games/types';
import { generateSortDeal, hasUsefulMove, isSolved, type SortState } from '@/games/shared/sortCore';

export type SymbolOptions = { difficulty: 'easy' | 'medium' | 'hard' };

export interface SymbolState extends SortState {
  difficulty: SymbolOptions['difficulty'];
}

/** Ink colors for the six stamps (paired with distinct shapes for color-blind play). */
export const INKS = ['#c8412f', '#2f5d8a', '#3f7d4e', '#d39a1f', '#7a4a9e', '#2d2a26'];
export const INK_NAMES = ['vermilion star', 'blue moon', 'green leaf', 'ochre sun', 'violet eye', 'black wave'];

const KINDS = { easy: 4, medium: 5, hard: 6 } as const;
const BASE = { easy: 500, medium: 750, hard: 1000 } as const;
const LABEL = { easy: 'Easy', medium: 'Medium', hard: 'Hard' } as const;

export const POUR_ALL = false;

export const symbolEngine: GameEngine<SymbolState, SymbolOptions> = {
  id: 'symbol-sort',
  saveVersion: 1,
  defaultOptions: { difficulty: 'medium' },
  optionDefs: [
    {
      key: 'difficulty',
      label: 'Print run',
      choices: [
        { value: 'easy', label: '4 stamps' },
        { value: 'medium', label: '5 stamps' },
        { value: 'hard', label: '6 stamps' },
      ],
    },
  ],
  create(rng, { difficulty }) {
    return { tubes: generateSortDeal(rng, KINDS[difficulty], 2, 4, POUR_ALL), capacity: 4, moves: 0, difficulty };
  },
  status: (s) => (isSolved(s.tubes, s.capacity) ? 'won' : 'playing'),
  score: (s) => Math.max(50, BASE[s.difficulty] - s.moves * 5),
  isStuck: (s) => !isSolved(s.tubes, s.capacity) && !hasUsefulMove(s),
  finalize(s, { seconds, moves, cleared }) {
    const score = Math.max(50, BASE[s.difficulty] - s.moves * 5) + (cleared ? timeBonus(seconds, 300, 300) : 0);
    return {
      score,
      metrics: cleared ? [{ key: `fewest-moves-${s.difficulty}`, label: `Fewest Moves (${LABEL[s.difficulty]})`, value: moves, better: 'lower', format: 'int' }] : [],
    };
  },
};
