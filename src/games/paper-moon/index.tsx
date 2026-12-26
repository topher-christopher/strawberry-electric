import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { MiniGameShell } from '@/components/MiniGameShell';
import { useGameDark } from '@/components/shell/theme';
import { useGameSession } from '@/games/useGameSession';
import { useElementSize } from '@/hooks/useElementSize';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { feedback } from '@/utils/feedback';
import { cx } from '@/utils/format';
import { CELLS, COLS, ROWS, edgeLeft, fold, paperEngine, foldHint, neighborsOf, patchAt } from './engine';

type Rgb = [number, number, number];
const rgb = (hex: string): Rgb => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as Rgb;

/** Paper sets (`state.palette`); a design uses the first few of its set. */
const PALETTES: Rgb[][] = [
  ['#dd5535', '#f1e4c9', '#2f7375', '#eeb03c', '#583a50'],
  ['#28536b', '#f4d9b0', '#c2948a', '#7ea8a4', '#e8743b'],
  ['#e78f8e', '#fbeee0', '#6a4c6d', '#a7c4a0', '#f2c14e'],
  ['#1f6f5c', '#f3ead3', '#e0a33e', '#a63d40', '#7fb7be'],
  ['#3d4f7c', '#f2ddd0', '#d9667b', '#f0b65f', '#79a89b'],
  ['#8c3f3f', '#ecdcb9', '#5f7f5b', '#d98e45', '#3b3f4f'],
  ['#4fa3a5', '#fff0d6', '#ef7a5a', '#34495e', '#f3c969'],
  ['#7a5ea8', '#f6e7f0', '#e59bb4', '#4d87a8', '#f0c674'],
].map((set) => set.map(rgb));

/** The clean sheet a finished design folds away into. */
const WHITE = 9;
const FOLD_MS = 360;
const STEP_MS = 26;
const FINALE_MS = 1000;

/** Every triangle is its own scrap of paper: a slightly different shade, forever. */
const SHADE = Array.from({ length: CELLS }, (_, i) => {
  const n = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  const grain = (n - Math.floor(n)) * 2 - 1;
  const lean = edgeLeft(i % COLS, Math.floor(i / COLS)) ? 1 : -1;
  return lean * 0.022 + grain * 0.05;
});

interface Flap {
  from: number;
  to: number;
  /** The neighbor it unfolds from (-1 = the one that was tapped). */
  hinge: number;
  start: number;
}

type Pt = [number, number];

export default function PaperMoon() {
  const session = useGameSession(paperEngine);
  const { state } = session;
  const dark = useGameDark();
  const reduced = useReducedMotion();
  const [areaRef, area] = useElementSize<HTMLDivElement>();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [picked, setPicked] = useState(0);
  const [hint, setHint] = useState<{ cell: number; color: number } | null>(null);
  const [refused, setRefused] = useState(0);
  const [sticker, setSticker] = useState(false);

  /** What each triangle shows once everything has settled. */
  const shown = useRef<number[]>([]);
  const flaps = useRef(new Map<number, Flap>());
  const hintCells = useRef<Set<number>>(new Set());
  const raf = useRef(0);
  const ownState = useRef<unknown>(null);

  /* ---------------- geometry ---------------- */

  // Upright triangles of side `s`: a column is s·√3/2 wide, a row half a side tall.
  const s = Math.max(20, Math.min((area.width - 20) / ((COLS * Math.sqrt(3)) / 2), (area.height - 20) / ((ROWS - 1) / 2)));
  const colW = (s * Math.sqrt(3)) / 2;
  const rowH = s / 2;
  const W = colW * COLS;
  const H = rowH * (ROWS - 1);

  const paint = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || !W) return false;
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    const bw = Math.round(W * dpr);
    const bh = Math.round(H * dpr);
    if (canvas.width !== bw || canvas.height !== bh) {
      canvas.width = bw;
      canvas.height = bh;
    }
    const g = canvas.getContext('2d')!;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const papers = PALETTES[state.palette % PALETTES.length];
    const clean: Rgb = dark ? [222, 215, 203] : [252, 249, 243];
    const ink = (color: number, i: number, light = 0) => {
      const k = 1 + SHADE[i] * (color === WHITE ? 0.45 : 1) + light + (dark && color !== WHITE ? -0.1 : 0);
      const base = color === WHITE ? clean : papers[color];
      return `rgb(${base.map((v) => Math.max(0, Math.min(255, Math.round(v * k)))).join(',')})`;
    };
    const corners = (i: number): [Pt, Pt, Pt] => {
      const r = Math.floor(i / COLS);
      const c = i % COLS;
      const left = edgeLeft(c, r);
      const ex = (left ? c : c + 1) * colW;
      return [
        [ex, (r - 1) * rowH],
        [ex, (r + 1) * rowH],
        [(left ? c + 1 : c) * colW, r * rowH],
      ];
    };
    const tri = (pts: Pt[], fill: string) => {
      g.beginPath();
      g.moveTo(...pts[0]);
      g.lineTo(...pts[1]);
      g.lineTo(...pts[2]);
      g.closePath();
      g.fillStyle = fill;
      g.fill();
      // A hairline of the same paper hides the seams between neighbors.
      g.strokeStyle = fill;
      g.lineWidth = 0.7;
      g.stroke();
    };
    const now = performance.now();
    const pulse = 0.5 + 0.5 * Math.sin(now / 210);
    for (let i = 0; i < CELLS; i++) {
      const f = flaps.current.get(i);
      const color = f ? (now >= f.start + FOLD_MS ? f.to : f.from) : shown.current[i];
      if (color === undefined) continue;
      tri(corners(i), ink(color, i, hintCells.current.has(i) ? pulse * 0.16 : 0));
    }
    for (const [i, f] of [...flaps.current]) {
      const t = (now - f.start) / FOLD_MS;
      if (t >= 1) {
        flaps.current.delete(i);
        continue;
      }
      if (t <= 0) continue;
      const [e0, e1, tip] = corners(i);
      // The two corners on the hinge stay put; the third swings over from the neighbor's side.
      const gap = f.hinge - i;
      const [h0, h1, far] = gap === -COLS ? [e0, tip, e1] : gap === COLS ? [e1, tip, e0] : [e0, e1, tip];
      const mid: Pt = [(h0[0] + h1[0]) / 2, (h0[1] + h1[1]) / 2];
      const ease = t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2;
      const swing = -Math.cos(Math.PI * ease);
      const at: Pt = [mid[0] + (far[0] - mid[0]) * swing, mid[1] + (far[1] - mid[1]) * swing];
      const lift = Math.sin(Math.PI * ease);
      if (swing > 0) tri([h0, h1, far], `rgba(0,0,0,${0.16 * lift})`);
      // The back of the sheet catches less light than the front.
      tri([h0, h1, at], ink(f.to, i, swing < 0 ? 0.1 - lift * 0.2 : lift * 0.14));
    }
    return flaps.current.size > 0 || hintCells.current.size > 0;
  }, [W, H, colW, rowH, state.palette, dark]);

  const run = useCallback(() => {
    cancelAnimationFrame(raf.current);
    const tick = () => {
      if (paint()) raf.current = requestAnimationFrame(tick);
    };
    tick();
  }, [paint]);

  /** Fold cells over to a new color, in a wave. */
  const wave = useCallback(
    (list: { cell: number; from: number; dist: number }[], to: (cell: number) => number, delay = 0, step = STEP_MS) => {
      const now = performance.now() + delay;
      for (const p of list) {
        const from = flaps.current.get(p.cell)?.to ?? shown.current[p.cell];
        shown.current[p.cell] = to(p.cell);
        if (!reduced) flaps.current.set(p.cell, { from, to: to(p.cell), hinge: p.from, start: now + p.dist * step });
      }
      return delay + Math.max(0, ...list.map((p) => p.dist)) * step + FOLD_MS;
    },
    [reduced],
  );

  /** From the middle out (or, for the finale, from the edges in). */
  const fromCenter = useCallback((inward: boolean) => {
    const mid = Math.floor(ROWS / 2) * COLS + COLS / 2;
    const all = patchAt(new Array<number>(CELLS).fill(0), mid);
    if (!inward) return all;
    const dist = new Map(all.map((p) => [p.cell, p.dist]));
    const far = Math.max(...dist.values());
    return all.map((p) => ({ cell: p.cell, dist: far - p.dist, from: neighborsOf(p.cell).find((j) => dist.get(j)! > p.dist) ?? -1 }));
  }, []);

  // A new sheet unfolds from the middle; Undo and resuming just show the board.
  const lastDeal = useRef<number | null>(null);
  useEffect(() => {
    if (ownState.current === state) return;
    ownState.current = state;
    flaps.current.clear();
    setSticker(false);
    if (lastDeal.current !== session.dealKey) {
      lastDeal.current = session.dealKey;
      setPicked(0);
      if (session.moves === 0 && !reduced) {
        shown.current = new Array<number>(CELLS).fill(WHITE);
        wave(fromCenter(false), (i) => state.cells[i], 120, 22);
        return;
      }
    }
    shown.current = state.cells.slice();
  }, [state, session.dealKey, session.moves, reduced, wave, fromCenter]);

  useEffect(() => setHint(null), [state]);
  useEffect(() => {
    hintCells.current = new Set(hint ? patchAt(state.cells, hint.cell).map((p) => p.cell) : []);
  }, [hint, state]);
  useEffect(() => {
    run();
    return () => cancelAnimationFrame(raf.current);
  }, [run, state, hint]);

  /* ---------------- playing ---------------- */

  const cellAt = (e: ReactPointerEvent): number => {
    const box = canvasRef.current!.getBoundingClientRect();
    const x = (e.clientX - box.left) / colW;
    const y = (e.clientY - box.top) / rowH;
    const c = Math.floor(x);
    if (c < 0 || c >= COLS || y < 0 || y > ROWS - 1) return -1;
    for (const r of [Math.floor(y), Math.ceil(y)]) {
      const reach = edgeLeft(c, r) ? 1 - (x - c) : x - c;
      if (Math.abs(y - r) <= reach) return r * COLS + c;
    }
    return -1;
  };

  const finaleTimer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(finaleTimer.current), []);
  useEffect(() => window.clearTimeout(finaleTimer.current), [session.dealKey]);

  const onTap = (e: ReactPointerEvent) => {
    if (session.result) return;
    const cell = cellAt(e);
    if (cell < 0) return;
    const next = fold(state, cell, picked);
    if (!next) {
      setRefused((n) => n + 1);
      feedback('invalid');
      return;
    }
    const took = wave(patchAt(state.cells, cell), () => picked);
    ownState.current = next;
    feedback('move');
    session.apply(next);
    if (paperEngine.status(next) === 'won') {
      // Settle, then the whole sheet folds in on itself and turns white.
      finaleTimer.current = window.setTimeout(
        () => {
          wave(fromCenter(true), () => WHITE, 0, (FINALE_MS - FOLD_MS) / 16);
          run();
          setSticker(true);
          feedback('clear');
        },
        reduced ? 0 : took + 180,
      );
    }
  };

  const onHint = () => {
    const h = foldHint(state);
    if (!h) return;
    session.noteHint();
    setHint(h);
    setPicked(h.color);
    feedback('tap');
  };

  const papers = PALETTES[state.palette % PALETTES.length];
  const css = (c: Rgb, k = 1) => `rgb(${c.map((v) => Math.min(255, Math.round(v * k * (dark ? 0.9 : 1)))).join(',')})`;
  const left = new Set(state.cells);

  return (
    <MiniGameShell session={session} onHint={onHint} hudChip={{ label: 'Par', value: state.par, highlight: session.moves > 0 && session.moves <= state.par }} victoryDelay={reduced ? 0 : 3400}>
      <div className="flex h-full w-full flex-col">
        <div ref={areaRef} className="relative min-h-0 flex-1">
          {area.width > 0 && (
            <div className="absolute" style={{ left: (area.width - W) / 2, top: (area.height - H) / 2, width: W, height: H }}>
              <canvas
                ref={canvasRef}
                onPointerDown={onTap}
                className="block h-full w-full rounded-[3px] shadow-[0_2px_3px_rgba(0,0,0,0.18),0_12px_28px_rgba(0,0,0,0.18)]"
                style={{ width: W, height: H, touchAction: 'manipulation' }}
                role="img"
                aria-label={`Paper design with ${left.size} color${left.size === 1 ? '' : 's'} left. Best possible: ${state.par} folds.`}
              />
              {sticker && session.result && (
                <div className="pointer-events-none absolute inset-0 grid place-items-center">
                  <div className="text-center font-serif text-[#5b4a3c] animate-pop-in" style={{ animationDelay: reduced ? undefined : '960ms', animationFillMode: 'both' }}>
                    <div className="text-4xl">{session.result.moves <= state.par ? 'Perfect' : 'Solved'}</div>
                    <div className="mt-1 text-sm opacity-70">
                      {session.result.moves} {session.result.moves === 1 ? 'fold' : 'folds'}
                      {session.result.moves > state.par && ` · best ${state.par}`}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
        {/* The paper strips, in reach of a thumb. */}
        <div className="flex h-[84px] shrink-0 items-end justify-center overflow-hidden px-3" role="radiogroup" aria-label="Paper color">
          {Array.from({ length: state.colors }, (_, k) => (
            <button
              key={k}
              type="button"
              role="radio"
              aria-checked={picked === k}
              aria-label={`Paper ${k + 1}${left.has(k) ? '' : ' (none left on the sheet)'}`}
              onClick={() => {
                setPicked(k);
                feedback('select');
              }}
              className={cx('relative h-[92px] min-w-0 max-w-[96px] flex-1 transition-transform duration-200 ease-out', picked === k ? 'z-10 translate-y-[8px]' : 'translate-y-[34px]')}
            >
              <span
                key={picked === k ? `r${refused}` : 'r'}
                className={cx('block h-full w-full rounded-t-[4px]', picked === k && refused > 0 && 'animate-shake')}
                style={{
                  background: `repeating-linear-gradient(90deg, #00000007 0 1px, transparent 1px 4px), linear-gradient(180deg, ${css(papers[k], 1.05)} 0%, ${css(papers[k], 0.94)} 100%)`,
                  boxShadow: picked === k ? '0 -3px 10px rgba(0,0,0,0.28)' : '0 -1px 3px rgba(0,0,0,0.22)',
                  opacity: left.has(k) || picked === k ? 1 : 0.4,
                }}
              />
              {picked === k && <span className="absolute left-1/2 top-3 h-2 w-2 -translate-x-1/2 rounded-full bg-white/90 shadow" aria-hidden="true" />}
            </button>
          ))}
        </div>
      </div>
    </MiniGameShell>
  );
}
