# STATUS.md — Strawberry Electric v1.11.0

Phase 1 (solo offline) · v1.11.0 · 2026-12-25 · `npx tsc --noEmit`, `npm run build` and `npm test` pass (190 tests). Older changelogs: [`archive/`](archive/) (v1.10 = `v1.10-STATUS.md`).

## v1.11 changes (profiles, Wordberry, better games)
- **Profiles:** Kristee, Chris (admin), Lynn and Paula. The app asks once who is playing; an older save keeps everything and gains a name. Each person has their own save, backups, letters, decor and trophies on a device (Settings → Switch profile), and a backup file signs in as its owner. Names and 22 profile icons (Decorate → Icon) show on the Daily, Triple Feature and Stats receipts.
- **Made for you:** welcome letters for Lynn and Paula, a Christmas letter for Kristee, a version note for Chris. Tesla decor (Paula, Kristee, Chris); golden retriever, Mississippi, Ole Miss and Maryland blue crab decor (Lynn, Chris). Paula's shelf starts with mahjong. The Christmas pack is much quicker to finish.
- **Pocket Mahjong:** opens on a menu. The coach suggests hands, you pick one, and it shows how far away the others are; new Hand Quest and East Round modes.
- **Wordberry (CH 19, new):** six tries at a five-letter word, your own words in `src/config/words.ts`, a hint on the last guess, a Word of the Day, and a 60-second Lightning Round after a solve in 3 or fewer.
- **Reworked:** Next Train is a traffic-jam yard; Cafe Fizz Tall Orders are one drink, poured cup to cup; Pop Them! 2 is a swap puzzle with orders and limited swaps; Ten Crush never pairs for you and draws the line that connects each pair. Changed tapes show How to play once more.
- **Small phones:** iPhones with Display Zoom on (320px wide, like Lynn's 13 Pro) now get the full 375px layout scaled to fit, so the TV is much bigger. With no posters up, the TV uses the whole wall. Spider cards are a little wider on small phones.
- **Daily stats:** TriPeaks shows Cards left, Butter Melt shows Moves, Bento Blocks shows Moves and Time. A never-played new tape borrows the last spot on the front shelf.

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
| 13 | Next Train (`next-train`) | Rail yard Easy / Medium / Hard |
| 14 | Butter Melt (`butter-melt`) | Soft / Room temp / Fridge cold |
| 15 | Pop Them! 2 (`pop-them-2`) | One Sheet / 3-Sheet Run × Both / Power-ups / Wilds |
| 16 | Track Operator (`track-operator`) | Short / Full / Endless × Metro Center / Rosslyn |
| 17 | Tape Jam (`tape-jam`) | Easy / Medium / Hard |
| 18 | Pocket Mahjong (`mahjong`) | Coach / Strategy Drills / Hand Quest / Free Play / East Round (Dailies: Coach or Drills) |
| 19 | **Wordberry** (`wordberry`) | Five Letters (Word of the Day first, then random) |

## Art drop-in paths (`public/assets/`, PNG/WebP/JPG; source of truth `src/config/artManifest.ts`)
- **New in v1.11:** Tesla, golden retriever, Mississippi, Ole Miss and blue crab pieces use the usual folders: **posters** `room/posters/` (3:4), **toppers** `room/toppers/` (1:1), **hangers** `room/hangers/` (1:1), wallpapers alongside the others. Wordberry art goes in `games/wordberry/`. Profile icons are drawn in code (no files).
- **Unchanged:** music `audio/room-music.m4a` (`scripts/prep-music.sh`), `games/<id>/` for every tape. Exact filenames: Settings → Art slot checklist.

## `src/` tree
```text
src/
├── main.tsx · App.tsx (ProfileGate, save safety) · index.css · vite-env.d.ts
├── app/            router · GameHost
├── config/         gameIds · gamesRegistry · artManifest · decorCatalog · milestones (audience) · garden · seasons · feats
│                   gameModes · progress · letters (to) · nudges · circuits · shelf (pinned, NEW_TAPE)
│                   profiles · profileIcons · words (your own Wordberry words)
├── store/          useArcadeStore (schema v9: profile, words) · profiles (sign in, switch, import) · saves · saveGuard · backups
├── utils/          seededRandom · shareCode · daily · clipboard · feedback · music · format · blockZoom · receiptImage
├── hooks/          useElementSize · useMediaQuery · useReducedMotion · useReceiptShare
├── components/     ArtSlot · MiniGameShell · ProfileGate · ProfileIcon · shell/ · ui/
│   ├── room/       LivingRoom · RoomTopBar · DecorPanel · DailyHubSheet · ReceiptCard · ProfileSettings · SettingsSheet · …
│   └── fallbacks/  PersonalArt (Tesla, Lynn's decor) · profileIconArt · Posters* · Toppers* · Hangers* · Wallpapers · …
└── games/
    ├── types · launch · useGameSession · hints · undos · shareCode · shared/
    ├── engines / puzzles / mahjong / mahjongHands / nextTrain / popThem2 / wordberry .test.ts
    ├── mahjong/        tiles · engine · goals (suggested hands) · coach · CoachPanel · Menu · Plan · TileFace · index
    ├── wordberry/      engine · answers · dictionary · index
    ├── next-train/     engine · rush · RushView · index
    ├── drink-sort/     engine · tall · index
    ├── pop-them-2/ · ten-crush/ · tripeaks/ · butter-melt/ · spider-solitaire/ · zen-tile-match/ · bento-blocks/
    └── pop-them/ · sudoku/ · tape-return/ · tape-jam/ · track-operator/ · arrow-tap-away/ (shelved)
scripts/            gen-tape-return · gen-butter-melt · gen-tape-jam · prep-music.sh
```
