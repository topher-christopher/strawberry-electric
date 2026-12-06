/**
 * Subtle feedback for TV Mode. SFX are synthesized with WebAudio (no audio
 * files, works offline) and are OFF by default. Haptics use the Vibration API
 * where the device supports it (Android); elsewhere it's a silent no-op.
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

type Note = { f: number; d: number; t?: number; type?: OscillatorType; g?: number; slide?: number };

const SOUNDS: Record<Cue, Note[]> = {
  tap: [{ f: 660, d: 0.04, type: 'triangle', g: 0.5 }],
  select: [{ f: 520, d: 0.05, type: 'triangle', g: 0.5 }],
  move: [{ f: 440, d: 0.06, type: 'sine', slide: 660 }],
  invalid: [{ f: 180, d: 0.09, type: 'square', g: 0.25 }, { f: 150, d: 0.09, t: 0.09, type: 'square', g: 0.25 }],
  pop: [{ f: 880, d: 0.05, type: 'sine', slide: 1320 }],
  clear: [{ f: 523, d: 0.08 }, { f: 659, d: 0.08, t: 0.07 }, { f: 784, d: 0.12, t: 0.14 }],
  deal: [{ f: 300, d: 0.05, type: 'triangle' }, { f: 360, d: 0.05, t: 0.05, type: 'triangle' }],
  win: [{ f: 523, d: 0.12 }, { f: 659, d: 0.12, t: 0.12 }, { f: 784, d: 0.12, t: 0.24 }, { f: 1046, d: 0.3, t: 0.36 }],
  highscore: [{ f: 659, d: 0.1 }, { f: 784, d: 0.1, t: 0.1 }, { f: 988, d: 0.1, t: 0.2 }, { f: 1318, d: 0.35, t: 0.3 }],
  unlock: [{ f: 784, d: 0.08, type: 'triangle' }, { f: 1175, d: 0.2, t: 0.08, type: 'triangle' }],
  // Next Train: a calm two-tone platform chime.
  chime: [{ f: 659, d: 0.38, g: 0.55 }, { f: 523, d: 0.55, t: 0.3, g: 0.55 }],
};

let ctx: AudioContext | null = null;

function audio(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!ctx) {
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    ctx = new Ctor();
  }
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

function play(notes: Note[]) {
  const ac = audio();
  if (!ac) return;
  const now = ac.currentTime;
  for (const n of notes) {
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    const start = now + (n.t ?? 0);
    osc.type = n.type ?? 'sine';
    osc.frequency.setValueAtTime(n.f, start);
    if (n.slide) osc.frequency.exponentialRampToValueAtTime(n.slide, start + n.d);
    const peak = 0.07 * (n.g ?? 1);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(peak, start + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + n.d);
    osc.connect(gain).connect(ac.destination);
    osc.start(start);
    osc.stop(start + n.d + 0.02);
  }
}

export function feedback(cue: Cue): void {
  const { settings } = arcade();
  if (settings.haptics && typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate(HAPTICS[cue]);
    } catch {
      /* ignore */
    }
  }
  if (!settings.muted) play(SOUNDS[cue]);
}
