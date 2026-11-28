import type { GameEngine } from '@/games/types';
import { timeBonus } from '@/games/types';
import { generateSortDeal, hasUsefulMove, isSolved, type SortState } from '@/games/shared/sortCore';

export interface DrinkDef {
  id: string;
  name: string;
  color: string;
  light: string;
  fx: 'fizz' | 'cream' | 'speckle' | 'spark' | 'crema' | 'mist' | 'pulp';
}

export const DRINKS: DrinkDef[] = [
  { id: 'coke-zero', name: 'Coke Zero', color: '#1d0f0c', light: '#4a2a22', fx: 'fizz' },
  { id: 'vanilla-latte', name: 'Iced Vanilla Latte', color: '#e6c99b', light: '#f7e9cf', fx: 'cream' },
  { id: 'matcha', name: 'Matcha Oat Latte', color: '#8fb35a', light: '#c4dc98', fx: 'speckle' },
  { id: 'se-fizz', name: 'Strawberry Electric Fizz', color: '#ff2f78', light: '#ff8db6', fx: 'spark' },
  { id: 'cold-brew', name: 'Cold Brew', color: '#7b4a25', light: '#a8713f', fx: 'crema' },
  { id: 'lavender-fog', name: 'Lavender Fog', color: '#ab92d8', light: '#dccff2', fx: 'mist' },
  { id: 'yuzu', name: 'Yuzu Refresher', color: '#f2c62f', light: '#fbe68e', fx: 'pulp' },
];

export type DrinkOptions = { difficulty: 'easy' | 'medium' | 'hard' };

const KINDS = { easy: 5, medium: 6, hard: 7 } as const;
const BASE = { easy: 600, medium: 900, hard: 1200 } as const;
const LABEL = { easy: 'Easy', medium: 'Medium', hard: 'Hard' } as const;

export const POUR_ALL = true;

export interface DrinkState extends SortState {
  difficulty: DrinkOptions['difficulty'];
}

export const drinkEngine: GameEngine<DrinkState, DrinkOptions> = {
  id: 'drink-sort',
  saveVersion: 1,
  defaultOptions: { difficulty: 'medium' },
  optionDefs: [
    {
      key: 'difficulty',
      label: 'Menu size',
      choices: [
        { value: 'easy', label: '5 drinks' },
        { value: 'medium', label: '6 drinks' },
        { value: 'hard', label: '7 drinks' },
      ],
    },
  ],
  create(rng, { difficulty }) {
    return { tubes: generateSortDeal(rng, KINDS[difficulty], 2, 4, POUR_ALL), capacity: 4, moves: 0, difficulty };
  },
  status: (s) => (isSolved(s.tubes, s.capacity) ? 'won' : 'playing'),
  score: (s) => Math.max(50, BASE[s.difficulty] - s.moves * 10),
  isStuck: (s) => !isSolved(s.tubes, s.capacity) && !hasUsefulMove(s),
  finalize(s, { seconds, moves, cleared }) {
    const score = Math.max(50, BASE[s.difficulty] - s.moves * 10) + (cleared ? timeBonus(seconds, 300, 300) : 0);
    return {
      score,
      metrics: cleared ? [{ key: `fewest-moves-${s.difficulty}`, label: `Fewest Pours (${LABEL[s.difficulty]})`, value: moves, better: 'lower', format: 'int' }] : [],
    };
  },
};
