/**
 * Next Train — Rush Hour (clear the rail yard; see `rush.ts`) and Flow (an
 * endless shift at a busy interlocking; see `flow.ts`), in DC Metro colors.
 */
import type { GameEngine } from '@/games/types';
import { timeBonus } from '@/games/types';
import { createFlow, type FlowState, type Station } from './flow';
import { createRush, rushStuck, rushWon, type RushDifficulty, type RushState } from './rush';

export type NextTrainOptions = { mode: 'rush' | 'flow'; difficulty: RushDifficulty; station: Station };
export type NextTrainState = RushState | FlowState;

/** Official WMATA line colors, in line-number order. */
export const LINE_COLORS = ['#BF0D3E', '#ED8B00', '#009CDE', '#919D9D'];
export const LINE_NAMES = ['Red', 'Orange', 'Blue', 'Silver'];

/** Wins at Flow: clock out after at least this many trains. */
export const SHIFT_GOAL = 25;

const RUSH_BASE = { easy: 450, medium: 700, hard: 950 } as const;
const RUSH_PAR = { easy: 60, medium: 110, hard: 170 } as const;
const LABEL = { easy: 'Easy', medium: 'Medium', hard: 'Hard' } as const;

export const nextTrainEngine: GameEngine<NextTrainState, NextTrainOptions> = {
  id: 'next-train',
  saveVersion: 1,
  defaultOptions: { mode: 'rush', difficulty: 'medium', station: 'metro-center' },
  optionDefs: [
    {
      key: 'mode',
      label: 'Mode',
      choices: [
        { value: 'rush', label: 'Rush Hour' },
        { value: 'flow', label: 'Flow (endless)' },
      ],
    },
    {
      key: 'difficulty',
      label: 'Rush Hour yard',
      choices: [
        { value: 'easy', label: 'Easy' },
        { value: 'medium', label: 'Medium' },
        { value: 'hard', label: 'Hard' },
      ],
    },
    {
      key: 'station',
      label: 'Flow station',
      choices: [
        { value: 'metro-center', label: 'Metro Center (4 lines)' },
        { value: 'rosslyn', label: 'Rosslyn (3 lines)' },
      ],
    },
  ],
  variantOf: (o) => o.mode,
  create: (rng, o) => (o.mode === 'flow' ? createFlow(rng, o.station) : createRush(rng, o.difficulty)),
  status(s) {
    if (s.mode === 'rush') return rushWon(s) ? 'won' : 'playing';
    if (!s.over) return 'playing';
    return s.clockedOut && s.delivered >= SHIFT_GOAL ? 'won' : 'lost';
  },
  score: (s) => (s.mode === 'rush' ? s.departed * 40 : s.score),
  isStuck: (s) => s.mode === 'rush' && rushStuck(s),
  finalize(s, { seconds, cleared }) {
    if (s.mode === 'flow') {
      return {
        score: s.score + (cleared ? 300 : 0),
        metrics: [
          { key: 'most-trains', label: 'Most Trains in a Shift', value: s.delivered, better: 'higher', format: 'int' },
          { key: 'best-streak', label: 'Longest Right-Platform Streak', value: s.bestStreak, better: 'higher', format: 'int' },
        ],
      };
    }
    if (!cleared) return { score: s.departed * 40, metrics: [] };
    return {
      score: RUSH_BASE[s.difficulty] + s.totalTrains * 30 + timeBonus(seconds, RUSH_PAR[s.difficulty], 450),
      metrics: [{ key: `best-time-rush-${s.difficulty}`, label: `Fastest Rush Hour (${LABEL[s.difficulty]})`, value: seconds, better: 'lower', format: 'time' }],
    };
  },
};
