# STATUS.md — Strawberry Electric v1.12.0

Phase 1 (solo offline) · v1.12.0 · 2026-12-26 · `npx tsc --noEmit`, `npm run build` and `npm test` pass (242 tests). Older changelogs: [`archive/`](archive/) (v1.11 = `v1.11-STATUS.md`).

## v1.12 changes (four new tapes and a present for everyone)
- **Four new tapes:** Berry Chords (Two Dots style: connect strawberries, bolts, emeralds and drops), Paper Moon, Strawberry Fade and Triple Berry (fold the paper, sort the shades, 1 and 2 make 3), with their own names and looks.
- **A piano in Berry Chords:** a note for each dot, always in key; three or more land with a chord, just two stop short. Turn it off with the Piano button or in Settings. Every other game is still silent.
- **Shelved for now:** Butter Melt, Next Train and Pop Them! 2. Stats and saves are kept, and all 18 of their decor awards moved to the new tapes with old progress counted.
- **The vase is a Christmas present:** a letter for all four people arrives December 26th (letters now arrive on their date) with a wrapped box to tap open: the vase and a Christmas Rose. The old 650-win goal is gone.
- **Quicker flowers, easier care:** 50 to 150 games each, in order. The vase has its own place at the end of the TV and never takes a topper spot; put away, its flower stops aging. A bouncing 💧 asks for water, each drink adds half a day, and forgetting costs nothing.
- **Flowers tab in Decorate** for the Flower Shop and the orchid (also still in Trophies). "Wallpaper" is now "Walls" so seven tabs fit.

## Game roster
| CH | Tape (`id`) | Modes |
| --- | --- | --- |
| 03 | Spider Solitaire (`spider-solitaire`) | 1 suit / 2 suits |
| 04 | Cafe Fizz (`drink-sort`) | Classic Sort / Tall Order × 4 / 5 / 6 drinks |
| 05–06 | Zen Tiles (`zen-tile-match`) · TriPeaks (`tripeaks`) | unchanged |
| 07 | ~~Arrow Tap-Away~~ (`arrow-tap-away`) | shelved (stats and saves kept) |
| 08–09 | Bento Blocks (`bento-blocks`) · Pop Them! (`pop-them`) | unchanged |
| 10 | Ten Crush (`ten-crush`) | Classic Page (you pick both numbers) |
| 11 | Pocket Sudoku (`sudoku`) | Chill 6×6 / Classic 9×9 × Easy / Medium / Hard |
| 12 | Tape Return (`tape-return`) | Easy / Medium / Hard |
| 13–15 | ~~Next Train~~ (`next-train`) · ~~Butter Melt~~ (`butter-melt`) · ~~Pop Them! 2~~ (`pop-them-2`) | shelved (stats and saves kept) |
| 16 | Track Operator (`track-operator`) | Short / Full / Endless × Metro Center / Rosslyn |
| 17 | Tape Jam (`tape-jam`) | Easy / Medium / Hard |
| 18 | Pocket Mahjong (`mahjong`) | Coach / Strategy Drills / Hand Quest / Free Play / East Round (Dailies: Coach or Drills) |
| 19 | Wordberry (`wordberry`) | Five Letters (Word of the Day first, then random) |
| 20 | **Berry Chords** (`dots`) | 15 / 25 / 35 of each, 30 moves |
| 21 | **Paper Moon** (`paper-moon`) | Easy / Medium / Hard |
| 22 | **Strawberry Fade** (`strawberry-fade`) | Small 5×6 / Medium 7×8 / Large 9×10 |
| 23 | **Triple Berry** (`triple-berry`) | Classic |

## Art drop-in paths (`public/assets/`, PNG/WebP/JPG; source of truth `src/config/artManifest.ts`)
- **New in v1.12:** the usual tape art (spine, cover, preview…) in `games/dots/`, `games/paper-moon/`, `games/strawberry-fade/` and `games/triple-berry/`, plus the four Berry Chords dots (1 strawberry, 2 bolt, 3 emerald, 4 water drop).
- **From v1.11:** Tesla, golden retriever, Mississippi, Ole Miss and blue crab pieces use the usual folders: **posters** `room/posters/` (3:4), **toppers** `room/toppers/` (1:1), **hangers** `room/hangers/` (1:1), wallpapers alongside the others. Wordberry art goes in `games/wordberry/`. Profile icons are drawn in code (no files).
- **Unchanged:** music `audio/room-music.m4a` (`scripts/prep-music.sh`), `games/<id>/` for every tape. Exact filenames: Settings → Art slot checklist.

## `src/` tree
```text
src/
├── main.tsx · App.tsx (ProfileGate, save safety) · index.css · vite-env.d.ts
├── app/            router · GameHost
├── config/         gameIds · gamesRegistry · artManifest · decorCatalog · milestones (audience) · garden · seasons · feats
│                   gameModes · progress · letters (to) · nudges · circuits · shelf (pinned, NEW_TAPES)
│                   profiles · profileIcons · words (your own Wordberry words)
├── store/          useArcadeStore (schema v10: presents, vase watering) · profiles (sign in, switch, import) · saves · saveGuard · backups
├── utils/          seededRandom · shareCode · daily · clipboard · feedback · music · piano · format · blockZoom · receiptImage
├── hooks/          useElementSize · useMediaQuery · useReducedMotion · useReceiptShare
├── components/     ArtSlot · MiniGameShell · ProfileGate · ProfileIcon · shell/ · ui/
│   ├── room/       LivingRoom · RoomTopBar · DecorPanel · PresentBox · GardenCard · DailyHubSheet · ReceiptCard · ProfileSettings · SettingsSheet · …
│   └── fallbacks/  PersonalArt (Tesla, Lynn's decor) · profileIconArt · DotGlyph · Posters* · Toppers* · Hangers* · Wallpapers · …
└── games/
    ├── types · launch · useGameSession · hints · undos · shareCode · shared/
    ├── engines / puzzles / mahjong / mahjongHands / nextTrain / popThem2 / wordberry / newTapes .test.ts
    ├── mahjong/        tiles · engine · goals (suggested hands) · coach · CoachPanel · Menu · Plan · TileFace · index
    ├── wordberry/      engine · answers · dictionary · index
    ├── dots/ · strawberry-fade/ · triple-berry/   engine · index
    ├── paper-moon/           engine · library (generated) · index
    ├── drink-sort/     engine · tall · index
    ├── ten-crush/ · tripeaks/ · spider-solitaire/ · zen-tile-match/ · bento-blocks/
    └── pop-them/ · sudoku/ · tape-return/ · tape-jam/ · track-operator/
        shelved: arrow-tap-away/ · next-train/ · butter-melt/ · pop-them-2/
scripts/            gen-tape-return · gen-butter-melt · gen-tape-jam · gen-paper-moon · prep-music.sh
```
