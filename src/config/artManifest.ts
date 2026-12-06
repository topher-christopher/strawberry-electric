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
] as const;
export type WallpaperId = (typeof WALLPAPER_IDS)[number];

export const HANGER_IDS = ['hang-clock', 'hang-berry-neon', 'hang-hoop', 'hang-record', 'hang-wahh-neon', 'hang-vetter', 'hang-cheese-neon', 'hang-disco', 'hang-newyear', 'hang-xmas-countdown-26'] as const;
export type HangerId = (typeof HANGER_IDS)[number];

/** `hang-xmas-countdown-26` has no art slot: its number is live (days until Christmas), so it is always drawn in code. */
export type HangerArtId = Exclude<HangerId, 'hang-xmas-countdown-26'>;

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

const hangers = Object.fromEntries(
  HANGER_IDS.filter((id): id is HangerArtId => id !== 'hang-xmas-countdown-26').map((id) => [id, art('Room · Wall Hangers', `room.hangers.${id}`, `${ROOM}/hangers/${id}.png`, '1:1', HANGER_LABELS[id])]),
) as Record<HangerArtId, ArtEntry>;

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
    doodles: numbered('sudoku', 'Pocket Sudoku', 'doodle', 6, '1:1', '6×6 doodle stamp'),
  },
  'tape-jam': {
    ...shelf('tape-jam', 'Tape Jam'),
    heroLabel: art('Tape Jam', 'games.tape-jam.hero-label', `${G}/tape-jam/hero-label.png`, '2:1', 'Strawberry Electric tape label'),
    tapeLabels: numbered('tape-jam', 'Tape Jam', 'label', 6, '2:1', 'Rental tape label'),
  },
  'next-train': {
    ...shelf('next-train', 'Next Train'),
    stationSign: art('Next Train', 'games.next-train.station-sign', `${G}/next-train/station-sign.png`, '4:1', 'Station name sign'),
  },
  'butter-melt': {
    ...shelf('butter-melt', 'Butter Melt'),
    meltDoodle: art('Butter Melt', 'games.butter-melt.melt-doodle', `${G}/butter-melt/melt-doodle.png`, '4:3', 'Win card art (butter in the skillet)'),
  },
};

export const artManifest = {
  room: { posters, cans, toppers, lavaExtras, stringPhotos, wahPhotos, wallpapers, hangers },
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
