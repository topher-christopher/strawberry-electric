import type { GameId } from '@/config/gameIds';
import type { MetricReport, RunHeadline } from '@/store/useArcadeStore';
import type { Rng } from '@/utils/seededRandom';

export type GameStatus = 'playing' | 'won' | 'lost';

export type GameOptions = Record<string, string>;

export interface OptionDef {
  key: string;
  label: string;
  choices: { value: string; label: string }[];
  /** Looks only: leaves the dealt board (and its seed) unchanged. */
  cosmetic?: boolean;
}

export interface FinishContext<O extends GameOptions> {
  seconds: number;
  moves: number;
  options: O;
  cleared: boolean;
}

export interface FinalResult {
  score: number;
  metrics: MetricReport[];
  /** Facts about this run that feats look for (see `config/feats.ts`). */
  flags?: string[];
  /**
   * The one number the Daily hub and receipt show for this tape (time, longest
   * streak, biggest pop…). Tapes without one show their hint count instead.
   */
  headline?: RunHeadline;
}

/**
 * The pure, framework-free contract every mini-game engine implements.
 * State must be treated as immutable: return new objects from move functions
 * so the shared session can keep an undo history of snapshots.
 */
export interface GameEngine<S, O extends GameOptions = GameOptions> {
  id: GameId;
  /** Bump when the state shape changes so stale saves are discarded. */
  saveVersion: number;
  defaultOptions: O;
  optionDefs?: OptionDef[];
  /** Options that get their own save slot (e.g. Sudoku 6×6 vs 9×9). */
  variantOf?: (options: O) => string | undefined;
  create: (rng: Rng, options: O) => S;
  status: (state: S) => GameStatus;
  /** Live score shown in the HUD. */
  score: (state: S) => number;
  /** Final score (with bonuses) + personal-best metrics when a run ends. */
  finalize: (state: S, ctx: FinishContext<O>) => FinalResult;
  /** Optional: true when no legal move remains (shows a gentle "stuck" nudge). */
  isStuck?: (state: S) => boolean;
}

/** Time bonus that tapers to zero at `par` seconds. */
export function timeBonus(seconds: number, par: number, maxBonus: number): number {
  if (seconds >= par) return 0;
  return Math.round(maxBonus * (1 - seconds / par));
}
