# STATUS.md — Strawberry Electric v1.10.0

Phase 1 (solo offline) · v1.10.0 · 2026-12-15 · `npx tsc --noEmit`, `npm run build` and `npm test` pass (148 tests). Older changelogs: [`archive/`](archive/) (v1.9 = `v1.9-STATUS.md`).

## v1.10 changes (save safety, pause, music, Tall Order, Daily stats)
- **Save safety:** the store persists through `store/saveGuard.ts`. A save that fails to load is never overwritten (writes pause, a rescue copy is kept, a banner explains). `store/backups.ts` keeps one automatic snapshot a day in IndexedDB (last 10 days, never replaced by a sudden drop in games played), brings the newest back by itself if the save goes missing, lists them in Settings → Your data, asks the browser for persistent storage, and nudges for a backup file about once a week. Export now uses the share sheet (Save to Files / AirDrop) where it can.
- **Game header + sound:** every game has Room · title · Music · Dark Mode · Pause. Pause hides the board and stops the clock (How to play moved onto the Pause screen); Track Operator's shift stops with it. Games make no sound effects any more (haptics stay); the room's and every game's sound button plays looping background music (`utils/music.ts`, off by default) from `public/assets/audio/room-music.m4a`, made with `scripts/prep-music.sh`.
- **Room:** locked to Late-Night lighting (the toggle and the Settings choice are gone); the mail button moved into the old theme button's spot so it no longer covers the logo. **Arrow Tap-Away is shelved** (`SHELVED_IDS`): off the shelf, Daily, Triple Features, SURF, seed codes, rankings and trophies; its stats and saves are kept.
- **Sudoku:** Chill 6×6 plays exactly like 9×9 (number pad, Notes, Erase, Check; no tap-cycling or Assist). A hint rings the square it changed, shows the number it replaced, and says what it did. **Cafe Fizz Tall Order:** fill one tall bottle from small cups following an order ticket (always winnable; new Daily mode).
- **Daily stats:** tapes report a `headline` from `finalize()`, shown on the Daily hub and receipt instead of hints: time (Cafe Fizz, Zen Tiles, Ten Crush, Next Train, and Spider / Sudoku / Bento / Butter Melt with a `no hints ✓`), longest streak (TriPeaks, Track Operator, whose HUD now shows Streak instead of Moves), biggest pop (Pop Them! 1 and 2), moves vs par (Tape Return, Tape Jam), coach match % or drills right (Mahjong; Dailies are Guided Table or Drills only). Receipt totals: Tapes won · Time on tape · Tape records. **Pop Them! 2** feels juicier (press preview, confetti, landing squash, MEGA flash).

## Game roster
| CH | Tape (`id`) | Modes |
| --- | --- | --- |
| 03 | Spider Solitaire (`spider-solitaire`) | as in v1.7 |
| 04 | Cafe Fizz (`drink-sort`) | Classic Sort / Tall Order × 4 / 5 / 6 drinks |
| 05–06 | Zen Tiles · TriPeaks | as in v1.7 |
| 07 | ~~Arrow Tap-Away~~ (`arrow-tap-away`) | shelved in v1.10 (stats and saves kept) |
| 08–10 | Bento · Pop Them! · Ten Crush | as in v1.7 |
| 11 | Pocket Sudoku (`sudoku`) | Chill 6×6 / Classic 9×9 × Easy / Medium / Hard (both play the same way) |
| 12 | Tape Return (`tape-return`) | Easy / Medium / Hard (300 boards each) |
| 13 | Next Train (`next-train`) | Rush Hour Easy / Medium / Hard |
| 14 | Butter Melt (`butter-melt`) | Soft / Room temp / Fridge cold |
| 15 | Pop Them! 2 (`pop-them-2`) | Classic Clear / 3-Wave Cascade × Both / Boosters / Chameleon |
| 16 | Track Operator (`track-operator`) | Short / Full / Endless × Metro Center / Rosslyn |
| 17 | Tape Jam (`tape-jam`) | Easy / Medium / Hard (360 rooms) |
| 18 | Pocket Mahjong (`mahjong`) | Guided Table / Strategy Drills / Open Table (Dailies: Guided or Drills only) |

## Art drop-in paths (`public/assets/`, PNG/WebP/JPG; source of truth `src/config/artManifest.ts`)
- **New in v1.10:** background music `audio/room-music.m4a` is in: the first 20:50 of the C418 "relax, everything will be okay" mix at 64 kbps (9.2 MB), looping back to the start. Remake it with `sh scripts/prep-music.sh "<file>" [minutes or m:ss] [kbps]`; source audio in the repo root is git-ignored (GitHub rejects files over 100 MB).
- **Removed in v1.10:** the six Sudoku doodle digits (`games/sudoku/doodle-1…6`); 6×6 uses numbers like 9×9.
- **Posters** `room/posters/` (3:4), **toppers** `room/toppers/` (1:1), **hangers** `room/hangers/` (1:1), **Mahjong** `games/mahjong/`, **Tape Return** `games/tape-return/`, **Tape Jam** `games/tape-jam/`: unchanged from v1.9 (full list in Settings → Art slot checklist).

## `src/` tree
```text
src/
├── main.tsx · App.tsx (starts save safety) · index.css · vite-env.d.ts
├── app/            router.ts · GameHost.tsx
├── config/         gameIds · gamesRegistry · artManifest · decorCatalog · milestones · garden · seasons · feats
│                   gameModes · progress · letters · nudges · circuits · shelf
├── store/          useArcadeStore.ts (schema v7; RunHeadline, Daily stat + seconds) · saves.ts
│                   saveGuard.ts (guarded storage, rescue copies, backup rules) · backups.ts (IndexedDB snapshots, restore, export)
├── utils/          seededRandom · shareCode · daily · clipboard · feedback (haptics only) · music · format · blockZoom · receiptImage
├── hooks/          useElementSize · useMediaQuery · useReducedMotion · useReceiptShare
├── components/     ArtSlot · MiniGameShell (Pause button + Pause screen) · shell/ · ui/
│   ├── room/       … RoomTopBar (mail + music) · DailyHubSheet (headline stats) · SettingsSheet (music, automatic backups) …
│   └── fallbacks/
└── games/
    ├── types (FinalResult.headline) · launch · useGameSession (paused / setPaused) · hints · undos · shareCode · engines.test.ts
    ├── shared/     cards · PlayingCard · sortCore · Doodles · RevealArt · movies · LabelTitle
    ├── drink-sort/     engine · tall (Tall Order rules, generator, solver) · index
    ├── spider-solitaire/ zen-tile-match/ tripeaks/ arrow-tap-away/ (shelved) bento-blocks/ pop-them/ ten-crush/
    ├── sudoku/         engine (hintCell reports from → to) · index (one play style for 6×6 and 9×9)
    ├── tape-return/ · next-train/ · butter-melt/ · tape-jam/ · track-operator/ (stops with Pause)
    ├── pop-them-2/     engine · index (press preview, confetti, landing squash)
    └── mahjong/        tiles · engine (coach tally, headline) · coach (followsCoach) · CoachPanel · TileFace · index
scripts/            gen-tape-return.ts · gen-butter-melt.ts · gen-tape-jam.ts · prep-music.sh
```
