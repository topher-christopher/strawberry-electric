/**
 * Track Operator (CH 16) — route trains through a DC Metro interlocking in
 * real time (see `flow.ts`). Split out of Next Train in v1.7, where it was the
 * endless "Flow" mode.
 *
 * Shift modes:
 *  - Short shift: deliver 20 trains. 5 wrong platforms or a peak collision ends it.
 *  - Full shift:  deliver 40 trains, same rules.
 *  - Endless:     no goal and no wrong-platform limit; clock out after 25+ trains
 *                 for a win. Never on a Daily Tape or a Triple Feature.
 */
import type { GameEngine } from '@/games/types';
import { createFlow, SHIFT_GOALS, type FlowState, type ShiftMode, type Station } from './flow';

export type TrackOperatorOptions = { shift: ShiftMode; station: Station };

/** Official WMATA line colors, in line-number order. */
export const LINE_COLORS = ['#BF0D3E', '#ED8B00', '#009CDE', '#919D9D'];
export const LINE_NAMES = ['Red', 'Orange', 'Blue', 'Silver'];

const FINISH_BONUS: Record<ShiftMode, number> = { short: 600, full: 1500, endless: 300 };
const LABEL: Record<ShiftMode, string> = { short: 'Short Shift', full: 'Full Shift', endless: 'Endless' };

export const trackOperatorEngine: GameEngine<FlowState, TrackOperatorOptions> = {
  id: 'track-operator',
  saveVersion: 1,
  defaultOptions: { shift: 'short', station: 'metro-center' },
  optionDefs: [
    {
      key: 'shift',
      label: 'Shift',
      choices: [
        { value: 'short', label: `Short shift (${SHIFT_GOALS.short} trains)` },
        { value: 'full', label: `Full shift (${SHIFT_GOALS.full} trains)` },
        { value: 'endless', label: 'Endless' },
      ],
    },
    {
      key: 'station',
      label: 'Station',
      choices: [
        { value: 'metro-center', label: 'Metro Center (4 lines)' },
        { value: 'rosslyn', label: 'Rosslyn (3 lines)' },
      ],
    },
  ],
  variantOf: (o) => o.shift,
  create: (rng, o) => createFlow(rng, o.station, o.shift),
  status(s) {
    if (!s.over) return 'playing';
    if (s.endReason === 'goal') return 'won';
    // Endless: clocking out after enough trains is the win.
    return s.shift === 'endless' && s.clockedOut && s.delivered >= SHIFT_GOALS.endless ? 'won' : 'lost';
  },
  score: (s) => s.score,
  finalize(s, { cleared }) {
    const metrics: { key: string; label: string; value: number; better: 'higher' | 'lower'; format: 'int' }[] = [
      { key: 'best-streak', label: 'Longest Right-Platform Streak', value: s.bestStreak, better: 'higher', format: 'int' },
    ];
    if (s.shift === 'endless') metrics.unshift({ key: 'most-trains', label: 'Most Trains in a Shift', value: s.delivered, better: 'higher', format: 'int' });
    else if (cleared) metrics.unshift({ key: `fewest-wrong-${s.shift}`, label: `Fewest Wrong Platforms (${LABEL[s.shift]})`, value: s.wrong, better: 'lower', format: 'int' });
    const flags: string[] = [];
    if (cleared && s.wrong === 0) flags.push('perfect-shift');
    // Daily headline: the longest run of trains sent to the right platform in a row.
    const headline = { label: 'Longest streak', value: s.bestStreak, format: 'int' as const };
    return { score: s.score + (cleared ? FINISH_BONUS[s.shift] : 0), metrics, flags, headline };
  },
};

export type { FlowState };
