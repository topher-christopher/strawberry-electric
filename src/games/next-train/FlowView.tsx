import { useCallback, useEffect, useRef, useState, type MutableRefObject } from 'react';
import { MiniGameShell, type ShellAction } from '@/components/MiniGameShell';
import { ArtSlot } from '@/components/ArtSlot';
import { artManifest } from '@/config/artManifest';
import type { GameSession } from '@/games/useGameSession';
import { useElementSize } from '@/hooks/useElementSize';
import { feedback } from '@/utils/feedback';
import { cx } from '@/utils/format';
import { LINE_COLORS, LINE_NAMES, SHIFT_GOAL, type NextTrainOptions, type NextTrainState } from './engine';
import { LineShape } from './RushView';
import { clockOut, flowHint, isPeak, layoutFor, phaseLeft, tickFlow, toggleSignal, toggleSwitch, trainPoint, type FlowState, type Layout, type Pt } from './flow';

const stationSign = artManifest.games['next-train'].stationSign;

/* Schematic → screen: across −3…63, along −9…101. */
const X0 = -3;
const X1 = 63;
const A0 = -9;
const A1 = 101;

interface Float {
  key: number;
  at: Pt;
  text: string;
  ok: boolean;
}

function StationSignFallback({ name }: { name: string }) {
  return (
    <div className="flex h-full w-full items-center justify-center rounded-md bg-[#4a3a2c] shadow-inner">
      <span className="truncate px-2 font-sans text-[13px] font-bold tracking-wide text-white">{name}</span>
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
  onAdvance: (next: FlowState, served: { line: number; ok: boolean; at: Pt }[]) => void;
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
          ...events.served.map((e) => ({ key: ++floatKey.current, at: e.at, text: e.ok ? `+${LINE_NAMES[e.line]}` : 'Wrong platform', ok: e.ok })),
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

  return (
    <div ref={ref} className="relative h-full w-full touch-none select-none">
      {box.width > 0 && (
        <svg width={W} height={H} className="absolute inset-0" aria-label={`${layout.name} interlocking`} role="img">
          {/* Platforms: granite edge with the flashing edge lights */}
          {platformSegs.map((g) => {
            const x = g.pts[g.pts.length - 1][0];
            const line = layout.platforms[g.platform!];
            const sideLeft = x < 30;
            const px = sideLeft ? X(x - 6.5) : X(x + 2.6);
            return (
              <g key={g.id}>
                <rect x={px} y={Y(70)} width={sx * 3.9} height={Y(101) - Y(70)} fill="#d8d2c4" stroke="#b9b2a2" />
                <rect x={sideLeft ? px + sx * 3.9 - 3 : px} y={Y(70)} width={3} height={Y(101) - Y(70)} fill="#f2efe6" />
                {[74, 80, 86, 92, 98].map((a) => (
                  <circle key={a} cx={sideLeft ? px + sx * 3.9 - 1.5 : px + 1.5} cy={Y(a)} r={1.4} fill="#fff7c2" opacity={0.9} />
                ))}
                <rect x={px + 2} y={Y(72)} width={sx * 3.9 - 4} height={Math.max(14, sy * 4)} rx={3} fill={LINE_COLORS[line]} />
                <g transform={`translate(${px + sx * 1.95 - 6} ${Y(72) + Math.max(14, sy * 4) / 2 - 6}) scale(${12 / 14})`}>
                  <LineShape line={line} fill="#ffffff" />
                </g>
              </g>
            );
          })}
          {/* Track */}
          {segs.map((g) => (
            <g key={g.id}>
              <path d={path(g.pts)} fill="none" stroke="#5f6368" strokeWidth={7} strokeLinecap="round" />
              <path d={path(g.pts)} fill="none" stroke="#9ba0a6" strokeWidth={7} strokeDasharray="2 5" />
              <path d={path(g.pts)} fill="none" stroke="#c9cdd1" strokeWidth={1.2} />
            </g>
          ))}
          {/* The route each switch is set to, lit */}
          {layout.switches.map((sw) => {
            const g = layout.segs[sw.options[s.switches[sw.id] ?? 0]];
            const lit: Pt[] = [g.pts[0], [g.pts[0][0] + (g.pts[1][0] - g.pts[0][0]) * 0.55, g.pts[0][1] + (g.pts[1][1] - g.pts[0][1]) * 0.55]];
            return <path key={sw.id} d={path(lit)} fill="none" stroke="#fff4b8" strokeWidth={3} strokeLinecap="round" opacity={0.9} />;
          })}
          {/* Tunnel portals */}
          {layout.portals.map((p) => (
            <g key={p.id}>
              <path d={`M${X(p.at[0] - 5)} ${Y(-2)} V${Y(-6)} Q${X(p.at[0])} ${Y(-11)} ${X(p.at[0] + 5)} ${Y(-6)} V${Y(-2)} Z`} fill="#26282c" stroke="#8c8577" strokeWidth={2} />
              {s.next.portal === p.id && !s.over && (
                <g>
                  <rect x={X(p.at[0] + 5.6)} y={Y(-8)} width={Math.max(46, sx * 9)} height={16} rx={8} fill="#1f2124" opacity={0.88} />
                  <circle cx={X(p.at[0] + 5.6) + 9} cy={Y(-8) + 8} r={5} fill={LINE_COLORS[s.next.line]} />
                  <text x={X(p.at[0] + 5.6) + 18} y={Y(-8) + 11.5} fontSize={10} fontWeight={700} fill="#fff">
                    {timeLeft > 0 ? `${timeLeft}s` : 'now'}
                  </text>
                </g>
              )}
            </g>
          ))}
          {/* Trains */}
          {s.trains.map((t) => (
            <g key={t.id}>
              {[1.5, 4.5, 7.5].map((back) => {
                const f = trainPoint(layout, t, back - 1.35);
                const r = trainPoint(layout, t, back + 1.35);
                if (f[1] < A0 - 2 && r[1] < A0 - 2) return null;
                return (
                  <g key={back}>
                    {t.peak && <line x1={X(r[0])} y1={Y(r[1])} x2={X(f[0])} y2={Y(f[1])} stroke="#ffb020" strokeOpacity={0.45} strokeWidth={carW + 6} strokeLinecap="round" />}
                    <line x1={X(r[0])} y1={Y(r[1])} x2={X(f[0])} y2={Y(f[1])} stroke="#6f757b" strokeWidth={carW + 2} strokeLinecap="round" />
                    <line x1={X(r[0])} y1={Y(r[1])} x2={X(f[0])} y2={Y(f[1])} stroke="#d9dde1" strokeWidth={carW} strokeLinecap="round" />
                    <line x1={X(r[0])} y1={Y(r[1])} x2={X(f[0])} y2={Y(f[1])} stroke="#3d4247" strokeOpacity={0.5} strokeWidth={carW * 0.32 + 1.6} strokeLinecap="round" />
                    <line x1={X(r[0])} y1={Y(r[1])} x2={X(f[0])} y2={Y(f[1])} stroke={LINE_COLORS[t.line]} strokeWidth={carW * 0.32} strokeLinecap="round" />
                  </g>
                );
              })}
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
              <g key={sig.id} onPointerDown={(e) => { e.preventDefault(); onSignal(sig.id); }} style={{ cursor: 'pointer' }} role="button" aria-label={`Signal, ${red ? 'red (holding trains)' : 'green'}`}>
                <circle cx={X(sig.at[0])} cy={Y(sig.at[1])} r={22} fill="transparent" />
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
            return (
              <g
                key={sw.id}
                onPointerDown={(e) => {
                  e.preventDefault();
                  onSwitch(sw.id);
                }}
                style={{ cursor: 'pointer' }}
                role="button"
                aria-label={`Switch ${sw.id}, set ${set ? 'to the turnout' : 'straight'}`}
              >
                <circle cx={X(sw.at[0])} cy={Y(sw.at[1])} r={24} fill="transparent" />
                <circle cx={X(sw.at[0])} cy={Y(sw.at[1])} r={13} fill="#fffaf0" stroke={hintSwitch === sw.id ? 'rgb(var(--g-accent2))' : '#4a4d52'} strokeWidth={hintSwitch === sw.id ? 3.5 : 2} className={hintSwitch === sw.id ? 'animate-pulse-soft' : undefined} />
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
          className={cx('pointer-events-none absolute animate-float-up whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-bold shadow', f.ok ? 'bg-white text-game-ink' : 'bg-game-accent2 text-white')}
          style={{ left: X(f.at[0]), top: Y(f.at[1]) - 18 }}
          onAnimationEnd={() => setFloats((fs) => fs.filter((x) => x.key !== f.key))}
        >
          {f.text}
        </span>
      ))}
    </div>
  );
}

export function FlowView({ session }: { session: GameSession<NextTrainState, NextTrainOptions> }) {
  const state = session.state as FlowState;
  const layout = layoutFor(state.station);
  const sim = useRef<FlowState>(state);
  const [running, setRunning] = useState(false);
  const [hintSwitch, setHintSwitch] = useState<string | null>(null);
  const [hud, setHud] = useState(() => ({ peak: isPeak(state.t), left: Math.ceil(phaseLeft(state.t)), delivered: state.delivered, streak: state.streak }));
  const lastCommit = useRef(0);
  // The session object is new every render; callbacks read the latest through a ref so the frame loop never restarts.
  const live = useRef(session);
  live.current = session;

  // A new deal (or a resumed one) replaces the running shift.
  useEffect(() => {
    sim.current = session.state as FlowState;
    setRunning(false);
    setHintSwitch(null);
  }, [session.dealKey]);

  const commit = useCallback((countMove = false) => {
    live.current.apply(sim.current, { snapshot: false, countMove });
    live.current.markActive();
  }, []);

  const onAdvance = useCallback(
    (next: FlowState, served: { line: number; ok: boolean }[]) => {
      sim.current = next;
      if (served.some((e) => e.ok)) feedback('chime');
      if (served.some((e) => !e.ok)) feedback('invalid');
      const now = performance.now();
      if (next.over) {
        setRunning(false);
        feedback('invalid');
        window.setTimeout(() => commit(), 1200);
        return;
      }
      if (now - lastCommit.current > 1000) {
        lastCommit.current = now;
        commit();
        setHud({ peak: isPeak(next.t), left: Math.ceil(phaseLeft(next.t)), delivered: next.delivered, streak: next.streak });
      }
    },
    [commit],
  );

  // Pause when the app goes to the background.
  useEffect(() => {
    const onHide = () => {
      if (document.visibilityState === 'hidden') {
        setRunning(false);
        if (!sim.current.over && !session.result) commit();
      }
    };
    document.addEventListener('visibilitychange', onHide);
    return () => document.removeEventListener('visibilitychange', onHide);
  }, [commit, session.result]);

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
    { id: 'clockout', label: 'Clock out', icon: 'power', onClick: doClockOut, disabled: Boolean(session.result) || !session.moves && sim.current.t === 0 },
  ];

  const s = sim.current;
  const shown = running ? hud : { peak: isPeak(s.t), left: Math.ceil(phaseLeft(s.t)), delivered: s.delivered, streak: s.streak };

  return (
    <MiniGameShell session={session} onHint={onHint} actions={actions} hudChip={{ label: 'Trains', value: shown.delivered, highlight: shown.delivered >= SHIFT_GOAL }} suppressStuck>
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
        <div className="relative min-h-0 flex-1 overflow-hidden rounded-2xl bg-game-surface/70 ring-1 ring-game-line">
          <FlowBoard sim={sim} layout={layout} running={running} hintSwitch={hintSwitch} onAdvance={onAdvance} onSwitch={onSwitch} onSignal={onSignal} />
          {!running && !s.over && !session.result && (
            <button type="button" onClick={start} className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black/35 text-white backdrop-blur-[1px]">
              <span className="rounded-full bg-game-accent px-5 py-2.5 text-base font-bold shadow-lift">{s.t > 0 ? 'Resume shift' : 'Start the shift'}</span>
              <span className="max-w-[260px] text-center text-xs font-semibold text-white/85">
                Tap switches to route trains to their line&apos;s platform. Clock out after {SHIFT_GOAL}+ trains to win.
              </span>
            </button>
          )}
        </div>
        <div className="text-center text-[11px] font-semibold text-game-muted">
          Streak {shown.streak} · {s.wrong} wrong platform{s.wrong === 1 ? '' : 's'}
        </div>
      </div>
    </MiniGameShell>
  );
}
