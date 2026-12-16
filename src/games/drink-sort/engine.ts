import type { GameEngine } from '@/games/types';
import { timeBonus } from '@/games/types';
import { generateSortDeal, hasUsefulMove, isSolved, type SortState } from '@/games/shared/sortCore';
import { CUP, generateTall, orderServed, tallStuck, type TallOrder } from './tall';

export interface DrinkDef {
  id: string;
  name: string;
  /** Liquid color. */
  color: string;
  /** Highlight / fizz color. */
  light: string;
  /** `cola` = silver rim + silver fizz, `spark` = pink/gold sparks, `shimmer` = still water. */
  fx: 'fizz' | 'cola' | 'spark' | 'shimmer';
}

/** The Cafe Fizz menu — tuned to pop on the charcoal-slate counter. */
export const DRINKS: DrinkDef[] = [
  { id: 'coke-zero', name: 'Coke Zero', color: '#111115', light: '#d5d9e1', fx: 'cola' },
  { id: 'vanilla-coke', name: 'Vanilla Coke', color: '#b4845c', light: '#f1d9b8', fx: 'fizz' },
  { id: 'jarritos-mandarin', name: 'Jarritos Mandarin', color: '#ff6b1a', light: '#ffc08f', fx: 'fizz' },
  { id: 'strawberry-electric', name: 'Strawberry Electric', color: '#ff2a5f', light: '#ffd166', fx: 'spark' },
  { id: 'witchs-brew', name: "Alani Witch's Brew", color: '#5ce62e', light: '#d4ffb3', fx: 'fizz' },
  { id: 'water', name: 'Water', color: '#7dd3fc', light: '#effaff', fx: 'shimmer' },
];

export type DrinkMode = 'sort' | 'tall';
export type DrinkOptions = { difficulty: 'easy' | 'medium' | 'hard'; mode: DrinkMode };

const KINDS = { easy: 4, medium: 5, hard: 6 } as const;
const BASE = { easy: 500, medium: 800, hard: 1100 } as const;
const LABEL = { easy: 'Easy', medium: 'Medium', hard: 'Hard' } as const;

export const POUR_ALL = true;

export interface DrinkState extends SortState {
  difficulty: DrinkOptions['difficulty'];
  /** Tube item k is drink `DRINKS[palette[k]]` — the menu rotates so every drink shows up. */
  palette: number[];
  /** v1.10: Tall Order (`tall.ts`). Missing on Classic deals and older saves. */
  mode?: DrinkMode;
  /** Tall Order: the ticket and how much of it is in the tall bottle. */
  order?: TallOrder;
}

export const isTall = (s: DrinkState) => s.mode === 'tall' && Boolean(s.order);
const won = (s: DrinkState) => (isTall(s) ? orderServed(s) : isSolved(s.tubes, s.capacity));

export function drinkFor(state: DrinkState, kind: number): DrinkDef {
  return DRINKS[state.palette[kind] ?? kind] ?? DRINKS[0];
}

export const drinkEngine: GameEngine<DrinkState, DrinkOptions> = {
  id: 'drink-sort',
  saveVersion: 2,
  defaultOptions: { difficulty: 'medium', mode: 'sort' },
  optionDefs: [
    {
      key: 'difficulty',
      label: 'Menu size',
      choices: [
        { value: 'easy', label: '4 drinks' },
        { value: 'medium', label: '5 drinks' },
        { value: 'hard', label: 'All 6' },
      ],
    },
    {
      key: 'mode',
      label: 'Mode',
      choices: [
        { value: 'sort', label: 'Classic Sort' },
        { value: 'tall', label: 'Tall Order' },
      ],
    },
  ],
  // Tall Order keeps its own saved board; Classic keeps the original slot.
  variantOf: (o) => (o.mode === 'tall' ? 'tall' : undefined),
  create(rng, { difficulty, mode }) {
    const kinds = KINDS[difficulty];
    const palette = rng.shuffle(DRINKS.map((_, i) => i)).slice(0, kinds);
    if (mode === 'tall') {
      const { recipe, tubes } = generateTall(rng, difficulty);
      return { tubes, capacity: CUP, moves: 0, difficulty, palette, mode, order: { recipe, filled: 0 } };
    }
    return { tubes: generateSortDeal(rng, kinds, 2, 4, POUR_ALL), capacity: 4, moves: 0, difficulty, palette };
  },
  status: (s) => (won(s) ? 'won' : 'playing'),
  score: (s) => Math.max(50, BASE[s.difficulty] - s.moves * 10),
  isStuck: (s) => (isTall(s) ? tallStuck(s) : !isSolved(s.tubes, s.capacity) && !hasUsefulMove(s)),
  finalize(s, { seconds, moves, cleared }) {
    const score = Math.max(50, BASE[s.difficulty] - s.moves * 10) + (cleared ? timeBonus(seconds, 300, 300) : 0);
    const tall = isTall(s);
    return {
      score,
      metrics: cleared
        ? [tall ? { key: `fewest-moves-tall-${s.difficulty}`, label: `Fewest Pours (Tall Order, ${LABEL[s.difficulty]})`, value: moves, better: 'lower', format: 'int' } : { key: `fewest-moves-${s.difficulty}`, label: `Fewest Pours (${LABEL[s.difficulty]})`, value: moves, better: 'lower', format: 'int' }]
        : [],
      headline: { label: 'Time', value: seconds, format: 'time' },
    };
  },
};
