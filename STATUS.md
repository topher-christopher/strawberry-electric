# STATUS.md — Strawberry Electric v1.8.0

Phase 1 (solo offline) · v1.8.0 · 2026-12-11 · `npx tsc --noEmit`, `npm run build` and `npm test` pass (127 tests). Older changelogs: [`archive/`](archive/) (v1.7 = `v1.7-STATUS.md`).

## v1.8 changes
- **CH 18 Pocket Mahjong:** a zero-timer 4-player table (you + three relaxed AIs). Your draw is automatic, so each turn is one tap to discard. Chow / Pong / Kong / Mahjong! / Pass pills pop up when a discard is yours to claim. Any 4 sets + 1 pair wins, and named patterns multiply the score. Modes: **Guided Table** (glows, Ready tracker, tips), **Strategy Drills** (8 "what would you discard?" hands with explanations), **Open Table**.
- **Tape names swapped:** the original game is now **Tape Return** (`tape-return`, CH 12) and Night Drop is **Tape Jam** (`tape-jam`, CH 17). Store schema v7 renames every stat, Daily entry and save, so nothing is lost. Tapes in both games now carry **real titles** (Twilight, The Exorcist, Love Island, Hamilton…) on six shelves (`games/shared/movies.ts`).
- **New animations:** Tape Return finishes with a **Be Kind ⏪ Rewind** neon sign, a spinning rewind badge and tape reels at the return slot. Each Tape Jam return bursts out of its slot, bigger as she gets closer to done (callouts, cassette meter, screen thump, an "ALL RETURNED!" finale). `MiniGameShell` gains a `victoryDelay` prop so the results card waits for these.
- **Living decor:** **Vase & Flowers** (5 winter flowers earned in the Flower Shop; each lasts its real vase life, wilting day by day, then the vase is empty again), the **Orchid** (grows while out and watered; tap to water) and **Pete the Penguin** (tips over now and then; tap him back up). The **Plant Shelf** hanger holds the vase or the orchid. All in `config/garden.ts` + `components/room/LivePlants.tsx`.
- **More decor:** 12 posters (Concerts with Red Rocks: flipturn, Arcy Drive, Djo, Hippo Campus · X-Rays: elbow, ankle · Astoria: Fighting Fishermen, sea lions · Dingo · A Christmas Carol at Ford's · Luray Caverns · Zenon) and 5 hangers (two cross-stitches, Krusty Krab window, shot-glass shelf, plant shelf). Every v1.7 trophy that had no decor now has some; Green Thumb and Fresh Cut are new. 160 trophies · 131 decor. See `MILESTONES.md`.

## Game roster
| CH | Tape (`id`) | Modes |
| --- | --- | --- |
| 03–11 | Spider · Cafe Fizz · Zen Tiles · TriPeaks · Arrows · Bento · Pop Them! · Ten Crush · Sudoku | as in v1.7 |
| 12 | Tape Return (`tape-return`) | Easy / Medium / Hard (300 boards each) |
| 13 | Next Train (`next-train`) | Rush Hour Easy / Medium / Hard |
| 14 | Butter Melt (`butter-melt`) | Soft / Room temp / Fridge cold |
| 15 | Pop Them! 2 (`pop-them-2`) | Classic Clear / 3-Wave Cascade × Both / Boosters / Chameleon |
| 16 | Track Operator (`track-operator`) | Short / Full / Endless × Metro Center / Rosslyn |
| 17 | Tape Jam (`tape-jam`) | Easy / Medium / Hard (360 rooms) |
| 18 | Pocket Mahjong (`mahjong`) | Guided Table / Strategy Drills / Open Table |

## Art drop-in paths (`public/assets/`, PNG/WebP/JPG; source of truth `src/config/artManifest.ts`)
- **New posters** `room/posters/` (3:4): `poster-flipturn`, `poster-arcy-drive`, `poster-djo`, `poster-hippo-campus`, `poster-dingo`, `poster-xray-elbow`, `poster-xray-ankle`, `poster-christmas-carol`, `poster-astoria-fishermen`, `poster-astoria-sealions`, `poster-luray`, `poster-zenon`.
- **New toppers** `room/toppers/` (1:1): `topper-vase` (empty vase), `topper-orchid`, `topper-pete`; vase flowers `flower-paperwhites`, `flower-red-rose`, `flower-christmas-rose`, `flower-amaryllis`, `flower-winter-bouquet` (wilting is added in code).
- **New hangers** `room/hangers/` (1:1; the shot-glass shelf is 3:2): `hang-stitch-so-it-goes`, `hang-stitch-jan-4`, `hang-krusty-window`, `hang-shot-glasses` (the Plant Shelf is drawn live, no slot).
- **Mahjong** `games/mahjong/`: `spine` (4:1), `tv-preview` (16:10), `tile-back` (3:4), `bamboo-1`, `dragon-red` (Strawberry Electric bolt stamp), `flower-tile` (1:1).
- **Renamed folders:** `games/tape-return/` (`hero-label`, `label-1…6`), `games/tape-jam/` (`genre-1…6`, `drop-box`). Everything else is unchanged from v1.7 (full list in Settings → Art slot checklist).

## `src/` tree
```text
src/
├── main.tsx · App.tsx · index.css · vite-env.d.ts
├── app/            router.ts · GameHost.tsx
├── config/         gameIds · gamesRegistry · artManifest · decorCatalog (plants, shelf) · milestones · garden (flowers, orchid)
│                   seasons · feats · gameModes · progress · letters · nudges · circuits · shelf
├── store/          useArcadeStore.ts (zustand, schema v7: garden, toV6, toV7 renames) · saves.ts
├── utils/          seededRandom · shareCode · daily · clipboard · feedback · format · blockZoom · receiptImage
├── hooks/          useElementSize · useMediaQuery · useReducedMotion · useReceiptShare
├── components/     ArtSlot · MiniGameShell (victoryDelay) · shell/ · ui/
│   ├── room/       … + LivePlants (vase, orchid, Pete) · GardenCard (Flower Shop, orchid care)
│   └── fallbacks/  … + PostersV18 · HangersV18 · PlantsArt
└── games/
    ├── types · launch · useGameSession · hints · undos · shareCode · engines.test.ts
    ├── shared/     cards · PlayingCard · sortCore · Doodles · RevealArt · movies · LabelTitle
    ├── spider-solitaire/ drink-sort/ zen-tile-match/ tripeaks/ arrow-tap-away/ bento-blocks/ pop-them/ ten-crush/ sudoku/
    ├── tape-return/    engine · library (900) · index (Be Kind Rewind)
    ├── next-train/ · butter-melt/ · pop-them-2/ · track-operator/
    ├── tape-jam/       engine (solver, symmetry) · library (360) · index (escalating returns)
    └── mahjong/        tiles (shanten, patterns) · engine (table, AI, drills) · TileFace · index
scripts/            gen-tape-return.ts · gen-butter-melt.ts · gen-tape-jam.ts
```
