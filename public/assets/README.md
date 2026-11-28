# Custom Art Drop-In

Drop PNGs here with the exact filenames below and they replace the built-in
vector art automatically (no code changes). The full list with live status is
in the app under **Settings → Art slot checklist**, and the source of truth is
`src/config/artManifest.ts`.

| Folder | Files | Aspect |
| --- | --- | --- |
| `room/posters/` | `poster-left-1.png`, `poster-left-2.png`, `poster-right-1.png`, `poster-right-2.png`, `poster-christmas.png`, `poster-mario-bros.png`, `poster-sonic.png`, `poster-baby-goats.png`, `poster-mario-party.png`, `poster-waluigi.png`, `poster-dk-jamboree.png`, `poster-jurassic-park.png`, `poster-487.png` | 3:4 |
| `room/cans/` | `can-original.png`, `can-voltage-berry.png`, `can-kiwi-shock.png`, `can-midnight-plum.png` | 1:2 |
| `room/toppers/` | `topper-cans.png` (2 upright Strawberry Electric cans + 1 empty on its side), `topper-1.png` (bunny ears), `topper-2.png` (lava lamp), `topper-xmas-tree.png` (Charlie Brown tree), `topper-camera.png` (film camera + 35mm rolls), `topper-dinos.png`, `topper-beanies.png`, `topper-gamecube.png` | 1:1 |
| `room/string/` | `photo-1.png` … `photo-6.png` — your own photos for the Film Photo String (phones show 1–4) | 4:5 |
| `games/<game-id>/` | `spine.png` (4:1), `tv-preview.png` (16:10) | — |
| `games/shared/` | `card-back.png` — universal back for Spider + TriPeaks | 5:7 |
| `games/spider-solitaire/` | `card-back.png` (optional override of the shared back) | 5:7 |
| `games/drink-sort/` | `cup-sticker.png`, `coaster-art.png` | 1:1 |
| `games/zen-tile-match/` | `tile-1.png` … `tile-8.png` | 1:1 |
| `games/tripeaks/` | `card-back.png` (5:7, optional override), `streak-badge.png` (1:1) | — |
| `games/arrow-tap-away/` | `reveal-1.png` … `reveal-3.png` | 1:1 |
| `games/bento-blocks/` | `garnish-1.png` … `garnish-4.png` (tamago, salmon, edamame, sakura food icons; transparent PNG) | 1:1 |
| `games/pop-them/` | `stamp-1.png` … `stamp-4.png` (black ink on transparent) | 1:1 |
| `games/ten-crush/` | `clear-doodle.png` | 4:3 |
| `games/sudoku/` | `board-frame.png` (1:1), `doodle-1.png` … `doodle-6.png` (1:1) | — |

Tips: transparent PNGs look best for cans, toppers, stamps, garnishes and doodles.
The built-in poster and topper drawings are simple stylized nods — drop the real
poster art you want under the matching filename and it takes over.
Use 2× the on-screen size (e.g. 512×512 for tiles) for crisp phone screens.
