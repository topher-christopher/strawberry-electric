# STATUS.md — Strawberry Electric v1.3

Phase 1 (solo offline) · v1.3.0 · 2026-12-01 · `npx tsc --noEmit`, `npm run build` and `npm test` (60 tests) pass. Older changelogs: [`archive/`](archive/).

## v1.3 changes
- **Decor:** new **Wallpaper** (14; Off = the Late-Night / Afternoon wall; horizon scenes sit above the TV, Haystack Rock towers off-screen) and **Wall Hanger** spots (clock, 4 bare-tube neons that flicker every 30–60s, hoop, record, pennant, disco ball). 56 posters in families with slide-out designs (Barcelona, Sevilla, Porto, Lisbon, Sleepy Monk, New York, Twilight Saga, Tillamook, Waluigi, Jurassic Park, SpongeBob, Bikini Bottom), 17 toppers incl. **Alani Nu** cans, a 5-color lava lamp and a **Slaughterhouse-Five** paperback (plus its poster). Strings: **Cozy Strings** (487 C♥K), **WAHHHHHH**, glowing Christmas bulbs, snowflakes, stockings. Every spot can be empty. Muted VHS spines (Zen Tiles unchanged).
- **Milestones:** 110 trophies + 9 room spots in `config/milestones.ts` (see [`MILESTONES.md`](MILESTONES.md)). Slower pacing (spots at 1 / 10 / 25 / 50 / 100 / 200 games and 3 / 7 / 21 days), per-game tricks, and limited packs **Christmas 2026** (Nov 15 – Jan 1) and **New Year's 2027** (Dec 25 – Jan 31, locked until then; four easy goals). Posters earn extra copies by repeating a milestone, and finished milestones keep a running **Times completed** tally.
- **Decorate:** icon tabs (Posters · TV Top · Hanger · Wallpaper · String) → spot pills → scrolling grid; locked spots are browsable with an unlock bar; locked items preview on the wall; progress + `1/2` copy badges, NEW tags, and a detail card with the variant drawer.
- **Trophies + Stats:** tabs for Trophies (Almost there, folding groups), Decor and Room spots. Stats adds **All games combined**, per-mode records and a hidden **Time**. "Clears" is now **Wins**.
- **Tap tricks & iPad:** every topper has its own effect, the logo hides a love note; landscape tablets get a full-width room (tabs in the top bar) and wider boards.
- **Mail:** a yellow **"New message!"** sticky note on the TV and a glowing mail icon in the top bar open airmail letters that write themselves out in handwriting; read letters live in the inbox for good. Letters come from `src/config/letters.ts` (first one: Dec 1, 2026). Settings → **Mark all mail unread** (or Reset all stats) brings the sticky note back.
- **Saves:** store schema v4 (day log, feats, per-mode stats; migrates v1.2 saves). Nothing is grandfathered: wipe with Settings → Reset all stats before handing it over.

## Game roster
| CH | Tape (`id`) | Modes |
| --- | --- | --- |
| 03 | Spider Solitaire (`spider-solitaire`) | 1 or 2 suits |
| 04 | Cafe Fizz (`drink-sort`) | 4 / 5 / 6 drinks |
| 05 | Zen Tile Match (`zen-tile-match`) | 36 / 60 / 84 tiles |
| 06 | TriPeaks Solitaire (`tripeaks`) | classic |
| 07 | Arrow Tap-Away (`arrow-tap-away`) | 6×6 / 8×8 / 10×10 · Easy bars / Standard L / Hard zig-zag |
| 08 | Bento Blocks (`bento-blocks`) | Endless 8×8 / Bento Puzzle · Easy / Medium / Hard |
| 09 | Pop Them! (`pop-them`) | 3 or 4 stamps |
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
    ├── shared/     cards · PlayingCard · sortCore · Doodles
    └── spider-solitaire/ · drink-sort/ · zen-tile-match/ · tripeaks/ · arrow-tap-away/
        bento-blocks/ · pop-them/ · ten-crush/ · sudoku/      (engine.ts + index.tsx each)
```
