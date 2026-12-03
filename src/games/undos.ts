/**
 * Universal Undo tracking, the mirror image of hints. Every Undo press is
 * counted for the run (`session.undos`; Undo never rewinds it). When the run
 * ends the shell adjusts the score once: a run with no Undo at all earns a
 * bonus, and every Undo after that costs a slice, up to a cap.
 */

/** No Undo at all: +20% score. */
export const UNDO_FREE_PCT = 20;
/** Each Undo costs 3% of the game's own score… */
export const UNDO_COST_PCT = 3;
/** …but never more than 40% in total. */
export const UNDO_MAX_PENALTY_PCT = 40;

export type UndoTier = 'free' | 'used';

export interface UndoAdjust {
  tier: UndoTier;
  /** Signed percent applied to the game's score (+20, 0, −3 … −40). */
  pct: number;
  /** Signed points (rounded): positive bonus, negative penalty. */
  points: number;
  /** Short label, e.g. `Undo-free bonus`. */
  label: string;
}

export function undoPct(undos: number): number {
  if (undos <= 0) return UNDO_FREE_PCT;
  return -Math.min(UNDO_MAX_PENALTY_PCT, undos * UNDO_COST_PCT);
}

export function undoAdjust(undos: number, baseScore: number): UndoAdjust {
  const pct = undoPct(undos);
  const tier: UndoTier = undos <= 0 ? 'free' : 'used';
  const label = tier === 'free' ? 'Undo-free bonus' : 'Undo penalty';
  return { tier, pct, points: Math.round((Math.max(0, baseScore) * pct) / 100), label };
}

/** `No undos` · `1 undo` · `4 undos`. */
export function undoCountLabel(undos: number): string {
  if (undos <= 0) return 'No undos';
  return `${undos} undo${undos === 1 ? '' : 's'}`;
}

/** One-line explainer used by How to Play and the victory card. */
export const UNDO_RULE = `No undos: +${UNDO_FREE_PCT}% score · each undo: −${UNDO_COST_PCT}% (max −${UNDO_MAX_PENALTY_PCT}%)`;
