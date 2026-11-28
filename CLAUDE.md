# CLAUDE.md — Strawberry Electric

## Project Overview
**Strawberry Electric** is a mobile-first, offline cozy couch-arcade web app designed to be played while watching TV or listening to audiobooks. The home screen is an interactive 90s/early-2000s CRT living room where the player customizes room decor, collects *Strawberry Electric* energy drink cans, views personal high scores and play-count rankings, and selects custom-themed mini-games from a VHS/cartridge shelf to load onto the CRT screen.

## Core Architecture & Design Rules
1. **Hub vs. Mini-Game Visual Separation:**
   - The **CRT Living Room Hub** has a fixed nostalgic retro aesthetic (with two lighting modes: *Late-Night CRT Glow* dark mode by default, and *90s Afternoon* warm light mode).
   - Each **Mini-Game** lives inside its own self-contained theme, color palette, title, and custom artwork slots so individual games never clash with the living room UI.
2. **One-Thumb Portrait Ergonomics & One-Tap Flow:**
   - Primary interactive controls (VHS shelf, TV remote quick-actions, bottom dock, and in-game tap targets) must sit comfortably in the lower 50% thumb zone on mobile viewports (`375px`–`430px` width).
   - Prioritize **One-Tap Smart Moves** across mini-games (auto-routing cards, drinks, tiles, symbols, and 6x6 tap-sudoku cells on a single tap) so games can be played effortlessly on autopilot.
   - All games default to **TV Mode (Muted SFX)** with subtle visual/haptic feedback so audio never interrupts shows or audiobooks.
3. **Solo Offline First + Analytics & Improvement Tracking:**
   - Phase 1 is strictly **single-player offline** (`localStorage` persistence) with zero multiplayer networking or turn-handoff overhead.
   - Every mini-game wraps inside a shared `MiniGameShell` that tracks **Total Plays**, **Total Clears**, **Time/Moves Logged**, **Personal Best High Score**, and **Last 5 Runs Improvement Trend** so the user can see which games they play most and aim to beat previous high scores.
   - Keep `src/utils/seededRandom.ts` (Mulberry32) deterministic so players can still optionally enter/share a 4-character seed code to play identical boards on separate devices.
4. **Custom Art Drop-In System (`src/config/artManifest.ts`):**
   - Never hardcode image paths inside components. Reference all artwork through `artManifest.ts`.
   - Every art slot renders via `<ArtSlot />`, attempting to load the file from `public/assets/` and falling back to a crisp custom SVG/CSS illustration + optional filename badge when custom artwork hasn't been added yet.

## Future Roadmap (Do NOT Implement Yet)
- **Phase 2 — Two-Player Sync & Co-op:** Add cloud sync (e.g., Supabase/Firebase) for cross-device **5-Move Relay** co-op turns and **Same-Seed 1v1 Races** once play-count analytics identify the top favorite mini-games to focus on.

## Code & Sync Conventions
- **Framework:** React + TypeScript + Vite + Tailwind CSS.
- **End-of-Task Rule:** Before finishing any prompt, run `npx tsc --noEmit` and `npm run build` to verify zero errors, and update `STATUS.md` with completed changes and the current folder tree.
## Architecture Map (Phase 1 as built)
- **Routing:** `src/app/router.ts` (hash routes `#/` and `#/play/<gameId>`) → `src/app/GameHost.tsx` lazy-loads `src/games/<id>/index.tsx`.
- **Game contract:** every game = a pure `engine.ts` implementing `GameEngine` (`src/games/types.ts`) + an `index.tsx` view that calls `useGameSession(engine)` and renders inside `<MiniGameShell>`. Never mutate engine state — return new objects so Undo snapshots work. Commit every move with `session.apply(next)`.
- **Adding a game:** id in `src/config/gameIds.ts` → art in `artManifest.ts` → entry in `gamesRegistry.ts` → `src/games/<id>/` → tests in `src/games/engines.test.ts`.
- **Persistence:** stats/settings/decor in `src/store/useArcadeStore.ts` (zustand `persist`, key `strawberry-electric:arcade`, bump `SCHEMA_VERSION` + extend `hydrate()` when the shape changes); boards in `src/store/saves.ts` (bump the engine's `saveVersion` when its state shape changes).
- **Theming:** hub colors are `room-*` Tailwind tokens (CSS variables swapped by `[data-light]` in `src/index.css`); game colors are `game-*` tokens set from each registry theme by `MiniGameShell`.
- **Art:** `vite.config.ts` builds `virtual:art-files` from `public/assets/`; `<ArtSlot>` only loads files that exist and accepts PNG/WebP/JPG with the manifest's filename.
- **Tooling:** Node 16 is installed locally, so Vite 4 / Vitest 0.34 / Tailwind 3 are pinned. Run `npm test` for engine tests alongside the End-of-Task Rule.
