# STATUS.md — Strawberry Electric v1.5

Phase 1 (solo offline) · v1.5.0 · 2026-12-02 · `npx tsc --noEmit`, `npm run build` and `npm test` (70 tests) pass. Older changelogs: [`archive/`](archive/).

## v1.5 changes
- **Everything is a grind now.** Same Trophies sheet, same categories, same names and rewards — only the targets moved. Day one is still the hook (first spot + Strawberry Wave); after that nothing opens in a sitting. Sized for a heavy player at ~30 games/day: first week = day-count goals, first month = 500 games / 35 days / 150–300 wins, 2–3 months = 1,500 wins and most score masters, 4–6+ months = 5,000 games, 750 Daily Tapes, 1,800 no-hint wins.
- **Late-night posters:** The Late Show (Twilight) stays at **100** late games; Midnight Snack (Oh Boy, 3 AM) is now **250**.
- **Set goals take reps:** Warp Zone = 40 wins on *every* tape, Big Brain = 30 no-hint wins on every tape, Channel Surfer = 60 plays per tape, Binge Watcher = 40 games in a day on 20 days. A tape's score trophy now asks for the target score **10 times in every mode** (50 times for one-mode tapes); fans = 200 plays, warm-up beats = 60, tricks ×3–6. "Still need" hints show per-tape counts (`Pop Them! (3/40)`).
- **Room spots stretched** (25 · 100 · 250 · 500 · 1,000 games; 4 · 10 · 30 days). Poster copy math scales with the targets (e.g. 2nd 487 at 3,000 wins).
- **Holiday packs untouched** (short, time-limited, easy on purpose).
- Tests: a flawless 40-games-a-day month may open ≤4 items on day 1, ≤20% in week 1, ≤45% in month 1; old target-pinned tests now read the shared constants. `MILESTONES.md` regenerated from code with a Pacing section.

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
- `room/posters/` (3:4) — `poster-right-1`, `poster-baby-goats`, `poster-christmas`, `poster-mario-bros`, `poster-sonic`, `poster-mario-party`, `poster-waluigi`, `poster-waluigi-time`, `poster-dk-jamboree`, `poster-jurassic-park`, `poster-jurassic-amber`, `poster-487`, `poster-twilight`, `poster-new-moon`, `poster-eclipse`, `poster-breaking-dawn`, `poster-noah-kahn`, `poster-red-rocks`, `poster-alani`, `poster-haystack`, `poster-chapman`, `poster-chrysler`, `poster-nyc-brooklyn`, `poster-nyc-lindustrie`, `poster-tillamook`, `poster-tillamook-scoop`, `poster-wallace-gromit`, `poster-vetter`, `poster-bcn-sagrada`, `poster-bcn-guell`, `poster-bcn-gothic`, `poster-svq-alcazar`, `poster-svq-flamenco`, `poster-svq-cathedral`, `poster-svq-betis`, `poster-porto-douro`, `poster-porto-bridges`, `poster-lisbon-nata`, `poster-lisbon-tram`, `poster-sardines`, `poster-monk-sleepy`, `poster-monk-roast`, `poster-newyear`, `poster-mt-bachelor`, `poster-sb-flowers`, `poster-sb-balloon`, `poster-sb-frycook`, `poster-sb-imagination`, `poster-sb-jellyfish`, `poster-bb-employee`, `poster-bb-weenie`, `poster-bb-spitoon`, `poster-bb-pineapple`, `poster-bb-goofy`, `poster-sb-patrick`, `poster-slaughterhouse`
- `room/toppers/` (1:1, transparent) — `topper-1`, `topper-2`, `topper-xmas-tree`, `topper-camera`, `topper-polaroid`, `topper-dinos`, `topper-beanies`, `topper-gamecube`, `topper-haystack`, `topper-chrysler`, `topper-tillamook`, `topper-pizza`, `topper-monk-cup`, `topper-sardines`, `topper-newyear`, `topper-slaughterhouse`, `topper-2-lavender|ocean|slime|sunset`
- `room/cans/` (1:2) — `alani-witches-brew`, `alani-shaved-ice`, `alani-pink-slush`
- `room/hangers/` (1:1; the Vetter pennant is shown wider) — `hang-clock`, `hang-berry-neon`, `hang-hoop`, `hang-record`, `hang-wahh-neon`, `hang-vetter`, `hang-cheese-neon`, `hang-disco`, `hang-newyear`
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
├── utils/          seededRandom · shareCode · daily · clipboard · feedback · format
├── hooks/          useElementSize · useMediaQuery · useReducedMotion
├── components/
│   ├── ArtSlot.tsx · MiniGameShell.tsx
│   ├── shell/      GameOptionsSheet · HowToSheet · HudTimer · VictoryOverlay · theme
│   ├── room/       LivingRoom · RoomTopBar · CrtTv · TvConsole (VCR) · TapeFlights
│   │               VhsShelf · WallDecor (posters, toppers, hanger, strings) · TopperEffects
│   │               DecorPanel · DecorCard · BottomDock · StatsSheet · ShareCardSheet · ReceiptCard
│   │               SeedSheet · DailyHubSheet · TrophiesSheet · SettingsSheet · LetterSheet · PostItNote
│   ├── fallbacks/  Emblem · shapes · CardBackArt · RoomArt · PostersArt · PostersMore · PostersTravel · PostersVariants · PostersSponge
│   │               ToppersArt · ToppersMore · ToppersTreats · HangersArt · Wallpapers · DecorThumbs
│   │               GameMotif · ShelfArt
│   └── ui/         Icon · Sheet · Toast · Confetti · RunBars · Controls · SecretTime · ProgressBar
└── games/
    ├── types.ts · launch.ts · useGameSession.ts · hints.ts · shareCode.ts · engines.test.ts
    ├── shared/     cards · PlayingCard · sortCore · Doodles · RevealArt
    └── spider-solitaire/ · drink-sort/ · zen-tile-match/ · tripeaks/ · arrow-tap-away/
        bento-blocks/ · pop-them/ · ten-crush/ · sudoku/      (engine.ts + index.tsx each)
```
