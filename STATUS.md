# STATUS.md — Strawberry Electric

## Current Phase
- **Phase 1 (Solo Offline Bundle) — ✅ Complete (v0.1.0, 2026-11-27).** CRT living-room hub, all 9 mini-games, shared `MiniGameShell`, Personal Best / Most-Played analytics, custom-art drop-in system, installable offline PWA. `npx tsc --noEmit`, `npm run build` and `npm test` (19 engine tests) all pass.

## Phase 1 Scope (Solo Offline Bundle)
- [x] Project scaffold (React 18 + Vite 4 + TypeScript 5 + Tailwind CSS 3, zustand for state; pinned to versions that run on the installed Node 16)
- [x] Centralized custom art manifest & SVG/placeholder fallback system (`src/config/artManifest.ts`, `src/components/ArtSlot.tsx`)
- [x] Interactive CRT Living Room Hub (CRT TV preview + VHS static transition, VHS shelf, TV remote quick-controls, room lighting toggle, poster & Strawberry Electric can decor slots)
- [x] Personal Records & Most-Played Analytics Dashboard (`Trophy Shelf` ranked by play count + High Score trend + screenshot-friendly summary view) & shared `MiniGameShell`
- [x] **Game 1 — Spider Solitaire:** 1-suit chill ruleset (2-suit optional) with Smart Tap auto-move
- [x] **Game 2 — Café & Fizz Sort:** Specialty drink sort (Coke Zero, Iced Vanilla Latte, Matcha Oat Latte, Strawberry Electric Fizz, Cold Brew, Lavender Fog, Yuzu Refresher) with One-Tap Smart Pour
- [x] **Game 3 — Zen Tile Match:** Layered board + 7-slot auto-sorting triple-match tray showcasing custom doodles
- [x] **Game 4 — TriPeaks Solitaire:** Three overlapping card peaks with pure one-tap +/-1 rank streak chaining
- [x] **Game 5 — Arrow Tap-Away:** Bubble-wrap directional arrow grid that peels away to reveal hidden custom sketches/notes underneath
- [x] **Game 6 — Symbol Stack Sort:** One-tap smart sorting of custom-illustrated stamp tokens in glass tubes
- [x] **Game 7 — Pop Them!:** High-contrast 35mm monochrome cluster-collapse (SameGame) with cascading collapse toward the center
- [x] **Game 8 — Ten Crush:** Meditative newspaper-style number match (matching digits or sums of 10) with custom clear-board doodle
- [x] **Game 9 — Pocket Sudoku:** Dual-mode Sudoku featuring **Chill 6x6 Tap-Sudoku** (one-tap cycling with optional custom doodle stamps) and **Classic 9x9 Sudoku** (notes, number highlighting, conflict check)

## What Was Built (Phase 1 details)

### Platform
- **Offline-first PWA:** generated service worker (`vite.config.ts` → `dist/sw.js`) precaches every bundle file, font, icon and any custom art present at build time. Installable via "Add to Home Screen" (`public/manifest.webmanifest`, PNG + SVG icons). Registered in production builds only.
- **Hash router** (`src/app/router.ts`): `#/` room, `#/play/<id>` game. Real history entries, so the phone's Back gesture returns to the room. Launch intents (`?new=1&seed=ABCD&daily=1&opt.mode=9x9`) are stripped after use so a reload resumes.
- **Lazy-loaded games** (`src/app/GameHost.tsx`): each game is its own 3–5 KB chunk; tuning screen while loading; error boundary ("Tape jammed") with retry / clear-save / back-to-room; one silent reload if a stale chunk fails after an update.
- **Build-time art index** (`virtual:art-files`): ArtSlot only requests images that exist (no 404 probing), accepts `.png`, `.webp` or `.jpg` under the manifest filename, and the dev server live-reloads when art is added.
- Bundled fonts (offline): VT323 (CRT/OSD), Bungee (wordmark/labels), DM Serif Display (editorial games).
- Safe-area insets, no double-tap zoom / text selection on boards, `prefers-reduced-motion` + in-app Reduce Motion.

### Shared game engine (`src/games/`)
- `types.ts` — pure `GameEngine<S, O>` contract (create / status / score / finalize / isStuck / optionDefs / variantOf).
- `useGameSession.ts` — one hook powers every game: unlimited Undo (snapshot history, last 40 saved with the board), autosave (debounced, on hide, on exit), resume, seed codes, **Daily Tape**, options, idle-aware run timer (pauses after 90 s without input and when the app is hidden), move counting, play/clear analytics, end-of-run scoring and personal bests.
- Every deal is reproducible from a 4-character seed code salted per game + options (`src/utils/seededRandom.ts`, Mulberry32).
- Solvability guarantees: sort games are solver-verified before dealing; Zen Tile boards are built backwards from a removal order; Arrow boards are built ring-by-ring so they fill completely and always clear; Sudoku puzzles have exactly one solution.
- Solver/heuristic-backed **Hint** in all 9 games.

### MiniGameShell (`src/components/MiniGameShell.tsx`)
- Top HUD: Room (auto-saves), title, channel + seed code, Score / Moves / Time (or game chip, e.g. TriPeaks streak) / **Best** badge that pulses "New best!" when you're on pace.
- Thumb-zone bottom bar: Undo · Hint · game actions (Deal, Draw, + Rows, Notes, Erase, Doodles) · New.
- New Deal sheet: options (difficulty / suits / mode), Shuffle, **Daily Tape**, Restart same deal, copy seed, enter a seed code.
- How-to-play card auto-shown on first launch of each game.
- Victory / Game Over overlay: count-up score, previous best and gap, confetti on new high score, last-5-runs bars, per-game best metrics with "New best" tags, view final board, Play Again.

### Analytics & store (`src/store/`)
- Per game: launches, timesPlayed (deals actually started), timesCleared, totalMoves, totalSecondsPlayed, highScore, bestMetrics (e.g. Fewest Pours (Hard), Best Streak, Best Clear 9×9 Hard), recentRuns (last 10, with `isNewHighScore`), clear streaks, last options.
- Global: day-streak (current/best), Daily Tape clears, new-high-score count, decor, settings. Saves live in separate per-slot keys (`strawberry-electric:save:<game>[:variant]`).
- Settings → Export / Import JSON backup and Reset all stats.

### Living Room hub (`src/components/room/`)
- Late-Night CRT Glow (default) and 90s Afternoon lighting, fairy lights, a working wall clock, framed posters, TV topper.
- CRT TV with scanlines, curved-glass vignette, rolling bar, power LED, 220 ms channel static, power-on animation, bouncing screensaver showing your #1 favorite, OSD preview with plays / high score / best metric, **RESUME** badge, **☀ Daily tape** and **PLAY**.
- Stand: tappable can collection (fizz bubbles; locked cans show their unlock goal) + 3-button retro remote (Resume · New Seed · Hi-Scores).
- VHS cubby shelf (all 9 labels readable at once, play-count badges, in-progress dots; tap = preview, tap again = play).
- Dock: Arcade · Decorate (collection panel with unlock progress; tap posters/topper in the room to swap) · Stats.
- Stats & Records: totals, day streak, games ranked Most → Least played with 👑 favorite, high scores, best metrics, last-5 bars + trend %, expandable details, recent runs; **Share card** (video-store receipt style) with Web Share / copy text.
- Decor unlocks are derived from progress (never stored): first clear → Bunny-Ear Antenna (auto-equipped), 3 clears → Midnight Movie poster, 4 different games cleared → Arcade Champ poster, 3-day streak → Lava Lamp, 5 clears → Voltage Berry can, 5 new high scores → Kiwi Shock can, 25 clears → Midnight Plum can. "Unlock all decor" toggle in Settings.

## Ideas Borrowed From Proven Games
- **Daily challenge + day streak + share text** (NYT Games) → Daily Tape, 🔥 streak, Share card.
- **Free unlimited undo, hints, auto-save, first-run "how to play"** (Microsoft Solitaire Collection, Good Sudoku) → built into the shell for every game.
- **Guaranteed-solvable deals** (Water Sort / Ball Sort / Tile Match leaders) → solver-verified and reverse-built boards.
- **Auto-notes cleanup, digit highlighting, remaining-digit counts** (Good Sudoku, Sudoku.com) → Classic 9×9.
- **Collection log with visible unlock progress** (cozy decorators) → Decorate panel and locked cans.

## Future Updates (Deferred Until Phase 2)
- [ ] Multi-device cloud sync for 5-Move Co-op Relay and 1v1 Same-Seed Race modes on the highest-played mini-games.

## Possible Phase 1.x Polish (not started)
- Drag-and-drop as an alternative to Smart Tap in Spider / TriPeaks.
- Export the Share card as an image (currently screenshot or share as text).
- Upgrade Node to 20 LTS, then move to Vite 5/6 + Vitest 2 (current pins exist only for Node 16 compatibility).

## Custom Art Drop-In Directory (`public/assets/`)
Drop files with these names (PNG, WebP or JPG) and rebuild — no code changes. Live status: **Settings → Art slot checklist**. Source of truth: `src/config/artManifest.ts`.
- **Room Decor:**
  - `public/assets/room/posters/` — `poster-left-1.png`, `poster-left-2.png`, `poster-right-1.png`, `poster-right-2.png` (`3:4`)
  - `public/assets/room/cans/` — `can-original.png`, `can-voltage-berry.png`, `can-kiwi-shock.png`, `can-midnight-plum.png` (`1:2`)
  - `public/assets/room/toppers/` — `topper-1.png`, `topper-2.png` (`1:1`)
- **Per-Game Shelf & TV Art (for all 9 game folders under `public/assets/games/<game-id>/`):**
  - `spine.png` (`4:1` VHS tape spine) & `tv-preview.png` (`16:10` CRT screen preview)
- **Game-Specific Custom Art Slots:**
  - `games/spider-solitaire/` — `card-back.png` (`5:7`)
  - `games/drink-sort/` — `cup-sticker.png` (`1:1`), `coaster-art.png` (`1:1`)
  - `games/zen-tile-match/` — `tile-1.png` through `tile-8.png` (`1:1` custom doodles)
  - `games/tripeaks/` — `card-back.png` (`5:7`), `streak-badge.png` (`1:1`)
  - `games/arrow-tap-away/` — `reveal-1.png`, `reveal-2.png`, `reveal-3.png` (`1:1` secret reveal canvas sketches/love notes)
  - `games/symbol-sort/` — `symbol-1.png` through `symbol-6.png` (`1:1` custom mini stamp icons)
  - `games/pop-them/` — `stamp-1.png` through `stamp-4.png` (`1:1` bold B&W stamp doodles)
  - `games/ten-crush/` — `clear-doodle.png` (`4:3` celebratory full-board clear doodle)
  - `games/sudoku/` — `board-frame.png` (`1:1` decorative grid frame/watermark), `doodle-1.png` through `doodle-6.png` (`1:1` optional doodle stamps for 6x6 Chill mode)

## Folder Structure
```text
/
├── .claude/launch.json            # dev-server preview config
├── .gitignore
├── CLAUDE.md
├── README.md
├── STATUS.md
├── index.html
├── package.json / package-lock.json
├── postcss.config.js
├── tailwind.config.ts
├── tsconfig.json / tsconfig.node.json
├── vite.config.ts                 # art index + offline service worker plugins
├── public/
│   ├── manifest.webmanifest
│   ├── icons/                     # icon.svg, icon-192/512.png, apple-touch-icon.png
│   └── assets/                    # custom art drop-in (README.md + .gitkeep folders)
│       ├── room/{posters,cans,toppers}/
│       └── games/{spider-solitaire,drink-sort,zen-tile-match,tripeaks,arrow-tap-away,
│                  symbol-sort,pop-them,ten-crush,sudoku}/
└── src/
    ├── main.tsx · App.tsx · index.css · vite-env.d.ts
    ├── app/
    │   ├── router.ts              # hash routes + launch intents
    │   └── GameHost.tsx           # lazy game loader, error boundary
    ├── config/
    │   ├── gameIds.ts
    │   ├── gamesRegistry.ts       # titles, themes, how-to, lazy loaders
    │   ├── artManifest.ts         # every art slot
    │   └── decorCatalog.ts        # posters/cans/toppers + unlock rules
    ├── store/
    │   ├── useArcadeStore.ts      # persisted stats, settings, decor (zustand)
    │   └── saves.ts               # per-slot in-progress boards
    ├── utils/
    │   ├── seededRandom.ts        # Mulberry32, seed codes, Daily Tape
    │   ├── feedback.ts            # haptics + WebAudio SFX (TV Mode mutes)
    │   └── format.ts
    ├── hooks/
    │   ├── useElementSize.ts
    │   └── useReducedMotion.ts
    ├── components/
    │   ├── ArtSlot.tsx
    │   ├── MiniGameShell.tsx
    │   ├── shell/                 # HudTimer, NewGameSheet, HowToSheet, VictoryOverlay, theme
    │   ├── room/                  # LivingRoom, RoomTopBar, CrtTv, WallDecor, TvConsole,
    │   │                          # VhsShelf, DecorPanel, BottomDock, StatsSheet,
    │   │                          # ShareCardSheet, SettingsSheet
    │   ├── fallbacks/             # RoomArt, GameMotif, ShelfArt (built-in vector art)
    │   └── ui/                    # Icon, Sheet, Toast, Confetti, RunBars, Controls
    └── games/
        ├── types.ts · launch.ts · useGameSession.ts · engines.test.ts
        ├── shared/                # cards, PlayingCard, sortCore (solver), Doodles
        ├── spider-solitaire/      # engine.ts + index.tsx
        ├── drink-sort/
        ├── zen-tile-match/
        ├── tripeaks/
        ├── arrow-tap-away/
        ├── symbol-sort/
        ├── pop-them/
        ├── ten-crush/
        └── sudoku/
```
