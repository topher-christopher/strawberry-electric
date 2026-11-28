# STATUS.md — Strawberry Electric v1.2

Phase 1 (solo offline) · v1.2.0 · 2026-11-28 · `npx tsc --noEmit`, `npm run build` and `npm test` (32 tests) pass. Older changelogs: [`archive/`](archive/).

## v1.2 changes
- **Hint tracking:** every game's Hint button reports to the session (`session.noteHint()`; Undo never rewinds it, asking twice on the same board counts once). Runs end with a shared bonus — **no hints +25%, 1–2 hints +10%** (`src/games/hints.ts`). The Hint button shows a live count badge; the victory card shows a Hints stat, the bonus line and a "Solved solo" tag.
- **Hint stats everywhere:** per-game `hintFreeClears` + `totalHints`, hints on every run and Daily entry. Shown in Stats (summary row, "no-hint" clears per tape, Hints used, recent runs), the Couch Arcade share card, the Daily hub and the Daily receipt (HINTS per tape, HINTS USED, HINT-FREE TAPES). New trophies: Figured It Out, No Peeking (25), Big Brain (hint-free clear on all 9).
- **Room grows with milestones:** **Double Stack** (10 clears) opens a second TV-top spot; **Gallery Wall** (20 clears) adds a second poster on each wall (staggered collage). Posters can hang in any spot and swap if already up elsewhere; any spot can be emptied.
- **New decor (harder unlocks):** posters Mario Bros. Pixel (30 clears), Sonic (7-day streak), Baby Goats (15 high scores), Mario Party (25 Daily Tapes), Waluigi (15 hint-free clears), DK Jamboree (60 clears), Jurassic Park (40 hint-free clears), 487 (100 clears). Toppers Film Camera (15 clears), Dino Figurines (10 high scores), Beanie Babies (5-day streak), GameCube (clear all 9). **Christmas:** Merry & Bright poster, Charlie Brown Tree topper and Christmas Bulbs string are free Nov 15 – Jan 6 (kept for good at 20 clears). Toppers are toys: tap to hop (camera flashes, cans fizz).
- **Decorate panel:** spot chips (Left / Right / Left 2 / Right 2 / TV top / TV top 2 / String / Cans); tapping a spot in the room selects it. **Wall string:** Fairy Lights, Film Photo String (clothespins + instant photos, 5 clears), Christmas Bulbs, or Bare Wall.
- **Header + TV:** 🔥 **Daily** pill is wider with a warm glow until today's tapes are played and a streak badge; 🏆 is icon-only. The TV badge now reads **Panasonic**. Store schema v3 (old saves migrate; unknown decor ids are cleaned).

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
- `room/posters/` (3:4) — `poster-left-1`, `poster-left-2`, `poster-right-1`, `poster-right-2`, `poster-christmas`, `poster-mario-bros`, `poster-sonic`, `poster-baby-goats`, `poster-mario-party`, `poster-waluigi`, `poster-dk-jamboree`, `poster-jurassic-park`, `poster-487`
- `room/toppers/` (1:1, transparent) — `topper-cans`, `topper-1`, `topper-2`, `topper-xmas-tree`, `topper-camera`, `topper-dinos`, `topper-beanies`, `topper-gamecube`
- `room/string/` (4:5) — `photo-1` … `photo-6` (your own pictures on the Film Photo String; phones show 1–4, tablets all 6)
- `room/cans/` (1:2) — `can-original`, `can-voltage-berry`, `can-kiwi-shock`, `can-midnight-plum`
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
├── config/         gameIds · gamesRegistry (themes, dark palettes, daily modes) · artManifest
│                   decorCatalog (items, unlock rules, slots, upgrades, equip) · achievements
├── store/          useArcadeStore.ts (zustand, schema v3, useProgress) · saves.ts
├── utils/          seededRandom · shareCode · daily · clipboard · feedback · format
├── hooks/          useElementSize · useReducedMotion
├── components/
│   ├── ArtSlot.tsx · MiniGameShell.tsx
│   ├── shell/      GameOptionsSheet · HowToSheet · HudTimer · VictoryOverlay · theme
│   ├── room/       LivingRoom · RoomTopBar · CrtTv · TvConsole (VCR) · TapeFlights
│   │               VhsShelf · WallDecor (posters, toppers, wall strings, clock)
│   │               DecorPanel · BottomDock · StatsSheet · ShareCardSheet · ReceiptCard
│   │               SeedSheet · DailyHubSheet · TrophiesSheet · SettingsSheet
│   ├── fallbacks/  Emblem · CardBackArt · RoomArt · PostersArt · ToppersArt · DecorThumbs
│   │               GameMotif · ShelfArt
│   └── ui/         Icon · Sheet · Toast · Confetti · RunBars · Controls
└── games/
    ├── types.ts · launch.ts · useGameSession.ts · hints.ts · shareCode.ts · engines.test.ts
    ├── shared/     cards · PlayingCard · sortCore · Doodles
    └── spider-solitaire/ · drink-sort/ · zen-tile-match/ · tripeaks/ · arrow-tap-away/
        bento-blocks/ · pop-them/ · ten-crush/ · sudoku/      (engine.ts + index.tsx each)
```
