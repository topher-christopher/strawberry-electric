# STATUS.md — Strawberry Electric v1.9.0

Phase 1 (solo offline) · v1.9.0 · 2026-12-12 · `npx tsc --noEmit`, `npm run build` and `npm test` pass (130 tests). Older changelogs: [`archive/`](archive/) (v1.8 = `v1.8-STATUS.md`).

## v1.9 changes (Pocket Mahjong learning mode)
- **Coach card** on the Guided Table: the move in words ("Throw 8 Dots", "Take the Pong", "Pass"), why, and on calls when the opposite would be right. The coach's throw is raised and ringed; its call is starred.
- **Learn button:** *This move* (every choice compared, the hand sorted into sets / pair / near-sets / loose tiles, which bonus hands are still alive), *Players* (each opponent's sets and throws, explained, with a Quiet / Watch / Careful tag), *Tiles* (every face and how to read it) and *Basics*. The Open Table and Drills get Tiles + Basics only.
- **After each hand** a short lesson says why it ended that way. Drills now say why the best tile is best. Dragons have a corner index (Rd, Gr, Wh).
- All teaching logic is in `games/mahjong/coach.ts` (pure, tested); the table engine and saves are unchanged.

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
    └── mahjong/        tiles (shanten, patterns) · engine (table, AI, drills) · coach (lessons) · CoachPanel · TileFace · index
scripts/            gen-tape-return.ts · gen-butter-melt.ts · gen-tape-jam.ts
```
