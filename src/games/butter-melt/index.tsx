import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { MiniGameShell, type ShellAction } from '@/components/MiniGameShell';
import { ArtSlot } from '@/components/ArtSlot';
import { artManifest } from '@/config/artManifest';
import { useGameSession } from '@/games/useGameSession';
import { useElementSize } from '@/hooks/useElementSize';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { feedback } from '@/utils/feedback';
import { cx } from '@/utils/format';
import {
  attempt,
  blockCells,
  bridgeGroup,
  bridgeUp,
  butterEngine,
  FALL_COST,
  selectPat,
  solveFrom,
  switchGroup,
  switchPat,
  tileKind,
  type ButterState,
  type Dir,
  type FallGhost,
  type FallKind,
  type Move,
  type Pats,
  type Stick,
} from './engine';

const meltDoodle = artManifest.games['butter-melt'].meltDoodle;

/* ------------------------------------------------------------------ */
/* Isometric projection (1 unit = half a tile's width)                 */
/* ------------------------------------------------------------------ */

const HH = 0.5; // half a tile's height on screen
const HZ = 1.05; // one unit of height
const THICK = 0.34; // butcher-block thickness

const P = (x: number, y: number, z = 0): [number, number] => [x - y, (x + y) * HH - z * HZ];
const pts = (...ps: [number, number][]) => ps.map(([a, b]) => `${a.toFixed(3)},${b.toFixed(3)}`).join(' ');

const GROUP_COLORS = ['#e05a47', '#3b8ed8', '#3fae6a', '#9a5fd1'];

/** Screen direction of each move: N = up-right, E = down-right, S = down-left, W = up-left. */
const DIR_VEC: Record<Dir, [number, number]> = { n: [1, -1], e: [1, 1], s: [-1, 1], w: [-1, -1] };
const DIR_NAME: Record<Dir, string> = { n: 'up-right', e: 'down-right', s: 'down-left', w: 'up-left' };

function centroid(cells: number[], w: number, z: number): [number, number] {
  let sx = 0;
  let sy = 0;
  for (const cell of cells) {
    const [x, y] = P((cell % w) + 0.5, Math.floor(cell / w) + 0.5, z);
    sx += x;
    sy += y;
  }
  return [sx / cells.length, sy / cells.length];
}

/** An isometric ellipse (a circle lying on a tile top) at the tile's center. */
function TileEllipse({ r, c, rad, z = 0, ...rest }: { r: number; c: number; rad: number; z?: number } & React.SVGProps<SVGEllipseElement>) {
  const [cx_, cy] = P(c + 0.5, r + 0.5, z);
  return <ellipse cx={cx_} cy={cy} rx={rad * Math.SQRT2} ry={rad * Math.SQRT2 * HH} {...rest} />;
}

/* ------------------------------------------------------------------ */
/* Tiles                                                               */
/* ------------------------------------------------------------------ */

function Tile({ ch, r, c, toggled, sheen, target }: { ch: string; r: number; c: number; toggled: number; sheen: boolean; target: boolean }) {
  const kind = tileKind(ch);
  const top = pts(P(c, r), P(c + 1, r), P(c + 1, r + 1), P(c, r + 1));
  const south = pts(P(c, r + 1), P(c + 1, r + 1), P(c + 1, r + 1, -THICK), P(c, r + 1, -THICK));
  const east = pts(P(c + 1, r), P(c + 1, r + 1), P(c + 1, r + 1, -THICK), P(c + 1, r, -THICK));

  if (kind === 'bridge' && !bridgeUp(ch, toggled)) {
    const color = GROUP_COLORS[bridgeGroup(ch)];
    return <polygon points={top} fill={color} fillOpacity={0.08} stroke={color} strokeOpacity={0.6} strokeWidth={0.035} strokeDasharray="0.12 0.09" />;
  }

  const cracker = kind === 'cracker';
  const bridge = kind === 'bridge';
  const topFill = cracker ? '#f2d9a2' : bridge ? '#e9c58e' : '#dcaa6a';
  const southFill = cracker ? '#e2c287' : bridge ? '#c99b5c' : '#b98545';
  const eastFill = cracker ? '#d4b277' : bridge ? '#b5884c' : '#a37238';
  const grain = !cracker;
  const [mx, my] = P(c + 0.5, r + 0.5);
  const body: ReactNode[] = [];

  if (kind === 'goal') {
    body.push(
      <g key="skillet">
        {/* handle, pointing off the tile's east corner */}
        <polygon points={pts(P(c + 0.78, r + 0.42), P(c + 1.22, r + 0.42), P(c + 1.22, r + 0.58), P(c + 0.78, r + 0.58))} fill="#2a2522" />
        <TileEllipse r={r} c={c} rad={0.42} fill="#2a2522" />
        <TileEllipse r={r} c={c} rad={0.34} fill="#3b3430" />
        <TileEllipse r={r} c={c} rad={0.28} fill="#120f0e" />
        <TileEllipse r={r} c={c} rad={0.27} fill="none" stroke="#ffb347" strokeOpacity={0.35} strokeWidth={0.03} />
      </g>,
    );
  } else if (cracker) {
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
      const [dx, dy] = P(c + 0.25 + i * 0.25, r + 0.25 + j * 0.25);
      body.push(<circle key={`d${i}${j}`} cx={dx} cy={dy} r={0.025} fill="#b98f4f" />);
    }
    body.push(<polygon key="edge" points={pts(P(c + 0.08, r + 0.08), P(c + 0.92, r + 0.08), P(c + 0.92, r + 0.92), P(c + 0.08, r + 0.92))} fill="none" stroke="#c9a265" strokeWidth={0.025} strokeDasharray="0.05 0.05" />);
  } else if (kind === 'knife') {
    body.push(
      <g key="knife">
        <line x1={P(c + 0.2, r + 0.5)[0]} y1={P(c + 0.2, r + 0.5)[1]} x2={P(c + 0.62, r + 0.5)[0]} y2={P(c + 0.62, r + 0.5)[1]} stroke="#d7dbe0" strokeWidth={0.13} strokeLinecap="round" />
        <line x1={P(c + 0.22, r + 0.5)[0]} y1={P(c + 0.22, r + 0.5)[1] - 0.025} x2={P(c + 0.6, r + 0.5)[0]} y2={P(c + 0.6, r + 0.5)[1] - 0.025} stroke="#ffffff" strokeWidth={0.03} strokeLinecap="round" />
        <line x1={P(c + 0.64, r + 0.5)[0]} y1={P(c + 0.64, r + 0.5)[1]} x2={P(c + 0.88, r + 0.5)[0]} y2={P(c + 0.88, r + 0.5)[1]} stroke="#6b4423" strokeWidth={0.15} strokeLinecap="round" />
      </g>,
    );
  } else if (kind === 'soft') {
    const color = GROUP_COLORS[switchGroup(ch)];
    body.push(
      <g key="soft">
        <TileEllipse r={r} c={c} rad={0.3} fill={color} fillOpacity={0.35} />
        <TileEllipse r={r} c={c} rad={0.24} z={0.06} fill="#fff6e2" stroke={color} strokeWidth={0.04} />
        <TileEllipse r={r} c={c} rad={0.1} z={0.06} fill={color} fillOpacity={0.8} />
      </g>,
    );
  } else if (kind === 'heavy') {
    const color = GROUP_COLORS[switchGroup(ch)];
    body.push(
      <g key="heavy">
        <TileEllipse r={r} c={c} rad={0.4} fill={color} fillOpacity={0.4} />
        <TileEllipse r={r} c={c} rad={0.36} z={0.05} fill="#b9bec4" stroke="#6e747a" strokeWidth={0.03} />
        <TileEllipse r={r} c={c} rad={0.2} z={0.05} fill="#f7f3ea" stroke="#6e747a" strokeWidth={0.02} />
        <line x1={mx} y1={my - 0.05 * HZ} x2={mx + 0.12} y2={my - 0.05 * HZ - 0.05} stroke="#c44b2b" strokeWidth={0.025} strokeLinecap="round" />
      </g>,
    );
  } else if (bridge) {
    body.push(<polygon key="tint" points={top} fill={GROUP_COLORS[bridgeGroup(ch)]} fillOpacity={0.22} />);
  }

  return (
    <g>
      <polygon points={south} fill={southFill} />
      <polygon points={east} fill={eastFill} />
      <polygon points={top} fill={topFill} stroke="#00000022" strokeWidth={0.02} />
      {grain &&
        [0.22, 0.47, 0.72].map((t) => {
          const [x1, y1] = P(c + 0.08, r + t);
          const [x2, y2] = P(c + 0.92, r + t + 0.04);
          return <line key={t} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#8a5a2b" strokeOpacity={0.18} strokeWidth={0.018} />;
        })}
      {sheen && kind !== 'goal' && (
        <g pointerEvents="none">
          <polygon points={top} fill="#ffe680" fillOpacity={0.22} />
          <TileEllipse r={r - 0.08} c={c - 0.02} rad={0.18} fill="#fffbe6" fillOpacity={0.55} />
        </g>
      )}
      {body}
      {target && <polygon points={pts(P(c + 0.25, r + 0.25), P(c + 0.75, r + 0.25), P(c + 0.75, r + 0.75), P(c + 0.25, r + 0.75))} fill="none" stroke="#c44b2b" strokeOpacity={0.6} strokeWidth={0.03} strokeDasharray="0.07 0.06" />}
    </g>
  );
}

/* ------------------------------------------------------------------ */
/* Butter                                                              */
/* ------------------------------------------------------------------ */

/** A wax-paper-wrapped box of butter from (x0,y0) to (x1,y1), `h` tall. */
function ButterBox({ x0, y0, x1, y1, h, active = true, marks = 'auto' }: { x0: number; y0: number; x1: number; y1: number; h: number; active?: boolean; marks?: 'auto' | 'none' }) {
  const top = pts(P(x0, y0, h), P(x1, y0, h), P(x1, y1, h), P(x0, y1, h));
  const south = pts(P(x0, y1, 0), P(x1, y1, 0), P(x1, y1, h), P(x0, y1, h));
  const east = pts(P(x1, y0, 0), P(x1, y1, 0), P(x1, y1, h), P(x1, y0, h));
  const lx = x1 - x0;
  const ly = y1 - y0;
  // Tablespoon marks every quarter unit along the long side.
  const lines: ReactNode[] = [];
  if (marks === 'auto') {
    if (h > Math.max(lx, ly)) {
      for (let k = 1; k < h * 4; k++) {
        const z = k / 4;
        const major = k % 4 === 0;
        lines.push(<polyline key={`z${k}`} points={pts(P(x0, y1, z), P(x1, y1, z), P(x1, y0, z))} fill="none" stroke="#b07a1f" strokeOpacity={major ? 0.5 : 0.28} strokeWidth={major ? 0.022 : 0.014} />);
      }
    } else if (lx >= ly) {
      for (let k = 1; k < lx * 4; k++) {
        const x = x0 + k / 4;
        lines.push(<polyline key={`x${k}`} points={pts(P(x, y1, 0), P(x, y1, h), P(x, y0, h))} fill="none" stroke="#b07a1f" strokeOpacity={k % 4 === 0 ? 0.5 : 0.28} strokeWidth={0.016} />);
      }
    } else {
      for (let k = 1; k < ly * 4; k++) {
        const y = y0 + k / 4;
        lines.push(<polyline key={`y${k}`} points={pts(P(x1, y, 0), P(x1, y, h), P(x0, y, h))} fill="none" stroke="#b07a1f" strokeOpacity={k % 4 === 0 ? 0.5 : 0.28} strokeWidth={0.016} />);
      }
    }
  }
  return (
    <g opacity={active ? 1 : 0.88}>
      <polygon points={south} fill="#ffd968" stroke="#c9952a" strokeWidth={0.02} />
      <polygon points={east} fill="#f0bf45" stroke="#c9952a" strokeWidth={0.02} />
      <polygon points={top} fill="#fff0b3" stroke="#c9952a" strokeWidth={0.02} />
      {/* wax-paper wrapper sheen + the bare, glossy top */}
      <polygon points={south} fill="#ffffff" fillOpacity={0.22} />
      <polygon points={east} fill="#ffffff" fillOpacity={0.12} />
      {lines}
      <polygon points={pts(P(x0 + 0.12, y0 + 0.12, h), P(x0 + 0.42, y0 + 0.12, h), P(x0 + 0.42, y0 + 0.22, h), P(x0 + 0.12, y0 + 0.22, h))} fill="#ffffff" fillOpacity={0.7} />
    </g>
  );
}

function ButterBlock({ block, w }: { block: Stick | Pats; w: number }) {
  const inset = 0.05;
  if (block.kind === 'stick') {
    const { r, c, o } = block;
    const x1 = o === 'x' ? c + 2 : c + 1;
    const y1 = o === 'y' ? r + 2 : r + 1;
    return <ButterBox x0={c + inset} y0={r + inset} x1={x1 - inset} y1={y1 - inset} h={o === 'up' ? 2 : 1} />;
  }
  const pats = [
    { cell: block.a, active: block.active === 0 },
    { cell: block.b, active: block.active === 1 },
  ].sort((p, q) => Math.floor(p.cell / w) + (p.cell % w) - (Math.floor(q.cell / w) + (q.cell % w)));
  return (
    <g>
      {pats.map(({ cell, active }) => {
        const r = Math.floor(cell / w);
        const c = cell % w;
        return (
          <g key={cell}>
            {active && <TileEllipse r={r} c={c} rad={0.46} fill="none" stroke="#c44b2b" strokeWidth={0.05} strokeDasharray="0.1 0.06" />}
            <ButterBox x0={c + 0.12} y0={r + 0.12} x1={c + 0.88} y1={r + 0.88} h={0.7} active={active} marks="none" />
            {active &&
              (() => {
                // A little pointer floating over the pat the pad moves.
                const [tx, ty] = P(c + 0.5, r + 0.5, 1.25);
                return <path d={`M${tx - 0.16} ${ty - 0.2} L${tx + 0.16} ${ty - 0.2} L${tx} ${ty} Z`} fill="#c44b2b" stroke="#fffaf0" strokeWidth={0.03} className="animate-pulse-soft" />;
              })()}
          </g>
        );
      })}
    </g>
  );
}

/** The butter tipping off the board (or down through a cracked saltine). */
function FallingButter({ ghost, why, dir, n }: { ghost: FallGhost; why: FallKind; dir: Dir; n: number }) {
  const [vx] = DIR_VEC[dir];
  const style = {
    ['--fx' as string]: `${vx * 0.9}px`,
    ['--fr' as string]: `${vx * 14}deg`,
    transformBox: 'fill-box',
    transformOrigin: 'center',
    animation: `butter-fall 0.72s cubic-bezier(0.45, 0, 0.85, 0.55) forwards`,
  } as CSSProperties;
  const crumbs =
    why === 'cracker' && ghost.kind === 'stick'
      ? Array.from({ length: 9 }, (_, i) => {
          const [x, y] = P(ghost.c + 0.5, ghost.r + 0.5);
          const a = (i / 9) * Math.PI * 2;
          return (
            <rect
              key={i}
              x={x - 0.05}
              y={y - 0.04}
              width={0.1}
              height={0.08}
              rx={0.02}
              fill={i % 2 ? '#e2c287' : '#f2d9a2'}
              style={{ ['--cx' as string]: `${Math.cos(a) * 0.55}px`, ['--cy' as string]: `${Math.sin(a) * 0.3 + 0.5}px`, animation: 'butter-crumb 0.6s ease-out forwards' } as CSSProperties}
            />
          );
        })
      : null;
  return (
    <g key={n} pointerEvents="none">
      {crumbs}
      <g style={style}>
        {ghost.kind === 'stick' ? (
          <ButterBlock block={ghost} w={1} />
        ) : (
          <ButterBox x0={ghost.c + 0.12} y0={ghost.r + 0.12} x1={ghost.c + 0.88} y1={ghost.r + 0.88} h={0.7} marks="none" />
        )}
      </g>
    </g>
  );
}

const FALL_WORDS: Record<FallKind, string> = { edge: 'Off the edge!', cracker: 'Crack! Through the saltine', bridge: 'The bridge dropped away!' };

/* ------------------------------------------------------------------ */
/* Game                                                                */
/* ------------------------------------------------------------------ */

const KEY_DIRS: Record<string, Dir> = { ArrowUp: 'n', ArrowRight: 'e', ArrowDown: 's', ArrowLeft: 'w' };

export default function ButterMelt() {
  const session = useGameSession(butterEngine);
  const { state } = session;
  const { level, pose } = state;
  const reduced = useReducedMotion();
  const [boardRef, board] = useElementSize<HTMLDivElement>();
  const [hop, setHop] = useState<{ n: number; fx: number; fy: number } | null>(null);
  const [wobble, setWobble] = useState<{ n: number; dir: Dir } | null>(null);
  const [hint, setHint] = useState<Move | null>(null);
  const [fall, setFall] = useState<{ n: number; ghost: FallGhost; why: FallKind; dir: Dir } | null>(null);
  /** Bumps when the butter pops back after a fall (cleared once its little drop-in has played). */
  const [respawn, setRespawn] = useState(0);
  const [respawning, setRespawning] = useState(false);
  const fallTimer = useRef<number | undefined>(undefined);
  const swipe = useRef<{ x: number; y: number } | null>(null);
  const falls = state.falls ?? 0;

  useEffect(() => setHint(null), [state]);
  useEffect(() => {
    setHop(null);
    setFall(null);
  }, [session.dealKey]);
  useEffect(() => () => window.clearTimeout(fallTimer.current), []);

  const cells = blockCells(level, pose.block);
  const standingZ = pose.block.kind === 'stick' ? (pose.block.o === 'up' ? 1 : 0.5) : 0.35;

  // View box: every tile, plus room for the standing stick above the back row.
  const view = useMemo(() => {
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    for (let i = 0; i < level.tiles.length; i++) {
      if (level.tiles[i] === '.') continue;
      const r = Math.floor(i / level.w);
      const c = i % level.w;
      for (const [x, y] of [P(c, r, 2.1), P(c + 1, r, 2.1), P(c, r + 1, 2.1), P(c + 1.25, r + 1, -THICK), P(c, r + 1, -THICK), P(c + 1, r + 1, -THICK)]) {
        minX = Math.min(minX, x);
        maxX = Math.max(maxX, x);
        minY = Math.min(minY, y);
        maxY = Math.max(maxY, y);
      }
    }
    const pad = 0.3;
    return { x: minX - pad, y: minY - pad, w: maxX - minX + pad * 2, h: maxY - minY + pad * 2 };
  }, [level]);

  const padSize = 150;
  const availW = Math.max(160, board.width - 16);
  const availH = Math.max(140, board.height - padSize - 40);
  const scale = Math.min(availW / view.w, availH / view.h, 70);

  const doMove = (dir: Dir) => {
    if (session.result || state.won || fall) return;
    const res = attempt(state, dir);
    if (!res) {
      setWobble((wb) => ({ n: (wb?.n ?? 0) + 1, dir }));
      feedback('invalid');
      return;
    }
    if (res.kind === 'fell') {
      // Splat: the butter tips off, then pops back where it was (one move, points off).
      feedback('invalid');
      session.apply(res.next);
      if (reduced) {
        setRespawn((r) => r + 1);
        return;
      }
      setFall({ n: falls + 1, ghost: res.ghost, why: res.why, dir });
      window.clearTimeout(fallTimer.current);
      fallTimer.current = window.setTimeout(() => {
        setFall(null);
        setRespawn((r) => r + 1);
        setRespawning(true);
        fallTimer.current = window.setTimeout(() => setRespawning(false), 380);
      }, 760);
      return;
    }
    const next = res.next;
    const before = centroid(cells, level.w, standingZ);
    const nextCells = blockCells(level, next.pose.block);
    const nb = next.pose.block;
    const after = centroid(nextCells, level.w, nb.kind === 'stick' ? (nb.o === 'up' ? 1 : 0.5) : 0.35);
    if (!reduced) setHop((h) => ({ n: (h?.n ?? 0) + 1, fx: before[0] - after[0], fy: before[1] - after[1] }));
    feedback(next.won ? 'clear' : next.pose.toggled !== state.pose.toggled ? 'select' : 'move');
    session.apply(next);
  };

  const doSwitch = () => {
    const next = switchPat(state);
    if (!next) return;
    feedback('tap');
    session.apply(next, { countMove: false });
  };

  const tapPat = (which: 0 | 1) => {
    const next = selectPat(state, which);
    if (!next) return;
    feedback('tap');
    session.apply(next, { countMove: false });
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLElement && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
      const dir = KEY_DIRS[e.key];
      if (dir) {
        e.preventDefault();
        doMove(dir);
      } else if (e.key === ' ' || e.key === 'Tab') {
        if (pose.block.kind === 'pats') {
          e.preventDefault();
          doSwitch();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const onHint = () => {
    const sol = solveFrom(level, pose);
    if (!sol?.first) return;
    session.noteHint();
    const first = sol.first;
    if (first.pat !== undefined && pose.block.kind === 'pats' && pose.block.active !== first.pat) {
      const next = selectPat(state, first.pat);
      if (next) session.apply(next, { countMove: false });
    }
    // Set after the (possible) pat switch so the state reset effect doesn't clear it.
    window.setTimeout(() => setHint(first), 0);
    feedback('tap');
  };

  const onPointerDown = (e: React.PointerEvent) => {
    swipe.current = { x: e.clientX, y: e.clientY };
  };
  const onPointerUp = (e: React.PointerEvent) => {
    const s = swipe.current;
    swipe.current = null;
    if (!s) return;
    const dx = e.clientX - s.x;
    const dy = e.clientY - s.y;
    if (Math.hypot(dx, dy) < 24) return;
    // Screen quadrants match the board's diagonal axes.
    const dir: Dir = dx >= 0 ? (dy < 0 ? 'n' : 'e') : dy >= 0 ? 's' : 'w';
    doMove(dir);
  };

  const pats = pose.block.kind === 'pats' ? pose.block : null;
  const actions: ShellAction[] = pats ? [{ id: 'switch', label: 'Switch pat', icon: 'shuffle', onClick: doSwitch }] : [];

  // Draw tiles back to front.
  const order = useMemo(
    () =>
      [...level.tiles]
        .map((ch, i) => ({ ch, i, r: Math.floor(i / level.w), c: i % level.w }))
        .filter((t) => t.ch !== '.')
        .sort((a, b) => a.r + a.c - (b.r + b.c) || a.r - b.r),
    [level],
  );
  const visited = useMemo(() => new Set(state.visited), [state.visited]);
  const targets = new Set(level.split && pose.block.kind === 'stick' ? level.split : []);
  const wob = wobble ? DIR_VEC[wobble.dir] : [0, 0];
  const hopStyle: CSSProperties | undefined = hop
    ? ({ ['--fx' as string]: `${hop.fx}px`, ['--fy' as string]: `${hop.fy}px`, animation: 'butter-hop 0.16s ease-out' } as CSSProperties)
    : undefined;
  const [gx, gy] = state.won ? centroid(cells, level.w, 0) : [0, 0];

  return (
    <MiniGameShell
      session={session}
      onHint={onHint}
      actions={actions}
      hudChip={{ label: 'Par', value: state.par, highlight: session.moves > 0 && session.moves <= state.par }}
      victoryArt={<ArtSlot art={meltDoodle} fallback={<MeltDoodleFallback />} />}
    >
      <div ref={boardRef} className="flex h-full flex-col items-center justify-between gap-2 px-2 pb-3 pt-1">
        <div className="flex w-full max-w-md items-center justify-center gap-2 text-xs font-semibold text-game-muted">
          {fall ? (
            <span key={fall.n} className="truncate font-bold text-game-accent2 animate-pop-in">
              {FALL_WORDS[fall.why]} −{FALL_COST}
            </span>
          ) : (
            <span className="truncate">{pats ? 'Two pats! Push them back together.' : 'Stand it up on the skillet.'}</span>
          )}
          {falls > 0 && (
            <span className="shrink-0 rounded-full bg-game-accent2/15 px-2 py-0.5 text-[11px] font-bold text-game-accent2 ring-1 ring-game-accent2/40" aria-label={`${falls} falls, minus ${falls * FALL_COST} points`}>
              🧈 {falls} fall{falls === 1 ? '' : 's'} · −{falls * FALL_COST}
            </span>
          )}
        </div>
        <div className="flex min-h-0 flex-1 items-center justify-center" onPointerDown={onPointerDown} onPointerUp={onPointerUp} style={{ touchAction: 'none' }}>
          {board.width > 0 && (
            <svg
              viewBox={`${view.x} ${view.y} ${view.w} ${view.h}`}
              width={view.w * scale}
              height={view.h * scale}
              className="select-none overflow-visible"
              style={{ filter: 'drop-shadow(0 14px 10px rgba(74, 52, 32, 0.28))' }}
              role="img"
              aria-label={`Butter Melt board. ${pats ? 'Two pats of butter.' : `The stick is ${pose.block.kind === 'stick' && pose.block.o === 'up' ? 'standing' : 'lying down'}.`}`}
            >
              {order.map((t) => (
                <Tile key={t.i} ch={t.ch} r={t.r} c={t.c} toggled={pose.toggled} sheen={visited.has(t.i)} target={targets.has(t.i)} />
              ))}
              <g
                key={`w${wobble?.n ?? 0}`}
                style={wobble && !reduced ? ({ ['--wx' as string]: `${wob[0] * 0.08}px`, ['--wy' as string]: `${wob[1] * 0.05}px`, animation: 'butter-wobble 0.26s ease-out' } as CSSProperties) : undefined}
              >
                <g key={`h${hop?.n ?? 0}`} style={hopStyle}>
                  <g
                    key={`r${respawn}`}
                    style={
                      state.won
                        ? { animation: 'butter-sink 0.7s ease-in 0.12s forwards' }
                        : fall
                          ? { opacity: 0 }
                          : respawning
                            ? { animation: 'butter-respawn 0.34s ease-out' }
                            : undefined
                    }
                  >
                    <ButterBlock block={pose.block} w={level.w} />
                  </g>
                </g>
              </g>
              {fall && <FallingButter ghost={fall.ghost} why={fall.why} dir={fall.dir} n={fall.n} />}
              {/* tap a pat to pick it */}
              {pats &&
                [pats.a, pats.b].map((cell, k) => {
                  const r = Math.floor(cell / level.w);
                  const c = cell % level.w;
                  return (
                    <polygon
                      key={cell}
                      points={pts(P(c, r, 0.7), P(c + 1, r, 0.7), P(c + 1, r + 1, 0), P(c, r + 1, 0))}
                      fill="transparent"
                      onPointerUp={(e) => {
                        e.stopPropagation();
                        tapPat(k as 0 | 1);
                      }}
                      style={{ cursor: 'pointer' }}
                    />
                  );
                })}
              {state.won &&
                [-0.25, 0, 0.25].map((dx, k) => (
                  <circle key={k} cx={gx + dx} cy={gy - 0.3} r={0.09} fill="#ffffff" style={{ animation: `butter-sizzle 0.9s ease-out ${0.3 + k * 0.15}s 2 both` }} />
                ))}
              {hint && (
                <g pointerEvents="none" className="animate-pulse-soft">
                  {(() => {
                    const from = pats ? [hint.pat === 1 ? pats.b : pats.a] : cells;
                    const [hx, hy] = centroid(from, level.w, 0);
                    const [vx, vy] = DIR_VEC[hint.dir];
                    return <path d={`M${hx} ${hy} l${vx * 0.55} ${vy * 0.28}`} stroke="#c44b2b" strokeWidth={0.09} strokeLinecap="round" markerEnd="url(#bm-arrow)" />;
                  })()}
                </g>
              )}
              <defs>
                <marker id="bm-arrow" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="3" markerHeight="3" orient="auto-start-reverse">
                  <path d="M0 0 L10 5 L0 10 z" fill="#c44b2b" />
                </marker>
              </defs>
            </svg>
          )}
        </div>
        <IsoPad onMove={doMove} hint={hint?.dir ?? null} size={padSize} disabled={Boolean(session.result) || state.won || Boolean(fall)} />
      </div>
    </MiniGameShell>
  );
}

/** Four diagonal keys laid out like the board's own axes. */
function IsoPad({ onMove, hint, size, disabled }: { onMove: (d: Dir) => void; hint: Dir | null; size: number; disabled: boolean }) {
  const key = (d: Dir, pos: CSSProperties, rot: number) => (
    <button
      type="button"
      key={d}
      disabled={disabled}
      onClick={() => onMove(d)}
      aria-label={`Roll ${DIR_NAME[d]}`}
      className={cx(
        'absolute flex items-center justify-center rounded-2xl bg-game-surface text-game-ink shadow-[0_4px_0_rgb(var(--g-line))] transition-transform active:translate-y-[3px] active:shadow-none disabled:opacity-50',
        hint === d ? 'animate-hint ring-2 ring-game-accent' : 'ring-1 ring-game-line',
      )}
      style={{ width: size * 0.4, height: size * 0.4, ...pos }}
    >
      <svg viewBox="0 0 24 24" width={22} height={22} style={{ transform: `rotate(${rot}deg)` }} aria-hidden="true">
        <path d="M12 4 L19 13 H14.5 V20 H9.5 V13 H5 Z" fill="currentColor" />
      </svg>
    </button>
  );
  return (
    <div className="relative shrink-0" style={{ width: size, height: size * 0.82 }}>
      {key('w', { left: 0, top: 0 }, -45)}
      {key('n', { right: 0, top: 0 }, 45)}
      {key('s', { left: 0, bottom: 0 }, -135)}
      {key('e', { right: 0, bottom: 0 }, 135)}
    </div>
  );
}

/** Win card art: the stick melting in a cast-iron skillet. */
function MeltDoodleFallback() {
  return (
    <svg viewBox="0 0 120 90" className="h-full w-full" aria-hidden="true">
      <rect width="120" height="90" fill="#fff4dc" />
      <ellipse cx="58" cy="58" rx="40" ry="17" fill="#2a2522" />
      <rect x="94" y="52" width="24" height="9" rx="4" fill="#2a2522" />
      <ellipse cx="58" cy="55" rx="34" ry="13" fill="#3b3430" />
      <ellipse cx="58" cy="56" rx="22" ry="8" fill="#ffd968" opacity="0.9" />
      <path d="M48 52 L48 40 L66 36 L66 48 Z" fill="#ffd968" stroke="#c9952a" strokeWidth="1" />
      <path d="M48 40 L56 37 L74 33 L66 36 Z" fill="#fff0b3" stroke="#c9952a" strokeWidth="1" />
      <path d="M66 36 L74 33 L74 45 L66 48 Z" fill="#f0bf45" stroke="#c9952a" strokeWidth="1" />
      {[34, 46, 72, 84].map((x, i) => (
        <path key={i} d={`M${x} 30 q4 -6 0 -12 q-4 -6 0 -12`} stroke="#c9b9a0" strokeWidth="2" fill="none" strokeLinecap="round" opacity="0.7" />
      ))}
    </svg>
  );
}

export type { ButterState };
