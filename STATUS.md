# STATUS.md — Strawberry Electric v1.5

Phase 1 (solo offline) · v1.5.0 · 2026-12-02 · `npx tsc --noEmit`, `npm run build` and `npm test` (76 tests) pass. Older changelogs: [`archive/`](archive/).

## v1.5 changes
- **Everything is a grind** (Trophies sheet, categories and rewards unchanged; only targets moved). Kept as before: Front Left spot, Pressed Play, Tune In, Snack Break, Warp Zone, Big Brain, Opening Night, Figured It Out, The Late Show (100). Every other non-holiday milestone is at least ~2.3× harder, most 5–15× (Mode Hopper / Glow Up are capped at every mode / every tape). Streak and Daily-sweep trophies that carried their length in the name were renamed (Three Weeks on the Couch, Six-Week Rental, Three-Month Membership, The Daily Two Thousand, Perfect Double Century).
- **Late-night:** Midnight Snack (Oh Boy, 3 AM) 25 → 250; The Late Show stays 100.
- **Per tape:** fans 250 plays, warm-up beats 100, tricks 25–150, score trophies = target score **40 times in every mode** (150 for one-mode tapes). Channel Surfer 50 plays per tape; Binge Watcher 40 games a day on 25 days.
- **Poster copies:** capped at the 4 poster spots (the counter keeps counting, nothing more is earned); each extra copy costs the goal again — Pressed Play every **500** games (was 40).
- **Room spots:** TV Top Left 15 games (matches Tune In), then 10 days · 150 · 400 games · 30 days · 800 games · 75 days · 2,000 games.
- **Holiday packs untouched.** Unlocks are derived, so raising a goal re-locks anything already earned below it.
- **Copies match spots:** posters ×4 (4 poster spots), toppers are single objects for the 2 TV spots, wallpaper / hanger / string are one each; counters keep counting past the cap. Pinned by tests.
- **New decor:** Mario Kart poster (Shy Guy × Waluigi on Rainbow Road), toppers for Waluigi ("WAHHH!"), Shy Guy (blushing "…hi!"), a Kart Racer (tosses a banana peel out the back and it lands in the road) and a smiling Banana Peel ("wheee!"). Unlocked by five new grind trophies: Mushroom Cup (1,000 wins), Flower Cup (3,000 games), Star Cup (600 Daily Tapes), Special Cup (400 high scores), Rainbow Road (180 days).
- **Christmas '26:** a **Christmas Countdown** wall hanger (a calendar plaque with a live "days to go", flips at midnight, "MERRY CHRISTMAS!" on the day, then counts to next year; tap for "N sleeps!"), a **Snow Globe** (shake for a flurry) and the first **wide TV topper**, the **Snow Globe Winter Village '26** (seven globes scattered at different heights, one on a gift box; tap to shake them all). All in the Christmas pack: the countdown is the easiest unlock (play one game this season) so she has it for the whole run-up; the snow globe is 50 wins; the Winter Village is the pack's biggest grind at 150 wins, so it always comes after the single globe. A wide topper spans both TV spots (the same id in `topper` and `topper2`, art drawn 2:1), so it also needs TV Top Right (800 games) before it can go up; a normal topper on either half, or clearing either half, frees the other. Every holiday item's name now carries its year ('26 / '27); new holiday ids end in the year (`-26`) so the next Christmas can add its own. A "Bad Day to Be a Hot Dog" Fourth of July pack is sketched (commented out) in `seasons.ts` until closer to the date.
- **Lisbon tram poster** now says **À nossa!** (was "Eléctrico 28"), and the sardine tin's bubble is **À nossa!** (Portuguese cheers) instead of "olá!".
- Tests: a flawless 40-games-a-day month opens ≤5 items on day 1, ≤10 in week 1, ≤35% of the collection by day 30. `MILESTONES.md` regenerated from code (Pacing section).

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
├── utils/          seededRandom · shareCode · daily · clipboard · feedback · format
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
