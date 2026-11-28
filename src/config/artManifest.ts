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

export type AspectRatio = '1:1' | '1:2' | '3:4' | '4:1' | '4:3' | '4:5' | '5:7' | '16:10';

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
  'poster-left-1',
  'poster-left-2',
  'poster-right-1',
  'poster-right-2',
  'poster-christmas',
  'poster-mario-bros',
  'poster-sonic',
  'poster-baby-goats',
  'poster-mario-party',
  'poster-waluigi',
  'poster-dk-jamboree',
  'poster-jurassic-park',
  'poster-487',
] as const;
export type PosterId = (typeof POSTER_IDS)[number];

const POSTER_LABELS: Record<PosterId, string> = {
  'poster-left-1': 'Wall poster — Neon Sunset',
  'poster-left-2': 'Wall poster — Midnight Movie',
  'poster-right-1': 'Wall poster — Strawberry Wave',
  'poster-right-2': 'Wall poster — Arcade Champ',
  'poster-christmas': 'Wall poster — Christmas (Merry & Bright)',
  'poster-mario-bros': 'Wall poster — Mario Bros. pixel art',
  'poster-sonic': 'Wall poster — Sonic',
  'poster-baby-goats': 'Wall poster — baby goats',
  'poster-mario-party': 'Wall poster — Mario Party',
  'poster-waluigi': 'Wall poster — Waluigi',
  'poster-dk-jamboree': 'Wall poster — Donkey Kong Jamboree',
  'poster-jurassic-park': 'Wall poster — Jurassic Park',
  'poster-487': 'Wall poster — just the number 487',
};

export const CAN_IDS = ['original', 'voltage-berry', 'kiwi-shock', 'midnight-plum'] as const;
export type CanId = (typeof CAN_IDS)[number];

export const TOPPER_IDS = ['topper-cans', 'topper-1', 'topper-2', 'topper-xmas-tree', 'topper-camera', 'topper-dinos', 'topper-beanies', 'topper-gamecube'] as const;
export type TopperId = (typeof TOPPER_IDS)[number];

const TOPPER_LABELS: Record<TopperId, string> = {
  'topper-cans': 'TV topper — Strawberry Electric cans (2 upright + 1 empty on its side)',
  'topper-1': 'TV topper #1 — bunny-ear antenna',
  'topper-2': 'TV topper #2 — lava lamp',
  'topper-xmas-tree': 'TV topper — little Charlie Brown Christmas tree (one red ornament, blue blanket)',
  'topper-camera': 'TV topper — retro film camera + stacked 35mm film rolls',
  'topper-dinos': 'TV topper — stack of dinosaur figurine toys',
  'topper-beanies': 'TV topper — pile of Beanie Babies',
  'topper-gamecube': 'TV topper — GameCube',
};

/** Photos clipped to the Film Photo String (instant-film frames, 4:5). */
export const STRING_PHOTO_COUNT = 6;

const posters = Object.fromEntries(
  POSTER_IDS.map((id) => [id, art('Room · Posters', `room.posters.${id}`, `${ROOM}/posters/${id}.png`, '3:4', POSTER_LABELS[id])]),
) as Record<PosterId, ArtEntry>;

const stringPhotos: ArtEntry[] = Array.from({ length: STRING_PHOTO_COUNT }, (_, i) =>
  art('Room · Film Photo String', `room.string.photo-${i + 1}`, `${ROOM}/string/photo-${i + 1}.png`, '4:5', `Clothespin photo ${i + 1} (your own pictures!)`),
);

const cans = Object.fromEntries(
  CAN_IDS.map((id) => [id, art('Room · Cans', `room.cans.${id}`, `${ROOM}/cans/can-${id}.png`, '1:2', `Strawberry Electric can — ${id.replace('-', ' ')}`)]),
) as Record<CanId, ArtEntry>;

const toppers = Object.fromEntries(
  TOPPER_IDS.map((id) => [id, art('Room · TV Toppers', `room.toppers.${id}`, `${ROOM}/toppers/${id}.png`, '1:1', TOPPER_LABELS[id])]),
) as Record<TopperId, ArtEntry>;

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
    tiles: numbered('zen-tile-match', 'Zen Tile Match', 'tile', 8, '1:1', 'Tile doodle'),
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
};

export const artManifest = {
  room: { posters, cans, toppers, stringPhotos },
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
  visit(artManifest);
  return out;
}
