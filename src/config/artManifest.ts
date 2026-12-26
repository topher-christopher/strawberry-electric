/**
 * Custom Art Drop-In Manifest
 * ---------------------------
 * The single source of truth for every piece of artwork in Strawberry Electric.
 * Components never hardcode image paths — they render `<ArtSlot art={...} />`
 * with an entry from here. Drop a PNG with the matching filename into
 * `public/<path>` and it replaces the built-in vector fallback automatically.
 *
 * Settings → "Art Slot Checklist" shows every slot below with live status.
 */
import type { GameId } from './gameIds';
import { PROFILE_ICON_IDS, PROFILE_ICON_NAMES, type ProfileIconId } from './profileIcons';

export type AspectRatio = '1:1' | '1:2' | '2:1' | '3:4' | '4:1' | '4:3' | '4:5' | '5:7' | '16:10';

export interface ArtEntry {
  /** Stable id, e.g. `room.posters.poster-left-1`. */
  id: string;
  /** Path relative to `public/` (no leading slash so relative hosting works). */
  path: string;
  /** Just the filename, shown on the optional corner badge. */
  file: string;
  aspect: AspectRatio;
  /** Human label for the checklist. */
  label: string;
  /** Checklist grouping. */
  group: string;
}

function art(group: string, id: string, path: string, aspect: AspectRatio, label: string): ArtEntry {
  const file = path.split('/').pop() ?? path;
  return { id, path, file, aspect, label, group };
}

/** CSS aspect-ratio value for an entry. */
export function aspectToCss(aspect: AspectRatio): string {
  return aspect.replace(':', ' / ');
}

/* ------------------------------------------------------------------ */
/* Room decor                                                          */
/* ------------------------------------------------------------------ */

const ROOM = 'assets/room';

export const POSTER_IDS = [
  'poster-right-1',
  'poster-baby-goats',
  'poster-christmas',
  'poster-mario-bros',
  'poster-sonic',
  'poster-mario-party',
  'poster-mario-kart',
  'poster-waluigi',
  'poster-waluigi-time',
  'poster-dk-jamboree',
  'poster-jurassic-park',
  'poster-jurassic-amber',
  'poster-487',
  'poster-twilight',
  'poster-new-moon',
  'poster-eclipse',
  'poster-breaking-dawn',
  'poster-noah-kahn',
  'poster-red-rocks',
  'poster-alani',
  'poster-haystack',
  'poster-chapman',
  'poster-chrysler',
  'poster-nyc-brooklyn',
  'poster-nyc-lindustrie',
  'poster-tillamook',
  'poster-tillamook-scoop',
  'poster-wallace-gromit',
  'poster-vetter',
  'poster-bcn-sagrada',
  'poster-bcn-guell',
  'poster-bcn-gothic',
  'poster-svq-alcazar',
  'poster-svq-flamenco',
  'poster-svq-cathedral',
  'poster-svq-betis',
  'poster-porto-douro',
  'poster-porto-bridges',
  'poster-lisbon-nata',
  'poster-lisbon-tram',
  'poster-sardines',
  'poster-monk-sleepy',
  'poster-monk-roast',
  'poster-newyear',
  'poster-mt-bachelor',
  'poster-sb-flowers',
  'poster-sb-balloon',
  'poster-sb-frycook',
  'poster-sb-imagination',
  'poster-sb-jellyfish',
  'poster-bb-employee',
  'poster-bb-weenie',
  'poster-bb-spitoon',
  'poster-bb-pineapple',
  'poster-bb-goofy',
  'poster-sb-patrick',
  'poster-slaughterhouse',
  // v1.8
  'poster-flipturn',
  'poster-arcy-drive',
  'poster-djo',
  'poster-hippo-campus',
  'poster-dingo',
  'poster-xray-elbow',
  'poster-xray-ankle',
  'poster-christmas-carol',
  'poster-astoria-fishermen',
  'poster-astoria-sealions',
  'poster-luray',
  'poster-zenon',
  // v1.11: made for particular people (see `audience` in milestones.ts)
  'poster-tesla-coast',
  'poster-tesla-cybertruck',
  'poster-tesla-charge',
  'poster-tesla-space',
  'poster-golden',
  'poster-golden-beach',
  'poster-mississippi',
  'poster-ole-miss',
  'poster-blue-crab',
] as const;
export type PosterId = (typeof POSTER_IDS)[number];

const POSTER_LABELS: Record<PosterId, string> = {
  'poster-right-1': 'Wall poster — Strawberry Wave',
  'poster-baby-goats': 'Wall poster — baby goats',
  'poster-christmas': "Wall poster — Christmas '26 (Merry & Bright)",
  'poster-mario-bros': 'Wall poster — Mario Bros. pixel art',
  'poster-sonic': 'Wall poster — Sonic Pinball',
  'poster-mario-party': 'Wall poster — Mario Party',
  'poster-mario-kart': 'Wall poster — Mario Kart, Shy Guy and Waluigi racing on Rainbow Road',
  'poster-waluigi': 'Wall poster — Waluigi',
  'poster-waluigi-time': 'Wall poster — Waluigi Time',
  'poster-dk-jamboree': 'Wall poster — Donkey Kong Jamboree',
  'poster-jurassic-park': 'Wall poster — Jurassic Park',
  'poster-jurassic-amber': 'Wall poster — Jurassic Park amber',
  'poster-487': 'Wall poster — just the number 487',
  'poster-twilight': 'Wall poster — Twilight',
  'poster-new-moon': 'Wall poster — New Moon',
  'poster-eclipse': 'Wall poster — Eclipse',
  'poster-breaking-dawn': 'Wall poster — Breaking Dawn',
  'poster-noah-kahn': 'Wall poster — Noah Kahn',
  'poster-red-rocks': 'Wall poster — Red Rocks',
  'poster-alani': 'Wall poster — Alani Nu',
  'poster-haystack': 'Wall poster — Haystack Rock, Cannon Beach',
  'poster-chapman': 'Wall poster — Chapman University "PAWS UP!"',
  'poster-chrysler': 'Wall poster — Chrysler Building, NYC',
  'poster-nyc-brooklyn': 'Wall poster — Brooklyn Bridge',
  'poster-nyc-lindustrie': "Wall poster — L'Industrie Pizza",
  'poster-tillamook': 'Wall poster — Tillamook cheese',
  'poster-tillamook-scoop': 'Wall poster — Tillamook ice cream',
  'poster-wallace-gromit': 'Wall poster — Wallace & Gromit',
  'poster-vetter': 'Wall poster — "Think Better Vote Vetter"',
  'poster-bcn-sagrada': 'Wall poster — Barcelona, Sagrada Família',
  'poster-bcn-guell': 'Wall poster — Barcelona, Park Güell',
  'poster-bcn-gothic': 'Wall poster — Barcelona, Gothic Quarter',
  'poster-svq-alcazar': 'Wall poster — Sevilla, Royal Alcázar',
  'poster-svq-flamenco': 'Wall poster — Sevilla, flamenco',
  'poster-svq-cathedral': 'Wall poster — Sevilla Cathedral',
  'poster-svq-betis': 'Wall poster — Sevilla, Real Betis',
  'poster-porto-douro': 'Wall poster — Porto, Douro Valley wine',
  'poster-porto-bridges': 'Wall poster — Porto bridges',
  'poster-lisbon-nata': 'Wall poster — Lisbon, pastéis de nata',
  'poster-lisbon-tram': 'Wall poster — Lisbon tram',
  'poster-sardines': 'Wall poster — sardines',
  'poster-monk-sleepy': 'Wall poster — Sleepy Monk Coffee',
  'poster-monk-roast': 'Wall poster — Sleepy Monk, the monastery arch',
  'poster-newyear': 'Wall poster — Hello 2027',
  'poster-mt-bachelor': 'Wall poster — Mt. Bachelor',
  'poster-sb-flowers': 'Wall poster — SpongeBob sky flowers',
  'poster-sb-balloon': 'Wall poster — SpongeBob Free Balloon Day',
  'poster-sb-frycook': 'Wall poster — Fry Cook Games',
  'poster-sb-imagination': 'Wall poster — SpongeBob Imagination',
  'poster-sb-jellyfish': 'Wall poster — Jellyfish Fields',
  'poster-bb-employee': 'Wall poster — Krusty Krab Employee of the Month',
  'poster-bb-weenie': "Wall poster — Weenie Hut Jr's",
  'poster-bb-spitoon': 'Wall poster — Salty Spitoon',
  'poster-bb-pineapple': 'Wall poster — pineapple house',
  'poster-bb-goofy': "Wall poster — Goofy Goober's",
  'poster-sb-patrick': 'Wall poster — Patrick, "Oh boy, 3 AM!"',
  'poster-slaughterhouse': 'Wall poster — Slaughterhouse-Five',
  'poster-flipturn': 'Concert poster — flipturn',
  'poster-arcy-drive': 'Concert poster — Arcy Drive',
  'poster-djo': 'Concert poster — Djo',
  'poster-hippo-campus': 'Concert poster — Hippo Campus',
  'poster-dingo': 'Wall poster — "Dingo! Yellow-Dog Dingo!" (Kipling)',
  'poster-xray-elbow': 'Wall poster — X-ray of an elbow',
  'poster-xray-ankle': 'Wall poster — X-ray of an ankle',
  'poster-christmas-carol': "Wall poster — A Christmas Carol at Ford's Theatre",
  'poster-astoria-fishermen': 'Wall poster — Astoria Fighting Fishermen (Oregon)',
  'poster-astoria-sealions': 'Wall poster — sea lions on the docks in Astoria, Oregon',
  'poster-luray': 'Wall poster — Luray Caverns, Virginia',
  'poster-zenon': 'Wall poster — Zenon: Girl of the 21st Century',
  'poster-tesla-coast': 'Wall poster — red Tesla on a sunset coast road',
  'poster-tesla-cybertruck': 'Wall poster — Cybertruck, retro neon desert',
  'poster-tesla-charge': 'Wall poster — Tesla at the Superchargers at night',
  'poster-tesla-space': 'Wall poster — the Roadster in space, "Don\'t Panic"',
  'poster-golden': 'Wall poster — golden retriever, "Good Dog"',
  'poster-golden-beach': 'Wall poster — golden retriever with a stick on the beach',
  'poster-mississippi': 'Wall poster — Mississippi: magnolia and a riverboat',
  'poster-ole-miss': 'Wall poster — Ole Miss Rebels, "Hotty Toddy!"',
  'poster-blue-crab': 'Wall poster — Maryland blue crab',
};

/** The Alani Nu flavors on the TV-top can topper (pick one, two or all three). */
export const ALANI_IDS = ['alani-witches-brew', 'alani-shaved-ice', 'alani-pink-slush'] as const;
export type AlaniId = (typeof ALANI_IDS)[number];

const ALANI_LABELS: Record<AlaniId, string> = {
  'alani-witches-brew': "Alani Nu can — Witch's Brew (green)",
  'alani-shaved-ice': 'Alani Nu can — Hawaiian Shaved Ice (purple)',
  'alani-pink-slush': 'Alani Nu can — Pink Slush (pink)',
};

export const TOPPER_IDS = [
  'topper-cans',
  'topper-1',
  'topper-2',
  'topper-xmas-tree',
  'topper-camera',
  'topper-polaroid',
  'topper-dinos',
  'topper-beanies',
  'topper-gamecube',
  'topper-haystack',
  'topper-chrysler',
  'topper-tillamook',
  'topper-pizza',
  'topper-monk-cup',
  'topper-sardines',
  'topper-newyear',
  'topper-slaughterhouse',
  'topper-waluigi',
  'topper-shy-guy',
  'topper-mario-kart',
  'topper-banana',
  'topper-snowglobe-26',
  'topper-snowglobe-village-26',
  // v1.8: living decor (the vase holds earned flowers; the orchid grows when watered) and Pete
  'topper-vase',
  'topper-orchid',
  'topper-pete',
  // v1.11
  'topper-tesla',
  'topper-cybertruck',
  'topper-supercharger',
  'topper-golden',
  'topper-blue-crab',
] as const;
export type TopperId = (typeof TOPPER_IDS)[number];

/**
 * Wide toppers span both TV spots (art is drawn 2:1). The same id is stored in `topper` and
 * `topper2`, so a saved room needs no migration; more can be added here later.
 */
export const WIDE_TOPPER_IDS: readonly TopperId[] = ['topper-snowglobe-village-26'];
export const isWideTopper = (id: string | null | undefined): id is TopperId => Boolean(id) && (WIDE_TOPPER_IDS as readonly string[]).includes(id!);

/**
 * `topper-cans` has no art slot of its own (it is built from the Alani can slots).
 */
export type TopperArtId = Exclude<TopperId, 'topper-cans'>;

const TOPPER_LABELS: Record<TopperArtId, string> = {
  'topper-1': 'TV topper — bunny-ear antenna',
  'topper-2': 'TV topper — lava lamp (Strawberry Pink)',
  'topper-xmas-tree': "TV topper — Christmas '26: little Charlie Brown Christmas tree (one red ornament, blue blanket)",
  'topper-camera': 'TV topper — retro film camera + stacked 35mm film rolls',
  'topper-polaroid': 'TV topper — Polaroid instant camera',
  'topper-dinos': 'TV topper — stack of dinosaur figurine toys',
  'topper-beanies': 'TV topper — pile of Beanie Babies',
  'topper-gamecube': 'TV topper — GameCube',
  'topper-haystack': 'TV topper — picture frame with Haystack Rock',
  'topper-chrysler': 'TV topper — mini Chrysler Building',
  'topper-tillamook': 'TV topper — empty Tillamook ice cream carton',
  'topper-pizza': "TV topper — L'Industrie pizza box",
  'topper-monk-cup': 'TV topper — Sleepy Monk coffee cup',
  'topper-sardines': 'TV topper — tin of sardines',
  'topper-newyear': "TV topper — New Year '27 toast",
  'topper-slaughterhouse': 'TV topper — Slaughterhouse-Five, lying flat with the spine showing',
  'topper-waluigi': 'TV topper — little Waluigi figure, arms out',
  'topper-shy-guy': 'TV topper — little Shy Guy figure',
  'topper-mario-kart': 'TV topper — red go-kart with a driver (it tosses a banana peel when tapped)',
  'topper-banana': 'TV topper — smiling banana peel with eyes',
  'topper-snowglobe-26': "TV topper — Christmas '26 snow globe (little cabin and pines inside)",
  'topper-snowglobe-village-26': "WIDE TV topper (2:1, spans both TV spots) — Christmas '26 Snow Globe Winter Village: a scatter of globes of different sizes",
  'topper-vase': 'TV topper — the empty glass vase (flowers are drawn into it from their own slots)',
  'topper-orchid': 'TV topper — orchid in a pot, full bloom (the live one grows from leaves to blooms)',
  'topper-pete': 'TV topper — Pete, a small penguin',
  'topper-tesla': 'TV topper — little red Tesla (side view)',
  'topper-cybertruck': 'TV topper — little Cybertruck (side view)',
  'topper-supercharger': 'TV topper — mini Supercharger stall with its cable',
  'topper-golden': 'TV topper — sitting golden retriever with a tennis ball',
  'topper-blue-crab': 'TV topper — Maryland blue crab, claws up',
};

/** Vase flowers (1:1, transparent; drawn standing in the vase, wilting is added in code). */
export const FLOWER_ART_IDS = ['paperwhites', 'red-rose', 'christmas-rose', 'amaryllis', 'winter-bouquet'] as const;
const FLOWER_LABELS: Record<(typeof FLOWER_ART_IDS)[number], string> = {
  paperwhites: 'Vase flower — paperwhites (white winter narcissus)',
  'red-rose': 'Vase flower — a long-stem red rose',
  'christmas-rose': 'Vase flower — Christmas rose (hellebore)',
  amaryllis: 'Vase flower — red amaryllis',
  'winter-bouquet': 'Vase flower — winter bouquet: pine, pinecones, berries, white roses',
};

/** Lava lamp colors (all unlock together). */
export const LAVA_IDS = ['pink', 'lavender', 'ocean', 'slime', 'sunset'] as const;
export type LavaId = (typeof LAVA_IDS)[number];

export const WALLPAPER_IDS = [
  'wp-lavender',
  'wp-sage',
  'wp-strawberry',
  'wp-wood',
  'wp-mario',
  'wp-cannon-beach',
  'wp-red-rocks',
  'wp-cheddar',
  'wp-twilight',
  'wp-candy-cane',
  'wp-waluigi',
  'wp-newyear',
  'wp-flowers',
  'wp-bamboo',
  'wp-night-drive',
  'wp-paws',
] as const;
export type WallpaperId = (typeof WALLPAPER_IDS)[number];

export const HANGER_IDS = [
  'hang-clock',
  'hang-berry-neon',
  'hang-hoop',
  'hang-record',
  'hang-wahh-neon',
  'hang-vetter',
  'hang-cheese-neon',
  'hang-disco',
  'hang-newyear',
  'hang-xmas-countdown-26',
  // v1.8
  'hang-stitch-so-it-goes',
  'hang-stitch-jan-4',
  'hang-krusty-window',
  'hang-shot-glasses',
  'hang-plant-shelf',
  // v1.11
  'hang-tesla-neon',
  'hang-paw-neon',
] as const;
export type HangerId = (typeof HANGER_IDS)[number];

/**
 * Drawn in code, no art slot: the Christmas countdown (its number is live) and
 * the plant shelf (it holds the live vase or orchid).
 */
export type HangerArtId = Exclude<HangerId, 'hang-xmas-countdown-26' | 'hang-plant-shelf'>;
export const LIVE_HANGERS: readonly HangerId[] = ['hang-xmas-countdown-26', 'hang-plant-shelf'];

const HANGER_LABELS: Record<HangerArtId, string> = {
  'hang-clock': 'Wall hanger — clock',
  'hang-berry-neon': 'Wall hanger — strawberry + bolt neon sign',
  'hang-hoop': 'Wall hanger — mini basketball hoop',
  'hang-record': 'Wall hanger — vinyl record',
  'hang-wahh-neon': 'Wall hanger — "WAHH" neon sign',
  'hang-vetter': 'Wall hanger — "Think Better Vote Vetter" pennant',
  'hang-cheese-neon': 'Wall hanger — neon cheese',
  'hang-disco': 'Wall hanger — spinning disco ball',
  'hang-newyear': 'Wall hanger — neon 2027 sign',
  'hang-stitch-so-it-goes': 'Wall hanger — cheesy cross-stitch hoop: "so it goes"',
  'hang-stitch-jan-4': 'Wall hanger — cheesy cross-stitch hoop: "January 4th, 2025"',
  'hang-krusty-window': 'Wall hanger — the porthole window into the Krusty Krab kitchen',
  'hang-shot-glasses': 'Wall hanger (wide) — a little shelf of shot glasses',
  'hang-tesla-neon': 'Wall hanger — neon Tesla sign',
  'hang-paw-neon': 'Wall hanger — neon paw print',
};

/** Photos clipped to the photo strings (instant-film frames, 4:5). */
export const STRING_PHOTO_COUNT = 6;
/** Waluigi's string runs all the way across the wall. */
export const WAH_PHOTO_COUNT = 8;

const posters = Object.fromEntries(
  POSTER_IDS.map((id) => [id, art('Room · Posters', `room.posters.${id}`, `${ROOM}/posters/${id}.png`, '3:4', POSTER_LABELS[id])]),
) as Record<PosterId, ArtEntry>;

const stringPhotos: ArtEntry[] = Array.from({ length: STRING_PHOTO_COUNT }, (_, i) =>
  art('Room · Cozy Strings', `room.string.photo-${i + 1}`, `${ROOM}/string/photo-${i + 1}.png`, '4:5', `Cozy Strings photo ${i + 1} (spells 487 C♥K)`),
);

const wahPhotos: ArtEntry[] = Array.from({ length: WAH_PHOTO_COUNT }, (_, i) =>
  art("Room · Waluigi's Decor String", `room.string.wah-${i + 1}`, `${ROOM}/string/wah-${i + 1}.png`, '4:5', `Waluigi's Decor photo ${i + 1} (spells WAHHHHHH)`),
);

const cans = Object.fromEntries(
  ALANI_IDS.map((id) => [id, art('Room · Alani Nu Cans', `room.cans.${id}`, `${ROOM}/cans/${id}.png`, '1:2', ALANI_LABELS[id])]),
) as Record<AlaniId, ArtEntry>;

const toppers = Object.fromEntries(
  (Object.keys(TOPPER_LABELS) as TopperArtId[]).map((id) => [
    id,
    art(isWideTopper(id) ? 'Room · Wide TV Toppers (2:1)' : 'Room · TV Toppers', `room.toppers.${id}`, `${ROOM}/toppers/${id}.png`, isWideTopper(id) ? '2:1' : '1:1', TOPPER_LABELS[id]),
  ]),
) as Record<TopperArtId, ArtEntry>;

/** Art for each lava lamp color; Strawberry Pink reuses the `topper-2` slot. */
const lava = Object.fromEntries(
  LAVA_IDS.map((c) => [c, c === 'pink' ? toppers['topper-2'] : art('Room · TV Toppers', `room.toppers.topper-2-${c}`, `${ROOM}/toppers/topper-2-${c}.png`, '1:1', `TV topper — lava lamp (${c})`)]),
) as Record<LavaId, ArtEntry>;
const lavaExtras = LAVA_IDS.filter((c) => c !== 'pink').map((c) => lava[c]);

const wallpapers = Object.fromEntries(
  WALLPAPER_IDS.map((id) => [id, art('Room · Wallpapers', `room.wallpapers.${id}`, `${ROOM}/wallpapers/${id}.png`, '3:4', `Wallpaper — ${id.slice(3).replace(/-/g, ' ')}`)]),
) as Record<WallpaperId, ArtEntry>;

const flowers = Object.fromEntries(
  FLOWER_ART_IDS.map((id) => [id, art('Room · Vase Flowers', `room.toppers.flower-${id}`, `${ROOM}/toppers/flower-${id}.png`, '1:1', FLOWER_LABELS[id])]),
) as Record<(typeof FLOWER_ART_IDS)[number], ArtEntry>;

const hangers = Object.fromEntries(
  HANGER_IDS.filter((id): id is HangerArtId => !LIVE_HANGERS.includes(id)).map((id) => [id, art('Room · Wall Hangers', `room.hangers.${id}`, `${ROOM}/hangers/${id}.png`, '1:1', HANGER_LABELS[id])]),
) as Record<HangerArtId, ArtEntry>;

const icons = Object.fromEntries(
  PROFILE_ICON_IDS.map((id) => [id, art('Profile icons', `room.icons.${id}`, `${ROOM}/icons/${id}.png`, '1:1', `Profile icon — ${PROFILE_ICON_NAMES[id]}`)]),
) as Record<ProfileIconId, ArtEntry>;

/* ------------------------------------------------------------------ */
/* Mini-games                                                          */
/* ------------------------------------------------------------------ */

const G = 'assets/games';

function shelf(game: GameId, title: string) {
  return {
    spine: art(`${title}`, `games.${game}.spine`, `${G}/${game}/spine.png`, '4:1', 'VHS tape spine'),
    tvPreview: art(`${title}`, `games.${game}.tv-preview`, `${G}/${game}/tv-preview.png`, '16:10', 'CRT screen preview'),
  };
}

function numbered(game: GameId, title: string, base: string, count: number, aspect: AspectRatio, label: string): ArtEntry[] {
  return Array.from({ length: count }, (_, i) =>
    art(title, `games.${game}.${base}-${i + 1}`, `${G}/${game}/${base}-${i + 1}.png`, aspect, `${label} ${i + 1}`),
  );
}

/**
 * Art shared by several games. The universal Strawberry Electric card back is
 * used by Spider (03) and TriPeaks (06) unless a game-specific `card-back.png`
 * is dropped into that game's own folder.
 */
export const sharedArt = {
  cardBack: art('Shared · Card games', 'games.shared.card-back', `${G}/shared/card-back.png`, '5:7', 'Universal card back (Spider + TriPeaks)'),
};

export const gameArt = {
  'spider-solitaire': {
    ...shelf('spider-solitaire', 'Spider Solitaire'),
    cardBack: art('Spider Solitaire', 'games.spider-solitaire.card-back', `${G}/spider-solitaire/card-back.png`, '5:7', 'Card back (overrides the universal one)'),
  },
  'drink-sort': {
    ...shelf('drink-sort', 'Cafe Fizz'),
    cupSticker: art('Cafe Fizz', 'games.drink-sort.cup-sticker', `${G}/drink-sort/cup-sticker.png`, '1:1', 'Tumbler sticker'),
    coasterArt: art('Cafe Fizz', 'games.drink-sort.coaster-art', `${G}/drink-sort/coaster-art.png`, '1:1', 'Coaster art'),
  },
  'zen-tile-match': {
    ...shelf('zen-tile-match', 'Zen Tile Match'),
    tiles: numbered('zen-tile-match', 'Zen Tile Match', 'tile', 12, '1:1', 'Tile doodle'),
  },
  tripeaks: {
    ...shelf('tripeaks', 'TriPeaks Solitaire'),
    cardBack: art('TriPeaks Solitaire', 'games.tripeaks.card-back', `${G}/tripeaks/card-back.png`, '5:7', 'Card back (overrides the universal one)'),
    streakBadge: art('TriPeaks Solitaire', 'games.tripeaks.streak-badge', `${G}/tripeaks/streak-badge.png`, '1:1', 'Streak badge'),
  },
  'arrow-tap-away': {
    ...shelf('arrow-tap-away', 'Arrow Tap-Away'),
    reveals: numbered('arrow-tap-away', 'Arrow Tap-Away', 'reveal', 3, '1:1', 'Secret reveal'),
  },
  'bento-blocks': {
    ...shelf('bento-blocks', 'Bento Blocks'),
    garnishes: numbered('bento-blocks', 'Bento Blocks', 'garnish', 4, '1:1', 'Food / garnish block'),
  },
  'pop-them': {
    ...shelf('pop-them', 'Pop Them!'),
    stamps: numbered('pop-them', 'Pop Them!', 'stamp', 4, '1:1', 'B&W stamp'),
  },
  'ten-crush': {
    ...shelf('ten-crush', 'Ten Crush'),
    clearDoodle: art('Ten Crush', 'games.ten-crush.clear-doodle', `${G}/ten-crush/clear-doodle.png`, '4:3', 'Board-clear doodle'),
  },
  sudoku: {
    ...shelf('sudoku', 'Pocket Sudoku'),
    boardFrame: art('Pocket Sudoku', 'games.sudoku.board-frame', `${G}/sudoku/board-frame.png`, '1:1', 'Board frame / watermark'),
  },
  'tape-return': {
    ...shelf('tape-return', 'Tape Return'),
    heroLabel: art('Tape Return', 'games.tape-return.hero-label', `${G}/tape-return/hero-label.png`, '2:1', 'Strawberry Electric tape label'),
    tapeLabels: numbered('tape-return', 'Tape Return', 'label', 6, '2:1', 'Rental tape label'),
  },
  'next-train': {
    ...shelf('next-train', 'Next Train'),
    stationSign: art('Next Train', 'games.next-train.station-sign', `${G}/next-train/station-sign.png`, '4:1', 'Station name sign'),
  },
  'butter-melt': {
    ...shelf('butter-melt', 'Butter Melt'),
    meltDoodle: art('Butter Melt', 'games.butter-melt.melt-doodle', `${G}/butter-melt/melt-doodle.png`, '4:3', 'Win card art (butter in the skillet)'),
  },
  wordberry: shelf('wordberry', 'Wordberry'),
  dots: {
    ...shelf('dots', 'Berry Chords'),
    icons: numbered('dots', 'Berry Chords', 'dot', 4, '1:1', 'Dot (1 strawberry, 2 bolt, 3 emerald, 4 water drop)'),
  },
  'paper-moon': shelf('paper-moon', 'Paper Moon'),
  'strawberry-fade': shelf('strawberry-fade', 'Strawberry Fade'),
  'triple-berry': shelf('triple-berry', 'Triple Berry'),
  'pop-them-2': {
    ...shelf('pop-them-2', 'Pop Them! 2'),
    stamps: numbered('pop-them-2', 'Pop Them! 2', 'p2-stamp', 5, '1:1', 'Glossy doodle sticker'),
  },
  'track-operator': {
    ...shelf('track-operator', 'Track Operator'),
    stationSign: art('Track Operator', 'games.track-operator.station-sign', `${G}/track-operator/station-sign.png`, '4:1', 'Station name sign'),
  },
  mahjong: {
    ...shelf('mahjong', 'Pocket Mahjong'),
    tileBack: art('Pocket Mahjong', 'games.mahjong.tile-back', `${G}/mahjong/tile-back.png`, '3:4', 'Face-down wall tile pattern'),
    bamboo1: art('Pocket Mahjong', 'games.mahjong.bamboo-1', `${G}/mahjong/bamboo-1.png`, '1:1', '1 of Bamboo (traditionally a bird): your own character doodle'),
    dragonRed: art('Pocket Mahjong', 'games.mahjong.dragon-red', `${G}/mahjong/dragon-red.png`, '1:1', 'Red Dragon: a Strawberry Electric bolt stamp'),
    flowerTile: art('Pocket Mahjong', 'games.mahjong.flower-tile', `${G}/mahjong/flower-tile.png`, '1:1', 'Flower bonus tile (each one adds to the score multiplier)'),
  },
  'tape-jam': {
    ...shelf('tape-jam', 'Tape Jam'),
    genres: numbered('tape-jam', 'Tape Jam', 'genre', 6, '1:1', 'Genre sticker'),
    dropBox: art('Tape Jam', 'games.tape-jam.drop-box', `${G}/tape-jam/drop-box.png`, '4:3', 'Win card art (the night drop box)'),
  },
};

export const artManifest = {
  room: { posters, cans, toppers, lavaExtras, stringPhotos, wahPhotos, wallpapers, hangers, flowers, icons },
  lava,
  games: gameArt,
  shared: sharedArt,
} as const;

/** Flat list of every art slot (used by the Settings checklist). */
export function allArtEntries(): ArtEntry[] {
  const out: ArtEntry[] = [];
  const visit = (node: unknown) => {
    if (!node || typeof node !== 'object') return;
    if (Array.isArray(node)) {
      node.forEach(visit);
      return;
    }
    const maybe = node as Partial<ArtEntry>;
    if (typeof maybe.path === 'string' && typeof maybe.aspect === 'string') {
      out.push(maybe as ArtEntry);
      return;
    }
    Object.values(node).forEach(visit);
  };
  visit(artManifest.room);
  visit(artManifest.games);
  visit(artManifest.shared);
  return out;
}
