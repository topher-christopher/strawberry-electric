# STATUS.md — Strawberry Electric v1.4

Phase 1 (solo offline) · v1.4.0 · 2026-12-01 · `npx tsc --noEmit`, `npm run build` and `npm test` (69 tests) pass. Older changelogs: [`archive/`](archive/).

## v1.4 changes
- **iPad zoom:** an attempted double-tap zoom fix (locked viewport, blocked pinch gestures, app-wide `touch-action`) made zooming back out harder and was reverted to the v1.3 behaviour (`touch-action: manipulation` on buttons and boards only).
- **TriPeaks:** Hint picks the card that keeps the longest run going (`bestPlay`), rings it until you move, rings the pile card it plays on, and a toast names it ("play the 5♣ on the 4♠" / "draw from the deck"). Drawing flashes the new pile card and floats a "Dealt 8♦" tag ("streak lost" when a run of 2+ ends).
- **Pop Them! modes:** the 3-stamp chill mode is gone. **Classic** (4 stamps, one sheet) stays for quick games; **Refill** (4 stamps), **Zen** (3 stamps, huge pops) and **Hard** (4 stamps, ~140-pop games) drop new stamps in from the top after every pop out of a fixed reserve (160 / 240 / 720) — clear the sheet *and* the reserve to finish, otherwise it keeps going and never dead-ends. Hard is never the Daily. The reserve is a seeded sequence (`seed` + `reserve` left), so Undo, saves and seeds stay exact. The bolt stamp is now a solid grey tile so it can't be mistaken for the hatched heart.
- **Pop Them! backgrounds:** Options → Background (Plain · Surprise · TV · Couch · Berry) shows Arrow Tap-Away's secret sketches (same `arrow-tap-away/reveal-N` art) under the stamps. It is cosmetic (`OptionDef.cosmetic`), so it never changes the dealt board.
- **Satisfying finishes:** a completed Spider run now tumbles into its foundation slot one card at a time (King first), then rings and floats **+100**. Pop Them! pops ripple outward from your tap; 6+ stamps throw confetti and a shock ring, 10+ (**BIG POP!**) also thumps the sheet, 15+ (**MEGA POP!**) thumps harder. All of it is skipped under Reduce Motion.
- **Trophies that say what's missing:** set-based goals list exactly what's left (Warp Zone / Big Brain / Snack Break / Channel Surfer → the tapes; a tape's score trophy → the modes; Perfect Day & friends → today's Daily Tapes still unfinished). The home screen also pops a little bubble under the 🏆 now and then (`TrophyNudge`, `src/config/nudges.ts`): "Just 1 more win…", "Come back tomorrow to unlock…", "Win on Pop Them! to unlock…", plus a few tips; tap to open Trophies/Daily, ✕ to dismiss. Unlock banners are now sticky (tap, swipe or ✕) and sit under the top bar.
- **Removed** the testing-only "Unlock all decor" setting and every code path behind it; old saves drop the stale flag on load.
- Tests: `bestPlay` lookahead, refill/reserve invariants, cosmetic background; the reset test checks preferences survive.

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
