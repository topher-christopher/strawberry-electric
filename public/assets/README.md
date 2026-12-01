# Custom Art Drop-In

Drop PNGs here with the exact filenames below and they replace the built-in
vector art automatically (no code changes). The full list with live status is
in the app under **Settings → Art slot checklist**, and the source of truth is
`src/config/artManifest.ts`.

| Folder | Files | Aspect |
| --- | --- | --- |
| `room/posters/` | `poster-right-1.png`, `poster-baby-goats.png`, `poster-christmas.png`, `poster-mario-bros.png`, `poster-sonic.png`, `poster-mario-party.png`, `poster-waluigi.png`, `poster-waluigi-time.png`, `poster-dk-jamboree.png`, `poster-jurassic-park.png`, `poster-jurassic-amber.png`, `poster-487.png`, `poster-twilight.png`, `poster-new-moon.png`, `poster-eclipse.png`, `poster-breaking-dawn.png`, `poster-noah-kahn.png`, `poster-red-rocks.png`, `poster-alani.png`, `poster-haystack.png`, `poster-chapman.png`, `poster-chrysler.png`, `poster-nyc-brooklyn.png`, `poster-nyc-lindustrie.png`, `poster-tillamook.png`, `poster-tillamook-scoop.png`, `poster-wallace-gromit.png`, `poster-vetter.png`, `poster-bcn-sagrada.png`, `poster-bcn-guell.png`, `poster-bcn-gothic.png`, `poster-svq-alcazar.png`, `poster-svq-flamenco.png`, `poster-svq-cathedral.png`, `poster-svq-betis.png`, `poster-porto-douro.png`, `poster-porto-bridges.png`, `poster-lisbon-nata.png`, `poster-lisbon-tram.png`, `poster-sardines.png`, `poster-monk-sleepy.png`, `poster-monk-roast.png`, `poster-newyear.png`, `poster-mt-bachelor.png`, `poster-sb-flowers.png`, `poster-sb-balloon.png`, `poster-sb-frycook.png`, `poster-sb-imagination.png`, `poster-sb-jellyfish.png`, `poster-bb-employee.png`, `poster-bb-weenie.png`, `poster-bb-spitoon.png`, `poster-bb-pineapple.png`, `poster-bb-goofy.png`, `poster-sb-patrick.png`, `poster-slaughterhouse.png` | 3:4 |
| `room/cans/` | `alani-witches-brew.png`, `alani-shaved-ice.png`, `alani-pink-slush.png` | 1:2 |
| `room/toppers/` | `topper-1.png`, `topper-2.png`, `topper-xmas-tree.png`, `topper-camera.png`, `topper-polaroid.png`, `topper-dinos.png`, `topper-beanies.png`, `topper-gamecube.png`, `topper-haystack.png`, `topper-chrysler.png`, `topper-tillamook.png`, `topper-pizza.png`, `topper-monk-cup.png`, `topper-sardines.png`, `topper-newyear.png`, `topper-slaughterhouse.png` (`topper-2` is the pink lava lamp; also `topper-2-lavender`, `-ocean`, `-slime`, `-sunset`) | 1:1 |
| `room/hangers/` | `hang-clock.png`, `hang-berry-neon.png`, `hang-hoop.png`, `hang-record.png`, `hang-wahh-neon.png`, `hang-vetter.png`, `hang-cheese-neon.png`, `hang-disco.png`, `hang-newyear.png` (a custom image replaces the animation; the pennant is shown wider than tall) | 1:1 |
| `room/wallpapers/` | `wp-lavender.png`, `wp-sage.png`, `wp-strawberry.png`, `wp-wood.png`, `wp-mario.png`, `wp-cannon-beach.png`, `wp-red-rocks.png`, `wp-cheddar.png`, `wp-twilight.png`, `wp-candy-cane.png`, `wp-waluigi.png`, `wp-newyear.png`, `wp-flowers.png`, `wp-bamboo.png` (one image, cropped to fill) | 3:4 |
| `room/string/` | `photo-1.png` … `photo-6.png` (Cozy Strings, spells 487 C♥K), `wah-1.png` … `wah-8.png` (Waluigi's Decor) | 4:5 |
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

Tips: transparent PNGs look best for cans, toppers, hangers, stamps, garnishes and doodles.
The built-in poster and topper drawings are simple stylized nods — drop the real
poster art you want under the matching filename and it takes over.
Use 2× the on-screen size (e.g. 512×512 for tiles) for crisp phone screens.
