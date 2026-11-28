/**
 * Universal hint tracking. Every game's Hint button reports to the session
 * (`session.noteHint()`), which keeps a per-run count that Undo never rewinds.
 * When a run ends, the shell adds one shared bonus on top of the game's own
 * score, so finishing on your own always pays more than leaning on hints.
 */

/** No hints at all: +25%. */
export const HINT_FREE_PCT = 25;
/** One or two hints: +10%. */
export const LIGHT_HINT_PCT = 10;
export const LIGHT_HINT_MAX = 2;

export type HintTier = 'free' | 'light' | 'heavy';

export interface HintBonus {
  tier: HintTier;
  /** Percent added to the game's score. */
  pct: number;
  /** Points added (rounded). */
  points: number;
  /** Short label, e.g. `Hint-free bonus`. */
  label: string;
}

export function hintTier(hints: number): HintTier {
  if (hints <= 0) return 'free';
  return hints <= LIGHT_HINT_MAX ? 'light' : 'heavy';
}

export function hintBonus(hints: number, baseScore: number): HintBonus {
  const tier = hintTier(hints);
  const pct = tier === 'free' ? HINT_FREE_PCT : tier === 'light' ? LIGHT_HINT_PCT : 0;
  const label = tier === 'free' ? 'Hint-free bonus' : tier === 'light' ? 'Light-hint bonus' : 'No hint bonus';
  return { tier, pct, points: Math.round((Math.max(0, baseScore) * pct) / 100), label };
}

/** `No hints` · `1 hint` · `4 hints`. */
export function hintCountLabel(hints: number): string {
  if (hints <= 0) return 'No hints';
  return `${hints} hint${hints === 1 ? '' : 's'}`;
}

/** One-line explainer used by How to Play and the victory card. */
export const HINT_RULE = `No hints: +${HINT_FREE_PCT}% score · 1–${LIGHT_HINT_MAX} hints: +${LIGHT_HINT_PCT}%`;
