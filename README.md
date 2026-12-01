# 🍓⚡ Strawberry Electric

A cozy, offline couch-arcade you play while watching TV or listening to an audiobook.
The home screen is a 90s CRT living room. Pick a VHS tape, it tunes in on the TV,
and you're one tap from nine chill one-thumb mini-games that track your personal
bests and which games you actually play the most.

| Tape | Game | One-tap move |
| --- | --- | --- |
| CH 03 | **Spider Solitaire** (1 or 2 suits) | tap a card, its run auto-moves |
| CH 04 | **Cafe Fizz** | tap a tumbler, Smart Pour picks the glass |
| CH 05 | **Zen Tile Match** | tap a tile, it slides onto the 7-slot tray |
| CH 06 | **TriPeaks Solitaire** | tap any card ±1 from the pile |
| CH 07 | **Arrow Tap-Away** (bars, L and zig-zag blocks) | tap a block, the whole piece slides off and reveals a sketch |
| CH 08 | **Bento Blocks** (Endless 8×8 / Bento Puzzle) | tap a piece, tap the box — it snaps into the smartest spot |
| CH 09 | **Pop Them!** | tap a cluster to pop it |
| CH 10 | **Ten Crush** | tap a digit and its only partner auto-pairs |
| CH 11 | **Pocket Sudoku** (Chill 6×6 / Classic 9×9) | tap a cell to cycle through what fits |

Every game has free Undo, Hints, autosave/resume, Dark Mode, a shareable seed code (`03-WMT7`:
channel + seed — type it on the VCR's SEED key and that tape loads straight into the board),
a shared **Daily Tape** per day (tracked in the 🔥 Daily hub), and a victory screen comparing you to your personal best.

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

## Test it on an iPad / phone
- **Same Wi-Fi (quickest):** `npm run dev:host`, then open the `Network:` URL it prints (e.g. `http://192.168.1.20:5173`) in Safari on the iPad.
- **Debug over the cable:** iPad Settings → Apps → Safari → Advanced → Web Inspector on, plug into the Mac, then Mac Safari → Develop → *(your iPad)* → the page.
- Over plain `http://` on the LAN, iOS disables the service worker, clipboard and Share sheet (copy/share fall back to showing the text). For the full installable offline app, use the GitHub Pages URL (below).

## Put it on a phone or iPad
Every push to `main` builds, tests and publishes the arcade to GitHub Pages
(`.github/workflows/deploy-pages.yml`):

**https://topher-christopher.github.io/strawberry-electric/**

Open it once in Safari, then **Share → Add to Home Screen**. It launches full-screen and runs fully
offline after that first visit; new versions arrive the next time it's opened online.
One-time setup: **Settings → Pages → Source: GitHub Actions**.
The repo is public, so the site is too — including any art dropped into `public/assets/`.

`dist/` is a plain static site that works from any sub-path, so Netlify, Vercel or Cloudflare Pages work as well.

## Add your own art
Drop images into `public/assets/` using the filenames in
[`public/assets/README.md`](public/assets/README.md), then rebuild. Each slot falls back to built-in
vector art until you add an image. In the app, **Settings → Art slot checklist** shows every slot and
whether your art is live, and **Show art slot filenames** labels them in place.

## Docs
- [`CLAUDE.md`](CLAUDE.md): design rules and architecture map
- [`STATUS.md`](STATUS.md): what's built, the roadmap and the folder tree
- [`MILESTONES.md`](MILESTONES.md): what unlocks every decoration and room spot
