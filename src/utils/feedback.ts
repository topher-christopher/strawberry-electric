/**
 * Subtle feedback: haptics only. Since v1.10 the games make no sounds at all
 * (the old synthesized taps / error buzz are gone); the only audio is the
 * optional background music (`utils/music.ts`) and, since v1.12, the piano in
 * Berry Chords (`utils/piano.ts`), where the notes are the point of the game. Haptics use the Vibration
 * API where the device supports it (Android); elsewhere it's a silent no-op.
 */
import { arcade } from '@/store/useArcadeStore';

export type Cue = 'tap' | 'select' | 'move' | 'invalid' | 'pop' | 'clear' | 'deal' | 'win' | 'highscore' | 'unlock' | 'chime';

const HAPTICS: Record<Cue, number | number[]> = {
  tap: 6,
  select: 8,
  move: 10,
  invalid: [18, 40, 18],
  pop: 14,
  clear: [12, 30, 20],
  deal: 10,
  win: [30, 60, 30, 60, 60],
  highscore: [40, 50, 40, 50, 90],
  unlock: [20, 40, 40],
  chime: 8,
};

export function feedback(cue: Cue): void {
  const { settings } = arcade();
  if (settings.haptics && typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate(HAPTICS[cue]);
    } catch {
      /* ignore */
    }
  }
}
