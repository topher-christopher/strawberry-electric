# 🍓⚡ Strawberry Electric

A cozy, offline couch-arcade you play while watching TV or listening to an audiobook.
The home screen is a 90s CRT living room. Pick a VHS tape, it tunes in on the TV,
and you're one tap from nine chill one-thumb mini-games that track your personal
bests and which games you actually play the most.

| Tape | Game | One-tap move |
| --- | --- | --- |
| CH 03 | **Spider Solitaire** (1 or 2 suits) | tap a card, its run auto-moves |
| CH 04 | **Café & Fizz Sort** | tap a tumbler, Smart Pour picks the glass |
| CH 05 | **Zen Tile Match** | tap a tile, it slides onto the 7-slot tray |
| CH 06 | **TriPeaks Solitaire** | tap any card ±1 from the pile |
| CH 07 | **Arrow Tap-Away** | tap an arrow, it zips off and reveals a sketch |
| CH 08 | **Symbol Stack Sort** | tap a tube, the top stamp hops to its match |
| CH 09 | **Pop Them!** | tap a cluster to pop it |
| CH 10 | **Ten Crush** | tap a digit and its only partner auto-pairs |
| CH 11 | **Pocket Sudoku** (Chill 6×6 / Classic 9×9) | tap a cell to cycle through what fits |

Every game has free Undo, Hints, autosave/resume, a shareable 4-character seed code,
a shared **Daily Tape**, and a victory screen comparing you to your personal best.

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
npm run dev:host   # also reachable from your phone on the same Wi-Fi
```

```bash
npm test           # engine tests (solvable deals, rules, unique sudokus)
npm run build      # typecheck + production build into dist/
npm run preview    # serve the production build (offline mode works here)
```

Requires Node 16.14+ (Node 20 LTS recommended).

## Put it on a phone
`dist/` is a static site that works from any sub-path, so you can deploy it on GitHub Pages,
Netlify, Vercel or Cloudflare Pages. Open it once on the phone, then **Share → Add to Home Screen**.
It launches full-screen and runs fully offline after that first visit.

## Add your own art
Drop images into `public/assets/` using the filenames in
[`public/assets/README.md`](public/assets/README.md), then rebuild. Each slot falls back to built-in
vector art until you add an image. In the app, **Settings → Art slot checklist** shows every slot and
whether your art is live, and **Show art slot filenames** labels them in place.

## Docs
- [`CLAUDE.md`](CLAUDE.md): design rules and architecture map
- [`STATUS.md`](STATUS.md): what's built, the roadmap and the folder tree
