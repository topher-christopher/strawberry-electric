# CLAUDE.md — Strawberry Electric

## Project Overview
**Strawberry Electric** is a mobile-first, offline cozy couch-arcade web app designed to be played while watching TV or listening to audiobooks. The home screen is an interactive 90s/early-2000s CRT living room where the player customizes room decor, collects *Strawberry Electric* energy drink cans, views personal high scores and play-count rankings, and picks a VHS tape from the shelf that physically loads into a front-loading VCR to tune in on the CRT screen.

## Core Architecture & Design Rules
1. **Hub vs. Mini-Game Visual Separation:**
   - The **CRT Living Room Hub** has a fixed nostalgic retro aesthetic (with two lighting modes: *Late-Night CRT Glow* dark mode by default, and *90s Afternoon* warm light mode).
   - Each **Mini-Game** lives inside its own self-contained theme, color palette, title, and custom artwork slots so individual games never clash with the living room UI.
2. **One-Thumb Portrait Ergonomics & One-Tap Flow:**
   - Primary interactive controls (VHS shelf, VCR console keys, bottom dock, and in-game tap targets) must sit comfortably in the lower 50% thumb zone on mobile viewports (`375px`–`430px` width).
   - Prioritize **One-Tap Smart Moves** across mini-games (auto-routing cards, drinks, tiles, symbols, and 6x6 tap-sudoku cells on a single tap) so games can be played effortlessly on autopilot.
   - All games default to **TV Mode (Muted SFX)** with subtle visual/haptic feedback so audio never interrupts shows or audiobooks.
3. **Solo Offline First + Analytics & Improvement Tracking:**
   - Phase 1 is strictly **single-player offline** (`localStorage` persistence) with zero multiplayer networking or turn-handoff overhead.
   - Every mini-game wraps inside a shared `MiniGameShell` that tracks **Total Plays**, **Total Clears**, **Time/Moves Logged**, **Personal Best High Score**, and **Last 5 Runs Improvement Trend** so the user can see which games they play most and aim to beat previous high scores.
   - Keep `src/utils/seededRandom.ts` (Mulberry32) deterministic so players can share seed codes and play identical boards on separate devices. Shareable codes are channel-prefixed: `CC-XXXX[-OPT]` (see Universal Seed routing below); bare 4-character codes still work inside a game.
4. **Custom Art Drop-In System (`src/config/artManifest.ts`):**
   - Never hardcode image paths inside components. Reference all artwork through `artManifest.ts`.
   - Every art slot renders via `<ArtSlot />`, attempting to load the file from `public/assets/` and falling back to a crisp custom SVG/CSS illustration + optional filename badge when custom artwork hasn't been added yet.

## Future Roadmap (Do NOT Implement Yet)
- **Phase 2 — Two-Player Sync & Co-op:** Add cloud sync (e.g., Supabase/Firebase) for cross-device **5-Move Relay** co-op turns and **Same-Seed 1v1 Races** once play-count analytics identify the top favorite mini-games to focus on.

## Code & Sync Conventions
- **Framework:** React + TypeScript + Vite + Tailwind CSS.
- **End-of-Task Rule:** Before finishing any prompt:
  1. Run `npx tsc --noEmit`, `npm run build` and `npm test` — zero errors.
  2. On a version bump: move the current `STATUS.md` to `archive/v<old-version>-STATUS.md` (never delete old changelogs) and bump `package.json`'s `version`.
  3. **Overwrite** (never append) `STATUS.md` with a concise file containing only: (a) a 4–6 bullet summary of the current version's changes, (b) the active game roster and `public/assets/` drop-in paths, and (c) the current `src/` folder tree. Smaller same-version changes update those sections in place.

## Architecture Map (v1.1 as built)
- **Routing:** `src/app/router.ts` (hash routes `#/` and `#/play/<gameId>`) → `src/app/GameHost.tsx` lazy-loads `src/games/<id>/index.tsx`.
- **Game contract:** every game = a pure `engine.ts` implementing `GameEngine` (`src/games/types.ts`) + an `index.tsx` view that calls `useGameSession(engine)` and renders inside `<MiniGameShell>`. Never mutate engine state — return new objects so Undo snapshots work. Commit every move with `session.apply(next)`.
- **Adding a game:** id in `src/config/gameIds.ts` → art in `artManifest.ts` → entry in `gamesRegistry.ts` → `src/games/<id>/` → tests in `src/games/engines.test.ts`.
- **Persistence:** stats/settings/decor in `src/store/useArcadeStore.ts` (zustand `persist`, key `strawberry-electric:arcade`, bump `SCHEMA_VERSION` + extend `hydrate()` when the shape changes); boards in `src/store/saves.ts` (bump the engine's `saveVersion` when its state shape changes).
- **Theming:** hub colors are `room-*` Tailwind tokens (CSS variables swapped by `[data-light]` in `src/index.css`); game colors are `game-*` tokens set from each registry theme by `MiniGameShell`. **Per-game Dark Mode:** the Sun/Moon toggle beside `?` flips `settings.gameDark` (one setting for every game); `resolveTheme()` in `gamesRegistry.ts` swaps in each theme's `dark` palette (falls back to `#141318` / `#1E1D24` surfaces). Inside games, colour things with `game-*` tokens / `rgb(var(--g-*))` rather than hex so they follow Dark Mode; `useGameDark()` (`components/shell/theme.ts`) covers the rest.
- **Art:** `vite.config.ts` builds `virtual:art-files` from `public/assets/`; `<ArtSlot>` only loads files that exist and accepts PNG/WebP/JPG with the manifest's filename. Spider + TriPeaks card backs go through `<UniversalCardBack>` (`games/<id>/card-back` → `games/shared/card-back` → the built-in Strawberry Electric back). The strawberry + lightning-bolt emblem lives in `components/fallbacks/Emblem.tsx` — reuse it, don't redraw it.
- **Living room / VCR deck:** `LivingRoom.tsx` orchestrates the tape physics: `TapeFlights.tsx` (Web Animations API) flies a tape's spine from the shelf (`[data-tape=<id>]`) into the VCR slot (`TvConsole.tsx`), then `selectGame()` tunes the CRT (200ms static). Swapping tapes, SURF, Eject and OFF eject the loaded cassette with a gravity/tumble arc off the bottom edge. OFF also puts the CRT in Zen Mode (bouncing logo). Reduced Motion skips the flights. The TV topper defaults to the Strawberry Electric cans (`topper-cans`).
- **Universal Seed routing:** codes are `CC-XXXX[-OPT]` — `CC` is the tape's 2-digit channel (03–11, from `gamesRegistry.ts`), `XXXX` the seed, `OPT` one char per non-default option (`src/games/shareCode.ts`; parse/format in `src/utils/shareCode.ts`). The console SEED key (`SeedSheet.tsx`) loads the tape and launches with `{ kind: 'new', seedCode, shareOpts }`; in-game, Game Options accepts bare or prefixed codes (another channel switches tapes). Sessions expose `session.shareCode`; saves and runs store it.
- **Daily Streak Hub:** the 🔥 pill opens `DailyHubSheet.tsx`. Each game's `dailyModes` in the registry + `dailyModeFor(id, date)` (`src/utils/daily.ts`) pick one mode per calendar day; Daily Tapes always deal with defaults + that mode (identical on every device) and never overwrite the player's `lastOptions`. Results land in `dailyScores[dayKey][id]` (best score, `newRecord`, mode) and lifetime `dailyStats`; the Daily receipt reuses `ReceiptCard.tsx` with the Stats share card. The 🏆 pill opens `TrophiesSheet.tsx` (derived from `src/config/achievements.ts`, never stored).
- **Games of note:** CH 04 is **Cafe Fizz** (`drink-sort`; six drinks, menu rotates via `state.palette`). CH 06 TriPeaks uses a parchment backdrop with a CSS-rotated fine-line mandala (`.mandala-spin`, 120s/turn) and draws from the deck via the deck itself (no DRAW button). CH 07 Arrow Tap-Away pieces are multi-cell paths generated by reverse removal (+ a hole filler), so boards are always fully clearable. CH 08 is **Bento Blocks** (`bento-blocks`): Endless 8×8 (rows, columns and nine 3+3+2 compartments clear; piece RNG lives in the state for deterministic Undo) and Bento Puzzle (exact-fit packing; boards come from partitioning the box, so a solution always exists). CH 11 Sudoku Chill taps cycle fitting digits first, then every other digit, then blank.
- **Tooling:** Node 16 is installed locally, so Vite 4 / Vitest 0.34 / Tailwind 3 are pinned. Run `npm test` for engine tests alongside the End-of-Task Rule.
- **Devices:** layouts target 375–430px phones and widen on tablets (`md:` breakpoints: room column 680px, games 720px). The owner tests on an iPad Pro 11" (iPadOS 18) via `npm run dev:host` on the LAN (no service worker/clipboard/share over plain http) and Safari Web Inspector over USB. The installable HTTPS build is GitHub Pages (`.github/workflows/deploy-pages.yml` runs `npm ci` → `npm test` → `npm run build` and deploys `dist/` on every push to `main`): https://topher-christopher.github.io/strawberry-electric/ — keep `base: './'` in `vite.config.ts` so the sub-path keeps working.
