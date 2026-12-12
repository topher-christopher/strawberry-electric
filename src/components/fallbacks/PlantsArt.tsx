/**
 * Living decor drawings (v1.8), 100×100 like every topper: the glass vase,
 * its five winter flowers at any age (fresh → drooping → wilted), the orchid
 * at any growth stage (thirsty or not), and Pete the penguin. The live
 * wrappers in `components/room/LivePlants.tsx` feed them real state.
 */
import type { CSSProperties, ReactNode } from 'react';
import type { FlowerId } from '@/config/garden';
import { orchidStage } from '@/config/garden';

const full = { width: '100%', height: '100%', display: 'block', overflow: 'visible' } as const;

/* ------------------------------------------------------------------ */
/* Vase + flowers                                                      */
/* ------------------------------------------------------------------ */

/** A clear glass bud vase; `water` 0–1 (cut flowers drink it down). */
export function VaseArt({ water = 0.7 }: { water?: number }) {
  const top = 88 - 26 * water;
  return (
    <svg viewBox="0 0 100 100" style={full}>
      <ellipse cx="50" cy="97" rx="20" ry="2.6" fill="#000" opacity="0.28" />
      <path d="M43 58 C43 64 34 70 34 82 C34 92 40 97 50 97 C60 97 66 92 66 82 C66 70 57 64 57 58 Z" fill="#cfe9f2" fillOpacity="0.35" stroke="#a9cfdc" strokeWidth="1.4" />
      <clipPath id="vase-water">
        <path d="M43 58 C43 64 34 70 34 82 C34 92 40 97 50 97 C60 97 66 92 66 82 C66 70 57 64 57 58 Z" />
      </clipPath>
      <rect x="30" y={top} width="40" height={100 - top} fill="#8fd3e8" opacity="0.4" clipPath="url(#vase-water)" />
      <path d={`M36 ${top} H64`} stroke="#ffffff" strokeOpacity="0.5" strokeWidth="0.8" clipPath="url(#vase-water)" />
      <ellipse cx="50" cy="58" rx="7.2" ry="1.8" fill="none" stroke="#a9cfdc" strokeWidth="1.2" />
      <path d="M39 74 C38 80 39 86 42 90" stroke="#ffffff" strokeOpacity="0.6" strokeWidth="1.6" fill="none" strokeLinecap="round" />
    </svg>
  );
}

/** How a flower looks at `age` (0 fresh, 1 gone): head droop, color fade, fallen petals. */
export function wiltLook(age: number): { droop: number; filter: string; petals: number; open: number } {
  const a = Math.max(0, Math.min(1, age));
  const droop = a < 0.45 ? 0 : ((a - 0.45) / 0.55) * 1;
  const fade = a < 0.55 ? 0 : (a - 0.55) / 0.45;
  return {
    droop,
    open: a < 0.08 ? 0.75 + a * 3 : 1,
    petals: a < 0.7 ? 0 : Math.min(5, 1 + Math.floor((a - 0.7) / 0.07)),
    filter: fade ? `saturate(${(1 - fade * 0.75).toFixed(2)}) sepia(${(fade * 0.65).toFixed(2)}) brightness(${(1 - fade * 0.18).toFixed(2)})` : 'none',
  };
}

/** A head on a stem that bends from `base` (in the vase) toward `tip`; droop 0–1 swings it down. */
function Stem({ base, tip, droop, color = '#4f8a3c', width = 1.8, children }: { base: [number, number]; tip: [number, number]; droop: number; color?: string; width?: number; children?: ReactNode }) {
  const side = tip[0] >= base[0] ? 1 : -1;
  const bend = droop * 26 * side;
  const tx = tip[0] + bend;
  const ty = tip[1] + droop * 22;
  const cx = (base[0] + tip[0]) / 2;
  const cy = Math.min(base[1], tip[1]) + 6;
  return (
    <g>
      <path d={`M${base[0]} ${base[1]} Q${cx} ${cy} ${tx} ${ty}`} stroke={color} strokeWidth={width} fill="none" strokeLinecap="round" />
      <g transform={`translate(${tx} ${ty}) rotate(${droop * 70 * side})`}>{children}</g>
    </g>
  );
}

function Petals({ n, r, rx, ry, fill, stroke, rot = 0 }: { n: number; r: number; rx: number; ry: number; fill: string; stroke?: string; rot?: number }) {
  return (
    <>
      {Array.from({ length: n }, (_, i) => (
        <ellipse key={i} cx="0" cy={-r} rx={rx} ry={ry} fill={fill} stroke={stroke} strokeWidth={stroke ? 0.5 : 0} transform={`rotate(${rot + (360 / n) * i})`} />
      ))}
    </>
  );
}

function Leaf({ x, y, rot, s = 1, fill = '#5b9a45' }: { x: number; y: number; rot: number; s?: number; fill?: string }) {
  return <path d="M0 0 C4 -4 10 -4 14 0 C10 3 4 3 0 0 Z" fill={fill} transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`} />;
}

/** The flowers alone, standing in the vase's neck (around 50, 60). */
export function FlowerArt({ id, age = 0 }: { id: FlowerId; age?: number }) {
  const w = wiltLook(age);
  const s = w.open;
  let body: ReactNode;
  switch (id) {
    case 'paperwhites':
      body = (
        <>
          {[
            [40, 22],
            [52, 14],
            [62, 24],
          ].map(([x, y], i) => (
            <Stem key={i} base={[48 + i * 2, 62]} tip={[x, y]} droop={w.droop * (0.8 + i * 0.15)} color="#6a9e58" width={1.4}>
              {[
                [-4, -1],
                [3, -3],
                [0, 3],
              ].map(([dx, dy], k) => (
                <g key={k} transform={`translate(${dx} ${dy}) scale(${0.85 * s})`}>
                  <Petals n={6} r={2.6} rx={1.6} ry={2.6} fill="#fbfbf4" stroke="#d8d6c4" />
                  <circle r="1.4" fill="#f3c94e" />
                </g>
              ))}
            </Stem>
          ))}
        </>
      );
      break;
    case 'red-rose':
      body = (
        <Stem base={[50, 62]} tip={[51, 16]} droop={w.droop} width={2}>
          <g transform={`scale(${s})`}>
            <path d="M-8 2 C-9 -6 -4 -10 0 -10 C4 -10 9 -6 8 2 C6 7 -6 7 -8 2 Z" fill="#c3172f" />
            <path d="M-5 -2 C-3 -7 3 -7 5 -2 C3 1 -3 1 -5 -2 Z" fill="#e0304a" />
            <path d="M-2 -4 C0 -6 2 -5 2 -3" stroke="#8a0e20" strokeWidth="0.9" fill="none" />
            <path d="M-7 4 L-3 8 L0 5 L3 8 L7 4" fill="#4f8a3c" />
          </g>
          <Leaf x={-2} y={22} rot={-150} s={0.9} />
          <Leaf x={2} y={30} rot={-20} s={0.9} />
        </Stem>
      );
      break;
    case 'christmas-rose':
      body = (
        <>
          {[
            [42, 24],
            [60, 20],
          ].map(([x, y], i) => (
            <Stem key={i} base={[49 + i * 2, 62]} tip={[x, y]} droop={w.droop * (0.9 + i * 0.2)} color="#5b7f45">
              <g transform={`scale(${s}) rotate(${i ? 15 : -10})`}>
                <Petals n={5} r={4.4} rx={3.8} ry={4.6} fill="#f7e6ea" stroke="#d9b3bd" />
                <circle r="2.4" fill="#c9d86a" />
                {Array.from({ length: 8 }, (_, k) => (
                  <circle key={k} cx={Math.cos(k) * 2.8} cy={Math.sin(k) * 2.8} r="0.5" fill="#f3c94e" />
                ))}
              </g>
            </Stem>
          ))}
          <Leaf x={46} y={58} rot={-140} s={1.2} fill="#3f6b33" />
          <Leaf x={54} y={58} rot={-40} s={1.2} fill="#3f6b33" />
        </>
      );
      break;
    case 'amaryllis':
      body = (
        <Stem base={[50, 62]} tip={[50, 22]} droop={w.droop * 0.8} color="#6aa250" width={3}>
          {[-50, 40, 180].map((rot, k) => (
            <g key={k} transform={`rotate(${rot}) scale(${s})`}>
              <path d="M0 0 C-5 -4 -7 -12 -5 -17 L0 -14 L5 -17 C7 -12 5 -4 0 0 Z" fill="#d8202f" />
              <path d="M0 -2 L0 -13" stroke="#f7c6c6" strokeWidth="1" />
              <path d="M0 -12 L-1.6 -16 M0 -12 L1.6 -16" stroke="#f3e08a" strokeWidth="0.6" />
            </g>
          ))}
        </Stem>
      );
      break;
    case 'winter-bouquet':
      body = (
        <>
          {/* pine sprigs fanning out */}
          {[
            [30, 30],
            [70, 28],
            [40, 14],
            [62, 14],
          ].map(([x, y], i) => (
            <Stem key={`p${i}`} base={[50, 62]} tip={[x, y]} droop={w.droop * 0.5} color="#3e5a2f" width={1.4}>
              {Array.from({ length: 6 }, (_, k) => (
                <path key={k} d={`M0 ${k * 2.4} l-4 -3 M0 ${k * 2.4} l4 -3`} stroke="#2f6b3a" strokeWidth="1.2" strokeLinecap="round" />
              ))}
            </Stem>
          ))}
          {/* pinecones */}
          <Stem base={[50, 62]} tip={[34, 40]} droop={w.droop * 0.4} color="#5a3a1e" width={1.2}>
            <g>
              <ellipse rx="3.6" ry="5.4" fill="#7a4a24" />
              <path d="M-3 -2 L3 -2 M-3.4 1 L3.4 1 M-2.6 4 L2.6 4" stroke="#4a2a12" strokeWidth="0.8" />
            </g>
          </Stem>
          <Stem base={[50, 62]} tip={[68, 44]} droop={w.droop * 0.4} color="#5a3a1e" width={1.2}>
            <g>
              <ellipse rx="3.2" ry="4.8" fill="#86532a" />
              <path d="M-2.6 -1.6 L2.6 -1.6 M-3 1.2 L3 1.2" stroke="#4a2a12" strokeWidth="0.8" />
            </g>
          </Stem>
          {/* white roses */}
          {[
            [44, 26],
            [58, 30],
          ].map(([x, y], i) => (
            <Stem key={`r${i}`} base={[50, 62]} tip={[x, y]} droop={w.droop} color="#4f8a3c">
              <g transform={`scale(${0.85 * s})`}>
                <path d="M-7 2 C-8 -5 -4 -9 0 -9 C4 -9 8 -5 7 2 C5 6 -5 6 -7 2 Z" fill="#fbf7ef" stroke="#e2d8c4" strokeWidth="0.6" />
                <path d="M-4 -1 C-2 -5 2 -5 4 -1" stroke="#d9cdb4" strokeWidth="0.8" fill="none" />
              </g>
            </Stem>
          ))}
          {/* red berries */}
          {[
            [36, 30],
            [64, 22],
            [52, 18],
            [46, 38],
          ].map(([x, y], i) => (
            <g key={`b${i}`} transform={`translate(${x} ${y + w.droop * 10})`}>
              <circle r="1.8" fill="#c3172f" />
              <circle cx="2.6" cy="1.2" r="1.6" fill="#d8202f" />
              <circle cx="0.8" cy="3" r="1.5" fill="#b3122a" />
            </g>
          ))}
        </>
      );
      break;
  }
  return (
    <svg viewBox="0 0 100 100" style={full}>
      <g style={{ filter: w.filter }}>{body}</g>
      {/* petals that have dropped onto the TV */}
      {Array.from({ length: w.petals }, (_, i) => (
        <ellipse key={i} cx={22 + i * 13} cy={97 - (i % 2)} rx="3" ry="1.4" fill={id === 'red-rose' || id === 'amaryllis' ? '#8a2a2a' : '#d8cdb8'} opacity="0.85" transform={`rotate(${i * 37} ${22 + i * 13} 97)`} />
      ))}
    </svg>
  );
}

/** Static vase + fresh rose (Decorate / Trophies thumbnails). */
export function VaseThumbArt() {
  return (
    <div style={{ position: 'relative', width: '100%', height: '100%' }}>
      <div style={{ position: 'absolute', inset: 0 }}>
        <FlowerArt id="red-rose" age={0.2} />
      </div>
      <div style={{ position: 'absolute', inset: 0 }}>
        <VaseArt />
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Orchid                                                              */
/* ------------------------------------------------------------------ */

/** The orchid at `growth` days of happy growth; a thirsty one droops. */
export function OrchidArt({ growth = 60, thirsty = false }: { growth?: number; thirsty?: boolean }) {
  const st = orchidStage(growth);
  const sag = thirsty ? 1 : 0;
  // The flower spike arches up and over to the right.
  const spikeLen = st.spike;
  const arch = (t: number): [number, number] => {
    const x = 48 + 34 * t * spikeLen;
    const y = 66 - 58 * Math.sin(Math.min(1, t * spikeLen) * Math.PI * 0.62) * spikeLen + (t > 0.6 ? (t - 0.6) * 18 * spikeLen : 0) + sag * 8 * t;
    return [x, y];
  };
  const spikePts = Array.from({ length: 13 }, (_, i) => arch(i / 12));
  const spots = (n: number, from: number) => Array.from({ length: n }, (_, i) => arch(Math.min(1, from + i * ((1 - from) / Math.max(1, n)))));
  const blooms = spots(st.blooms, 0.42);
  const buds = spots(st.buds, 0.85).map(([x, y], i): [number, number] => [x + 2 + i * 2.4, y + 2 + i * 1.4]);
  const leafColor = thirsty ? '#8fa35a' : '#3f7a3a';
  return (
    <svg viewBox="0 0 100 100" style={full}>
      <ellipse cx="50" cy="97" rx="20" ry="2.6" fill="#000" opacity="0.28" />
      {/* the spike, buds and blooms */}
      {spikeLen > 0 && (
        <path d={`M${spikePts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(' L')}`} stroke="#5b6e3a" strokeWidth="1.4" fill="none" strokeLinecap="round" />
      )}
      {spikeLen > 0 && <path d="M48 66 L50 84" stroke="#3a5a2a" strokeWidth="1" />}
      {buds.map(([x, y], i) => (
        <ellipse key={`b${i}`} cx={x} cy={y} rx="2.2" ry="2.8" fill="#e8efd0" stroke="#b6c48a" strokeWidth="0.6" />
      ))}
      {blooms.map(([x, y], i) => (
        <g key={`f${i}`} transform={`translate(${x} ${y + 4}) rotate(${-10 + i * 7}) scale(${thirsty ? 0.88 : 1})`}>
          <Petals n={2} r={4.2} rx={3.2} ry={4.4} fill="#fbf4fa" stroke="#e5cde0" rot={-60} />
          <Petals n={3} r={4.6} rx={2.4} ry={4.6} fill="#ffffff" stroke="#e5cde0" rot={0} />
          <path d="M-2.6 1 C-2 5 2 5 2.6 1 C1 2.4 -1 2.4 -2.6 1 Z" fill="#c2407a" />
          <circle cy="-0.6" r="1.1" fill="#f3c94e" />
        </g>
      ))}
      {/* leaves fanning from the pot */}
      {Array.from({ length: st.leaves }, (_, i) => {
        const side = i % 2 ? 1 : -1;
        const rot = side * (20 + Math.floor(i / 2) * 18) + sag * side * 22;
        return (
          <path
            key={`l${i}`}
            d="M0 0 C6 -4 18 -6 26 -2 C18 2 6 4 0 0 Z"
            fill={leafColor}
            stroke="#2b5a2a"
            strokeWidth="0.5"
            transform={`translate(50 ${76 - i * 1.6}) scale(${side} 1) rotate(${-Math.abs(rot) + (side < 0 ? 0 : 0)})`}
          />
        );
      })}
      {/* an aerial root */}
      {st.leaves >= 3 && <path d="M46 78 C40 82 36 86 34 90" stroke="#b9c8a8" strokeWidth="1.6" fill="none" strokeLinecap="round" />}
      {/* the pot */}
      <path d="M34 78 H66 L62 97 H38 Z" fill="#f2efe8" stroke="#cfc8b8" strokeWidth="1" />
      <rect x="33" y="76" width="34" height="5" rx="1.5" fill="#e7e2d6" stroke="#cfc8b8" strokeWidth="1" />
      <path d="M38 84 C44 86 56 86 62 84" stroke="#9ac4d6" strokeWidth="1.2" fill="none" opacity="0.7" />
      <ellipse cx="50" cy="78" rx="15" ry="1.8" fill="#6b4a2a" />
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* Pete                                                                */
/* ------------------------------------------------------------------ */

export function PeteArt() {
  return (
    <svg viewBox="0 0 100 100" style={full}>
      <ellipse cx="50" cy="97" rx="18" ry="2.4" fill="#000" opacity="0.28" />
      {/* feet */}
      <ellipse cx="42" cy="95" rx="7" ry="3" fill="#f39a2b" />
      <ellipse cx="58" cy="95" rx="7" ry="3" fill="#f39a2b" />
      {/* body */}
      <path d="M50 30 C66 30 72 50 72 70 C72 88 62 95 50 95 C38 95 28 88 28 70 C28 50 34 30 50 30 Z" fill="#1f2430" />
      <path d="M50 46 C60 46 64 60 64 72 C64 86 58 91 50 91 C42 91 36 86 36 72 C36 60 40 46 50 46 Z" fill="#f7f4ec" />
      {/* flippers */}
      <path d="M29 56 C22 62 20 72 24 80 C28 74 30 66 31 60 Z" fill="#1f2430" />
      <path d="M71 56 C78 62 80 72 76 80 C72 74 70 66 69 60 Z" fill="#1f2430" />
      {/* face */}
      <circle cx="43" cy="42" r="3.2" fill="#fff" />
      <circle cx="57" cy="42" r="3.2" fill="#fff" />
      <circle cx="43.6" cy="42.4" r="1.7" fill="#111" />
      <circle cx="57.6" cy="42.4" r="1.7" fill="#111" />
      <path d="M45 48 L55 48 L50 55 Z" fill="#f39a2b" />
      <circle cx="38" cy="50" r="2.4" fill="#ff9fb4" opacity="0.6" />
      <circle cx="62" cy="50" r="2.4" fill="#ff9fb4" opacity="0.6" />
      {/* a little red scarf */}
      <path d="M33 60 C42 64 58 64 67 60 L67 65 C58 69 42 69 33 65 Z" fill="#d8202f" />
      <path d="M60 64 L64 78 L58 77 L56 66 Z" fill="#b3122a" />
      <path d="M38 63 L40 66 M46 65 L48 68 M54 65 L56 68" stroke="#fff" strokeWidth="1" opacity="0.6" />
    </svg>
  );
}

/** A dizzy swirl over Pete while he's lying down. */
export function DizzyStars({ style }: { style?: CSSProperties }) {
  return (
    <svg viewBox="0 0 40 16" style={style} aria-hidden="true">
      <path d="M8 8 l1.5 -4 l1.5 4 l4 1.5 l-4 1.5 l-1.5 4 l-1.5 -4 l-4 -1.5 z" fill="#ffd23f" />
      <path d="M26 6 l1 -2.6 l1 2.6 l2.6 1 l-2.6 1 l-1 2.6 l-1 -2.6 l-2.6 -1 z" fill="#ffffff" />
    </svg>
  );
}
