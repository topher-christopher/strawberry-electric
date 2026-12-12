/**
 * The garden (v1.8): cut flowers for the vase and the orchid. Unlike the rest
 * of the decor these are *living*, so their state is stored (in the arcade
 * store's `garden`), and `tendGarden()` moves it forward.
 *
 * Flowers: one stem at a time. Games played while the vase is empty grow the
 * next stem (the rotation below; the evergreen bouquet takes longest). When it
 * is earned the flower's achievement resets so it can be earned again. Put in
 * the vase, a flower lasts its real-life vase life, wilting day by day, then
 * it's gone and the vase is empty again. Goals are about 2× each vase life at
 * ~25 games a day, so most of the time the vase is empty and she is working
 * toward the next flower. Progress pauses while a flower is blooming or a stem
 * is waiting.
 *
 * Orchid: grows only while it's out (on the TV or the plant shelf) and its
 * soil is moist; watering keeps it moist for `MOIST_DAYS`. Put away, nothing
 * happens. It never dies: a thirsty orchid just droops and stops growing.
 */

export type FlowerId = 'paperwhites' | 'red-rose' | 'christmas-rose' | 'amaryllis' | 'winter-bouquet';

export interface FlowerDef {
  id: FlowerId;
  name: string;
  emoji: string;
  /** Real-life vase life, in days. */
  lifeDays: number;
  /** Games played (while the vase is empty) to earn one. */
  goal: number;
  blurb: string;
}

export const FLOWERS: FlowerDef[] = [
  { id: 'paperwhites', name: 'Paperwhites', emoji: '🤍', lifeDays: 5, goal: 250, blurb: 'Little white winter narcissus. Sweet, and gone in about five days.' },
  { id: 'red-rose', name: 'Red Rose', emoji: '🌹', lifeDays: 7, goal: 350, blurb: 'A single long-stem red rose: a week in the vase.' },
  { id: 'christmas-rose', name: 'Christmas Rose', emoji: '🤍', lifeDays: 8, goal: 400, blurb: 'Hellebore, the winter rose: blush petals that hold for about eight days.' },
  { id: 'amaryllis', name: 'Amaryllis', emoji: '❤️', lifeDays: 10, goal: 500, blurb: 'A tall red amaryllis stem with big trumpets. Lasts about ten days.' },
  { id: 'winter-bouquet', name: 'Winter Bouquet', emoji: '🌲', lifeDays: 12, goal: 750, blurb: 'Pine sprigs, pinecones, red berries and white roses. The hardest to earn, and the longest lasting.' },
];

export const FLOWER_BY_ID = Object.fromEntries(FLOWERS.map((f) => [f.id, f])) as Record<FlowerId, FlowerDef>;

const DAY = 86_400_000;
/** Days the orchid's soil stays moist after a watering. */
export const MOIST_DAYS = 3;

export interface GardenState {
  /** Games played at the last tend (null until the vase is first owned). */
  mark: number | null;
  /** Games banked toward the next stem. */
  banked: number;
  /** Index in `FLOWERS` of the stem being worked toward. */
  next: number;
  /** Times each flower has been earned. */
  earned: Partial<Record<FlowerId, number>>;
  /** A stem waiting for the vase to come out. */
  stem: FlowerId | null;
  /** What's in the vase, and when it went in. */
  vase: { flower: FlowerId; at: number } | null;
  orchid: { growth: number; tick: number | null; watered: number | null };
  /** Pete the penguin has fallen over and is waiting to be picked up. */
  peteDown: boolean;
}

export function emptyGarden(): GardenState {
  return { mark: null, banked: 0, next: 0, earned: {}, stem: null, vase: null, orchid: { growth: 0, tick: null, watered: null }, peteDown: false };
}

export function cleanGarden(g: unknown): GardenState {
  const base = emptyGarden();
  if (!g || typeof g !== 'object') return base;
  const x = g as Partial<GardenState>;
  const isFlower = (v: unknown): v is FlowerId => FLOWERS.some((f) => f.id === v);
  return {
    mark: typeof x.mark === 'number' ? x.mark : null,
    banked: typeof x.banked === 'number' ? Math.max(0, x.banked) : 0,
    next: typeof x.next === 'number' ? Math.abs(Math.floor(x.next)) % FLOWERS.length : 0,
    earned: Object.fromEntries(Object.entries(x.earned ?? {}).filter(([k, v]) => isFlower(k) && typeof v === 'number')),
    stem: isFlower(x.stem) ? x.stem : null,
    vase: x.vase && isFlower(x.vase.flower) && typeof x.vase.at === 'number' ? { flower: x.vase.flower, at: x.vase.at } : null,
    orchid: {
      growth: typeof x.orchid?.growth === 'number' ? x.orchid.growth : 0,
      tick: typeof x.orchid?.tick === 'number' ? x.orchid.tick : null,
      watered: typeof x.orchid?.watered === 'number' ? x.orchid.watered : null,
    },
    peteDown: Boolean(x.peteDown),
  };
}

export type GardenEvent = { kind: 'earned'; flower: FlowerId } | { kind: 'placed'; flower: FlowerId } | { kind: 'wilted'; flower: FlowerId };

export interface TendInput {
  /** Lifetime games played. */
  plays: number;
  now: number;
  vaseOwned: boolean;
  /** The vase is out (TV top or plant shelf). */
  vaseShown: boolean;
  orchidShown: boolean;
}

/** How far a vase flower is through its life, 0 (fresh) → 1 (gone). */
export function bloomAge(vase: GardenState['vase'], now: number): number {
  if (!vase) return 1;
  return Math.max(0, (now - vase.at) / (FLOWER_BY_ID[vase.flower].lifeDays * DAY));
}

/** Whole days a vase flower has left (rounded up). */
export function daysLeft(vase: GardenState['vase'], now: number): number {
  if (!vase) return 0;
  return Math.max(0, Math.ceil((vase.at + FLOWER_BY_ID[vase.flower].lifeDays * DAY - now) / DAY));
}

/** Growth the orchid has put on since its last tick, given when it was last watered. */
function moistDays(orchid: GardenState['orchid'], now: number): number {
  if (orchid.tick === null || orchid.watered === null) return 0;
  const from = Math.max(orchid.tick, orchid.watered);
  const to = Math.min(now, orchid.watered + MOIST_DAYS * DAY);
  return to > from ? (to - from) / DAY : 0;
}

export function orchidThirsty(orchid: GardenState['orchid'], now: number): boolean {
  return orchid.watered === null || now > orchid.watered + MOIST_DAYS * DAY;
}

/** The orchid's growth right now (stored growth + what it has grown since the last tend while out). */
export function orchidGrowth(g: GardenState, now: number, shown: boolean): number {
  return g.orchid.growth + (shown ? moistDays(g.orchid, now) : 0);
}

/** Move the garden forward: wilting, banking progress, earning and placing stems, orchid growth. */
export function tendGarden(g: GardenState, input: TendInput): { garden: GardenState; events: GardenEvent[] } {
  const { plays, now } = input;
  const events: GardenEvent[] = [];
  let next: GardenState = { ...g, earned: { ...g.earned }, orchid: { ...g.orchid } };
  // Progress only counts for games played while nothing was blooming or waiting.
  const wasEmpty = !g.vase && !g.stem;
  if (next.vase && bloomAge(next.vase, now) >= 1) {
    events.push({ kind: 'wilted', flower: next.vase.flower });
    next.vase = null;
  }
  if (!input.vaseOwned) {
    next.mark = plays;
  } else {
    const delta = next.mark === null ? 0 : Math.max(0, plays - next.mark);
    next.mark = plays;
    if (wasEmpty) next.banked += delta;
    const want = FLOWERS[next.next];
    if (!next.stem && !next.vase && next.banked >= want.goal) {
      next.stem = want.id;
      next.earned[want.id] = (next.earned[want.id] ?? 0) + 1;
      next.banked = 0;
      next.next = (next.next + 1) % FLOWERS.length;
      events.push({ kind: 'earned', flower: want.id });
    }
    if (next.stem && !next.vase && input.vaseShown) {
      next.vase = { flower: next.stem, at: now };
      events.push({ kind: 'placed', flower: next.stem });
      next.stem = null;
    }
  }
  // The orchid only grows (or even notices time passing) while it's out.
  if (input.orchidShown) {
    next.orchid.growth += moistDays(next.orchid, now);
    next.orchid.tick = now;
  } else next.orchid.tick = null;
  return { garden: next, events };
}

/** Water the orchid (tend first so growth up to now is kept). */
export function waterOrchid(g: GardenState, now: number): GardenState {
  const growth = g.orchid.growth + moistDays(g.orchid, now);
  return { ...g, orchid: { growth, tick: now, watered: now } };
}

/** What the orchid looks like at a growth (days of happy growth). */
export function orchidStage(growth: number): { leaves: number; spike: number; buds: number; blooms: number; label: string } {
  const leaves = Math.min(5, 2 + Math.floor(growth / 4));
  const spike = Math.max(0, Math.min(1, (growth - 6) / 12));
  const blooms = growth < 20 ? 0 : Math.min(7, 1 + Math.floor((growth - 20) / 4));
  const buds = growth < 14 ? 0 : Math.max(0, Math.min(4, Math.floor((growth - 14) / 2.5)) - Math.max(0, blooms - 3));
  const label = blooms >= 7 ? 'In full bloom' : blooms > 0 ? `${blooms} bloom${blooms === 1 ? '' : 's'} open` : buds > 0 ? 'Buds coming' : spike > 0 ? 'Growing a flower spike' : 'Putting out leaves';
  return { leaves, spike, buds, blooms, label };
}
