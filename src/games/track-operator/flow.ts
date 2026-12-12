/**
 * Track Operator (CH 16; Next Train's "Flow" mode until v1.7) — a shift at a
 * busy interlocking.
 *
 * Trains come out of two tunnels at the top, run through a crossover (two
 * switches whose diagonals cross in a diamond), then a second, slow *recovery*
 * crossover, then a pair of platform switches, and stop at the platforms at
 * the bottom. Tap switches to send each train to its own line's platform; tap
 * a signal to hold trains. A train sent the wrong way at the first crossover
 * can still be saved at the recovery crossover: it crawls across (a speed
 * restriction), arrives late, and scores less, but it's no longer lost.
 *
 * Shifts: Short (20 trains) and Full (40 trains) end with a win at the goal,
 * or early after `WRONG_LIMIT` wrong platforms or a peak collision. Endless
 * runs until a peak collision or the player clocks out (25+ trains = a win).
 *
 * Off-peak trains are careful: they brake for red signals, for anything in
 * front of them, and give way at the diamond (younger trains yield to older
 * ones), so nothing can collide. Trains that come out at PEAK stop for red
 * signals and won't run into a train ahead on their own track, but they never
 * give way at the diamond or a merge: keeping those clear is on you, and a
 * collision involving a peak train ends the shift.
 *
 * Pure and deterministic: `tickFlow` returns a new state, and the spawn RNG
 * lives in the state.
 */
import type { Rng } from '@/utils/seededRandom';

export type Station = 'metro-center' | 'rosslyn';
export type Pt = [number, number]; // [across, along]

export interface Seg {
  id: string;
  pts: Pt[];
  len: number;
  /** Speed limit (the recovery crossover): trains crawl across and arrive late. */
  slow?: boolean;
  /** Fixed next segment, or a switch that picks it. */
  next?: string;
  switchId?: string;
  /** Platform index when this is a platform track. */
  platform?: number;
  /** Distance along the segment where a train stops to dwell. */
  stopAt?: number;
}

export interface SwitchDef {
  id: string;
  at: Pt;
  options: [string, string];
}

export interface SignalDef {
  id: string;
  seg: string;
  s: number;
  /** Where the signal head is drawn. */
  at: Pt;
}

export interface Layout {
  segs: Record<string, Seg>;
  switches: SwitchDef[];
  signals: SignalDef[];
  /** Line served by each platform. */
  platforms: number[];
  portals: { id: 'A' | 'B'; seg: string; at: Pt }[];
  name: string;
}

/* ------------------------------------------------------------------ */
/* Track layouts (across 0–60, along: tunnels at the top, platforms at  */
/* the bottom, about 0–100 on screen)                                   */
/* ------------------------------------------------------------------ */

const PLATFORM_STOP = 95;

function polyLen(pts: Pt[]): number {
  let l = 0;
  for (let i = 1; i < pts.length; i++) l += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  return l;
}

/** Distance along a polyline (monotonic in `along`) where it reaches `a`. */
function distToAlong(pts: Pt[], a: number): number {
  let d = 0;
  for (let i = 1; i < pts.length; i++) {
    const [x0, a0] = pts[i - 1];
    const [x1, a1] = pts[i];
    const l = Math.hypot(x1 - x0, a1 - a0);
    if (a <= a1) return d + l * ((a - a0) / (a1 - a0));
    d += l;
  }
  return d;
}

function seg(id: string, pts: Pt[], rest: Partial<Seg> = {}): Seg {
  const s: Seg = { id, pts, len: polyLen(pts), ...rest };
  if (s.platform !== undefined) s.stopAt = distToAlong(pts, PLATFORM_STOP);
  return s;
}

function buildLayout(station: Station): Layout {
  const four = station === 'metro-center';
  const segs: Seg[] = [
    // Tunnels → first crossover (switches JA / JB).
    seg('A0', [[18, -16], [18, 14]], { switchId: 'JA' }),
    seg('B0', [[42, -16], [42, 14]], { switchId: 'JB' }),
    seg('As', [[18, 14], [18, 30]], { next: 'A1' }),
    seg('Ad', [[18, 14], [42, 30]], { next: 'B1' }),
    seg('Bs', [[42, 14], [42, 30]], { next: 'B1' }),
    seg('Bd', [[42, 14], [18, 30]], { next: 'A1' }),
    // Recovery crossover (switches RA / RB): the diagonals are a slow order.
    seg('A1', [[18, 30], [18, 36]], { switchId: 'RA' }),
    seg('B1', [[42, 30], [42, 36]], { switchId: 'RB' }),
    seg('A2', [[18, 36], [18, 52]], { next: 'A3' }),
    seg('Ax', [[18, 36], [42, 52]], { next: 'B3', slow: true }),
    seg('B2', [[42, 36], [42, 52]], { next: 'B3' }),
    seg('Bx', [[42, 36], [18, 52]], { next: 'A3', slow: true }),
    // Platform switches (SA / SB).
    seg('A3', [[18, 52], [18, 60]], { switchId: 'SA' }),
    seg('B3', [[42, 52], [42, 60]], four ? { switchId: 'SB' } : { next: 'P3' }),
    seg('P1', [[18, 60], [8, 70], [8, 124]], { platform: 0 }),
    seg('P2', [[18, 60], [26, 70], [26, 124]], { platform: 1 }),
  ];
  if (four) {
    segs.push(seg('P3', [[42, 60], [34, 70], [34, 124]], { platform: 2 }));
    segs.push(seg('P4', [[42, 60], [52, 70], [52, 124]], { platform: 3 }));
  } else {
    segs.push(seg('P3', [[42, 60], [42, 124]], { platform: 2 }));
  }
  const switches: SwitchDef[] = [
    { id: 'JA', at: [18, 14], options: ['As', 'Ad'] },
    { id: 'JB', at: [42, 14], options: ['Bs', 'Bd'] },
    { id: 'RA', at: [18, 36], options: ['A2', 'Ax'] },
    { id: 'RB', at: [42, 36], options: ['B2', 'Bx'] },
    { id: 'SA', at: [18, 60], options: ['P1', 'P2'] },
  ];
  if (four) switches.push({ id: 'SB', at: [42, 60], options: ['P3', 'P4'] });
  const signals: SignalDef[] = [
    { id: 'sigA', seg: 'A0', s: distToAlong([[18, -16], [18, 14]], 9), at: [11, 9] },
    { id: 'sigB', seg: 'B0', s: distToAlong([[42, -16], [42, 14]], 9), at: [49, 9] },
    { id: 'sigA1', seg: 'A1', s: 2.5, at: [11, 32.5] },
    { id: 'sigB1', seg: 'B1', s: 2.5, at: [49, 32.5] },
  ];
  return {
    segs: Object.fromEntries(segs.map((s) => [s.id, s])),
    switches,
    signals,
    // Metro Center: Red, Orange, Blue, Silver. Rosslyn: Orange, Blue, Silver.
    platforms: four ? [0, 1, 2, 3] : [1, 2, 3],
    portals: [
      { id: 'A', seg: 'A0', at: [18, -2] },
      { id: 'B', seg: 'B0', at: [42, -2] },
    ],
    name: four ? 'Metro Center' : 'Rosslyn',
  };
}

const LAYOUTS: Record<Station, Layout> = { 'metro-center': buildLayout('metro-center'), rosslyn: buildLayout('rosslyn') };
export const layoutFor = (station: Station) => LAYOUTS[station];

/* ------------------------------------------------------------------ */
/* State                                                               */
/* ------------------------------------------------------------------ */

export const TRAIN_LEN = 9;
const BODY_STEP = 1.5;
const V_CAREFUL = 9;
const V_PEAK = 12;
/** The recovery crossover's speed restriction. */
export const V_SLOW = 3.6;
const ACCEL = 14;
const DECEL = 30;
const DWELL = 2.2;
const CLEAR_GAP = 2.4;
const CRASH_GAP = 1.6;
/** Off-peak, then peak, repeating (seconds). */
const FIRST_PEAK = 40;
const CYCLE = 70;
const PEAK_LEN = 25;

export interface FlowTrain {
  id: number;
  line: number;
  /** Segments travelled, the nose on the last. */
  path: string[];
  s: number;
  v: number;
  /** Seconds left at the platform (0 = not dwelling). */
  dwell: number;
  served: boolean;
  /** Came out at peak: doesn't brake for other trains. */
  peak: boolean;
  /** Took the slow recovery crossover: arrives late (fewer points). */
  late?: boolean;
}

export type ShiftMode = 'short' | 'full' | 'endless';
/** Trains a shift asks for (endless: clock out after this many for a win). */
export const SHIFT_GOALS: Record<ShiftMode, number> = { short: 20, full: 40, endless: 25 };
/** Wrong platforms that end a Short or Full shift (endless has no limit). */
export const WRONG_LIMIT = 5;
export type EndReason = 'goal' | 'crash' | 'strikes' | 'clockout';

export interface FlowState {
  mode: 'flow';
  shift: ShiftMode;
  station: Station;
  t: number;
  trains: FlowTrain[];
  switches: Record<string, 0 | 1>;
  /** Signal id → red? */
  red: Record<string, boolean>;
  next: { at: number; portal: 'A' | 'B'; line: number };
  seed: number;
  nextId: number;
  delivered: number;
  /** Of `delivered`: trains saved by the recovery crossover. */
  late: number;
  wrong: number;
  streak: number;
  bestStreak: number;
  score: number;
  over: boolean;
  crash: Pt | null;
  /** Shift clocked out by the player. */
  clockedOut: boolean;
  endReason: EndReason | null;
}

/** One Mulberry32 step on a seed kept in the state. */
function rand(seed: number): [number, number] {
  const a = (seed + 0x6d2b79f5) >>> 0;
  let t = a;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return [((t ^ (t >>> 14)) >>> 0) / 4294967296, a];
}

export function isPeak(t: number): boolean {
  return t >= FIRST_PEAK && (t - FIRST_PEAK) % CYCLE < PEAK_LEN;
}

/** Seconds until the next change between off-peak and peak. */
export function phaseLeft(t: number): number {
  if (t < FIRST_PEAK) return FIRST_PEAK - t;
  const into = (t - FIRST_PEAK) % CYCLE;
  return into < PEAK_LEN ? PEAK_LEN - into : CYCLE - into;
}

function spawnGap(t: number): number {
  return isPeak(t) ? Math.max(1.7, 2.6 - t * 0.003) : Math.max(3.8, 6.5 - t * 0.008);
}

function rollNext(state: { seed: number; t: number; station: Station }, from: number): { next: FlowState['next']; seed: number } {
  const lines = LAYOUTS[state.station].platforms;
  const [r1, s1] = rand(state.seed);
  const [r2, s2] = rand(s1);
  return { next: { at: from + spawnGap(from), portal: r1 < 0.5 ? 'A' : 'B', line: lines[Math.floor(r2 * lines.length)] }, seed: s2 };
}

export function createFlow(rng: Rng, station: Station, shift: ShiftMode = 'short'): FlowState {
  const seed = rng.int(1, 2 ** 31 - 1);
  const base = { seed, t: 0, station };
  const rolled = rollNext(base, -spawnGap(0) + 1.2);
  return {
    mode: 'flow',
    shift,
    station,
    t: 0,
    trains: [],
    switches: Object.fromEntries(LAYOUTS[station].switches.map((s) => [s.id, 0])) as Record<string, 0 | 1>,
    red: Object.fromEntries(LAYOUTS[station].signals.map((s) => [s.id, false])),
    next: rolled.next,
    seed: rolled.seed,
    nextId: 1,
    delivered: 0,
    late: 0,
    wrong: 0,
    streak: 0,
    bestStreak: 0,
    score: 0,
    over: false,
    crash: null,
    clockedOut: false,
    endReason: null,
  };
}

/* ------------------------------------------------------------------ */
/* Geometry along the track                                            */
/* ------------------------------------------------------------------ */

function pointOnSeg(sg: Seg, s: number): Pt {
  let d = Math.max(0, s);
  for (let i = 1; i < sg.pts.length; i++) {
    const [x0, a0] = sg.pts[i - 1];
    const [x1, a1] = sg.pts[i];
    const l = Math.hypot(x1 - x0, a1 - a0);
    if (d <= l || i === sg.pts.length - 1) {
      const f = l ? Math.min(1, d / l) : 0;
      return [x0 + (x1 - x0) * f, a0 + (a1 - a0) * f];
    }
    d -= l;
  }
  return sg.pts[sg.pts.length - 1];
}

/** The segment a train goes onto after `segId`, with the switches as set now. */
function nextSeg(L: Layout, switches: Record<string, 0 | 1>, segId: string): string | undefined {
  const sg = L.segs[segId];
  if (sg.next) return sg.next;
  if (sg.switchId) {
    const sw = L.switches.find((x) => x.id === sg.switchId)!;
    return sw.options[switches[sw.id] ?? 0];
  }
  return undefined;
}

/** A point `back` behind the nose (walking back through the train's path). */
export function trainPoint(L: Layout, t: FlowTrain, back: number): Pt {
  let i = t.path.length - 1;
  let s = t.s - back;
  while (s < 0 && i > 0) {
    i--;
    s += L.segs[t.path[i]].len;
  }
  return pointOnSeg(L.segs[t.path[i]], s);
}

export function bodyPoints(L: Layout, t: FlowTrain): Pt[] {
  const out: Pt[] = [];
  for (let b = 0; b <= TRAIN_LEN + 0.01; b += BODY_STEP) out.push(trainPoint(L, t, b));
  return out;
}

/** Points ahead of the nose along the route the switches would send it. */
function probe(L: Layout, switches: Record<string, 0 | 1>, t: FlowTrain, dist: number): Pt[] {
  const out: Pt[] = [];
  let segId = t.path[t.path.length - 1];
  let s = t.s;
  for (let d = 0.75; d <= dist; d += 0.75) {
    s += 0.75;
    while (s > L.segs[segId].len) {
      const n = nextSeg(L, switches, segId);
      if (!n) return out;
      s -= L.segs[segId].len;
      segId = n;
    }
    out.push(pointOnSeg(L.segs[segId], s));
  }
  return out;
}

/** The segments a train is on and will run onto within `dist`. */
function routeAhead(L: Layout, switches: Record<string, 0 | 1>, t: FlowTrain, dist: number): Set<string> {
  let segId = t.path[t.path.length - 1];
  const out = new Set([segId]);
  let left = dist - (L.segs[segId].len - t.s);
  while (left > 0) {
    const n = nextSeg(L, switches, segId);
    if (!n) break;
    out.add(n);
    left -= L.segs[n].len;
    segId = n;
  }
  return out;
}

/** Distance to the nearest stop ahead (red signal or platform), within `look`. */
function stopAhead(L: Layout, state: FlowState, t: FlowTrain, look: number): number {
  let best = Infinity;
  let segId = t.path[t.path.length - 1];
  let offset = -t.s; // distance from nose to the start of segId
  for (let hops = 0; hops < 4 && offset < look; hops++) {
    const sg = L.segs[segId];
    for (const sig of L.signals) {
      if (sig.seg === segId && state.red[sig.id]) {
        const d = offset + sig.s;
        if (d >= -0.01) best = Math.min(best, Math.max(0, d));
      }
    }
    if (sg.stopAt !== undefined && !(hops === 0 && t.served)) {
      const d = offset + sg.stopAt;
      if (d >= -0.01) best = Math.min(best, Math.max(0, d));
    }
    const n = nextSeg(L, state.switches, segId);
    if (!n) break;
    offset += sg.len;
    segId = n;
  }
  return best;
}

const near = (p: Pt, q: Pt, gap: number) => Math.abs(p[0] - q[0]) < gap && Math.abs(p[1] - q[1]) < gap && Math.hypot(p[0] - q[0], p[1] - q[1]) < gap;

/** Platforms reachable from each segment (for hints); `direct` skips the slow recovery diagonals. */
function reachable(L: Layout, segId: string, memo = new Map<string, Set<number>>(), direct = false): Set<number> {
  const hit = memo.get(segId);
  if (hit) return hit;
  const sg = L.segs[segId];
  const out = new Set<number>();
  if (direct && sg.slow) {
    memo.set(segId, out);
    return out;
  }
  if (sg.platform !== undefined) out.add(sg.platform);
  const nexts = sg.next ? [sg.next] : sg.switchId ? L.switches.find((x) => x.id === sg.switchId)!.options : [];
  nexts.forEach((n) => reachable(L, n, memo, direct).forEach((p) => out.add(p)));
  memo.set(segId, out);
  return out;
}

/** Can a train on `segId` still reach `platform` with the switches as they could be set? */
export function canStillReach(L: Layout, segId: string, platform: number): boolean {
  return reachable(L, segId).has(platform);
}

/* ------------------------------------------------------------------ */
/* Player actions                                                      */
/* ------------------------------------------------------------------ */

export function toggleSwitch(state: FlowState, id: string): FlowState {
  return { ...state, switches: { ...state.switches, [id]: state.switches[id] ? 0 : 1 } };
}

export function toggleSignal(state: FlowState, id: string): FlowState {
  return { ...state, red: { ...state.red, [id]: !state.red[id] } };
}

export function clockOut(state: FlowState): FlowState {
  return { ...state, over: true, clockedOut: true, endReason: 'clockout' };
}

/**
 * The switch that the first train heading the wrong way needs flipped. A
 * straight run to its platform beats the slow recovery crossover, which is
 * only suggested once the direct way is gone.
 */
export function flowHint(state: FlowState): string | null {
  const L = LAYOUTS[state.station];
  const any = new Map<string, Set<number>>();
  const direct = new Map<string, Set<number>>();
  for (const t of [...state.trains].filter((x) => !x.served).sort((a, b) => a.id - b.id)) {
    const want = L.platforms.indexOf(t.line);
    if (want < 0) continue;
    let segId = t.path[t.path.length - 1];
    for (let hops = 0; hops < 6; hops++) {
      const sg = L.segs[segId];
      if (sg.switchId) {
        const sw = L.switches.find((x) => x.id === sg.switchId)!;
        const set = state.switches[sw.id] ?? 0;
        const here = sw.options[set];
        const there = sw.options[set ? 0 : 1];
        if (!reachable(L, here, direct, true).has(want) && reachable(L, there, direct, true).has(want)) return sw.id;
        if (!reachable(L, here, any).has(want) && reachable(L, there, any).has(want)) return sw.id;
      }
      const n = nextSeg(L, state.switches, segId);
      if (!n) break;
      segId = n;
    }
  }
  return null;
}

/* ------------------------------------------------------------------ */
/* Simulation                                                          */
/* ------------------------------------------------------------------ */

export interface TickEvents {
  served: { line: number; ok: boolean; late: boolean; at: Pt }[];
  spawned: number;
}

/** A late (recovered) train scores this share of an on-time one. */
export const LATE_SHARE = 0.5;

function step(state: FlowState, dt: number, ev: TickEvents): FlowState {
  const L = LAYOUTS[state.station];
  const t = state.t + dt;
  let seed = state.seed;
  let next = state.next;
  let nextId = state.nextId;
  let { delivered, wrong, streak, bestStreak, score } = state;
  let late = state.late ?? 0;
  let endReason: EndReason | null = null;
  const bodies = new Map(state.trains.map((tr) => [tr.id, bodyPoints(L, tr)]));
  const moved: FlowTrain[] = [];

  for (const tr of state.trains) {
    let { v, s, dwell, served } = tr;
    let lateTrain = tr.late ?? false;
    let path = tr.path;
    if (dwell > 0) {
      dwell = Math.max(0, dwell - dt);
      moved.push({ ...tr, dwell });
      continue;
    }
    const vmax = tr.peak ? V_PEAK : V_CAREFUL;
    const here = L.segs[path[path.length - 1]];
    let target = here.slow ? Math.min(vmax, V_SLOW) : vmax;
    // Ease into the recovery crossover's speed restriction instead of slamming on the brakes.
    const ahead = nextSeg(L, state.switches, here.id);
    if (!here.slow && ahead && L.segs[ahead].slow) {
      const d = Math.max(0, here.len - tr.s);
      target = Math.min(target, Math.sqrt(V_SLOW * V_SLOW + 2 * DECEL * 0.5 * d));
    }
    // Brake for red signals and the platform stop.
    const look = (v * v) / (2 * DECEL) + 6;
    const stop = stopAhead(L, state, tr, look);
    if (stop < Infinity) target = Math.min(target, Math.sqrt(2 * DECEL * Math.max(0, stop - 0.02)));
    // Brake for other trains. Careful (off-peak) trains give way to anything
    // (nose to nose at the diamond, the younger one waits). Peak trains only
    // brake for a train on their own track ahead (no rear-ending in a queue
    // at a red signal), never at the diamond or a merge.
    {
      const route = tr.peak ? routeAhead(L, state.switches, tr, 14) : null;
      const pts = probe(L, state.switches, tr, (v * v) / (2 * DECEL) + 3.5);
      outer: for (const other of state.trains) {
        if (other.id === tr.id) continue;
        if (route && !other.path.some((id) => route.has(id))) continue;
        const body = bodies.get(other.id)!;
        for (const p of pts) {
          for (let k = 0; k < body.length; k++) {
            if (near(p, body[k], CLEAR_GAP) && (route || other.id < tr.id || k > 1)) {
              target = 0;
              break outer;
            }
          }
        }
      }
    }
    v = v < target ? Math.min(target, v + ACCEL * dt) : Math.max(target, v - DECEL * dt);
    let ds = v * dt;
    if (stop < Infinity) ds = Math.min(ds, Math.max(0, stop));
    s += ds;
    // Move onto the next segments.
    let segId = path[path.length - 1];
    let gone = false;
    while (s > L.segs[segId].len) {
      const n = nextSeg(L, state.switches, segId);
      if (!n) {
        if (s - TRAIN_LEN > L.segs[segId].len) gone = true;
        break;
      }
      s -= L.segs[segId].len;
      segId = n;
      path = [...path.slice(-3), n];
      if (L.segs[n].slow) lateTrain = true;
    }
    if (gone) continue;
    // Arriving at a platform: dwell, then score.
    const sg = L.segs[segId];
    if (sg.stopAt !== undefined && !served && s >= sg.stopAt - 0.02 && v < 0.5) {
      served = true;
      dwell = DWELL;
      v = 0;
      const ok = L.platforms[sg.platform!] === tr.line;
      if (ok) {
        delivered++;
        streak++;
        bestStreak = Math.max(bestStreak, streak);
        const base = (tr.peak ? 150 : 100) + 10 * Math.min(streak, 20);
        // Saved by the recovery crossover: on the right platform, just late.
        score += lateTrain ? Math.round(base * LATE_SHARE) : base;
        if (lateTrain) late++;
        if (state.shift !== 'endless' && delivered >= SHIFT_GOALS[state.shift]) endReason = 'goal';
      } else {
        wrong++;
        streak = 0;
        if (state.shift !== 'endless' && wrong >= WRONG_LIMIT) endReason = 'strikes';
      }
      ev.served.push({ line: tr.line, ok, late: ok && lateTrain, at: pointOnSeg(sg, s) });
    }
    moved.push({ ...tr, v, s, dwell, served, path, late: lateTrain });
  }

  // Spawn when the tunnel mouth is clear.
  let trains = moved;
  if (t >= next.at) {
    const portal = L.portals.find((p) => p.id === next.portal)!;
    const mouthBusy = trains.some((tr) => bodyPoints(L, tr).some(([x, a]) => Math.abs(x - portal.at[0]) < 1 && a < -16 + TRAIN_LEN + 4));
    if (!mouthBusy) {
      trains = [...trains, { id: nextId++, line: next.line, path: [portal.seg], s: 0, v: isPeak(t) ? V_PEAK : V_CAREFUL, dwell: 0, served: false, peak: isPeak(t) }];
      ev.spawned++;
      const rolled = rollNext({ seed, t, station: state.station }, t);
      next = rolled.next;
      seed = rolled.seed;
    }
  }

  // Collisions only count when a peak train is involved.
  let crash: Pt | null = null;
  const fresh = trains.map((tr) => ({ tr, body: bodyPoints(L, tr) }));
  for (let i = 0; i < fresh.length && !crash; i++) {
    for (let j = i + 1; j < fresh.length && !crash; j++) {
      if (!fresh[i].tr.peak && !fresh[j].tr.peak) continue;
      for (const p of fresh[i].body) {
        const q = fresh[j].body.find((x) => near(p, x, CRASH_GAP));
        if (q) {
          crash = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
          break;
        }
      }
    }
  }

  if (crash) endReason = 'crash';
  return { ...state, t, trains, seed, next, nextId, delivered, late, wrong, streak, bestStreak, score, over: Boolean(crash) || endReason !== null, crash, endReason };
}

/** Advance the shift by `dt` seconds (in small sub-steps). */
export function tickFlow(state: FlowState, dt: number): { next: FlowState; events: TickEvents } {
  const events: TickEvents = { served: [], spawned: 0 };
  let s = state;
  let left = Math.min(dt, 0.25);
  while (left > 1e-6 && !s.over) {
    const h = Math.min(left, 1 / 30);
    s = step(s, h, events);
    left -= h;
  }
  return { next: s, events };
}

export const flowOver = (s: FlowState) => s.over;
