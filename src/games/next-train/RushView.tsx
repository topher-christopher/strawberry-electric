/**
 * Next Train's yard: a toy-like traffic jam seen from above. Trains are parked
 * in all four directions with a big arrow on the roof and a signal at the nose
 * (green = its way out is clear). Up top, riders wait in two rows (the line
 * snakes, so you can plan ahead) and the five berths have their roofs off so
 * you can watch the seats fill before a full train pulls away.
 */
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { MiniGameShell } from '@/components/MiniGameShell';
import type { GameSession } from '@/games/useGameSession';
import { useElementSize } from '@/hooks/useElementSize';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { feedback } from '@/utils/feedback';
import { cx } from '@/utils/format';
import { LINE_COLORS, LINE_NAMES, type NextTrainOptions, type NextTrainState } from './engine';
import { BERTHS, blockerOf, canLeave, capacity, dispatch, roomAhead, rushHint, SEATS_PER_CAR, STEP, type Berth, type RushState, type YardTrain } from './rush';

/** Each line's shape (in a 14×14 box), so colors are never the only cue. */
export function LineShape({ line, fill }: { line: number; fill: string }) {
  if (line === 0) return <circle cx={7} cy={7} r={5.6} fill={fill} />;
  if (line === 1) return <path d="M7 1.2 L12.8 12 H1.2 Z" fill={fill} />;
  if (line === 2) return <rect x={1.6} y={1.6} width={10.8} height={10.8} rx={1.6} fill={fill} />;
  if (line === 3) return <path d="M7 0.8 L13.2 7 L7 13.2 L0.8 7 Z" fill={fill} />;
  if (line === 4) return <path d="M7 1 L12.9 5.4 L10.6 12.6 H3.4 L1.1 5.4 Z" fill={fill} />;
  return <path d="M7 0.6 L8.9 4.8 L13.4 5.3 L10 8.3 L11 12.9 L7 10.5 L3 12.9 L4 8.3 L0.6 5.3 L5.1 4.8 Z" fill={fill} />;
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
        <LineShape line={line} fill={line === 5 ? '#2b2f33' : '#ffffff'} />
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
function Car({ x, line, lead, tail, open, riders = 0, carIndex, arrow }: { arrow?: boolean; x: number; line: number; lead: boolean; tail: boolean; open: boolean; riders?: number; carIndex: number }) {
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
      ) : arrow ? (
        // In the yard the whole roof is the line's color, with its badge on the back car and an arrow up front.
        <>
          <rect x={x + 9} y={28} width={lead ? 68 : 82} height={44} rx={8} fill={color} stroke="#00000055" strokeWidth={2} />
          <path d={`M${x + 14} 33 H${x + (lead ? 70 : 84)}`} stroke="#ffffff" strokeOpacity={0.35} strokeWidth={4} strokeLinecap="round" />
          {lead ? (
            <path d={`M${x + 20} 50 H${x + 56} M${x + 42} 35 L${x + 58} 50 L${x + 42} 65`} fill="none" stroke={line === 5 ? '#2b2f33' : '#ffffff'} strokeWidth={10} strokeLinecap="round" strokeLinejoin="round" />
          ) : (
            tail && (
              <g transform={`translate(${x + 32} 33) scale(2.4)`}>
                <LineShape line={line} fill={line === 5 ? '#2b2f33' : '#ffffff'} />
              </g>
            )
          )}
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
function Train({ len, line, dir, cell, open, riders, arrow }: { arrow?: boolean; len: number; line: number; dir: 'e' | 'w'; cell: number; open?: boolean; riders?: number }) {
  return (
    <svg width={len * cell} height={cell} viewBox={`0 0 ${len * 100} 100`} aria-hidden="true" style={{ overflow: 'visible', display: 'block' }}>
      <g transform={dir === 'w' ? `translate(${len * 100} 0) scale(-1 1)` : undefined}>
        {Array.from({ length: len - 1 }, (_, i) => (
          <rect key={`c${i}`} x={(i + 1) * 100 - 6} y={44} width={12} height={12} rx={2} fill="#3b4046" />
        ))}
        {Array.from({ length: len }, (_, i) => (
          <Car key={i} x={i * 100} line={line} lead={i === len - 1} tail={i === 0} open={Boolean(open)} arrow={arrow} riders={riders} carIndex={dir === 'w' ? len - 1 - i : i} />
        ))}
      </g>
    </svg>
  );
}

/** A train turned the way it points, filling its cells in the yard. */
function YardSprite({ t, cell }: { t: Pick<YardTrain, 'len' | 'line' | 'dir'>; cell: number }) {
  if (t.dir === 'e' || t.dir === 'w') return <Train len={t.len} line={t.line} dir={t.dir} cell={cell} arrow />;
  const L = t.len * cell;
  return (
    <span className="absolute left-0 top-0 block" style={{ width: L, height: cell, transformOrigin: '0 0', transform: t.dir === 's' ? `translate(${cell}px, 0) rotate(90deg)` : `translate(0, ${L}px) rotate(-90deg)` }}>
      <Train len={t.len} line={t.line} dir="e" cell={cell} arrow />
    </span>
  );
}

/** The yard floor: gravel with a faint crossing of rails, trees and sheds where nothing gets through. */
function YardBed({ rows, cols, cell, walls }: { rows: number; cols: number; cell: number; walls: number[] }) {
  const W = cols * cell;
  const H = rows * cell;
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
      <g stroke="#6b665d" strokeWidth={2.5} opacity={0.55}>
        {Array.from({ length: rows }, (_, r) => (
          <path key={`r${r}`} d={`M0 ${(r + 0.32) * cell} H${W} M0 ${(r + 0.68) * cell} H${W}`} />
        ))}
        {Array.from({ length: cols }, (_, c) => (
          <path key={`c${c}`} d={`M${(c + 0.32) * cell} 0 V${H} M${(c + 0.68) * cell} 0 V${H}`} />
        ))}
      </g>
      {walls.map((w, i) => (
        <g key={w} transform={`translate(${(w % cols) * cell} ${Math.floor(w / cols) * cell}) scale(${cell / 100})`}>
          <ellipse cx={54} cy={60} rx={42} ry={38} fill="#000" opacity={0.25} />
          {i % 2 ? (
            <>
              <rect x={12} y={14} width={76} height={72} rx={6} fill="#a3492f" stroke="#5c2617" strokeWidth={4} />
              <path d="M12 50 H88" stroke="#5c2617" strokeWidth={5} />
              <path d="M20 26 H80 M20 38 H80 M20 62 H80 M20 74 H80" stroke="#c4694c" strokeWidth={4} />
            </>
          ) : (
            <>
              <circle cx={50} cy={50} r={40} fill="#3f7a45" stroke="#234d2a" strokeWidth={4} />
              <circle cx={38} cy={38} r={17} fill="#5b9a5c" />
              <circle cx={62} cy={48} r={14} fill="#4f8d52" />
              <circle cx={44} cy={64} r={12} fill="#6aab67" />
            </>
          )}
        </g>
      ))}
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
  const [bump, setBump] = useState<{ id: number; n: number; by: number | null; room: number } | null>(null);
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
  const rowH = 32;
  const queueH = rowH * 2 + 22;
  const bayW = (width - 6 * (BERTHS - 1)) / BERTHS;
  const berthCell = Math.floor((bayW - 8) / 3);
  const bayH = berthCell + 30;
  // The yard takes what it needs: width usually decides.
  const yardH = Math.max(120, box.height - queueH - bayH - 62);
  const cell = Math.max(26, Math.floor(Math.min((width - 14) / state.cols, yardH / state.rows, 66)));

  const flash = (msg: string) => {
    setNote(msg);
    timers.current.push(window.setTimeout(() => setNote(null), 1600));
  };

  const tap = (t: YardTrain) => {
    if (session.result) return;
    const r = dispatch(state, t.id);
    if (!r) return;
    if (r === 'blocked' || r === 'full') {
      setBump({ id: t.id, n: (bump?.n ?? 0) + 1, by: r === 'blocked' ? blockerOf(state, t)?.id ?? null : null, room: r === 'blocked' ? roomAhead(state, t) : 0 });
      feedback('invalid');
      flash(r === 'full' ? 'All five berths are full.' : 'Something is in its way.');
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
    if (id === 'undo') flash('This yard is jammed for good. Undo a move or two.');
    else setHint(id);
    feedback('tap');
  };

  const perRow = Math.max(8, Math.floor((width - 14) / 22));
  const front = state.queue.slice(0, perRow * 2 - 2);
  const more = state.queue.length - front.length;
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
              {front.map((line, i) => {
                // The line snakes: the front row runs left to right, the row behind it comes back.
                const back = i >= perRow;
                const col = back ? perRow - 1 - (i - perRow) : i;
                return (
                  <span key={`${state.queue.length - i}`} className="absolute transition-all duration-300" style={{ left: 7 + col * 22, bottom: back ? rowH + 9 : 8, zIndex: back ? 0 : 1 }}>
                    <Rider line={line} seed={riderSeed(i)} size={i === 0 ? 34 : 28} front={i === 0} />
                  </span>
                );
              })}
              <div className="absolute inset-0 flex items-center justify-center">
                {state.queue.length === 0 && <span className="pb-2 text-xs font-bold text-[#2b2622]">Everyone's aboard! 🎉</span>}
              </div>
              {more > 0 && <span className="absolute left-1.5 z-10 rounded-full bg-[#2b2622]/85 px-2 py-0.5 text-[12px] font-bold tabular-nums text-white" style={{ bottom: rowH + 16 }}>+{more}</span>}
            </div>

            {/* Berths: open-top trains filling up seat by seat */}
            <div className="grid w-full grid-cols-5 gap-1.5" style={{ maxWidth: width }}>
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
                    {b ? (
                      <div className="absolute inset-x-1 flex flex-col items-center gap-0.5 animate-pop-in" key={b.trainId} style={{ top: 7 }} aria-label={`${LINE_NAMES[b.line]} train, ${b.riders} of ${capacity(b.len)} aboard`}>
                        <Train len={b.len} line={b.line} dir="w" cell={berthCell} open riders={b.riders} />
                        <span className="rounded-full bg-black/60 px-1.5 text-[12px] font-bold leading-[1.35] tabular-nums text-white">
                          {b.riders}/{capacity(b.len)}
                        </span>
                      </div>
                    ) : (
                      !leavingHere.length && (
                        <div className="absolute inset-0 flex items-center justify-center">
                          <span className="rounded-full border-2 border-dashed border-white/50 bg-[#3a362f] px-2 py-0.5 text-[12px] font-bold text-white/85">open</span>
                        </div>
                      )
                    )}
                    {leavingHere.map((d) => (
                      <div
                        key={d.key}
                        className="pointer-events-none absolute left-1"
                        style={{ top: 7, ['--zx' as string]: `${-(bayW + 40)}px`, ['--zy' as string]: '0px', animation: 'arrow-zip 0.85s cubic-bezier(0.55, 0, 0.9, 0.45) forwards' } as CSSProperties}
                      >
                        <Train len={d.b.len} line={d.b.line} dir="w" cell={berthCell} open riders={d.b.riders} />
                      </div>
                    ))}
                  </div>
                );
              })}
            </div>
            <div className="h-5 text-center text-[13px] font-semibold" role="status">{note ? <span className="text-game-accent2">{note}</span> : state.yard.length ? <span className="text-game-muted">Tap a train to drive it out</span> : null}</div>

            {/* The rail yard */}
            <div className="relative my-auto rounded-2xl p-[7px] shadow-[0_6px_16px_-6px_rgba(0,0,0,0.5)]" style={{ width: state.cols * cell + 14, background: 'linear-gradient(#6b6458, #57514a)' }}>
              <div className="relative overflow-hidden rounded-lg" style={{ width: state.cols * cell, height: state.rows * cell }}>
                <YardBed rows={state.rows} cols={state.cols} cell={cell} walls={state.walls} />
                {state.yard.map((t) => {
                  const free = canLeave(state, t);
                  const [dr, dc] = STEP[t.dir];
                  const across = dr === 0;
                  const w = (across ? t.len : 1) * cell;
                  const h = (across ? 1 : t.len) * cell;
                  const bumped = bump?.id === t.id;
                  // A blocked train rolls up to whatever stops it and backs off again.
                  const roll = bumped ? bump.room * cell + 4 : 0;
                  return (
                    <button
                      key={`${t.id}-${bumped ? bump.n : 0}`}
                      type="button"
                      onClick={() => tap(t)}
                      aria-label={`${LINE_NAMES[t.line]} train, ${t.len} cars, pointing ${{ n: 'up', e: 'right', s: 'down', w: 'left' }[t.dir]}${free ? ', clear to go' : ', blocked'}`}
                      className={cx('absolute rounded-md', bumped && !reduced && 'train-bump', bump?.by === t.id && !bumped && !reduced && 'animate-shake', hint === t.id && 'animate-hint z-10')}
                      style={{ left: t.col * cell, top: t.row * cell, width: w, height: h, ['--bx' as string]: `${dc * roll}px`, ['--by' as string]: `${dr * roll}px` } as CSSProperties}
                    >
                      <YardSprite t={t} cell={cell} />
                      {/* the nose signal */}
                      <span
                        className="pointer-events-none absolute h-[9px] w-[9px] rounded-full ring-2 ring-black/60"
                        style={{ left: w / 2 - 4.5 + dc * (w / 2 - 6), top: h / 2 - 4.5 + dr * (h / 2 - 6), background: free ? '#3ee07a' : '#ff3b3b', boxShadow: free ? '0 0 8px #3ee07a' : undefined }}
                      />
                    </button>
                  );
                })}
                {leaving.map((l) => {
                  const [dr, dc] = STEP[l.train.dir];
                  return (
                    <div
                      key={l.key}
                      className="pointer-events-none absolute z-20"
                      style={
                        {
                          left: l.train.col * cell,
                          top: l.train.row * cell,
                          ['--zx' as string]: `${dc * (state.cols + 1) * cell}px`,
                          ['--zy' as string]: `${dr * (state.rows + 1) * cell}px`,
                          animation: 'arrow-zip 0.44s cubic-bezier(0.5, 0, 0.9, 0.5) forwards',
                        } as CSSProperties
                      }
                    >
                      <YardSprite t={l.train} cell={cell} />
                    </div>
                  );
                })}
              </div>
            </div>
          </>
        )}
      </div>
    </MiniGameShell>
  );
}
