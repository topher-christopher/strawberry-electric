import { useCallback, useEffect, useRef, useState, type MutableRefObject } from 'react';
import { MiniGameShell, type ShellAction } from '@/components/MiniGameShell';
import { ArtSlot } from '@/components/ArtSlot';
import { artManifest } from '@/config/artManifest';
import { useGameSession } from '@/games/useGameSession';
import { useElementSize } from '@/hooks/useElementSize';
import { feedback } from '@/utils/feedback';
import { cx } from '@/utils/format';
import { LINE_COLORS, LINE_NAMES, trackOperatorEngine } from './engine';
import {
  clockOut,
  flowHint,
  isPeak,
  layoutFor,
  phaseLeft,
  SHIFT_GOALS,
  tickFlow,
  toggleSignal,
  toggleSwitch,
  trainPoint,
  WRONG_LIMIT,
  type FlowState,
  type Layout,
  type Pt,
} from './flow';

const stationSign = artManifest.games['track-operator'].stationSign;

/* Schematic → screen: across −3…63, along −9…101. */
const X0 = -3;
const X1 = 63;
const A0 = -9;
const A1 = 101;

interface Float {
  key: number;
  at: Pt;
  text: string;
  tone: 'ok' | 'late' | 'bad';
}

/** Each line's shape (in a 14×14 box), so colors are never the only cue. */
export function LineShape({ line, fill }: { line: number; fill: string }) {
  if (line === 0) return <circle cx={7} cy={7} r={5.6} fill={fill} />;
  if (line === 1) return <path d="M7 1.2 L12.8 12 H1.2 Z" fill={fill} />;
  if (line === 2) return <rect x={1.6} y={1.6} width={10.8} height={10.8} rx={1.6} fill={fill} />;
  return <path d="M7 0.8 L13.2 7 L7 13.2 L0.8 7 Z" fill={fill} />;
}

function StationSignFallback({ name }: { name: string }) {
  return (
    <div className="flex h-full w-full items-center gap-1.5 rounded-md bg-[#2b2622] px-2 shadow-inner ring-1 ring-black/30">
      <span className="grid h-4 w-4 shrink-0 place-items-center rounded-full bg-white text-[10px] font-black text-[#2b2622]">M</span>
      <span className="truncate font-sans text-[13px] font-bold tracking-wide text-white">{name}</span>
    </div>
  );
}

/** The animated board. Owns its own frame loop so the shell doesn't redraw 60 times a second. */
function FlowBoard({
  sim,
  layout,
  running,
  hintSwitch,
  onAdvance,
  onSwitch,
  onSignal,
}: {
  sim: MutableRefObject<FlowState>;
  layout: Layout;
  running: boolean;
  hintSwitch: string | null;
  onAdvance: (next: FlowState, served: { line: number; ok: boolean; late: boolean; at: Pt }[]) => void;
  onSwitch: (id: string) => void;
  onSignal: (id: string) => void;
}) {
  const [ref, box] = useElementSize<HTMLDivElement>();
  const [, setFrame] = useState(0);
  const [floats, setFloats] = useState<Float[]>([]);
  const floatKey = useRef(0);

  useEffect(() => {
    if (!running) return;
    let raf = 0;
    let last = performance.now();
    const loop = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      const { next, events } = tickFlow(sim.current, dt);
      onAdvance(next, events.served);
      if (events.served.length) {
        setFloats((fs) => [
          ...fs.filter((f) => floatKey.current - f.key < 6),
          ...events.served.map((e): Float => ({
            key: ++floatKey.current,
            at: e.at,
            text: !e.ok ? 'Wrong platform' : e.late ? `Late ${LINE_NAMES[e.line]} · ½ pts` : `+${LINE_NAMES[e.line]}`,
            tone: !e.ok ? 'bad' : e.late ? 'late' : 'ok',
          })),
        ]);
      }
      setFrame((f) => (f + 1) % 1e6);
      if (!next.over) raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [running, sim, onAdvance]);

  const s = sim.current;
  const W = Math.max(200, box.width);
  const H = Math.max(260, box.height);
  const sx = W / (X1 - X0);
  const sy = H / (A1 - A0);
  const X = (x: number) => (x - X0) * sx;
  const Y = (a: number) => (a - A0) * sy;
  const path = (pts: Pt[]) => pts.map(([x, a], i) => `${i ? 'L' : 'M'}${X(x).toFixed(1)} ${Y(a).toFixed(1)}`).join(' ');
  const segs = Object.values(layout.segs);
  const platformSegs = segs.filter((g) => g.platform !== undefined);
  const carW = Math.max(9, Math.min(15, sx * 2.6));
  const timeLeft = Math.ceil(Math.max(0, s.next.at - s.t));
  const gauge = Math.max(7, carW * 0.7);

  return (
    <div ref={ref} className="relative h-full w-full touch-none select-none">
      {box.width > 0 && (
        <svg width={W} height={H} className="absolute inset-0" aria-label={`${layout.name} interlocking`} role="img">
          <defs>
            <pattern id="to-ballast" width="6" height="6" patternUnits="userSpaceOnUse">
              <rect width="6" height="6" fill="#77736b" />
              <circle cx="1.5" cy="1.5" r="1" fill="#8d887e" />
              <circle cx="4.5" cy="4" r="1.1" fill="#66625b" />
            </pattern>
            <pattern id="to-caution" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
              <rect width="8" height="8" fill="#ffd23f" />
              <rect width="4" height="8" fill="#2a2826" />
            </pattern>
          </defs>
          {/* Platforms: granite edge, the flashing edge lights, a line-colored pylon */}
          {platformSegs.map((g) => {
            const x = g.pts[g.pts.length - 1][0];
            const line = layout.platforms[g.platform!];
            const sideLeft = x < 30;
            const px = sideLeft ? X(x - 6.5) : X(x + 2.6);
            const pw = sx * 3.9;
            return (
              <g key={g.id}>
                <rect x={px} y={Y(70)} width={pw} height={Y(101) - Y(70)} fill="#d8d2c4" stroke="#b9b2a2" />
                {/* hexagon floor tiles */}
                <rect x={px} y={Y(70)} width={pw} height={Y(101) - Y(70)} fill="#00000008" />
                <rect x={sideLeft ? px + pw - 3 : px} y={Y(70)} width={3} height={Y(101) - Y(70)} fill="#f2efe6" />
                {[74, 80, 86, 92, 98].map((a) => (
                  <circle key={a} cx={sideLeft ? px + pw - 1.5 : px + 1.5} cy={Y(a)} r={1.4} fill="#fff7c2" opacity={0.9} />
                ))}
                <rect x={px + 2} y={Y(72)} width={pw - 4} height={Math.max(14, sy * 4)} rx={3} fill={LINE_COLORS[line]} />
                <g transform={`translate(${px + pw / 2 - 6} ${Y(72) + Math.max(14, sy * 4) / 2 - 6}) scale(${12 / 14})`}>
                  <LineShape line={line} fill="#ffffff" />
                </g>
                {/* waiting riders */}
                {[0, 1, 2].map((k) => (
                  <circle key={k} cx={px + pw * (0.3 + k * 0.2)} cy={Y(84 + k * 3)} r={Math.max(2, sx * 0.45)} fill={LINE_COLORS[line]} opacity={0.55} />
                ))}
              </g>
            );
          })}
          {/* Track bed: ballast, then ties, then the two rails */}
          {segs.map((g) => (
            <path key={`b${g.id}`} d={path(g.pts)} fill="none" stroke="url(#to-ballast)" strokeWidth={gauge + 7} strokeLinecap="round" strokeLinejoin="round" />
          ))}
          {segs.map((g) =>
            g.slow ? (
              <path key={`c${g.id}`} d={path(g.pts)} fill="none" stroke="url(#to-caution)" strokeWidth={gauge + 7} strokeOpacity={0.55} strokeLinecap="round" />
            ) : null,
          )}
          {segs.map((g) => (
            <g key={g.id}>
              <path d={path(g.pts)} fill="none" stroke="#5b3f2a" strokeWidth={gauge + 3} strokeDasharray="2.5 4" />
              <path d={path(g.pts)} fill="none" stroke="#c9cdd1" strokeWidth={gauge} strokeLinejoin="round" />
              <path d={path(g.pts)} fill="none" stroke="#77736b" strokeWidth={gauge - 2.6} strokeLinejoin="round" />
            </g>
          ))}
          {/* SLOW boards on the recovery crossover */}
          {segs
            .filter((g) => g.slow)
            .map((g) => {
              // Outside the rails, beside the recovery switch it belongs to.
              const fromLeft = g.pts[0][0] < g.pts[1][0];
              const a = (g.pts[0][1] + g.pts[1][1]) / 2;
              return (
                <g key={`slow${g.id}`} transform={`translate(${X(fromLeft ? 6.5 : 53.5)} ${Y(a)})`} pointerEvents="none">
                  <rect x={-13} y={-7} width={26} height={14} rx={2.5} fill="#ffd23f" stroke="#2a2826" strokeWidth={1.4} />
                  <text textAnchor="middle" y={3.5} fontSize={8.5} fontWeight={800} fill="#2a2826">
                    SLOW
                  </text>
                </g>
              );
            })}
          {/* The route each switch is set to, lit */}
          {layout.switches.map((sw) => {
            const g = layout.segs[sw.options[s.switches[sw.id] ?? 0]];
            const lit: Pt[] = [g.pts[0], [g.pts[0][0] + (g.pts[1][0] - g.pts[0][0]) * 0.55, g.pts[0][1] + (g.pts[1][1] - g.pts[0][1]) * 0.55]];
            return <path key={sw.id} d={path(lit)} fill="none" stroke={g.slow ? '#ffb020' : '#fff4b8'} strokeWidth={3} strokeLinecap="round" opacity={0.95} />;
          })}
          {/* Tunnel portals */}
          {layout.portals.map((p) => (
            <g key={p.id}>
              <path d={`M${X(p.at[0] - 6)} ${Y(-1)} V${Y(-6)} Q${X(p.at[0])} ${Y(-12)} ${X(p.at[0] + 6)} ${Y(-6)} V${Y(-1)} Z`} fill="#8c8577" />
              <path d={`M${X(p.at[0] - 5)} ${Y(-1)} V${Y(-6)} Q${X(p.at[0])} ${Y(-11)} ${X(p.at[0] + 5)} ${Y(-6)} V${Y(-1)} Z`} fill="#1b1c1f" />
              {s.next.portal === p.id && !s.over && (
                <g>
                  <rect x={X(p.at[0] + 6.2)} y={Y(-8)} width={Math.max(46, sx * 9)} height={16} rx={8} fill="#1f2124" opacity={0.9} />
                  <circle cx={X(p.at[0] + 6.2) + 9} cy={Y(-8) + 8} r={5} fill={LINE_COLORS[s.next.line]} />
                  <text x={X(p.at[0] + 6.2) + 18} y={Y(-8) + 11.5} fontSize={10} fontWeight={700} fill="#fff">
                    {timeLeft > 0 ? `${timeLeft}s` : 'now'}
                  </text>
                </g>
              )}
            </g>
          ))}
          {/* Trains: silver cars with a line stripe and windows, a cab with a headlight */}
          {s.trains.map((t) => (
            <g key={t.id}>
              {[1.5, 4.5, 7.5].map((back, k) => {
                const f = trainPoint(layout, t, back - 1.35);
                const r = trainPoint(layout, t, back + 1.35);
                if (f[1] < A0 - 2 && r[1] < A0 - 2) return null;
                const x1 = X(r[0]);
                const y1 = Y(r[1]);
                const x2 = X(f[0]);
                const y2 = Y(f[1]);
                return (
                  <g key={back}>
                    {t.peak && <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#ffb020" strokeOpacity={0.45} strokeWidth={carW + 7} strokeLinecap="round" />}
                    <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#4f555b" strokeWidth={carW + 2.4} strokeLinecap="round" />
                    <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#dde1e5" strokeWidth={carW} strokeLinecap="round" />
                    <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#2e3338" strokeOpacity={0.75} strokeWidth={carW * 0.62} strokeDasharray={`${carW * 0.28} ${carW * 0.18}`} />
                    <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={LINE_COLORS[t.line]} strokeWidth={carW * 0.26} strokeLinecap="round" />
                    {k === 0 && <circle cx={x2} cy={y2} r={carW * 0.16} fill="#fff6c8" />}
                  </g>
                );
              })}
              {t.late && (() => {
                const p = trainPoint(layout, t, 4.5);
                return (
                  <text x={X(p[0]) + carW} y={Y(p[1])} fontSize={9} fontWeight={800} fill="#b06a00" pointerEvents="none">
                    LATE
                  </text>
                );
              })()}
              {t.dwell > 0 && (() => {
                const p = trainPoint(layout, t, 4.5);
                return <circle cx={X(p[0])} cy={Y(p[1])} r={carW * 0.9} fill="none" stroke="#fff" strokeWidth={1.5} strokeDasharray="3 3" opacity={0.8} />;
              })()}
            </g>
          ))}
          {/* Signals */}
          {layout.signals.map((sig) => {
            const red = s.red[sig.id];
            return (
              <g
                key={sig.id}
                onPointerDown={(e) => {
                  e.preventDefault();
                  onSignal(sig.id);
                }}
                style={{ cursor: 'pointer' }}
                role="button"
                aria-label={`Signal, ${red ? 'red (holding trains)' : 'green'}`}
              >
                <circle cx={X(sig.at[0])} cy={Y(sig.at[1])} r={22} fill="transparent" />
                <rect x={X(sig.at[0]) - 1.5} y={Y(sig.at[1]) + 10} width={3} height={8} fill="#55595e" />
                <rect x={X(sig.at[0]) - 7} y={Y(sig.at[1]) - 12} width={14} height={24} rx={4} fill="#1e2023" stroke="#55595e" />
                <circle cx={X(sig.at[0])} cy={Y(sig.at[1]) - 5} r={4.2} fill={red ? '#ff3b3b' : '#3a1414'} />
                <circle cx={X(sig.at[0])} cy={Y(sig.at[1]) + 5} r={4.2} fill={red ? '#13301c' : '#3ee07a'} />
                {red && <circle cx={X(sig.at[0])} cy={Y(sig.at[1]) - 5} r={8} fill="#ff3b3b" opacity={0.25} />}
              </g>
            );
          })}
          {/* Switches */}
          {layout.switches.map((sw) => {
            const set = s.switches[sw.id] ?? 0;
            const g = layout.segs[sw.options[set]];
            const dx = g.pts[1][0] - g.pts[0][0];
            const da = g.pts[1][1] - g.pts[0][1];
            const ang = (Math.atan2(da * sy, dx * sx) * 180) / Math.PI;
            const recovery = sw.id === 'RA' || sw.id === 'RB';
            return (
              <g
                key={sw.id}
                onPointerDown={(e) => {
                  e.preventDefault();
                  onSwitch(sw.id);
                }}
                style={{ cursor: 'pointer' }}
                role="button"
                aria-label={`${recovery ? 'Recovery switch' : 'Switch'} ${sw.id}, set ${set ? 'to the turnout' : 'straight'}`}
              >
                <circle cx={X(sw.at[0])} cy={Y(sw.at[1])} r={24} fill="transparent" />
                <circle
                  cx={X(sw.at[0])}
                  cy={Y(sw.at[1])}
                  r={recovery ? 11.5 : 13}
                  fill={recovery ? '#fff3c4' : '#fffaf0'}
                  stroke={hintSwitch === sw.id ? 'rgb(var(--g-accent-2))' : recovery ? '#b07a00' : '#4a4d52'}
                  strokeWidth={hintSwitch === sw.id ? 3.5 : 2}
                  className={hintSwitch === sw.id ? 'animate-pulse-soft' : undefined}
                />
                <g transform={`translate(${X(sw.at[0])} ${Y(sw.at[1])}) rotate(${ang})`}>
                  <path d="M-6 0 H5 M1 -4 L6 0 L1 4" fill="none" stroke="#2a2826" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" />
                </g>
              </g>
            );
          })}
          {s.crash && (
            <g>
              <circle cx={X(s.crash[0])} cy={Y(s.crash[1])} r={26} fill="#ff3b3b" opacity={0.35} className="animate-pulse-soft" />
              <text x={X(s.crash[0])} y={Y(s.crash[1]) + 7} textAnchor="middle" fontSize={22}>
                💥
              </text>
            </g>
          )}
        </svg>
      )}
      {floats.map((f) => (
        <span
          key={f.key}
          className={cx(
            'pointer-events-none absolute animate-float-up whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-bold shadow',
            f.tone === 'ok' ? 'bg-white text-game-ink' : f.tone === 'late' ? 'bg-[#ffd23f] text-[#2a2826]' : 'bg-game-accent2 text-white',
          )}
          style={{ left: X(f.at[0]), top: Y(f.at[1]) - 18 }}
          onAnimationEnd={() => setFloats((fs) => fs.filter((x) => x.key !== f.key))}
        >
          {f.text}
        </span>
      ))}
    </div>
  );
}

interface Hud {
  peak: boolean;
  left: number;
  delivered: number;
  streak: number;
  wrong: number;
  late: number;
}

const hudOf = (s: FlowState): Hud => ({ peak: isPeak(s.t), left: Math.ceil(phaseLeft(s.t)), delivered: s.delivered, streak: s.streak, wrong: s.wrong, late: s.late ?? 0 });

export default function TrackOperator() {
  const session = useGameSession(trackOperatorEngine);
  const state = session.state;
  const layout = layoutFor(state.station);
  const sim = useRef<FlowState>(state);
  const [running, setRunning] = useState(false);
  const [hintSwitch, setHintSwitch] = useState<string | null>(null);
  const [hud, setHud] = useState<Hud>(() => hudOf(state));
  const lastCommit = useRef(0);
  // The session object is new every render; callbacks read the latest through a ref so the frame loop never restarts.
  const live = useRef(session);
  live.current = session;
  const endless = state.shift === 'endless';
  const goal = SHIFT_GOALS[state.shift];

  // A new deal (or a resumed one) replaces the running shift.
  useEffect(() => {
    sim.current = session.state;
    setRunning(false);
    setHintSwitch(null);
    setHud(hudOf(session.state));
  }, [session.dealKey]); // eslint-disable-line react-hooks/exhaustive-deps

  const commit = useCallback((countMove = false) => {
    live.current.apply(sim.current, { snapshot: false, countMove });
    live.current.markActive();
  }, []);

  const onAdvance = useCallback(
    (next: FlowState, served: { line: number; ok: boolean; late: boolean }[]) => {
      const prevWrong = sim.current.wrong;
      sim.current = next;
      if (served.some((e) => e.ok)) feedback('chime');
      if (served.some((e) => !e.ok)) feedback('invalid');
      const now = performance.now();
      if (next.over) {
        setRunning(false);
        setHud(hudOf(next));
        feedback(next.endReason === 'goal' ? 'win' : 'invalid');
        window.setTimeout(() => commit(), next.endReason === 'goal' ? 700 : 1200);
        return;
      }
      if (now - lastCommit.current > 1000 || next.wrong !== prevWrong) {
        lastCommit.current = now;
        commit();
        setHud(hudOf(next));
      }
    },
    [commit],
  );

  // Pause when the app goes to the background.
  useEffect(() => {
    const onHide = () => {
      if (document.visibilityState === 'hidden') {
        setRunning(false);
        if (!sim.current.over && !live.current.result) commit();
      }
    };
    document.addEventListener('visibilitychange', onHide);
    return () => document.removeEventListener('visibilitychange', onHide);
  }, [commit]);

  // Leaving the game mid-shift keeps where it got to.
  useEffect(
    () => () => {
      if (!sim.current.over && !live.current.result && sim.current.t > 0) live.current.apply(sim.current, { snapshot: false, countMove: false });
    },
    [],
  );

  const start = () => {
    if (session.result || sim.current.over) return;
    lastCommit.current = performance.now();
    commit();
    setRunning(true);
    feedback('chime');
  };

  // The shell's Pause screen stops the shift too, and picks it back up on Resume.
  const resumeAfterPause = useRef(false);
  useEffect(() => {
    if (session.paused) {
      if (!running) return;
      resumeAfterPause.current = true;
      setRunning(false);
      if (!sim.current.over && !live.current.result) commit();
    } else if (resumeAfterPause.current) {
      resumeAfterPause.current = false;
      start();
    }
    // Only the pause flag drives this.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session.paused]);

  const onSwitch = useCallback(
    (id: string) => {
      if (sim.current.over || live.current.result) return;
      sim.current = toggleSwitch(sim.current, id);
      setHintSwitch(null);
      feedback('select');
      commit(true);
    },
    [commit],
  );

  const onSignal = useCallback(
    (id: string) => {
      if (sim.current.over || live.current.result) return;
      sim.current = toggleSignal(sim.current, id);
      feedback('select');
      commit(true);
    },
    [commit],
  );

  const onHint = () => {
    const id = flowHint(sim.current);
    if (!id) return;
    session.noteHint();
    setHintSwitch(id);
    feedback('tap');
  };

  const doClockOut = () => {
    if (sim.current.over || session.result) return;
    setRunning(false);
    sim.current = clockOut(sim.current);
    commit(true);
  };

  const actions: ShellAction[] = [
    { id: 'pause', label: running ? 'Pause' : 'Go', icon: running ? 'pause' : 'play', onClick: () => (running ? (setRunning(false), commit()) : start()), disabled: Boolean(session.result) },
    ...(endless ? [{ id: 'clockout', label: 'Clock out', icon: 'power' as const, onClick: doClockOut, disabled: Boolean(session.result) || (!session.moves && sim.current.t === 0) }] : []),
  ];

  const s = sim.current;
  const shown = running ? hud : hudOf(s);

  return (
    <MiniGameShell
      session={session}
      onHint={onHint}
      actions={actions}
      hudChip={{ label: 'Trains', value: endless ? shown.delivered : `${shown.delivered}/${goal}`, highlight: shown.delivered >= goal }}
      movesChip={{ label: 'Streak', value: shown.streak, highlight: shown.streak >= 10 }}
      suppressStuck
    >
      <div className="flex h-full flex-col gap-1.5 px-2 pb-2 pt-1">
        <div className="flex items-center gap-2">
          <div className="h-7 w-32 shrink-0">
            <ArtSlot art={stationSign} fallback={<StationSignFallback name={layout.name} />} fill={false} className="h-full w-full rounded-md" style={{ aspectRatio: 'auto' }} />
          </div>
          <div
            className={cx(
              'flex flex-1 items-center justify-between rounded-full px-3 py-1 text-[11px] font-bold',
              shown.peak ? 'animate-pulse-soft bg-game-accent2 text-white' : 'bg-game-surface text-game-muted ring-1 ring-game-line',
            )}
          >
            <span className="truncate">{shown.peak ? 'PEAK · use signals' : 'Off-peak · trains brake'}</span>
            <span className="shrink-0 pl-2 tabular-nums">
              {shown.peak ? 'ends' : 'peak'} {shown.left}s
            </span>
          </div>
        </div>
        <div className="relative min-h-0 flex-1 overflow-hidden rounded-2xl bg-[#3f4a3a] ring-1 ring-game-line" style={{ background: 'radial-gradient(120% 80% at 50% 0%, #56644d 0%, #3f4a3a 60%, #2f382c 100%)' }}>
          <FlowBoard sim={sim} layout={layout} running={running} hintSwitch={hintSwitch} onAdvance={onAdvance} onSwitch={onSwitch} onSignal={onSignal} />
          {!running && !s.over && !session.result && (
            <button type="button" onClick={start} className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black/40 text-white backdrop-blur-[1px]">
              <span className="rounded-full bg-game-accent px-5 py-2.5 text-base font-bold shadow-lift">{s.t > 0 ? 'Resume shift' : 'Start the shift'}</span>
              <span className="max-w-[270px] text-center text-xs font-semibold text-white/85">
                {endless
                  ? `Route every train to its line's platform. Clock out after ${goal}+ trains to win.`
                  : `Deliver ${goal} trains to their own platforms. ${WRONG_LIMIT} wrong platforms (or a crash at peak) ends the shift.`}{' '}
                Missed the first switch? The yellow recovery switch can still save it: slow, late, half points.
              </span>
            </button>
          )}
        </div>
        <div className="flex items-center justify-center gap-3 text-[11px] font-semibold text-game-muted">
          <span>Streak {shown.streak}</span>
          {shown.late > 0 && <span className="text-[#b07a00]">{shown.late} saved late</span>}
          {endless ? (
            <span>
              {shown.wrong} wrong platform{shown.wrong === 1 ? '' : 's'}
            </span>
          ) : (
            <span className="flex items-center gap-1" aria-label={`${shown.wrong} of ${WRONG_LIMIT} wrong platforms`}>
              Wrong
              {Array.from({ length: WRONG_LIMIT }, (_, i) => (
                <span key={i} className={cx('h-2.5 w-2.5 rounded-full ring-1', i < shown.wrong ? 'bg-game-accent2 ring-game-accent2' : 'ring-game-line')} />
              ))}
            </span>
          )}
        </div>
      </div>
    </MiniGameShell>
  );
}
