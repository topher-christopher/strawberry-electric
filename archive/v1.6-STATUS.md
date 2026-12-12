# STATUS.md — Strawberry Electric v1.6.0

Phase 1 (solo offline) · v1.6.0 · 2026-12-05 · `npx tsc --noEmit`, `npm run build` and `npm test` pass (96 tests). Older changelogs: [`archive/`](archive/) (v1.5.2 = `v1.5.2-STATUS.md`).

## v1.6 changes
- **Three new tapes:** **CH 12 Tape Jam** (slide the VHS tapes, free the glowing Strawberry Electric tape; Easy / Medium / Hard), **CH 13 Next Train** (DC Metro look: *Rush Hour* rail yard with 4 berths and riders queued in order, or *Flow*, a real-time Metro Center / Rosslyn shift with switches and signals, calm off-peak and collisions at peak), and **CH 14 Butter Melt** (roll a stick of butter across an isometric butcher block into the skillet: saltines, soft buttons, heavy scales, and a knife that splits it into pats). Tape Jam and Butter Melt deal from libraries generated offline (`scripts/gen-*.ts`), where every board is solver-checked, has no dead ends, and has an exact par. Rush yards are solvable by construction.
- **Triple Feature** (SEED sheet → 🎬): one `TF-XXXX` code deals 3 random tapes with random non-endless modes. Both players get identical boards and compare totals on the recap card; the first finish on each tape counts. Optional head-to-head tally (I won / tie / they won, or skip). Nothing goes online.
- **Daily Tapes:** always **9 tapes a day** picked from all 12 (same lineup on every device), never an endless mode (Bento Endless and Next Train Flow are excluded from Daily and Triple Feature).
- **VHS shelf pages:** same layout. The front shelf holds the 9 tapes with the most time played, and a swipe opens a second, mostly empty shelf (new tapes start there).
- **Zen Tiles is longer and harder** (60 / 90 / 120 tiles, up to 12 faces, matching tiles spread apart, still solvable by construction). **Unlock banners** jump straight to the item in Decorate when tapped (swipe or ✕ still dismisses).
- **Trophies:** set goals now ask for **any 9 different tapes** (nothing already earned is lost). Arrows/Bento decor moved to new-tape trophies (Be Kind Rewind, Rush Hour Hero, Hot Skillet, Knife Skills…). Store schema v5. See `MILESTONES.md`.

## Game roster
| CH | Tape (`id`) | Modes |
| --- | --- | --- |
| 03 | Spider Solitaire (`spider-solitaire`) | 1 or 2 suits |
| 04 | Cafe Fizz (`drink-sort`) | 4 / 5 / 6 drinks |
| 05 | Zen Tile Match (`zen-tile-match`) | 60 / 90 / 120 tiles |
| 06 | TriPeaks Solitaire (`tripeaks`) | classic |
| 07 | Arrow Tap-Away (`arrow-tap-away`) | 6×6 / 8×8 / 10×10 · Easy bars / Standard L / Hard zig-zag |
| 08 | Bento Blocks (`bento-blocks`) | Endless 8×8 / Bento Puzzle · Easy / Medium / Hard |
| 09 | Pop Them! (`pop-them`) | Classic · Refill · Zen · Hard (+ background sketch) |
| 10 | Ten Crush (`ten-crush`) | classic |
| 11 | Pocket Sudoku (`sudoku`) | Chill 6×6 (numbers or Patterns) / Classic 9×9 · Easy / Medium / Hard |
| 12 | Tape Jam (`tape-jam`) | Easy / Medium / Hard (par from the solver) |
| 13 | Next Train (`next-train`) | Rush Hour yard Easy / Medium / Hard · Flow shift at Metro Center or Rosslyn |
| 14 | Butter Melt (`butter-melt`) | Soft / Room temp / Fridge cold (par from the solver) |

## Art drop-in paths (`public/assets/`)
Use PNG, WebP or JPG with these names, then rebuild. Live status is in Settings → Art slot checklist. Source of truth: `src/config/artManifest.ts`.
- `room/posters/` (3:4): `poster-mario-kart`, `poster-right-1`, `poster-baby-goats`, `poster-christmas`, `poster-mario-bros`, `poster-sonic`, `poster-mario-party`, `poster-waluigi`, `poster-waluigi-time`, `poster-dk-jamboree`, `poster-jurassic-park`, `poster-jurassic-amber`, `poster-487`, `poster-twilight`, `poster-new-moon`, `poster-eclipse`, `poster-breaking-dawn`, `poster-noah-kahn`, `poster-red-rocks`, `poster-alani`, `poster-haystack`, `poster-chapman`, `poster-chrysler`, `poster-nyc-brooklyn`, `poster-nyc-lindustrie`, `poster-tillamook`, `poster-tillamook-scoop`, `poster-wallace-gromit`, `poster-vetter`, `poster-bcn-sagrada`, `poster-bcn-guell`, `poster-bcn-gothic`, `poster-svq-alcazar`, `poster-svq-flamenco`, `poster-svq-cathedral`, `poster-svq-betis`, `poster-porto-douro`, `poster-porto-bridges`, `poster-lisbon-nata`, `poster-lisbon-tram`, `poster-sardines`, `poster-monk-sleepy`, `poster-monk-roast`, `poster-newyear`, `poster-mt-bachelor`, `poster-sb-flowers`, `poster-sb-balloon`, `poster-sb-frycook`, `poster-sb-imagination`, `poster-sb-jellyfish`, `poster-bb-employee`, `poster-bb-weenie`, `poster-bb-spitoon`, `poster-bb-pineapple`, `poster-bb-goofy`, `poster-sb-patrick`, `poster-slaughterhouse`
- `room/toppers/` (1:1, transparent): `topper-1`, `topper-2`, `topper-xmas-tree`, `topper-camera`, `topper-polaroid`, `topper-dinos`, `topper-beanies`, `topper-gamecube`, `topper-haystack`, `topper-chrysler`, `topper-tillamook`, `topper-pizza`, `topper-monk-cup`, `topper-sardines`, `topper-newyear`, `topper-slaughterhouse`, `topper-waluigi`, `topper-shy-guy`, `topper-mario-kart`, `topper-banana`, `topper-snowglobe-26`, `topper-2-lavender|ocean|slime|sunset`, plus the **wide 2:1** `topper-snowglobe-village-26` (spans both TV spots)
- `room/cans/` (1:2): `alani-witches-brew`, `alani-shaved-ice`, `alani-pink-slush`
- `room/hangers/` (1:1; the Vetter pennant is shown wider): `hang-clock`, `hang-berry-neon`, `hang-hoop`, `hang-record`, `hang-wahh-neon`, `hang-vetter`, `hang-cheese-neon`, `hang-disco`, `hang-newyear`. The Christmas countdown hanger has no drop-in slot because its number is live.
- `room/wallpapers/` (3:4, fills the screen): `wp-lavender`, `wp-sage`, `wp-strawberry`, `wp-wood`, `wp-mario`, `wp-cannon-beach`, `wp-red-rocks`, `wp-cheddar`, `wp-twilight`, `wp-candy-cane`, `wp-waluigi`, `wp-newyear`, `wp-flowers`, `wp-bamboo`
- `room/string/` (4:5): `photo-1` … `photo-6` (Cozy Strings), `wah-1` … `wah-8` (Waluigi's Decor)
- `games/<id>/`: `spine` (4:1) and `tv-preview` (16:10) for every tape, including `tape-jam`, `next-train`, `butter-melt`
- `games/shared/`: `card-back` (5:7, used by Spider + TriPeaks)
- `games/spider-solitaire/` and `games/tripeaks/`: `card-back` (5:7, overrides the shared one). TriPeaks also has `streak-badge` (1:1).
- `games/drink-sort/`: `cup-sticker`, `coaster-art` (1:1)
- `games/zen-tile-match/`: `tile-1` … `tile-12` (1:1; 9 / 10 / 12 faces per difficulty)
- `games/arrow-tap-away/`: `reveal-1` … `reveal-3` (1:1)
- `games/bento-blocks/`: `garnish-1` … `garnish-4` (1:1: tamago, salmon, edamame, sakura)
- `games/pop-them/`: `stamp-1` … `stamp-4` (1:1)
- `games/ten-crush/`: `clear-doodle` (4:3)
- `games/sudoku/`: `board-frame` (1:1), `doodle-1` … `doodle-6` (1:1)
- **New:** `games/tape-jam/`: `hero-label` (2:1, the Strawberry Electric tape's label) and `label-1` … `label-6` (2:1, rental tape labels)
- **New:** `games/next-train/`: `station-sign` (4:1)
- **New:** `games/butter-melt/`: `melt-doodle` (4:3, win card)

## `src/` tree
```text
src/
├── main.tsx · App.tsx · index.css · vite-env.d.ts
├── app/            router.ts (hash routes, launch intents incl. circuit legs) · GameHost.tsx (lazy games)
├── config/         gameIds · gamesRegistry (themes, spines, dark palettes, daily modes) · artManifest
│                   decorCatalog (items, spots, visibility, equip) · milestones (all unlocks) · seasons · feats
│                   gameModes (per-mode targets, warm-up) · progress · letters · nudges
│                   circuits (Triple Feature codes) · shelf (shelf pages by play time)
├── store/          useArcadeStore.ts (zustand, schema v5, useProgress) · saves.ts
├── utils/          seededRandom · shareCode · daily (9-tape lineup) · clipboard · feedback · format · blockZoom
├── hooks/          useElementSize · useMediaQuery · useReducedMotion
├── components/
│   ├── ArtSlot.tsx · MiniGameShell.tsx
│   ├── shell/      GameOptionsSheet · HowToSheet · HudTimer · VictoryOverlay · theme
│   ├── room/       LivingRoom · RoomTopBar · CrtTv · TvConsole (VCR) · TapeFlights · VhsShelf (pages)
│   │               WallDecor · TopperEffects · DecorPanel · DecorCard · BottomDock · StatsSheet
│   │               ShareCardSheet · ReceiptCard · SeedSheet · CircuitSheet · DailyHubSheet · TrophiesSheet
│   │               TrophyNudge · SettingsSheet · LetterSheet · PostItNote
│   ├── fallbacks/  Emblem · shapes · CardBackArt · RoomArt · Posters* · Toppers* · Hangers* · Wallpapers
│   │               DecorThumbs · GameMotif · ShelfArt
│   └── ui/         Icon · Sheet · Toast · Confetti · RunBars · Controls · SecretTime · ProgressBar
└── games/
    ├── types.ts · launch.ts · useGameSession.ts · hints.ts · undos.ts · shareCode.ts · engines.test.ts
    ├── shared/     cards · PlayingCard · sortCore · Doodles · RevealArt
    ├── spider-solitaire/ · drink-sort/ · zen-tile-match/ · tripeaks/ · arrow-tap-away/
    │   bento-blocks/ · pop-them/ · ten-crush/ · sudoku/      (engine.ts + index.tsx each)
    ├── tape-jam/       engine.ts (moves + BFS solver) · library.ts (generated) · index.tsx
    ├── next-train/     engine.ts · rush.ts · flow.ts (real-time sim) · RushView · FlowView · index.tsx
    └── butter-melt/    engine.ts (rolls, tiles, solver) · library.ts (generated) · index.tsx
scripts/            gen-tape-jam.ts · gen-butter-melt.ts (offline puzzle generators)
```
