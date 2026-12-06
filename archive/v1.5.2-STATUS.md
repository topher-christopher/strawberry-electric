# STATUS.md — Strawberry Electric v1.5.2

Phase 1 (solo offline) · v1.5.2 · 2026-12-02 · `npx tsc --noEmit`, `npm run build` and `npm test` pass. Older changelogs: [`archive/`](archive/) (v1.5.1 = `v1.5.1-STATUS.md`, the Pencil zoom block, which is still in).

## v1.5.2 changes
- **Daily Tape button on the recap** (flame icon beside the board and home buttons): returns to the room with the Daily Tape list already open (`exitToRoom({ openDaily: true })` → `takePendingRoomSheet()` in `router.ts`), so the next Daily is one tap away.
- **Undos are tracked like hints** (`src/games/undos.ts`): no Undo at all = **+20%** score, every Undo = **−3%** (capped at −40%), applied once at the end of the run on the game's own score. The Undo button shows its count, the recap shows an Undo row and an Undos stat, How to Play explains it.
- **Pure wins** (no hints *and* no Undo): new `pureWin` feat, `pureWins`/`pureGames` progress, and five trophies (Clean Sheet 1, Spotless 100, Immaculate 400, Untouchable 1,000, Squeaky Clean = every tape). Trophies only, no new decor. Past runs don't count toward them (undo/hint pairs weren't stored together).
- **Spider:** roomier card overlap (face-up 0.40 of a card, was 0.30) and wider column gutters on wide screens; **Daily Tape is 1 suit only**; the felt logo **charges up** (berry fills, outline and bolt glow as ordered runs build, a golden flash on every good move; calm under Reduced Motion).
- **"No moves left"** banner now appears at the **top** of the board (all games), is bigger, and dismisses on tap (it returns after the next move).

## Game roster
| CH | Tape (`id`) | Modes |
| --- | --- | --- |
| 03 | Spider Solitaire (`spider-solitaire`) | 1 or 2 suits |
| 04 | Cafe Fizz (`drink-sort`) | 4 / 5 / 6 drinks |
| 05 | Zen Tile Match (`zen-tile-match`) | 36 / 60 / 84 tiles |
| 06 | TriPeaks Solitaire (`tripeaks`) | classic |
| 07 | Arrow Tap-Away (`arrow-tap-away`) | 6×6 / 8×8 / 10×10 · Easy bars / Standard L / Hard zig-zag |
| 08 | Bento Blocks (`bento-blocks`) | Endless 8×8 / Bento Puzzle · Easy / Medium / Hard |
| 09 | Pop Them! (`pop-them`) | Classic · Refill · Zen · Hard (+ background sketch) |
| 10 | Ten Crush (`ten-crush`) | classic |
| 11 | Pocket Sudoku (`sudoku`) | Chill 6×6 (numbers or Patterns) / Classic 9×9 · Easy / Medium / Hard |

## Art drop-in paths (`public/assets/`)
PNG, WebP or JPG with these names, then rebuild. Live status: Settings → Art slot checklist. Source of truth: `src/config/artManifest.ts`.
- `room/posters/` (3:4) — `poster-mario-kart`, `poster-right-1`, `poster-baby-goats`, `poster-christmas`, `poster-mario-bros`, `poster-sonic`, `poster-mario-party`, `poster-waluigi`, `poster-waluigi-time`, `poster-dk-jamboree`, `poster-jurassic-park`, `poster-jurassic-amber`, `poster-487`, `poster-twilight`, `poster-new-moon`, `poster-eclipse`, `poster-breaking-dawn`, `poster-noah-kahn`, `poster-red-rocks`, `poster-alani`, `poster-haystack`, `poster-chapman`, `poster-chrysler`, `poster-nyc-brooklyn`, `poster-nyc-lindustrie`, `poster-tillamook`, `poster-tillamook-scoop`, `poster-wallace-gromit`, `poster-vetter`, `poster-bcn-sagrada`, `poster-bcn-guell`, `poster-bcn-gothic`, `poster-svq-alcazar`, `poster-svq-flamenco`, `poster-svq-cathedral`, `poster-svq-betis`, `poster-porto-douro`, `poster-porto-bridges`, `poster-lisbon-nata`, `poster-lisbon-tram`, `poster-sardines`, `poster-monk-sleepy`, `poster-monk-roast`, `poster-newyear`, `poster-mt-bachelor`, `poster-sb-flowers`, `poster-sb-balloon`, `poster-sb-frycook`, `poster-sb-imagination`, `poster-sb-jellyfish`, `poster-bb-employee`, `poster-bb-weenie`, `poster-bb-spitoon`, `poster-bb-pineapple`, `poster-bb-goofy`, `poster-sb-patrick`, `poster-slaughterhouse`
- `room/toppers/` (1:1, transparent) — `topper-1`, `topper-2`, `topper-xmas-tree`, `topper-camera`, `topper-polaroid`, `topper-dinos`, `topper-beanies`, `topper-gamecube`, `topper-haystack`, `topper-chrysler`, `topper-tillamook`, `topper-pizza`, `topper-monk-cup`, `topper-sardines`, `topper-newyear`, `topper-slaughterhouse`, `topper-waluigi`, `topper-shy-guy`, `topper-mario-kart`, `topper-banana`, `topper-snowglobe-26`, `topper-2-lavender|ocean|slime|sunset`, and the **wide 2:1** `topper-snowglobe-village-26` (spans both TV spots)
- `room/cans/` (1:2) — `alani-witches-brew`, `alani-shaved-ice`, `alani-pink-slush`
- `room/hangers/` (1:1; the Vetter pennant is shown wider) — `hang-clock`, `hang-berry-neon`, `hang-hoop`, `hang-record`, `hang-wahh-neon`, `hang-vetter`, `hang-cheese-neon`, `hang-disco`, `hang-newyear` (the Christmas countdown hanger, `hang-xmas-countdown-26`, has no drop-in slot: its number is live, so it is always drawn in code)
- `room/wallpapers/` (3:4, fills the screen) — `wp-lavender`, `wp-sage`, `wp-strawberry`, `wp-wood`, `wp-mario`, `wp-cannon-beach`, `wp-red-rocks`, `wp-cheddar`, `wp-twilight`, `wp-candy-cane`, `wp-waluigi`, `wp-newyear`, `wp-flowers`, `wp-bamboo`
- `room/string/` (4:5) — `photo-1` … `photo-6` (Cozy Strings), `wah-1` … `wah-8` (Waluigi's Decor)
- `games/<id>/` — `spine` (4:1), `tv-preview` (16:10) for every tape
- `games/shared/` — `card-back` (5:7, used by Spider + TriPeaks)
- `games/spider-solitaire/` and `games/tripeaks/` — `card-back` (5:7, overrides the shared one); TriPeaks also `streak-badge` (1:1)
- `games/drink-sort/` — `cup-sticker`, `coaster-art` (1:1)
- `games/zen-tile-match/` — `tile-1` … `tile-8` (1:1)
- `games/arrow-tap-away/` — `reveal-1` … `reveal-3` (1:1)
- `games/bento-blocks/` — `garnish-1` … `garnish-4` (1:1: tamago, salmon, edamame, sakura)
- `games/pop-them/` — `stamp-1` … `stamp-4` (1:1)
- `games/ten-crush/` — `clear-doodle` (4:3)
- `games/sudoku/` — `board-frame` (1:1), `doodle-1` … `doodle-6` (1:1)

## `src/` tree
```text
src/
├── main.tsx · App.tsx · index.css · vite-env.d.ts
├── app/            router.ts (hash routes, launch intents) · GameHost.tsx (lazy games)
├── config/         gameIds · gamesRegistry (themes, spines, dark palettes, daily modes) · artManifest
│                   decorCatalog (items, spots, visibility, equip) · milestones (all unlocks) · seasons · feats
│                   gameModes (per-mode targets, warm-up) · progress (summary type) · letters (mail)
├── store/          useArcadeStore.ts (zustand, schema v4, useProgress) · saves.ts
├── utils/          seededRandom · shareCode · daily · clipboard · feedback · format · blockZoom
├── hooks/          useElementSize · useMediaQuery · useReducedMotion
├── components/
│   ├── ArtSlot.tsx · MiniGameShell.tsx
│   ├── shell/      GameOptionsSheet · HowToSheet · HudTimer · VictoryOverlay · theme
│   ├── room/       LivingRoom · RoomTopBar · CrtTv · TvConsole (VCR) · TapeFlights
│   │               VhsShelf · WallDecor (posters, toppers, hanger, strings) · TopperEffects
│   │               DecorPanel · DecorCard · BottomDock · StatsSheet · ShareCardSheet · ReceiptCard
│   │               SeedSheet · DailyHubSheet · TrophiesSheet · SettingsSheet · LetterSheet · PostItNote
│   ├── fallbacks/  Emblem · shapes · CardBackArt · RoomArt · PostersArt · PostersMore · PostersTravel · PostersVariants · PostersSponge · PostersKart
│   │               ToppersArt · ToppersMore · ToppersTreats · ToppersMario · ToppersHoliday · HangersArt · HangersHoliday · Wallpapers · DecorThumbs
│   │               GameMotif · ShelfArt
│   └── ui/         Icon · Sheet · Toast · Confetti · RunBars · Controls · SecretTime · ProgressBar
└── games/
    ├── types.ts · launch.ts · useGameSession.ts · hints.ts · shareCode.ts · engines.test.ts
    ├── shared/     cards · PlayingCard · sortCore · Doodles · RevealArt
    └── spider-solitaire/ · drink-sort/ · zen-tile-match/ · tripeaks/ · arrow-tap-away/
        bento-blocks/ · pop-them/ · ten-crush/ · sudoku/      (engine.ts + index.tsx each)
```
