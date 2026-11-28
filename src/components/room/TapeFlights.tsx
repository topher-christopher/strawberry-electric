/**
 * VHS tape physics for the living room (Web Animations API, compositor-only
 * transforms so it stays smooth on phones and iPads).
 *
 *  - load():  the tape's spine lifts off the shelf, glides to the VCR slot and
 *             slides in. Resolves once it's inside (the room then tunes the CRT).
 *  - eject(): the loaded cassette pops out of the slot toward the viewer, then
 *             tumbles with gravity — sideways drift + spin — off the bottom edge.
 */
import { forwardRef, useImperativeHandle, useLayoutEffect, useRef, useState } from 'react';
import type { GameId } from '@/config/gameIds';
import { getGame } from '@/config/gamesRegistry';
import { ArtSlot } from '@/components/ArtSlot';
import { SpineArt } from '@/components/fallbacks/ShelfArt';

export interface TapeFlightsHandle {
  load: (id: GameId, from: DOMRect, to: DOMRect) => Promise<boolean>;
  eject: (id: GameId, from: DOMRect) => void;
  /** Drop any tape still flying in (resolves its promise with false). */
  cancelLoads: () => void;
}

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

type Flight =
  | { key: number; kind: 'in'; id: GameId; from: Box; to: Box; done: (ok: boolean) => void }
  | { key: number; kind: 'out'; id: GameId; from: Box; seed: number };

const LOAD_MS = 520;
const GRAVITY = 2600; // px/s²

const toBox = (r: DOMRect): Box => ({ x: r.left, y: r.top, w: r.width, h: r.height });

export const TapeFlights = forwardRef<TapeFlightsHandle>(function TapeFlights(_props, ref) {
  const [flights, setFlights] = useState<Flight[]>([]);
  const keyRef = useRef(1);
  const remove = (key: number) => setFlights((fs) => fs.filter((f) => f.key !== key));

  useImperativeHandle(ref, () => ({
    load: (id, from, to) =>
      new Promise<boolean>((resolve) => {
        const key = keyRef.current++;
        setFlights((fs) => {
          fs.filter((f) => f.kind === 'in').forEach((f) => (f as Extract<Flight, { kind: 'in' }>).done(false));
          return [...fs.filter((f) => f.kind !== 'in'), { key, kind: 'in', id, from: toBox(from), to: toBox(to), done: resolve }];
        });
      }),
    eject: (id, from) => {
      const key = keyRef.current++;
      setFlights((fs) => [...fs, { key, kind: 'out', id, from: toBox(from), seed: Math.random() }]);
    },
    cancelLoads: () =>
      setFlights((fs) => {
        fs.filter((f) => f.kind === 'in').forEach((f) => (f as Extract<Flight, { kind: 'in' }>).done(false));
        return fs.filter((f) => f.kind !== 'in');
      }),
  }));

  if (flights.length === 0) return null;
  return (
    <div className="pointer-events-none fixed inset-0 z-[45] overflow-hidden" aria-hidden="true">
      {flights.map((f) =>
        f.kind === 'in' ? (
          <LoadingTape key={f.key} flight={f} onEnd={() => remove(f.key)} />
        ) : (
          <EjectedTape key={f.key} flight={f} onEnd={() => remove(f.key)} />
        ),
      )}
    </div>
  );
});

function LoadingTape({ flight, onEnd }: { flight: Extract<Flight, { kind: 'in' }>; onEnd: () => void }) {
  const el = useRef<HTMLDivElement>(null);
  const meta = getGame(flight.id);
  const { from, to } = flight;

  useLayoutEffect(() => {
    const node = el.current;
    if (!node) return;
    // Element is laid out at `from`; transforms are relative to its center.
    const s = Math.min(1.4, (to.w * 0.92) / from.w);
    const dx = to.x + to.w / 2 - (from.x + from.w / 2);
    const dy = to.y + to.h / 2 - (from.y + from.h / 2);
    const anim = node.animate(
      [
        { transform: 'translate(0px, 0px) scale(1) rotate(0deg)', opacity: 1, offset: 0 },
        { transform: `translate(${dx * 0.12}px, ${dy * 0.12 - 18}px) scale(${1 + (s - 1) * 0.25 + 0.06}) rotate(-3deg)`, opacity: 1, offset: 0.22 },
        { transform: `translate(${dx}px, ${dy - 4}px) scale(${s}) rotate(0deg)`, opacity: 1, offset: 0.72 },
        { transform: `translate(${dx}px, ${dy}px) scale(${s * 0.97}, ${s * 0.32})`, opacity: 0.85, offset: 0.88 },
        { transform: `translate(${dx}px, ${dy + 1}px) scale(${s * 0.95}, ${s * 0.08})`, opacity: 0, offset: 1 },
      ],
      { duration: LOAD_MS, easing: 'cubic-bezier(0.32, 0.72, 0.24, 1)', fill: 'forwards' },
    );
    let finished = false;
    anim.onfinish = () => {
      finished = true;
      flight.done(true);
      onEnd();
    };
    return () => {
      if (!finished) anim.cancel();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div
      ref={el}
      className="absolute overflow-hidden rounded-[4px] shadow-[0_10px_18px_-6px_rgba(0,0,0,0.8)] will-change-transform"
      style={{ left: from.x, top: from.y, width: from.w, height: from.h }}
    >
      <ArtSlot art={meta.art.spine} fallback={<SpineArt id={flight.id} />} fill badge={false} />
    </div>
  );
}

function EjectedTape({ flight, onEnd }: { flight: Extract<Flight, { kind: 'out' }>; onEnd: () => void }) {
  const el = useRef<HTMLDivElement>(null);
  const { from, seed } = flight;
  const w = Math.max(96, from.w * 0.95);
  const h = w / 1.8;

  useLayoutEffect(() => {
    const node = el.current;
    if (!node) return;
    const vh = window.innerHeight;
    const dir = seed < 0.5 ? -1 : 1;
    const vx = dir * (70 + seed * 140); // sideways drift
    const vy = -(360 + seed * 120); // the pop
    const spin = dir * (260 + seed * 260); // deg/s
    const y0 = 0;
    const yEnd = vh - from.y + h + 60;
    const tEnd = (-vy + Math.sqrt(vy * vy + 2 * GRAVITY * (yEnd - y0))) / GRAVITY;
    const popT = 0.09;
    const frames: Keyframe[] = [{ transform: 'translate(0px, 0px) rotate(0deg) scale(0.92, 0.3)', offset: 0 }];
    frames.push({ transform: `translate(0px, -8px) rotate(${dir * 2}deg) scale(1.04, 0.62)`, offset: popT / (tEnd + popT) });
    const steps = 18;
    for (let i = 1; i <= steps; i++) {
      const t = (tEnd * i) / steps;
      const x = vx * t;
      const y = -8 + vy * t + 0.5 * GRAVITY * t * t;
      const tilt = Math.min(1, t / 0.22); // tips toward the viewer: spine → full face
      const sc = 1.04 + 0.22 * Math.min(1, t / tEnd);
      frames.push({ transform: `translate(${x}px, ${y}px) rotate(${dir * 2 + spin * t}deg) scale(${sc}, ${0.62 + 0.38 * tilt * sc})`, offset: (popT + t) / (tEnd + popT) });
    }
    const anim = node.animate(frames, { duration: (tEnd + popT) * 1000, easing: 'linear', fill: 'forwards' });
    anim.onfinish = onEnd;
    return () => anim.cancel();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div
      ref={el}
      className="absolute will-change-transform"
      style={{ left: from.x + from.w / 2 - w / 2, top: from.y + from.h / 2 - h / 2, width: w, height: h, transformOrigin: '50% 50%' }}
    >
      <VhsCassette id={flight.id} />
    </div>
  );
}

/** Front view of a VHS cassette with the tape's spine art on the label. */
export function VhsCassette({ id }: { id: GameId }) {
  const meta = getGame(id);
  return (
    <div className="relative h-full w-full rounded-[6px] bg-[#16141a] shadow-[0_12px_24px_-8px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(255,255,255,0.12)] ring-1 ring-white/10">
      <div className="absolute left-[9%] right-[9%] top-[8%] h-[30%] overflow-hidden rounded-[2px] ring-1 ring-black/40">
        <ArtSlot art={meta.art.spine} fallback={<SpineArt id={id} />} fill badge={false} />
      </div>
      <div className="absolute left-[24%] right-[24%] top-[48%] h-[34%] rounded-[4px] bg-[#09080b] shadow-[inset_0_2px_4px_rgba(0,0,0,0.9)]">
        <svg viewBox="0 0 100 40" className="h-full w-full" aria-hidden="true">
          {[27, 73].map((cx) => (
            <g key={cx}>
              <circle cx={cx} cy="20" r="15" fill="#2a2420" />
              <circle cx={cx} cy="20" r="8" fill="#e9e4da" />
              {[0, 60, 120].map((a) => (
                <rect key={a} x={cx - 1.2} y="13" width="2.4" height="14" fill="#16141a" transform={`rotate(${a} ${cx} 20)`} />
              ))}
            </g>
          ))}
        </svg>
      </div>
      {[
        [5, 88],
        [95, 88],
      ].map(([x, y]) => (
        <span key={x} className="absolute h-[5%] w-[3%] rounded-full bg-white/15" style={{ left: `${x - 1.5}%`, top: `${y - 2.5}%` }} />
      ))}
    </div>
  );
}
