# STATUS.md — Strawberry Electric

## Current Phase
- **Phase 0 (Initialized):** Repository documentation (`CLAUDE.md`, `STATUS.md`) updated for solo offline Phase 1 with 9 mini-games (including dual-mode Pocket Sudoku) and Personal Best / Most-Played analytics.

## Phase 1 Scope (Solo Offline Bundle)
- [ ] Project scaffold (React + Vite + TypeScript + Tailwind CSS)
- [ ] Centralized custom art manifest & SVG/placeholder fallback system (`src/config/artManifest.ts`, `src/components/ArtSlot.tsx`)
- [ ] Interactive CRT Living Room Hub (CRT TV preview + VHS static transition, VHS shelf, TV remote quick-controls, room lighting toggle, poster & Strawberry Electric can decor slots)
- [ ] Personal Records & Most-Played Analytics Dashboard (`Trophy Shelf` ranked by play count + High Score trend + screenshot-friendly summary view) & shared `MiniGameShell`
- [ ] **Game 1 — Spider Solitaire:** 1-suit chill ruleset with Smart Tap auto-move
- [ ] **Game 2 — Café & Fizz Sort:** Specialty drink sort (Coke Zero, Iced Vanilla Latte, Matcha Oat Latte, Strawberry Electric Fizz, Cold Brew, Lavender Fog, Yuzu Refresher) with One-Tap Smart Pour
- [ ] **Game 3 — Zen Tile Match:** Layered board + 7-slot auto-sorting triple-match tray showcasing custom doodles
- [ ] **Game 4 — TriPeaks Solitaire:** Three overlapping card peaks with pure one-tap +/-1 rank streak chaining
- [ ] **Game 5 — Arrow Tap-Away:** Bubble-wrap directional arrow grid that peels away to reveal hidden custom sketches/notes underneath
- [ ] **Game 6 — Symbol Stack Sort:** One-tap smart sorting of custom-illustrated stamp tokens in glass tubes
- [ ] **Game 7 — Pop Them!:** High-contrast 35mm monochrome cluster-collapse (SameGame) with cascading chain reactions
- [ ] **Game 8 — Ten Crush:** Meditative newspaper-style number match (matching digits or sums of 10) with custom clear-board doodle
- [ ] **Game 9 — Pocket Sudoku:** Dual-mode Sudoku featuring **Chill 6x6 Tap-Sudoku** (one-tap cycling with optional custom doodle stamps) and **Classic 9x9 Sudoku** (challenge mode with notes & number highlighting)

## Future Updates (Deferred Until Phase 2)
- [ ] Multi-device cloud sync for 5-Move Co-op Relay and 1v1 Same-Seed Race modes on the highest-played mini-games.

## Custom Art Drop-In Directory (`public/assets/`)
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
├── CLAUDE.md
└── STATUS.md