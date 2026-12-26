/**
 * Room decor catalog: names, room spots and equip rules. What unlocks each
 * item lives in `milestones.ts`; unlocks are *derived* from play progress
 * (never stored), so they can never drift out of sync with the stats.
 */
import {
  ALANI_IDS,
  HANGER_IDS,
  LAVA_IDS,
  POSTER_IDS,
  TOPPER_IDS,
  WALLPAPER_IDS,
  isWideTopper,
  type AlaniId,
  type HangerId,
  type LavaId,
  type PosterId,
  type TopperId,
  type WallpaperId,
} from './artManifest';
import { EARNED_ICON_IDS, FREE_ICON_IDS, PROFILE_ICON_NAMES, isFreeIcon, type EarnedIconId, type ProfileIconId } from './profileIcons';
import { isFor, PROFILES, type ProfileId, type ProfileState } from './profiles';
import { MILESTONES, milestoneDone, seasonMissed, timesEarned, type Milestone } from './milestones';
import type { ProgressSummary } from './progress';
import { seasonState } from './seasons';

export type { ProgressSummary } from './progress';
export { isWideTopper };

export interface DecorItem<Id extends string> {
  id: Id;
  name: string;
}

/* ------------------------------------------------------------------ */
/* Room layout: spots                                                  */
/* ------------------------------------------------------------------ */

export const WALL_STRING_IDS = ['photos', 'waluigi', 'holiday', 'snowflakes', 'stockings', 'none'] as const;
export type WallStringId = (typeof WALL_STRING_IDS)[number];

export interface DecorState {
  posterLeft: PosterId | null;
  posterRight: PosterId | null;
  /** Back posters (higher on the wall, further in). */
  posterLeft2: PosterId | null;
  posterRight2: PosterId | null;
  /** TV top, left spot. */
  topper: TopperId | null;
  /** TV top, right spot. */
  topper2: TopperId | null;
  /** The vase has its own place at the end of the TV, beside any toppers (v1.12). */
  vaseOnTv: boolean;
  /** What hangs across the top of the wall (`none` = bare). */
  wallString: WallStringId;
  /** `null` = the room's own wall (follows Late-Night / Afternoon lighting). */
  wallpaper: WallpaperId | null;
  /** Centre of the wall, above the TV. */
  hanger: HangerId | null;
  /** Alani Nu cans shown on the can topper. */
  alaniFlavors: AlaniId[];
  lavaColor: LavaId;
  /** What stands on the Plant Shelf hanger (v1.8). */
  shelfPlant: ShelfPlant;
}

export type PosterSlot = 'posterLeft' | 'posterRight' | 'posterLeft2' | 'posterRight2';
export type TopperSlot = 'topper' | 'topper2';
export type DecorSlot = PosterSlot | TopperSlot | 'wallString' | 'wallpaper' | 'hanger';

export const POSTER_SLOTS: PosterSlot[] = ['posterLeft', 'posterRight', 'posterLeft2', 'posterRight2'];
export const TOPPER_SLOTS: TopperSlot[] = ['topper', 'topper2'];
export const DECOR_SLOTS: DecorSlot[] = [...POSTER_SLOTS, ...TOPPER_SLOTS, 'hanger', 'wallpaper', 'wallString'];

export const SLOT_LABELS: Record<DecorSlot, string> = {
  posterLeft: 'Front Left',
  posterRight: 'Front Right',
  posterLeft2: 'Back Left',
  posterRight2: 'Back Right',
  topper: 'TV Top Left',
  topper2: 'TV Top Right',
  wallString: 'String',
  wallpaper: 'Wallpaper',
  hanger: 'Wall Hanger',
};

export function defaultDecor(): DecorState {
  return {
    posterLeft: 'poster-right-1',
    posterRight: 'poster-baby-goats',
    posterLeft2: null,
    posterRight2: null,
    topper: 'topper-cans',
    topper2: null,
    vaseOnTv: false,
    wallString: 'snowflakes',
    wallpaper: null,
    hanger: 'hang-clock',
    alaniFlavors: [...ALANI_IDS],
    lavaColor: 'pink',
    shelfPlant: 'orchid',
  };
}

/* ------------------------------------------------------------------ */
/* Collectibles                                                        */
/* ------------------------------------------------------------------ */

const items = <Id extends string>(ids: readonly Id[], names: Record<Id, string>): DecorItem<Id>[] => ids.map((id) => ({ id, name: names[id] }));

export const POSTERS = items<PosterId>(POSTER_IDS, {
  'poster-right-1': 'Strawberry Wave',
  'poster-baby-goats': 'Baby Goats',
  'poster-christmas': "Merry & Bright '26",
  'poster-mario-bros': 'Mario Bros. Pixel',
  'poster-sonic': 'Sonic Pinball',
  'poster-mario-party': 'Mario Party',
  'poster-mario-kart': 'Mario Kart',
  'poster-waluigi': 'Classic',
  'poster-waluigi-time': 'Waluigi Time',
  'poster-dk-jamboree': 'DK Jamboree',
  'poster-jurassic-park': 'Sunset Rex',
  'poster-jurassic-amber': 'Amber',
  'poster-487': '487',
  'poster-twilight': 'Twilight',
  'poster-new-moon': 'New Moon',
  'poster-eclipse': 'Eclipse',
  'poster-breaking-dawn': 'Breaking Dawn',
  'poster-noah-kahn': 'Noah Kahn',
  'poster-red-rocks': 'Red Rocks',
  'poster-alani': 'Alani Nu',
  'poster-haystack': 'Haystack Rock',
  'poster-chapman': 'Chapman: Paws Up!',
  'poster-chrysler': 'Chrysler Building',
  'poster-nyc-brooklyn': 'Brooklyn Bridge',
  'poster-nyc-lindustrie': "L'Industrie Pizza",
  'poster-tillamook': 'Cheddar',
  'poster-tillamook-scoop': 'Ice Cream',
  'poster-wallace-gromit': 'Wallace & Gromit',
  'poster-vetter': 'Vote Vetter',
  'poster-bcn-sagrada': 'Sagrada Família',
  'poster-bcn-guell': 'Park Güell',
  'poster-bcn-gothic': 'Gothic Quarter',
  'poster-svq-alcazar': 'Royal Alcázar',
  'poster-svq-flamenco': 'Flamenco',
  'poster-svq-cathedral': 'Cathedral',
  'poster-svq-betis': 'Real Betis',
  'poster-porto-douro': 'Douro Valley',
  'poster-porto-bridges': 'The Bridges',
  'poster-lisbon-nata': 'Pastéis de Nata',
  'poster-lisbon-tram': 'The Tram',
  'poster-sardines': 'Sardines',
  'poster-monk-sleepy': 'Sleepy Monk',
  'poster-monk-roast': 'Monastery Arch',
  'poster-newyear': 'Hello 2027',
  'poster-mt-bachelor': 'Mt. Bachelor',
  'poster-sb-flowers': 'Sky Flowers',
  'poster-sb-balloon': 'Free Balloon Day',
  'poster-sb-frycook': 'Fry Cook Games',
  'poster-sb-imagination': 'Imagination',
  'poster-sb-jellyfish': 'Jellyfish Fields',
  'poster-bb-employee': 'Employee of the Month',
  'poster-bb-weenie': "Weenie Hut Jr's",
  'poster-bb-spitoon': 'Salty Spitoon',
  'poster-bb-pineapple': 'Pineapple House',
  'poster-bb-goofy': "Goofy Goober's",
  'poster-sb-patrick': 'Oh Boy, 3 AM',
  'poster-slaughterhouse': 'Slaughterhouse-Five',
  'poster-flipturn': 'flipturn',
  'poster-arcy-drive': 'Arcy Drive',
  'poster-djo': 'Djo',
  'poster-hippo-campus': 'Hippo Campus',
  'poster-dingo': 'Yellow-Dog Dingo',
  'poster-xray-elbow': 'Elbow',
  'poster-xray-ankle': 'Ankle',
  'poster-christmas-carol': "A Christmas Carol at Ford's",
  'poster-astoria-fishermen': 'Fighting Fishermen',
  'poster-astoria-sealions': 'Sea Lion Docks',
  'poster-luray': 'Luray Caverns',
  'poster-zenon': 'Zenon: Girl of the 21st Century',
  'poster-tesla-coast': 'The Long Way Home',
  'poster-tesla-cybertruck': 'Cybertruck',
  'poster-tesla-charge': 'Fully Charged',
  'poster-tesla-space': "Don't Panic",
  'poster-golden': 'Good Dog',
  'poster-golden-beach': 'Best Day Ever',
  'poster-mississippi': 'Mississippi',
  'poster-ole-miss': 'Ole Miss Rebels',
  'poster-blue-crab': 'Maryland Blue Crab',
});

export interface PosterFamily {
  id: string;
  name: string;
  variants: PosterId[];
}

/**
 * Posters as they appear in Decorate: related designs share one card with a
 * pull-out drawer. Each design is still earned on its own.
 */
const FAMILY_GROUPS: PosterFamily[] = [
  { id: 'barcelona', name: 'Barcelona', variants: ['poster-bcn-sagrada', 'poster-bcn-guell', 'poster-bcn-gothic'] },
  { id: 'sevilla', name: 'Sevilla', variants: ['poster-svq-alcazar', 'poster-svq-flamenco', 'poster-svq-cathedral', 'poster-svq-betis'] },
  { id: 'porto', name: 'Porto', variants: ['poster-porto-douro', 'poster-porto-bridges'] },
  { id: 'lisbon', name: 'Lisbon', variants: ['poster-lisbon-nata', 'poster-lisbon-tram'] },
  { id: 'sleepy-monk', name: 'Sleepy Monk', variants: ['poster-monk-sleepy', 'poster-monk-roast'] },
  { id: 'new-york', name: 'New York', variants: ['poster-chrysler', 'poster-nyc-brooklyn', 'poster-nyc-lindustrie'] },
  { id: 'twilight', name: 'Twilight Saga', variants: ['poster-twilight', 'poster-new-moon', 'poster-eclipse', 'poster-breaking-dawn'] },
  { id: 'tillamook', name: 'Tillamook', variants: ['poster-tillamook', 'poster-tillamook-scoop'] },
  { id: 'waluigi', name: 'Waluigi', variants: ['poster-waluigi', 'poster-waluigi-time'] },
  { id: 'jurassic', name: 'Jurassic Park', variants: ['poster-jurassic-park', 'poster-jurassic-amber'] },
  { id: 'spongebob', name: 'SpongeBob', variants: ['poster-sb-flowers', 'poster-sb-balloon', 'poster-sb-imagination', 'poster-bb-employee', 'poster-bb-pineapple', 'poster-sb-patrick'] },
  { id: 'bikini-bottom', name: 'Bikini Bottom', variants: ['poster-sb-frycook', 'poster-sb-jellyfish', 'poster-bb-weenie', 'poster-bb-spitoon', 'poster-bb-goofy'] },
  // v1.8: Red Rocks joins the new concert posters.
  { id: 'concerts', name: 'Concerts', variants: ['poster-red-rocks', 'poster-flipturn', 'poster-arcy-drive', 'poster-djo', 'poster-hippo-campus'] },
  { id: 'x-rays', name: 'X-Rays', variants: ['poster-xray-elbow', 'poster-xray-ankle'] },
  { id: 'tesla', name: 'Tesla', variants: ['poster-tesla-coast', 'poster-tesla-cybertruck', 'poster-tesla-charge', 'poster-tesla-space'] },
  { id: 'golden', name: 'Golden Retrievers', variants: ['poster-golden', 'poster-golden-beach'] },
  { id: 'astoria', name: 'Astoria', variants: ['poster-astoria-fishermen', 'poster-astoria-sealions'] },
];

/** Every family in shelf order; a poster with no relatives is a family of one. */
export const POSTER_FAMILIES: PosterFamily[] = POSTERS.reduce<PosterFamily[]>((list, poster) => {
  const family = FAMILY_GROUPS.find((f) => f.variants.includes(poster.id));
  if (!family) list.push({ id: poster.id, name: poster.name, variants: [poster.id] });
  else if (!list.includes(family)) list.push(family);
  return list;
}, []);

/** `Barcelona: Park Güell` for a design with relatives, otherwise just its name. */
export function posterTitle(id: PosterId): string {
  const name = POSTERS.find((p) => p.id === id)?.name ?? id;
  const family = FAMILY_GROUPS.find((f) => f.variants.includes(id));
  return family && family.name !== name ? `${family.name}: ${name}` : name;
}

export const TOPPERS = items<TopperId>(TOPPER_IDS, {
  'topper-cans': 'Alani Nu Cans',
  'topper-1': 'Bunny-Ear Antenna',
  'topper-2': 'Lava Lamp',
  'topper-xmas-tree': "Charlie Brown Tree '26",
  'topper-camera': 'Film Camera',
  'topper-polaroid': 'Polaroid Camera',
  'topper-dinos': 'Dino Figurines',
  'topper-beanies': 'Beanie Babies',
  'topper-gamecube': 'GameCube',
  'topper-haystack': 'Haystack Rock Frame',
  'topper-chrysler': 'Mini Chrysler Building',
  'topper-tillamook': 'Empty Tillamook Carton',
  'topper-pizza': "L'Industrie Pizza Box",
  'topper-monk-cup': 'Sleepy Monk Cup',
  'topper-sardines': 'Tin of Sardines',
  'topper-newyear': "Midnight Toast '27",
  'topper-slaughterhouse': 'Slaughterhouse-Five Book',
  'topper-waluigi': 'Waluigi Figure',
  'topper-shy-guy': 'Shy Guy Figure',
  'topper-mario-kart': 'Kart Racer',
  'topper-banana': 'Banana Peel',
  'topper-snowglobe-26': "Snow Globe '26",
  'topper-snowglobe-village-26': "Snow Globe Winter Village '26",
  'topper-vase': 'Vase & Flowers',
  'topper-orchid': 'Orchid',
  'topper-pete': 'Pete the Penguin',
  'topper-tesla': 'Little Red Tesla',
  'topper-cybertruck': 'Mini Cybertruck',
  'topper-supercharger': 'Mini Supercharger',
  'topper-golden': 'Golden Retriever',
  'topper-blue-crab': 'Maryland Blue Crab',
});

/** Living decor: the vase (earned flowers) and the orchid (grows when watered). */
export const PLANT_TOPPERS: readonly TopperId[] = ['topper-vase', 'topper-orchid'];
export type ShelfPlant = 'vase' | 'orchid';
export const PLANT_OF: Record<ShelfPlant, TopperId> = { vase: 'topper-vase', orchid: 'topper-orchid' };

export const ALANI_FLAVORS: (DecorItem<AlaniId> & { body: string; band: string; flavor: string })[] = [
  { id: 'alani-witches-brew', name: "Witch's Brew", flavor: "WITCH'S BREW", body: '#4fc238', band: '#e2ffd6' },
  { id: 'alani-shaved-ice', name: 'Hawaiian Shaved Ice', flavor: 'SHAVED ICE', body: '#8b52d9', band: '#eee0ff' },
  { id: 'alani-pink-slush', name: 'Pink Slush', flavor: 'PINK SLUSH', body: '#ff6fae', band: '#ffe3ef' },
];

export const LAVA_COLORS: (DecorItem<LavaId> & { glass: [string, string]; wax: [string, string] })[] = [
  { id: 'pink', name: 'Strawberry Pink', glass: ['#ffb3d1', '#ff5e9a'], wax: ['#ffe66d', '#ffd23f'] },
  { id: 'lavender', name: 'Lavender', glass: ['#e4d4ff', '#a77de8'], wax: ['#fff0ff', '#f7b8ee'] },
  { id: 'ocean', name: 'Ocean Blue', glass: ['#a8e4ff', '#2f7fd6'], wax: ['#c9fff0', '#5ff0c8'] },
  { id: 'slime', name: 'Slime Green', glass: ['#d6ffb0', '#4fb83c'], wax: ['#fffbb0', '#e9ff3d'] },
  { id: 'sunset', name: 'Sunset Orange', glass: ['#ffd9a0', '#ff6a3d'], wax: ['#ff4f8b', '#e0245e'] },
];

export const WALL_STRINGS = items<WallStringId>(WALL_STRING_IDS, {
  photos: 'Cozy Strings',
  waluigi: "Waluigi's Decor",
  holiday: "Christmas Bulbs '26",
  snowflakes: 'Snowflakes',
  stockings: "Hung Stockings '26",
  none: 'Bare Wall',
});

export const WALLPAPERS = items<WallpaperId>(WALLPAPER_IDS, {
  'wp-lavender': 'Lavender',
  'wp-sage': 'Sage',
  'wp-strawberry': 'Strawberry Patch',
  'wp-wood': 'Basement Paneling',
  'wp-mario': 'Pixel Mario World',
  'wp-cannon-beach': 'Cannon Beach',
  'wp-red-rocks': 'Red Rocks Dusk',
  'wp-cheddar': 'Cheddar Wheel',
  'wp-twilight': 'Douglas Fir under Northern Lights',
  'wp-candy-cane': "Candy Cane Wrap '26",
  'wp-waluigi': 'Waluigi Zigzag',
  'wp-newyear': "Midnight Fireworks '27",
  'wp-flowers': 'Sky Flowers',
  'wp-bamboo': 'Tiki Bamboo',
  'wp-night-drive': 'Night Drive',
  'wp-paws': 'Paws & Tennis Balls',
});

export const HANGERS = items<HangerId>(HANGER_IDS, {
  'hang-clock': 'Wall Clock',
  'hang-berry-neon': 'Strawberry Neon',
  'hang-hoop': 'Mini Hoop',
  'hang-record': 'Vinyl Record',
  'hang-wahh-neon': 'WAHH Neon',
  'hang-vetter': 'Vote Vetter Pennant',
  'hang-cheese-neon': 'Neon Cheese',
  'hang-disco': 'Disco Ball',
  'hang-newyear': 'Neon 2027',
  'hang-xmas-countdown-26': "Christmas Countdown '26",
  'hang-stitch-so-it-goes': 'Cross-Stitch: So It Goes',
  'hang-stitch-jan-4': 'Cross-Stitch: January 4th',
  'hang-krusty-window': 'Krusty Krab Kitchen Window',
  'hang-shot-glasses': 'Shot Glass Shelf',
  'hang-plant-shelf': 'Plant Shelf',
  'hang-tesla-neon': 'Tesla Neon',
  'hang-paw-neon': 'Good Dog Neon',
});

export type DecorId = PosterId | TopperId | AlaniId | Exclude<WallStringId, 'none'> | WallpaperId | HangerId | EarnedIconId;
export type DecorKind = 'poster' | 'topper' | 'alani' | 'string' | 'wallpaper' | 'hanger' | 'icon';

export interface Collectible {
  id: DecorId;
  name: string;
  kind: DecorKind;
}

/** Was this item made for this person? (Items without an audience are for everyone.) */
export function isMine(id: DecorId, who: ProfileId | null | undefined): boolean {
  return isFor(milestoneFor(id)?.audience, who);
}

/** Every collectible this person can have. */
export const collectiblesFor = (who: ProfileId | null | undefined): Collectible[] => allCollectibles().filter((c) => isMine(c.id, who));

/** The posters in Decorate, leaving out designs made for somebody else. */
export const posterFamiliesFor = (who: ProfileId | null | undefined): PosterFamily[] =>
  POSTER_FAMILIES.map((f) => ({ ...f, variants: f.variants.filter((v) => isMine(v, who)) })).filter((f) => f.variants.length > 0);

/** Every collectible there is (the can topper is collected one flavor at a time). */
export function allCollectibles(): Collectible[] {
  const tag = (kind: DecorKind) => (i: DecorItem<string>) => ({ id: i.id as DecorId, name: i.name, kind });
  return [
    ...POSTERS.map((p) => ({ id: p.id as DecorId, name: posterTitle(p.id), kind: 'poster' as const })),
    ...TOPPERS.filter((t) => t.id !== 'topper-cans').map(tag('topper')),
    ...ALANI_FLAVORS.map((f) => ({ id: f.id as DecorId, name: `Alani ${f.name}`, kind: 'alani' as const })),
    ...HANGERS.map(tag('hanger')),
    ...WALLPAPERS.map(tag('wallpaper')),
    ...WALL_STRINGS.filter((w) => w.id !== 'none').map(tag('string')),
    ...EARNED_ICON_IDS.map((id) => ({ id, name: PROFILE_ICON_NAMES[id], kind: 'icon' as const })),
  ];
}

/* ------------------------------------------------------------------ */
/* Unlocks                                                             */
/* ------------------------------------------------------------------ */

let rewardIndex: Map<string, Milestone> | null = null;

/** The milestone that grants an item. */
export function milestoneFor(id: DecorId): Milestone | undefined {
  rewardIndex ??= new Map(MILESTONES.flatMap((m) => m.rewards.map((r) => [r, m] as const)));
  return rewardIndex.get(id);
}

export function slotMilestone(slot: DecorSlot): Milestone | undefined {
  return MILESTONES.find((m) => m.slots?.includes(slot));
}

export function isSlotOpen(slot: DecorSlot, p: ProgressSummary): boolean {
  const m = slotMilestone(slot);
  return !m || milestoneDone(m, p);
}

export function isOwned(id: DecorId | 'none', p: ProgressSummary): boolean {
  if (id === 'none') return true;
  if (id === 'topper-cans') return ALANI_FLAVORS.some((f) => isOwned(f.id, p));
  const m = milestoneFor(id);
  return m ? milestoneDone(m, p) : false;
}

/** Profile icons: four are free, the rest are earned. */
export const ownsIcon = (id: ProfileIconId, p: ProgressSummary): boolean => isFreeIcon(id) || isOwned(id as EarnedIconId, p);
export const iconsFor = (who: ProfileId | null | undefined): ProfileIconId[] => [...FREE_ICON_IDS, ...EARNED_ICON_IDS.filter((id) => isMine(id, who))];
/** The badge next to a name: the chosen one while it's owned, else that person's starter. */
export function shownIcon(profile: ProfileState, p: ProgressSummary): ProfileIconId {
  if (profile.icon && ownsIcon(profile.icon, p)) return profile.icon;
  return profile.id ? PROFILES[profile.id].icon : 'icon-strawberry';
}

/** How many of a poster can hang at once: one per time its milestone was earned. */
export function posterCopies(id: PosterId, p: ProgressSummary): number {
  const m = milestoneFor(id);
  return m ? Math.min(POSTER_SLOTS.length, timesEarned(m, p)) : 0;
}

export interface NextCopy {
  /** Copies already earned. */
  have: number;
  /** Progress counted so far, and where the next copy lands. */
  current: number;
  target: number;
  unit: string;
}

/** What it takes to hang one more of an owned poster (null when locked, maxed or the season is over). */
export function nextCopy(id: PosterId, p: ProgressSummary): NextCopy | null {
  const m = milestoneFor(id);
  if (!m || seasonMissed(m, p)) return null;
  const have = timesEarned(m, p);
  if (have === 0 || have >= POSTER_SLOTS.length) return null;
  if (m.season && seasonState(m.season, p.today) === 'over') return null;
  const target = m.target + have * (m.repeat ?? m.target);
  // Some counters have a ceiling (e.g. "all 9 tapes"), so there is no further copy to chase.
  if (m.cap !== undefined && target > m.cap) return null;
  return { have, current: Math.min(m.value(p), target), target, unit: m.unit };
}

/** Flavors the can topper shows: the chosen ones you own (or everything owned if none of them are). */
export function shownFlavors(decor: DecorState, p: ProgressSummary): AlaniId[] {
  const owned = ALANI_IDS.filter((f) => isOwned(f, p));
  const picked = owned.filter((f) => decor.alaniFlavors.includes(f));
  return picked.length ? picked : owned;
}

/**
 * What is actually on show: locked spots and locked items are left out, and a
 * poster only appears as many times as copies have been earned.
 */
export function visibleDecor(decor: DecorState, p: ProgressSummary): DecorState {
  const open = (slot: DecorSlot) => isSlotOpen(slot, p);
  const out: DecorState = { ...decor };
  const used = new Map<PosterId, number>();
  for (const slot of POSTER_SLOTS) {
    const id = decor[slot];
    const count = id ? (used.get(id) ?? 0) : 0;
    if (id && open(slot) && count < posterCopies(id, p)) used.set(id, count + 1);
    else out[slot] = null;
  }
  for (const slot of TOPPER_SLOTS) {
    const id = decor[slot];
    if (!id || !open(slot) || !isOwned(id, p)) out[slot] = null;
  }
  // A wide topper needs both halves (both spots open and the same id in each), or it isn't shown.
  for (const slot of TOPPER_SLOTS) {
    if (isWideTopper(out[slot]) && out.topper !== out.topper2) out[slot] = null;
  }
  if (!open('wallString') || !isOwned(decor.wallString, p)) out.wallString = 'none';
  if (!decor.wallpaper || !open('wallpaper') || !isOwned(decor.wallpaper, p)) out.wallpaper = null;
  if (!decor.hanger || !open('hanger') || !isOwned(decor.hanger, p)) out.hanger = null;
  out.vaseOnTv = decor.vaseOnTv && isOwned('topper-vase', p);
  out.alaniFlavors = shownFlavors(decor, p);
  return out;
}

/**
 * The plant on the Plant Shelf: the chosen one, unless it's already up on the
 * TV (each plant is one object), then the other one if it's owned; else none.
 */
export function shelfPlantShown(shown: DecorState, p: ProgressSummary): ShelfPlant | null {
  if (shown.hanger !== 'hang-plant-shelf') return null;
  const onTv = (plant: ShelfPlant) => (plant === 'vase' ? shown.vaseOnTv : shown.topper === PLANT_OF[plant] || shown.topper2 === PLANT_OF[plant]);
  const usable = (plant: ShelfPlant) => isOwned(PLANT_OF[plant], p) && !onTv(plant);
  const other: ShelfPlant = shown.shelfPlant === 'vase' ? 'orchid' : 'vase';
  return usable(shown.shelfPlant) ? shown.shelfPlant : usable(other) ? other : null;
}

/** Which living plants are out right now (they only live while they're out). */
export function plantsShown(shown: DecorState, p: ProgressSummary): { vase: boolean; orchid: boolean } {
  const shelf = shelfPlantShown(shown, p);
  const tv = (id: TopperId) => shown.topper === id || shown.topper2 === id;
  return { vase: shown.vaseOnTv || shelf === 'vase', orchid: tv('topper-orchid') || shelf === 'orchid' };
}

/* ------------------------------------------------------------------ */
/* Equipping                                                           */
/* ------------------------------------------------------------------ */

/**
 * Put a poster (or nothing) in a spot. With a spare copy it simply goes up;
 * once every copy is hanging, the two spots swap.
 */
export function equipPoster(decor: DecorState, slot: PosterSlot, id: PosterId | null, copies = 1): Partial<DecorState> {
  if (id === null) return { [slot]: null };
  if (decor[slot] === id) return {};
  const elsewhere = POSTER_SLOTS.filter((s) => s !== slot && decor[s] === id);
  if (elsewhere.length < copies) return { [slot]: id };
  return { [slot]: id, [elsewhere[0]]: decor[slot] };
}

/**
 * Each topper is one object, so picking it again moves it (the spots swap). A wide topper takes both
 * spots (the same id in each); putting a normal topper on either half, or clearing either half,
 * frees the other.
 */
export function equipTopper(decor: DecorState, slot: TopperSlot, id: TopperId | null): Partial<DecorState> {
  const other = TOPPER_SLOTS.find((s) => s !== slot)!;
  if (id === null) return isWideTopper(decor[slot]) ? { topper: null, topper2: null } : { [slot]: null };
  if (isWideTopper(id)) return decor.topper === id && decor.topper2 === id ? {} : { topper: id, topper2: id };
  if (decor[slot] === id) return {};
  if (isWideTopper(decor[slot])) return { [slot]: id, [other]: null };
  return decor[other] === id ? { [slot]: id, [other]: decor[slot] } : { [slot]: id };
}

/** What the room shows when `id` is only being tried on in `slot` (a wide topper fills both spots). */
export function previewTopper(shown: DecorState, slot: TopperSlot, id: TopperId | null): DecorState {
  const other = TOPPER_SLOTS.find((s) => s !== slot)!;
  if (isWideTopper(id)) return { ...shown, topper: id, topper2: id };
  return { ...shown, [slot]: id, ...(isWideTopper(shown[slot]) || isWideTopper(shown[other]) ? { [other]: null } : {}) };
}

/** Show or hide one can flavor; the last one on show stays. */
export function toggleFlavor(shown: AlaniId[], id: AlaniId): AlaniId[] {
  if (!shown.includes(id)) return ALANI_IDS.filter((f) => f === id || shown.includes(f));
  return shown.length === 1 ? shown : shown.filter((f) => f !== id);
}

export { ALANI_IDS, LAVA_IDS };
