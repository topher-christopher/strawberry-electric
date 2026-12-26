/**
 * A soft felt piano for Berry Chords, the one game that plays notes (every
 * other game stays silent, see `feedback.ts`). Nothing is downloaded: each note
 * is worked out once as a sum of string overtones and kept in memory.
 *
 * How it stays pretty:
 *  - Lines only use the five notes C D E G A, which never clash. Each dot
 *    added to a line plays the next note up.
 *  - A good line (three dots or more) lands on a chord. The chords walk around a
 *    slow four-chord loop in the same key, and the next line starts from the
 *    chord that just played, so a whole game sounds like one piece.
 *  - A two-dot line is only its two notes, cut short. No chord.
 *
 * iPhone rules: sound can only start from a finished tap, so `wakePiano()` runs
 * on every touch while the game is open, and notes asked for before it is awake
 * are dropped (not queued up to all sound at once). The silent switch mutes it.
 */
import { arcade } from '@/store/useArcadeStore';

/* ------------------------------------------------------------------ */
/* The music (pure, tested)                                            */
/* ------------------------------------------------------------------ */

interface Harmony {
  /** Voiced low to high (MIDI numbers); bigger lines use more of it. */
  chord: number[];
  /** Where the next line's melody starts. */
  start: number;
}

/** Cmaj9 → Am9 → Fmaj9 → G6 (suspended). */
export const HARMONIES: Harmony[] = [
  { chord: [48, 55, 64, 71, 74, 79], start: 60 },
  { chord: [45, 52, 60, 67, 71, 76], start: 57 },
  { chord: [41, 48, 57, 64, 67, 72], start: 60 },
  { chord: [43, 50, 57, 60, 64, 74], start: 55 },
];

const PENTATONIC = [0, 2, 4, 7, 9];
const inScale = (midi: number) => PENTATONIC.includes(midi % 12);
const TOP_NOTE = 88;

/** The note for the `step`th dot of a line (0 = the first one touched). */
export function lineNote(harmony: number, step: number): number {
  let midi = HARMONIES[harmony % HARMONIES.length].start;
  for (let n = 0; n < step; ) {
    midi++;
    if (!inScale(midi)) continue;
    // Very long lines ripple around the top instead of getting shrill.
    if (midi > TOP_NOTE) midi -= 12;
    n++;
  }
  return midi;
}

/** The chord a finished line lands on (empty for two dots). */
export function lineChord(harmony: number, dots: number, loop: boolean): number[] {
  const { chord } = HARMONIES[harmony % HARMONIES.length];
  if (loop) return [...chord, chord[2] + 24, chord[4] + 12].sort((a, b) => a - b);
  if (dots < 3) return [];
  return chord.slice(0, Math.min(chord.length, dots));
}

/* ------------------------------------------------------------------ */
/* The instrument                                                      */
/* ------------------------------------------------------------------ */

const RATE = 32_000;
let ctx: AudioContext | null = null;
let out: GainNode | null = null;
const strings = new Map<number, AudioBuffer>();

const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

/** One struck string as raw samples (exported so tests can check levels). */
export function renderNote(midi: number, rate = RATE): Float32Array {
  const f0 = hz(midi);
  const seconds = Math.min(3.4, Math.max(1.6, 3.6 - (midi - 41) * 0.035));
  const len = Math.floor(seconds * rate);
  const data = new Float32Array(len);
  let sum = 0;
  for (let n = 1; n <= 9; n++) {
    // Real strings are a touch sharp in their upper overtones.
    const f = f0 * n * Math.sqrt(1 + 0.0004 * n * n);
    if (f > Math.min(7000, rate * 0.45)) break;
    const amp = Math.exp(-0.34 * (n - 1)) / n ** 1.15;
    sum += amp;
    const fast = (1.5 + f0 / 420) * (1 + 0.45 * (n - 1));
    const slow = fast * 0.28;
    const w = (2 * Math.PI * f) / rate;
    const k = 2 * Math.cos(w);
    let y1 = Math.sin(-w);
    let y2 = Math.sin(-2 * w);
    const dFast = Math.exp(-fast / rate);
    const dSlow = Math.exp(-slow / rate);
    let eFast = amp * 0.72;
    let eSlow = amp * 0.28;
    for (let i = 0; i < len; i++) {
      const y = k * y1 - y2;
      y2 = y1;
      y1 = y;
      data[i] += y * (eFast + eSlow);
      eFast *= dFast;
      eSlow *= dSlow;
    }
  }
  const attack = Math.floor(0.007 * rate);
  const fade = Math.floor(0.12 * rate);
  for (let i = 0; i < len; i++) {
    let g = 1 / sum;
    if (i < attack) g *= 0.5 - 0.5 * Math.cos((Math.PI * i) / attack);
    if (i > len - fade) g *= (len - i) / fade;
    data[i] *= g;
  }
  return data;
}

function stringFor(midi: number): AudioBuffer {
  let buf = strings.get(midi);
  if (!buf) {
    const data = renderNote(midi);
    buf = ctx!.createBuffer(1, data.length, RATE);
    buf.getChannelData(0).set(data);
    strings.set(midi, buf);
  }
  return buf;
}

/** A small warm room: noise that dies away, duller as it goes. */
function roomEcho(c: AudioContext): AudioBuffer {
  const len = Math.floor(c.sampleRate * 2.1);
  const buf = c.createBuffer(2, len, c.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch);
    let low = 0;
    for (let i = 0; i < len; i++) {
      const t = i / len;
      low += (Math.random() * 2 - 1 - low) * (0.32 - 0.24 * t);
      d[i] = low * (1 - t) ** 3.2;
    }
  }
  return buf;
}

function build(): AudioContext | null {
  if (ctx) return ctx;
  const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  try {
    ctx = new Ctor();
    out = ctx.createGain();
    out.gain.value = 0.8;
    const soft = ctx.createDynamicsCompressor();
    soft.threshold.value = -16;
    soft.ratio.value = 4;
    const echo = ctx.createConvolver();
    echo.buffer = roomEcho(ctx);
    const wet = ctx.createGain();
    wet.gain.value = 0.3;
    out.connect(soft);
    out.connect(echo);
    echo.connect(wet);
    wet.connect(soft);
    soft.connect(ctx.destination);
  } catch {
    ctx = null;
  }
  return ctx;
}

const isOn = () => arcade().settings.piano;

/** Call from any touch: (re)starts the sound engine. Safe to call often. */
export function wakePiano(): Promise<void> {
  if (!isOn()) return Promise.resolve();
  const c = build();
  if (!c || c.state === 'running') return Promise.resolve();
  return c.resume().catch(() => undefined);
}

/** Work out the notes a game will need, a few at a time, before they're asked for. */
export function warmPiano(): () => void {
  let timer = 0;
  const todo = [...new Set(HARMONIES.flatMap((_, h) => [...Array.from({ length: 9 }, (_v, n) => lineNote(h, n)), ...lineChord(h, 9, true)]))];
  const next = () => {
    if (!isOn() || !build()) return;
    const midi = todo.shift();
    if (midi === undefined) return;
    stringFor(midi);
    timer = window.setTimeout(next, 30);
  };
  timer = window.setTimeout(next, 200);
  return () => window.clearTimeout(timer);
}

type Voice = { gain: GainNode; src: AudioBufferSourceNode };
let line: Voice[] = [];

function strike(midi: number, level: number, delay = 0): Voice | null {
  if (!ctx || !out || ctx.state !== 'running') return null;
  const at = ctx.currentTime + delay;
  const src = ctx.createBufferSource();
  src.buffer = stringFor(midi);
  // Softer notes are rounder, like a real hammer.
  const tone = ctx.createBiquadFilter();
  tone.type = 'lowpass';
  tone.frequency.value = 900 + level * 5200;
  const gain = ctx.createGain();
  gain.gain.value = level;
  src.connect(tone);
  tone.connect(gain);
  gain.connect(out);
  src.start(at);
  src.onended = () => gain.disconnect();
  return { gain, src };
}

/** A dot was added to (or taken off) the line: `step` is its place in it. */
export function playDot(harmony: number, step: number): void {
  if (!isOn()) return;
  const v = strike(lineNote(harmony, step), Math.min(0.5, 0.34 + step * 0.015));
  if (v) line.push(v);
}

/** The line was let go. Two dots stop dead; longer ones ring on into the chord. */
export function endLine(cutShort: boolean): void {
  if (cutShort && ctx) {
    const now = ctx.currentTime;
    for (const v of line) {
      v.gain.gain.setValueAtTime(v.gain.gain.value, now);
      v.gain.gain.setTargetAtTime(0, now, 0.035);
      try {
        v.src.stop(now + 0.3);
      } catch {
        /* already over */
      }
    }
  }
  line = [];
}

/** The new dots land: a rolled chord, fuller the longer the line was. */
export async function playChord(harmony: number, dots: number, loop: boolean, delay: number): Promise<void> {
  const notes = lineChord(harmony, dots, loop);
  if (!notes.length || !isOn()) return;
  // On iPhone the very first line may only just have woken the sound up.
  await wakePiano();
  const roll = loop ? 0.06 : 0.026;
  const level = Math.min(0.42, 0.26 + dots * 0.02);
  notes.forEach((midi, i) => strike(midi, i === 0 ? level * 1.1 : level * (1 - i * 0.05), delay + i * roll));
}

export function setPiano(on: boolean): void {
  arcade().setSetting('piano', on);
  if (on) void wakePiano();
  else endLine(true);
}
