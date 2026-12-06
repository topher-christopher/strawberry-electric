import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { MiniGameShell } from '@/components/MiniGameShell';
import type { GameSession } from '@/games/useGameSession';
import { useElementSize } from '@/hooks/useElementSize';
import { feedback } from '@/utils/feedback';
import { cx } from '@/utils/format';
import { LINE_COLORS, LINE_NAMES, type NextTrainOptions, type NextTrainState } from './engine';
import { BERTHS, canLeave, capacity, dispatch, rushHint, type RushState, type YardTrain } from './rush';

/** Each line's shape (in a 14×14 box), so colors are never the only cue. */
export function LineShape({ line, fill }: { line: number; fill: string }) {
  if (line === 0) return <circle cx={7} cy={7} r={5.6} fill={fill} />;
  if (line === 1) return <path d="M7 1.2 L12.8 12 H1.2 Z" fill={fill} />;
  if (line === 2) return <rect x={1.6} y={1.6} width={10.8} height={10.8} rx={1.6} fill={fill} />;
  return <path d="M7 0.8 L13.2 7 L7 13.2 L0.8 7 Z" fill={fill} />;
}

/** Rider tokens: the line's shape in the line's color. */
export function RiderToken({ line, size = 14, dim }: { line: number; size?: number; dim?: boolean }) {
  return (
    <svg viewBox="0 0 14 14" width={size} height={size} aria-hidden="true" style={{ opacity: dim ? 0.5 : 1 }}>
      <g stroke="#00000033" strokeWidth={0.8}>
        <LineShape line={line} fill={LINE_COLORS[line]} />
      </g>
    </svg>
  );
}

/** A minimal silver Metro car string: colored roof stripe, a rounded nose on the leading end. */
export function TrainCars({ len, line, dir, cell, faded }: { len: number; line: number; dir: 'e' | 'w'; cell: number; faded?: boolean }) {
  const h = cell * 0.62;
  const gap = Math.max(2, cell * 0.06);
  const w = cell - gap;
  return (
    <svg width={len * cell} height={cell} viewBox={`0 0 ${len * cell} ${cell}`} aria-hidden="true" style={{ opacity: faded ? 0.55 : 1, overflow: 'visible' }}>
      {Array.from({ length: len }, (_, i) => {
        const x = i * cell + gap / 2;
        const lead = dir === 'e' ? i === len - 1 : i === 0;
        const y = (cell - h) / 2;
        const r = h * 0.22;
        const nose = h * 0.42;
        // The leading car gets a rounded cab end.
        const d = lead
          ? dir === 'e'
            ? `M${x + r} ${y} H${x + w - nose} Q${x + w} ${y} ${x + w} ${y + h / 2} Q${x + w} ${y + h} ${x + w - nose} ${y + h} H${x + r} Q${x} ${y + h} ${x} ${y + h - r} V${y + r} Q${x} ${y} ${x + r} ${y} Z`
            : `M${x + w - r} ${y} H${x + nose} Q${x} ${y} ${x} ${y + h / 2} Q${x} ${y + h} ${x + nose} ${y + h} H${x + w - r} Q${x + w} ${y + h} ${x + w} ${y + h - r} V${y + r} Q${x + w} ${y} ${x + w - r} ${y} Z`
          : `M${x + r} ${y} H${x + w - r} Q${x + w} ${y} ${x + w} ${y + r} V${y + h - r} Q${x + w} ${y + h} ${x + w - r} ${y + h} H${x + r} Q${x} ${y + h} ${x} ${y + h - r} V${y + r} Q${x} ${y} ${x + r} ${y} Z`;
        return (
          <g key={i}>
            <path d={d} fill="#d5d9dd" stroke="#7d8389" strokeWidth={1} />
            <rect x={x + w * 0.12} y={cell / 2 - h * 0.11} width={w * 0.76} height={h * 0.22} rx={h * 0.08} fill={LINE_COLORS[line]} stroke="#3d4247" strokeOpacity={0.55} strokeWidth={0.8} />
            {lead && <circle cx={dir === 'e' ? x + w - h * 0.16 : x + h * 0.16} cy={cell / 2} r={h * 0.08} fill="#fff6c8" />}
          </g>
        );
      })}
    </svg>
  );
}

interface Leaving {
  key: string;
  train: YardTrain;
}

export function RushView({ session }: { session: GameSession<NextTrainState, NextTrainOptions> }) {
  const state = session.state as RushState;
  const [boardRef, box] = useElementSize<HTMLDivElement>();
  const [leaving, setLeaving] = useState<Leaving[]>([]);
  const [bump, setBump] = useState<{ id: number; n: number } | null>(null);
  const [hint, setHint] = useState<number | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const timers = useRef<number[]>([]);

  useEffect(() => setHint(null), [state]);
  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);

  const width = Math.min(box.width - 12, 560);
  const yardH = Math.max(120, box.height - 230);
  const cell = Math.max(26, Math.floor(Math.min(width / state.cols, yardH / state.rows, 64)));
  const berthCell = Math.max(18, Math.min(30, Math.floor((width - 70) / 6)));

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
      flash(r === 'full' ? 'All four berths are full.' : 'Something is in front of its nose.');
      return;
    }
    const l = { key: `${t.id}-${Date.now()}`, train: t };
    setLeaving((ls) => [...ls, l]);
    timers.current.push(window.setTimeout(() => setLeaving((ls) => ls.filter((x) => x.key !== l.key)), 420));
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

  const front = state.queue.slice(0, 16);
  const more = state.queue.length - front.length;
  const left = state.yard.length;

  return (
    <MiniGameShell session={session} onHint={onHint} hudChip={{ label: 'Trains', value: `${state.departed}/${state.totalTrains}` }} stuckMessage="Every berth is full and nobody can board. Undo a move.">
      <div ref={boardRef} className="flex h-full flex-col items-center gap-2 px-1.5 pb-2 pt-1">
        {box.width > 0 && (
          <>
            {/* The platform: rider line */}
            <div className="w-full rounded-xl bg-game-surface px-2.5 py-2 ring-1 ring-game-line" style={{ maxWidth: width }}>
              <div className="mb-1 flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-game-muted">
                <span>Next to board ←</span>
                <span className="tabular-nums">{state.queue.length} waiting</span>
              </div>
              <div className="flex min-h-[18px] items-center gap-[3px] overflow-hidden">
                {front.map((line, i) => (
                  <span key={`${state.queue.length}-${i}`} className={cx('shrink-0', i === 0 && 'scale-125 px-0.5')}>
                    <RiderToken line={line} size={i === 0 ? 16 : 14} />
                  </span>
                ))}
                {more > 0 && <span className="ml-1 shrink-0 text-[11px] font-semibold text-game-muted">+{more}</span>}
                {state.queue.length === 0 && <span className="text-xs text-game-muted">Everyone's aboard!</span>}
              </div>
            </div>
            {/* Berths */}
            <div className="grid w-full grid-cols-2 gap-1.5" style={{ maxWidth: width }}>
              {Array.from({ length: BERTHS }, (_, i) => {
                const b = state.berths[i];
                return (
                  <div key={i} className={cx('relative flex h-[52px] flex-col justify-center rounded-lg px-1.5', b ? 'bg-game-surface ring-1 ring-game-line' : 'border-2 border-dashed border-game-line')}>
                    <div className="absolute left-1.5 top-0.5 text-[9px] font-bold uppercase tracking-wider text-game-muted">Berth {i + 1}</div>
                    {b ? (
                      <div className="mt-2 flex items-center gap-1.5">
                        <TrainCars len={b.len} line={b.line} dir="w" cell={berthCell} />
                        <div className="flex flex-wrap gap-[2px]" style={{ maxWidth: 40 }} aria-label={`${LINE_NAMES[b.line]} train, ${b.riders} of ${capacity(b.len)} aboard`}>
                          {Array.from({ length: capacity(b.len) }, (_, k) => (
                            <span key={k} className="h-[7px] w-[7px] rounded-full" style={{ background: k < b.riders ? LINE_COLORS[b.line] : 'rgb(var(--g-line))' }} />
                          ))}
                        </div>
                      </div>
                    ) : (
                      <div className="mt-2 text-center text-[11px] font-semibold text-game-muted/80">open</div>
                    )}
                  </div>
                );
              })}
            </div>
            <div className="h-4 text-center text-[11px] font-semibold text-game-accent2">{note ?? (left ? `${left} train${left === 1 ? '' : 's'} in the yard` : '')}</div>
            {/* The rail yard */}
            <div className="relative mt-auto rounded-xl bg-[#3b3d42] p-1.5 shadow-inner" style={{ width: state.cols * cell + 12 }}>
              <div className="relative overflow-hidden" style={{ width: state.cols * cell, height: state.rows * cell }}>
                {Array.from({ length: state.rows }, (_, r) => (
                  <div key={r} className="absolute left-0 right-0" style={{ top: r * cell + cell / 2 - 3, height: 6, background: 'repeating-linear-gradient(90deg, #6b6e74 0 3px, transparent 3px 10px)' }}>
                    <div className="absolute inset-x-0 top-0 h-[1.5px] bg-[#9ea3a9]" />
                    <div className="absolute inset-x-0 bottom-0 h-[1.5px] bg-[#9ea3a9]" />
                  </div>
                ))}
                {state.yard.map((t) => {
                  const free = canLeave(state.yard, t);
                  return (
                    <button
                      key={`${t.id}-${bump?.id === t.id ? bump.n : 0}`}
                      type="button"
                      onClick={() => tap(t)}
                      aria-label={`${LINE_NAMES[t.line]} train heading ${t.dir === 'e' ? 'east' : 'west'}${free ? '' : ', blocked'}`}
                      className={cx('absolute rounded-md', bump?.id === t.id && 'animate-shake', hint === t.id && 'animate-hint')}
                      style={{ left: t.col * cell, top: t.row * cell, width: t.len * cell, height: cell }}
                    >
                      <TrainCars len={t.len} line={t.line} dir={t.dir} cell={cell} faded={!free} />
                    </button>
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
                        animation: 'arrow-zip 0.4s cubic-bezier(0.5, 0, 0.9, 0.5) forwards',
                      } as CSSProperties
                    }
                  >
                    <TrainCars len={l.train.len} line={l.train.line} dir={l.train.dir} cell={cell} />
                  </div>
                ))}
              </div>
              {/* Yard throats: trains leave east or west */}
              <span className="absolute -left-0.5 top-1/2 -translate-x-full -translate-y-1/2 text-[10px] font-bold text-game-muted">◂W</span>
              <span className="absolute -right-0.5 top-1/2 translate-x-full -translate-y-1/2 text-[10px] font-bold text-game-muted">E▸</span>
            </div>
          </>
        )}
      </div>
    </MiniGameShell>
  );
}
