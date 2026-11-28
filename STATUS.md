# STATUS.md — Strawberry Electric v1.1

Phase 1 (solo offline) · v1.1.0 · 2026-11-28 · `npx tsc --noEmit`, `npm run build` and `npm test` (28 engine tests) pass. Older changelogs: [`archive/`](archive/).

## v1.1 changes
- **VCR console:** the cans gave way to a front-loading VCR deck (slot, HI-FI/loaded lights, Eject). Tapes fly from the shelf into the slot; swapping, SURF, Eject and OFF pop the old cassette out so it tumbles off the bottom of the screen. Console keys: **SEED** (seed launcher), **SURF** (random tape + 200ms static), **OFF** (eject + Zen screensaver). The cans now sit on the TV as a selectable **Strawberry Electric Cans** topper (tap for fizz).
- **Universal seed codes:** `CC-XXXX[-OPT]` using the tape's channel (03–11), e.g. `03-WMT7`, `11-K9P2-9M`. Typed on the home screen, a code loads that tape and opens the exact board; bare 4-character codes still work in-game.
- **Header hub:** bigger 🏆 / 🔥 pills. 🏆 opens Trophies (milestones + collection); 🔥 opens **Today's Daily Tapes** — a date-seeded mode per game, today's scores, ★ NEW RECORD badges, a combined total and a shareable Daily receipt.
- **Shell:** Sun/Moon **Dark Mode** beside `?` (one setting for every game, each with its own dark palette); `NEW` → **OPTIONS** ("Game Options"); universal plum-and-berry card back for Spider + TriPeaks; wider layouts on tablets (iPad); auto-deploy to GitHub Pages on every push to `main` (installable offline at topher-christopher.github.io/strawberry-electric).
- **Games:** Spider felt watermark; **Cafe Fizz** rename with a charcoal counter and six new drinks; TriPeaks parchment + slow mandala, deck counter pill, no DRAW button; Arrow Tap-Away multi-cell polyomino blocks (always solvable); **Bento Blocks** replaces Stamps on CH 08 (Endless 8×8 + exact-fit Puzzle); Sudoku 6×6 tap-cycle fix.
- **Store schema v2:** `settings.gameDark`, `dailyScores`, `dailyStats`, cans topper default; v1 saves migrate and orphaned Stamps saves are purged.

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
- `room/posters/` — `poster-left-1`, `poster-left-2`, `poster-right-1`, `poster-right-2` (3:4)
- `room/cans/` — `can-original`, `can-voltage-berry`, `can-kiwi-shock`, `can-midnight-plum` (1:2)
- `room/toppers/` — `topper-cans` (2 upright + 1 empty on its side), `topper-1`, `topper-2` (1:1)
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
│                   decorCatalog · achievements
├── store/          useArcadeStore.ts (zustand, schema v2) · saves.ts
├── utils/          seededRandom · shareCode · daily · clipboard · feedback · format
├── hooks/          useElementSize · useReducedMotion
├── components/
│   ├── ArtSlot.tsx · MiniGameShell.tsx
│   ├── shell/      GameOptionsSheet · HowToSheet · HudTimer · VictoryOverlay · theme
│   ├── room/       LivingRoom · RoomTopBar · CrtTv · TvConsole (VCR) · TapeFlights
│   │               VhsShelf · WallDecor · DecorPanel · BottomDock · StatsSheet
│   │               ShareCardSheet · ReceiptCard · SeedSheet · DailyHubSheet
│   │               TrophiesSheet · SettingsSheet
│   ├── fallbacks/  Emblem · CardBackArt · RoomArt · GameMotif · ShelfArt
│   └── ui/         Icon · Sheet · Toast · Confetti · RunBars · Controls
└── games/
    ├── types.ts · launch.ts · useGameSession.ts · shareCode.ts · engines.test.ts
    ├── shared/     cards · PlayingCard · sortCore · Doodles
    └── spider-solitaire/ · drink-sort/ · zen-tile-match/ · tripeaks/ · arrow-tap-away/
        bento-blocks/ · pop-them/ · ten-crush/ · sudoku/      (engine.ts + index.tsx each)
```
