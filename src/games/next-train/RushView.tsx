/**
 * Next Train · Rush Hour (v1.7 look): a detailed, toy-like rail yard in the
 * spirit of the bus / car parking jam puzzles. Parked trains are drawn from
 * above with roofs, AC units, cab windshields and headlights, each with a
 * little signal at its nose (green = its way out is clear). The platform up
 * top shows riders waiting in line as tiny people in their line's color, and
 * berthed trains have their roofs off so you can watch the seats fill before
 * a full train pulls away.
 */
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { MiniGameShell } from '@/components/MiniGameShell';
import type { GameSession } from '@/games/useGameSession';
import { useElementSize } from '@/hooks/useElementSize';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { feedback } from '@/utils/feedback';
import { cx } from '@/utils/format';
import { LINE_COLORS, LINE_NAMES, type NextTrainOptions, type NextTrainState } from './engine';
import { BERTHS, canLeave, capacity, dispatch, rushHint, SEATS_PER_CAR, type Berth, type RushState, type YardTrain } from './rush';

/** Each line's shape (in a 14×14 box), so colors are never the only cue. */
export function LineShape({ line, fill }: { line: number; fill: string }) {
  if (line === 0) return <circle cx={7} cy={7} r={5.6} fill={fill} />;
  if (line === 1) return <path d="M7 1.2 L12.8 12 H1.2 Z" fill={fill} />;
  if (line === 2) return <rect x={1.6} y={1.6} width={10.8} height={10.8} rx={1.6} fill={fill} />;
  return <path d="M7 0.8 L13.2 7 L7 13.2 L0.8 7 Z" fill={fill} />;
}

/* ------------------------------------------------------------------ */
/* Sprites                                                             */
/* ------------------------------------------------------------------ */

const SKIN = ['#f1c7a3', '#d9a07a', '#a86b4a', '#7a4a32', '#f5d6b8', '#c68a62'];
const HAIR = ['#2b1d14', '#5a3a22', '#1c1c1c', '#8a5a2b', '#c9a15a', '#3b2a20'];

/** A rider waiting on the platform: a little person in their line's color, the line shape on their shirt. */
function Rider({ line, seed, size, front }: { line: number; seed: number; size: number; front?: boolean }) {
  const skin = SKIN[seed % SKIN.length];
  const hair = HAIR[(seed * 7) % HAIR.length];
  return (
    <svg viewBox="0 0 20 28" width={size * (20 / 28)} height={size} aria-hidden="true" className={front ? 'rider-bob' : undefined} style={{ overflow: 'visible' }}>
      <ellipse cx={10} cy={27} rx={7} ry={1.6} fill="#000" opacity={0.18} />
      {/* legs */}
      <rect x={6} y={20} width={3.4} height={7} rx={1.4} fill="#2f3542" />
      <rect x={10.6} y={20} width={3.4} height={7} rx={1.4} fill="#2f3542" />
      {/* body */}
      <path d="M3.5 21 Q3 12 10 11.5 Q17 12 16.5 21 Z" fill={LINE_COLORS[line]} stroke="#00000033" strokeWidth={0.6} />
      <g transform="translate(6.6 13.6) scale(0.48)">
        <LineShape line={line} fill="#ffffff" />
      </g>
      {/* head */}
      <circle cx={10} cy={7} r={4.6} fill={skin} />
      <path d={seed % 3 === 0 ? 'M5.4 6.6 Q6 1.6 10 1.8 Q14.4 1.6 14.6 6.4 Q12.6 4 10 4.4 Q7.4 4 5.4 6.6Z' : 'M5.4 6 Q5.6 2 10 2.2 Q14.6 2 14.6 6 Q10 3.6 5.4 6Z'} fill={hair} />
      {front && <circle cx={10} cy={7} r={5.6} fill="none" stroke="#fff" strokeWidth={1} opacity={0.9} />}
    </svg>
  );
}

/**
 * One train car from above, in a 100×100 box, facing east (mirror for west).
 * `open`: roof off, so the two seats show (berthed trains); `riders` fills them.
 */
function Car({ x, line, lead, tail, open, riders = 0, carIndex }: { x: number; line: number; lead: boolean; tail: boolean; open: boolean; riders?: number; carIndex: number }) {
  const color = LINE_COLORS[line];
  const noseR = lead ? 26 : 9;
  const tailR = tail && !lead ? 14 : 9;
  // Body outline: rounder at the cab end.
  const body = `M${x + 4 + tailR} 20 H${x + 96 - noseR} Q${x + 99} 20 ${x + 99} ${50 - (lead ? 6 : 21)} V${50 + (lead ? 6 : 21)} Q${x + 99} 80 ${x + 96 - noseR} 80 H${x + 4 + tailR} Q${x + 4} 80 ${x + 4} ${80 - tailR} V${20 + tailR} Q${x + 4} 20 ${x + 4 + tailR} 20 Z`;
  const seats: ReactNode[] = [];
  if (open) {
    for (let k = 0; k < SEATS_PER_CAR; k++) {
      const sx = x + 30 + k * 34;
      const filled = carIndex * SEATS_PER_CAR + k < riders;
      seats.push(
        <g key={k}>
          <rect x={sx - 11} y={33} width={22} height={34} rx={5} fill="#3d4a5c" />
          <rect x={sx - 9} y={35} width={18} height={9} rx={3} fill="#52627a" />
          {filled && (
            <g className="seat-pop">
              <circle cx={sx} cy={52} r={10} fill={color} stroke="#00000040" strokeWidth={1.2} />
              <circle cx={sx} cy={51} r={6.4} fill={SKIN[(carIndex * 3 + k + line) % SKIN.length]} />
              <path d={`M${sx - 6.4} 49 Q${sx} 42 ${sx + 6.4} 49`} fill={HAIR[(carIndex + k * 2 + line) % HAIR.length]} />
            </g>
          )}
        </g>,
      );
    }
  }
  return (
    <g>
      <path d={body} fill="#000" opacity={0.22} transform="translate(2.5 5)" />
      <path d={body} fill="#d7dbdf" stroke="#5d646b" strokeWidth={2.2} />
      {/* line-colored stripes down both sides */}
      <rect x={x + 10} y={21} width={80 - (lead ? 10 : 0)} height={7.5} rx={2} fill={color} stroke="#00000066" strokeWidth={1.2} />
      <rect x={x + 10} y={71.5} width={80 - (lead ? 10 : 0)} height={7.5} rx={2} fill={color} stroke="#00000066" strokeWidth={1.2} />
      {open ? (
        <>
          <rect x={x + 12} y={30} width={lead ? 66 : 76} height={40} rx={6} fill="#ece6d8" />
          {seats}
        </>
      ) : (
        <>
          {/* roof: panel seams, an AC unit and two vents */}
          <rect x={x + 12} y={30} width={lead ? 64 : 76} height={40} rx={6} fill="#e9ecef" />
          <path d={`M${x + 30} 30 V70 M${x + 56} 30 V70`} stroke="#c3c8cd" strokeWidth={1.4} />
          <rect x={x + 34} y={37} width={18} height={26} rx={3.5} fill="#b9bfc5" stroke="#8b9298" strokeWidth={1.2} />
          <path d={`M${x + 37} 43 H${x + 49} M${x + 37} 48 H${x + 49} M${x + 37} 53 H${x + 49} M${x + 37} 58 H${x + 49}`} stroke="#8b9298" strokeWidth={1.1} />
          <circle cx={x + 20} cy={50} r={4} fill="#c3c8cd" stroke="#9aa1a7" />
          {lead ? (
            // The line's badge on the cab roof, so even Silver reads at a glance.
            <g>
              <circle cx={x + 66} cy={50} r={10.5} fill={color} stroke="#2b2f33" strokeWidth={1.6} />
              <g transform={`translate(${x + 59} 43)`}>
                <LineShape line={line} fill="#ffffff" />
              </g>
            </g>
          ) : (
            <circle cx={x + 70} cy={50} r={4} fill="#c3c8cd" stroke="#9aa1a7" />
          )}
        </>
      )}
      {lead && (
        <>
          {/* cab: wraparound windshield and headlights */}
          <path d={`M${x + 79} 30 Q${x + 92} 32 ${x + 93} 50 Q${x + 92} 68 ${x + 79} 70 Z`} fill="#1f2a36" />
          <path d={`M${x + 81} 34 Q${x + 88} 38 ${x + 88} 46`} stroke="#ffffff" strokeOpacity={0.45} strokeWidth={2} fill="none" strokeLinecap="round" />
          <circle cx={x + 95} cy={30} r={3.4} fill="#fff6c8" />
          <circle cx={x + 95} cy={70} r={3.4} fill="#fff6c8" />
        </>
      )}
    </g>
  );
}

/** A string of cars (one per cell), with couplers, facing `dir`. */
function Train({ len, line, dir, cell, open, riders, dim }: { len: number; line: number; dir: 'e' | 'w'; cell: number; open?: boolean; riders?: number; dim?: boolean }) {
  return (
    <svg width={len * cell} height={cell} viewBox={`0 0 ${len * 100} 100`} aria-hidden="true" style={{ overflow: 'visible', filter: dim ? 'saturate(0.55) brightness(0.9)' : undefined, display: 'block' }}>
      <g transform={dir === 'w' ? `translate(${len * 100} 0) scale(-1 1)` : undefined}>
        {Array.from({ length: len - 1 }, (_, i) => (
          <rect key={`c${i}`} x={(i + 1) * 100 - 6} y={44} width={12} height={12} rx={2} fill="#3b4046" />
        ))}
        {Array.from({ length: len }, (_, i) => (
          <Car key={i} x={i * 100} line={line} lead={i === len - 1} tail={i === 0} open={Boolean(open)} riders={riders} carIndex={dir === 'w' ? len - 1 - i : i} />
        ))}
      </g>
    </svg>
  );
}

/** The yard: gravel, wooden ties, steel rails, and painted exit arrows at both throats. */
function YardBed({ rows, cols, cell }: { rows: number; cols: number; cell: number }) {
  const W = cols * cell;
  const H = rows * cell;
  const ties: ReactNode[] = [];
  const step = cell / 3;
  for (let r = 0; r < rows; r++) {
    const cy = r * cell + cell / 2;
    for (let x = step / 2; x < W; x += step) ties.push(<rect key={`${r}-${x.toFixed(1)}`} x={x - cell * 0.045} y={cy - cell * 0.34} width={cell * 0.09} height={cell * 0.68} rx={1} fill="#6e4d36" />);
  }
  return (
    <svg width={W} height={H} className="absolute inset-0" aria-hidden="true">
      <defs>
        <pattern id="nt-gravel" width="9" height="9" patternUnits="userSpaceOnUse">
          <rect width="9" height="9" fill="#8a8377" />
          <circle cx="2" cy="2" r="1.3" fill="#9c958a" />
          <circle cx="6.5" cy="5" r="1.4" fill="#787166" />
          <circle cx="3.5" cy="7.5" r="1" fill="#a39d92" />
        </pattern>
      </defs>
      <rect width={W} height={H} fill="url(#nt-gravel)" />
      {ties}
      {Array.from({ length: rows }, (_, r) => {
        const cy = r * cell + cell / 2;
        return (
          <g key={r}>
            {[-1, 1].map((side) => (
              <g key={side}>
                <rect x={0} y={cy + side * cell * 0.2 - 2} width={W} height={4} fill="#5f646a" />
                <rect x={0} y={cy + side * cell * 0.2 - 2} width={W} height={1.4} fill="#d3d7db" />
              </g>
            ))}
          </g>
        );
      })}
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* View                                                                */
/* ------------------------------------------------------------------ */

interface Leaving {
  key: string;
  train: YardTrain;
}

interface Departing {
  key: string;
  berth: number;
  b: Berth;
}

export function RushView({ session }: { session: GameSession<NextTrainState, NextTrainOptions> }) {
  const state = session.state as RushState;
  const reduced = useReducedMotion();
  const [boardRef, box] = useElementSize<HTMLDivElement>();
  const [leaving, setLeaving] = useState<Leaving[]>([]);
  const [departing, setDeparting] = useState<Departing[]>([]);
  const [bump, setBump] = useState<{ id: number; n: number } | null>(null);
  const [hint, setHint] = useState<number | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const timers = useRef<number[]>([]);
  const prevBerths = useRef(state.berths);

  useEffect(() => setHint(null), [state]);
  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);

  // A full train pulls out of its berth: keep drawing it while it leaves.
  useLayoutEffect(() => {
    const before = prevBerths.current;
    prevBerths.current = state.berths;
    if (reduced) return;
    const gone: Departing[] = [];
    before.forEach((b, i) => {
      if (b && state.berths[i]?.trainId !== b.trainId && !state.yard.some((t) => t.id === b.trainId)) {
        gone.push({ key: `${b.trainId}-${Date.now()}`, berth: i, b: { ...b, riders: capacity(b.len) } });
      }
    });
    if (!gone.length) return;
    setDeparting((d) => [...d, ...gone]);
    timers.current.push(window.setTimeout(() => setDeparting((d) => d.filter((x) => !gone.includes(x))), 900));
  }, [state.berths, state.yard, reduced]);

  const width = Math.min(box.width - 12, 560);
  const queueH = 54;
  // The yard takes what it needs (width usually decides), and the berths grow into whatever height is left.
  const yardH = Math.max(120, box.height - queueH - 56 * 2 - 56);
  const cell = Math.max(26, Math.floor(Math.min((width - 14) / state.cols, yardH / state.rows, 66)));
  const bayH = Math.max(56, Math.min(96, Math.floor((box.height - queueH - state.rows * cell - 14 - 56) / 2)));
  const bayW = (width - 8) / 2;
  const berthCell = Math.max(22, Math.min(bayH * 0.72, Math.floor((bayW - 18) / 3.2)));

  const flash = (msg: string) => {
    setNote(msg);
    timers.current.push(window.setTimeout(() => setNote(null), 1600));
  };

  const tap = (t: YardTrain) => {
    if (session.result) return;
    const r = dispatch(state, t.id);
    if (!r) return;
    if (r === 'blocked' || r === 'full') {
      setBump({ id: t.id, n: (bump?.n ?? 0) + 1 });
      feedback('invalid');
      flash(r === 'full' ? 'All four berths are full.' : 'A train is blocking its way out.');
      return;
    }
    const l = { key: `${t.id}-${Date.now()}`, train: t };
    setLeaving((ls) => [...ls, l]);
    timers.current.push(window.setTimeout(() => setLeaving((ls) => ls.filter((x) => x.key !== l.key)), 460));
    feedback(r.departed ? 'chime' : 'move');
    session.apply(r.next);
  };

  const onHint = () => {
    const id = rushHint(state);
    if (id === null) return;
    session.noteHint();
    setHint(id);
    feedback('tap');
  };

  const front = state.queue.slice(0, Math.max(6, Math.floor((width - 60) / 22)));
  const more = state.queue.length - front.length;
  const left = state.yard.length;
  // A stable look for each rider: their place counted from the back of the line never changes.
  const riderSeed = (i: number) => (state.queue.length - i) * 5;

  return (
    <MiniGameShell session={session} onHint={onHint} hudChip={{ label: 'Trains', value: `${state.departed}/${state.totalTrains}` }} stuckMessage="Every berth is full and nobody can board. Undo a move.">
      <div ref={boardRef} className="flex h-full flex-col items-center gap-1.5 px-1.5 pb-2 pt-1">
        {box.width > 0 && (
          <>
            {/* The platform: riders queue on granite tiles under the canopy */}
            <div
              className="relative w-full overflow-hidden rounded-xl ring-1 ring-black/20"
              style={{ maxWidth: width, height: queueH, background: 'repeating-linear-gradient(90deg, #cfc8b8 0 22px, #c4bdac 22px 23px), #cfc8b8' }}
            >
              <div className="absolute inset-x-0 top-0 h-2 bg-[#4a3a2c]" />
              <div className="absolute inset-x-0 bottom-0 h-1.5" style={{ background: 'repeating-linear-gradient(90deg, #f2efe6 0 6px, #fff7c2 6px 9px)' }} />
              <div className="absolute left-1.5 top-2.5 z-10 rounded bg-[#2b2622] px-1.5 py-0.5 font-sans text-[9px] font-black uppercase tracking-wider text-[#ffd23f]">Next ▸ board</div>
              <div className="absolute bottom-1.5 left-1.5 right-10 flex items-end gap-[2px] overflow-hidden">
                {front.map((line, i) => (
                  <span key={`${state.queue.length - i}`} className="shrink-0 transition-transform duration-300">
                    <Rider line={line} seed={riderSeed(i)} size={i === 0 ? 34 : 27} front={i === 0} />
                  </span>
                ))}
                {state.queue.length === 0 && <span className="pb-2 text-xs font-bold text-[#2b2622]">Everyone's aboard! 🎉</span>}
              </div>
              <span className="absolute bottom-2 right-1.5 rounded-full bg-[#2b2622]/80 px-1.5 py-0.5 text-[10px] font-bold tabular-nums text-white">
                {more > 0 ? `+${more}` : state.queue.length}
              </span>
            </div>

            {/* Berths: open-top trains filling up seat by seat */}
            <div className="grid w-full grid-cols-2 gap-2" style={{ maxWidth: width }}>
              {Array.from({ length: BERTHS }, (_, i) => {
                const b = state.berths[i];
                const leavingHere = departing.filter((d) => d.berth === i);
                return (
                  <div key={i} className="relative overflow-hidden rounded-lg ring-1 ring-black/25" style={{ height: bayH, background: '#5c564d' }}>
                    {/* platform edge + track */}
                    <div className="absolute inset-x-0 top-0 h-[5px]" style={{ background: 'repeating-linear-gradient(90deg, #e9e4d6 0 8px, #fff1a8 8px 11px)' }} />
                    <div className="absolute inset-x-0" style={{ top: bayH / 2 - berthCell * 0.25, height: berthCell * 0.5 + 6, background: 'repeating-linear-gradient(90deg, #6e4d36 0 4px, transparent 4px 13px)' }} />
                    <div className="absolute inset-x-0 h-[3px] bg-[#c9cdd1]" style={{ top: bayH / 2 - berthCell * 0.2 }} />
                    <div className="absolute inset-x-0 h-[3px] bg-[#c9cdd1]" style={{ top: bayH / 2 + berthCell * 0.2 }} />
                    <span className="absolute right-1.5 top-1.5 z-10 rounded bg-black/45 px-1 text-[9px] font-bold uppercase tracking-wider text-white/90">Berth {i + 1}</span>
                    {b ? (
                      <div className="absolute left-1.5 flex items-center gap-1.5" style={{ top: bayH / 2 - berthCell / 2 + 2 }} aria-label={`${LINE_NAMES[b.line]} train, ${b.riders} of ${capacity(b.len)} aboard`}>
                        <Train len={b.len} line={b.line} dir="w" cell={berthCell} open riders={b.riders} />
                        <span className="rounded-full bg-black/50 px-1.5 text-[10px] font-bold tabular-nums text-white">
                          {b.riders}/{capacity(b.len)}
                        </span>
                      </div>
                    ) : (
                      !leavingHere.length && (
                        <div className="absolute inset-0 flex items-center justify-center">
                          <span className="rounded-full border-2 border-dashed border-white/40 px-2.5 py-0.5 text-[11px] font-bold text-white/70">open</span>
                        </div>
                      )
                    )}
                    {leavingHere.map((d) => (
                      <div
                        key={d.key}
                        className="pointer-events-none absolute left-1.5"
                        style={{ top: bayH / 2 - berthCell / 2 + 2, ['--zx' as string]: `${-(bayW + 40)}px`, ['--zy' as string]: '0px', animation: 'arrow-zip 0.85s cubic-bezier(0.55, 0, 0.9, 0.45) forwards' } as CSSProperties}
                      >
                        <Train len={d.b.len} line={d.b.line} dir="w" cell={berthCell} open riders={d.b.riders} />
                      </div>
                    ))}
                  </div>
                );
              })}
            </div>
            <div className="h-4 text-center text-[11px] font-semibold text-game-accent2">{note ?? (left ? `${left} train${left === 1 ? '' : 's'} in the yard · green light = clear to go` : '')}</div>

            {/* The rail yard */}
            <div className="relative my-auto rounded-2xl p-[7px] shadow-[0_6px_16px_-6px_rgba(0,0,0,0.5)]" style={{ width: state.cols * cell + 14, background: 'linear-gradient(#6b6458, #57514a)' }}>
              <div className="relative overflow-hidden rounded-lg" style={{ width: state.cols * cell, height: state.rows * cell }}>
                <YardBed rows={state.rows} cols={state.cols} cell={cell} />
                {state.yard.map((t) => {
                  const free = canLeave(state.yard, t);
                  const noseX = t.dir === 'e' ? (t.col + t.len) * cell - 2 : t.col * cell + 2;
                  return (
                    <div key={`${t.id}-${bump?.id === t.id ? bump.n : 0}`}>
                      <button
                        type="button"
                        onClick={() => tap(t)}
                        aria-label={`${LINE_NAMES[t.line]} train, ${t.len} cars, heading ${t.dir === 'e' ? 'east' : 'west'}${free ? ', clear to go' : ', blocked'}`}
                        className={cx('absolute rounded-md', bump?.id === t.id && 'animate-shake', hint === t.id && 'animate-hint')}
                        style={{ left: t.col * cell, top: t.row * cell, width: t.len * cell, height: cell }}
                      >
                        <Train len={t.len} line={t.line} dir={t.dir} cell={cell} dim={!free} />
                      </button>
                      {/* the nose signal */}
                      <span
                        className={cx('pointer-events-none absolute rounded-full ring-2 ring-black/50', free && 'animate-pulse-soft')}
                        style={{
                          left: noseX - 4,
                          top: t.row * cell + cell / 2 - 4,
                          width: 8,
                          height: 8,
                          background: free ? '#3ee07a' : '#ff3b3b',
                          boxShadow: free ? '0 0 8px #3ee07a' : '0 0 5px #ff3b3b',
                        }}
                      />
                    </div>
                  );
                })}
                {leaving.map((l) => (
                  <div
                    key={l.key}
                    className="pointer-events-none absolute"
                    style={
                      {
                        left: l.train.col * cell,
                        top: l.train.row * cell,
                        ['--zx' as string]: `${(l.train.dir === 'e' ? 1 : -1) * (state.cols + 1) * cell}px`,
                        ['--zy' as string]: '0px',
                        animation: 'arrow-zip 0.44s cubic-bezier(0.5, 0, 0.9, 0.5) forwards',
                      } as CSSProperties
                    }
                  >
                    <Train len={l.train.len} line={l.train.line} dir={l.train.dir} cell={cell} />
                  </div>
                ))}
              </div>
              {/* Yard throats: trains leave east or west */}
              <span className="absolute -left-0.5 top-1/2 -translate-x-full -translate-y-1/2 rounded-l-md bg-[#2b2622] px-0.5 py-1 text-[10px] font-black leading-none text-[#ffd23f]">◀</span>
              <span className="absolute -right-0.5 top-1/2 -translate-y-1/2 translate-x-full rounded-r-md bg-[#2b2622] px-0.5 py-1 text-[10px] font-black leading-none text-[#ffd23f]">▶</span>
            </div>
          </>
        )}
      </div>
    </MiniGameShell>
  );
}
