/**
 * Next Train (CH 13) — a rail yard traffic jam (see `rush.ts`), in DC Metro
 * colors. v1.11 made it a real puzzle: trains point every way, five berths, up
 * to six lines, and yards that don't clear by habit. v1.7 split the real-time Flow mode out into its own tape,
 * Track Operator (CH 16).
 */
import type { GameEngine } from '@/games/types';
import { timeBonus } from '@/games/types';
import { createRush, rushStuck, rushWon, type RushDifficulty, type RushState } from './rush';

export type NextTrainOptions = { difficulty: RushDifficulty };
export type NextTrainState = RushState;

/** Official WMATA line colors, in line-number order. */
export const LINE_COLORS = ['#BF0D3E', '#ED8B00', '#009CDE', '#8b9698', '#00A651', '#FFD100'];
export const LINE_NAMES = ['Red', 'Orange', 'Blue', 'Silver', 'Green', 'Yellow'];

const RUSH_BASE = { easy: 450, medium: 700, hard: 950 } as const;
const RUSH_PAR = { easy: 80, medium: 170, hard: 280 } as const;
const LABEL = { easy: 'Easy', medium: 'Medium', hard: 'Hard' } as const;

export const nextTrainEngine: GameEngine<NextTrainState, NextTrainOptions> = {
  id: 'next-train',
  // v3 (v1.11): the four-way yard. Older yards are set aside.
  saveVersion: 3,
  defaultOptions: { difficulty: 'medium' },
  optionDefs: [
    {
      key: 'difficulty',
      label: 'Rail yard',
      choices: [
        { value: 'easy', label: 'Easy' },
        { value: 'medium', label: 'Medium' },
        { value: 'hard', label: 'Hard' },
      ],
    },
  ],
  create: (rng, o) => createRush(rng, o.difficulty),
  status: (s) => (rushWon(s) ? 'won' : 'playing'),
  score: (s) => s.departed * 40,
  isStuck: (s) => rushStuck(s),
  finalize(s, { seconds, cleared }) {
    if (!cleared) return { score: s.departed * 40, metrics: [], headline: { label: 'Time', value: seconds, format: 'time' }, };
    return {
      score: RUSH_BASE[s.difficulty] + s.totalTrains * 30 + timeBonus(seconds, RUSH_PAR[s.difficulty], 450),
      metrics: [{ key: `best-time-rush-${s.difficulty}`, label: `Fastest Rush Hour (${LABEL[s.difficulty]})`, value: seconds, better: 'lower', format: 'time' }],
      headline: { label: 'Time', value: seconds, format: 'time' },
    };
  },
};
