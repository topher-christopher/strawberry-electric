/**
 * Christmas '26 toppers (100×100, sitting on y≈96): the snow globe. (The countdown plaque is a wall
 * hanger: see `HangersHoliday.tsx`.) The year is part of every holiday item's id and name, so a
 * later Christmas can add its own decor.
 */
import { Topper } from './ToppersArt';

const DISPLAY = 'Bungee, Impact, sans-serif';

/** A glass dome over a snowy cabin and two pines, on a wooden base stamped '26. */
export function SnowGlobeTopper({ u }: { u: string }) {
  return (
    <Topper shadow={[50, 36]}>
      <defs>
        <radialGradient id={`${u}-glass`} cx="0.38" cy="0.3" r="0.8">
          <stop offset="0" stopColor="#f2fbff" />
          <stop offset="0.6" stopColor="#cfeaf7" />
          <stop offset="1" stopColor="#9cc6e0" />
        </radialGradient>
        <clipPath id={`${u}-dome`}>
          <circle cx="50" cy="45" r="35" />
        </clipPath>
      </defs>
      {/* base */}
      <path d="M18 96 L24 76 H76 L82 96 Z" fill="#7a3a1c" stroke="#3f1c0a" strokeWidth="1.400" strokeLinejoin="round" />
      <path d="M24 76 H76 L77.500 82 H22.500 Z" fill="#a8582a" />
      <rect x="20" y="85" width="60" height="6" rx="1.500" fill="#d9a94a" stroke="#8a6a1c" strokeWidth="0.800" />
      <text x="50" y="90" textAnchor="middle" fontFamily={DISPLAY} fontSize="5.600" fill="#5c3a1e" letterSpacing="1">
        MERRY &apos;26
      </text>
      {/* dome and what is inside it */}
      <circle cx="50" cy="45" r="35" fill={`url(#${u}-glass)`} />
      <g clipPath={`url(#${u}-dome)`}>
        <path d="M10 74 Q30 62 50 68 Q72 60 92 74 V90 H10 Z" fill="#fff" stroke="#d6e4ee" strokeWidth="1" />
        {/* pines */}
        {[
          [28, 64, 1],
          [70, 62, 0.82],
        ].map(([x, y, s]) => (
          <g key={x} transform={`translate(${x} ${y}) scale(${s})`}>
            <path d="M0 -26 L-9 -10 H-4 L-12 4 H12 L4 -10 H9 Z" fill="#2f8f3a" stroke="#1d5a24" strokeWidth="1" strokeLinejoin="round" />
            <path d="M-6 -12 L0 -22 L6 -12 M-8 2 L0 -9 L8 2" stroke="#fff" strokeWidth="2" fill="none" strokeLinecap="round" opacity="0.85" />
            <rect x="-2" y="4" width="4" height="5" fill="#5c3a1e" />
          </g>
        ))}
        {/* cabin */}
        <rect x="42" y="52" width="22" height="16" fill="#b8683a" stroke="#6b3a1c" strokeWidth="1" />
        <path d="M39 53 L53 40 L67 53 Z" fill="#c8372d" stroke="#7a1f14" strokeWidth="1" strokeLinejoin="round" />
        <path d="M41 52 Q53 44 65 52" stroke="#fff" strokeWidth="3" fill="none" strokeLinecap="round" />
        <rect x="48" y="58" width="6" height="10" fill="#ffe27a" stroke="#6b3a1c" strokeWidth="0.800" />
        <rect x="57" y="57" width="4" height="4" fill="#ffe27a" stroke="#6b3a1c" strokeWidth="0.600" />
        {/* flakes */}
        {[[22, 28], [34, 18], [48, 26], [62, 16], [74, 30], [58, 36], [30, 42], [80, 46], [44, 14], [68, 40]].map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r={1.200 + (i % 3) * 0.5} fill="#fff" />
        ))}
      </g>
      {/* glass shine and rim */}
      <path d="M26 30 Q32 18 46 13" stroke="#fff" strokeWidth="4" fill="none" strokeLinecap="round" opacity="0.8" />
      <circle cx="50" cy="45" r="35" fill="none" stroke="#7aa6c4" strokeWidth="1.600" />
      <rect x="28" y="74" width="44" height="4" rx="2" fill="#d9a94a" stroke="#8a6a1c" strokeWidth="0.800" />
    </Topper>
  );
}

/* ------------------------------------------------------------------ */
/* Snow Globe Winter Village — the first WIDE topper (200×100, spans both TV spots)                    */
/* ------------------------------------------------------------------ */

type GlobeScene = 'cabin' | 'tree' | 'snowman' | 'church' | 'lamp' | 'skater';

interface VillageGlobe {
  cx: number;
  /** Where the base meets whatever it stands on. */
  bottom: number;
  /** Dome radius. */
  r: number;
  scene: GlobeScene;
}

/** A scatter, not a row: different sizes on different footings, the big one up on a gift box. */
export const VILLAGE_GLOBES: VillageGlobe[] = [
  { cx: 100, bottom: 72, r: 26, scene: 'cabin' },
  { cx: 47, bottom: 94, r: 21, scene: 'tree' },
  { cx: 152, bottom: 94, r: 23, scene: 'church' },
  { cx: 17, bottom: 89, r: 13, scene: 'snowman' },
  { cx: 184, bottom: 89, r: 14, scene: 'skater' },
  { cx: 77, bottom: 97, r: 11, scene: 'lamp' },
  { cx: 124, bottom: 97, r: 12, scene: 'snowman' },
];

/** Where a globe's dome sits (its centre) — the tap flurry swirls inside each one. */
export const globeCentre = (g: VillageGlobe): [number, number] => [g.cx, g.bottom - g.r * 1.2857];

const pine = 'M0 -26 L-9 -10 H-4 L-12 4 H12 L4 -10 H9 Z';

/** What is inside a dome, drawn around (0, 0) in a 35-radius circle. */
function GlobeInside({ scene }: { scene: GlobeScene }) {
  return (
    <>
      <path d="M-38 20 Q-18 11 2 17 Q22 10 38 20 V40 H-38 Z" fill="#fff" stroke="#d6e4ee" strokeWidth="1" />
      {scene === 'cabin' && (
        <>
          <g transform="translate(-20 14) scale(0.7)">
            <path d={pine} fill="#2f8f3a" stroke="#1d5a24" strokeWidth="1.200" strokeLinejoin="round" />
            <path d="M-6 -12 L0 -22 L6 -12" stroke="#fff" strokeWidth="2.400" fill="none" strokeLinecap="round" opacity="0.85" />
          </g>
          <rect x="-8" y="1" width="20" height="16" fill="#b8683a" stroke="#6b3a1c" strokeWidth="1" />
          <path d="M-11 2 L2 -11 L15 2 Z" fill="#c8372d" stroke="#7a1f14" strokeWidth="1" strokeLinejoin="round" />
          <path d="M-9 1.500 Q2 -6 13 1.500" stroke="#fff" strokeWidth="3" fill="none" strokeLinecap="round" />
          <rect x="-2" y="8" width="6" height="9" fill="#ffe27a" stroke="#6b3a1c" strokeWidth="0.800" />
          <rect x="7" y="6" width="4" height="4" fill="#ffe27a" stroke="#6b3a1c" strokeWidth="0.600" />
        </>
      )}
      {scene === 'tree' && (
        <>
          <path d="M0 -26 L-12 -6 H-6 L-16 10 H16 L6 -6 H12 Z" fill="#2f8f3a" stroke="#1d5a24" strokeWidth="1.200" strokeLinejoin="round" />
          <path d="M-8 -8 L0 -20 L8 -8 M-11 8 L0 -5 L11 8" stroke="#fff" strokeWidth="2.400" fill="none" strokeLinecap="round" opacity="0.85" />
          <rect x="-2.500" y="10" width="5" height="7" fill="#5c3a1e" />
          <path d="M0 -33 L2.200 -27.500 L8 -27 L3.500 -23.500 L5 -18 L0 -21.200 L-5 -18 L-3.500 -23.500 L-8 -27 L-2.200 -27.500 Z" transform="translate(0 6) scale(0.7)" fill="#ffd34d" stroke="#b8860b" strokeWidth="1" />
          {[[-5, -3, '#e0262f'], [6, 4, '#ffd34d'], [-8, 6, '#4fa3ff'], [3, -10, '#e0262f'], [-2, 7, '#ffd34d']].map(([x, y, c], i) => (
            <circle key={i} cx={x as number} cy={y as number} r="1.800" fill={c as string} />
          ))}
        </>
      )}
      {scene === 'snowman' && (
        <>
          <circle cx="0" cy="11" r="10" fill="#fff" stroke="#c4d6e4" strokeWidth="1.200" />
          <circle cx="0" cy="-3" r="7.500" fill="#fff" stroke="#c4d6e4" strokeWidth="1.200" />
          <circle cx="0" cy="-14" r="5.500" fill="#fff" stroke="#c4d6e4" strokeWidth="1.200" />
          <path d="M-3 -17 H3 L2.500 -23 H-2.500 Z M-5.500 -17 H5.500 V-15.500 H-5.500 Z" fill="#2b2233" />
          <path d="M0 -14 L7 -12.500 L0 -12 Z" fill="#ff8a1f" />
          <circle cx="-2" cy="-15" r="0.900" fill="#2b2233" />
          <circle cx="2" cy="-15" r="0.900" fill="#2b2233" />
          <path d="M-6 -8.500 Q0 -5 6 -8.500" stroke="#c8372d" strokeWidth="3" fill="none" strokeLinecap="round" />
          <circle cx="0" cy="-2" r="1" fill="#2b2233" />
          <circle cx="0" cy="3" r="1" fill="#2b2233" />
        </>
      )}
      {scene === 'church' && (
        <>
          <rect x="-12" y="2" width="24" height="15" fill="#e9dcc6" stroke="#6b3a1c" strokeWidth="1" />
          <rect x="-4" y="-12" width="8" height="14" fill="#e9dcc6" stroke="#6b3a1c" strokeWidth="1" />
          <path d="M-6 -12 L0 -25 L6 -12 Z" fill="#8a3b2a" stroke="#4a1f14" strokeWidth="1" strokeLinejoin="round" />
          <path d="M0 -25 V-31 M-2.500 -28.500 H2.500" stroke="#ffd34d" strokeWidth="1.400" strokeLinecap="round" />
          <path d="M-3 17 V10 Q0 6 3 10 V17 Z" fill="#ffe27a" stroke="#6b3a1c" strokeWidth="0.800" />
          <circle cx="0" cy="-6" r="2" fill="#ffe27a" stroke="#6b3a1c" strokeWidth="0.700" />
          <g transform="translate(-22 16) scale(0.55)">
            <path d={pine} fill="#2f8f3a" stroke="#1d5a24" strokeWidth="1.400" strokeLinejoin="round" />
          </g>
          <g transform="translate(21 16) scale(0.5)">
            <path d={pine} fill="#2f8f3a" stroke="#1d5a24" strokeWidth="1.400" strokeLinejoin="round" />
          </g>
        </>
      )}
      {scene === 'lamp' && (
        <>
          <circle cx="0" cy="-8" r="15" fill="#ffe27a" opacity="0.4" />
          <rect x="-1.500" y="-12" width="3" height="30" fill="#2b2233" />
          <rect x="-5" y="-20" width="10" height="10" rx="2" fill="#ffe27a" stroke="#2b2233" strokeWidth="1.600" />
          <path d="M-7 -20 L0 -26 L7 -20 Z" fill="#2b2233" />
          <g transform="translate(15 16) scale(0.6)">
            <path d={pine} fill="#2f8f3a" stroke="#1d5a24" strokeWidth="1.400" strokeLinejoin="round" />
          </g>
        </>
      )}
      {scene === 'skater' && (
        <>
          <ellipse cx="0" cy="16" rx="26" ry="7" fill="#bfe6f7" stroke="#7aa6c4" strokeWidth="1" />
          <path d="M-12 16 Q0 20 12 15" stroke="#fff" strokeWidth="1" fill="none" opacity="0.8" />
          <circle cx="0" cy="-8" r="4" fill="#ffd1b0" stroke="#8a5a3a" strokeWidth="0.800" />
          <path d="M-5 -10 Q0 -17 5 -10 Z" fill="#c8372d" />
          <path d="M-5 -3 H5 L7 8 H-7 Z" fill="#c8372d" stroke="#7a1f14" strokeWidth="1" strokeLinejoin="round" />
          <path d="M-5 -2 L-14 -7 M5 -2 L13 2 M-3 8 L-6 15 M3 8 L9 12" stroke="#2b2233" strokeWidth="2" strokeLinecap="round" />
        </>
      )}
      {[[-22, -18], [-8, -26], [10, -22], [22, -10], [-24, 0], [6, -14], [-14, -8], [26, 4]].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={1.400 + (i % 3) * 0.6} fill="#fff" />
      ))}
    </>
  );
}

/** One snow globe: wooden base, brass collar, glass dome with its own little scene. */
function VillageGlobeArt({ g, u, stamp }: { g: VillageGlobe; u: string; stamp?: boolean }) {
  const [cx, cy] = globeCentre(g);
  return (
    <g transform={`translate(${cx} ${cy}) scale(${g.r / 35})`}>
      <path d="M-24 28 L-30 45 H30 L24 28 Z" fill="#7a3a1c" stroke="#3f1c0a" strokeWidth="2" strokeLinejoin="round" />
      <path d="M-24 28 H24 L26 35 H-26 Z" fill="#a8582a" />
      {stamp && (
        <text x="0" y="43" textAnchor="middle" fontFamily={DISPLAY} fontSize="8" fill="#e9c46a" letterSpacing="1">
          &apos;26
        </text>
      )}
      <circle r="35" fill={`url(#${u}-glass)`} />
      <g clipPath={`url(#${u}-dome)`}>
        <GlobeInside scene={g.scene} />
      </g>
      <path d="M-20 -22 Q-14 -33 -2 -35" stroke="#fff" strokeWidth="5" fill="none" strokeLinecap="round" opacity="0.8" />
      <circle r="35" fill="none" stroke="#7aa6c4" strokeWidth="2.200" />
      <rect x="-18" y="24" width="36" height="6" rx="3" fill="#d9a94a" stroke="#8a6a1c" strokeWidth="1" />
    </g>
  );
}

const GARLAND_BULBS = [
  [22.6, 20.7],
  [42, 24.5],
  [61.4, 23.3],
  [80.8, 17.1],
];

function Sparkle({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return <path d="M0 -4 Q0.600 -0.600 4 0 Q0.600 0.600 0 4 Q-0.600 0.600 -4 0 Q-0.600 -0.600 0 -4 Z" transform={`translate(${x} ${y}) scale(${s})`} fill="#fff8d6" stroke="#ffd34d" strokeWidth="0.500" />;
}

/**
 * The Winter Village: seven globes of different sizes scattered on snow (the biggest up on a gift
 * box), a string of lights behind them, little pines and a present in front. 2:1, so it spans both
 * TV spots.
 */
export function SnowGlobeVillageTopper({ u }: { u: string }) {
  return (
    <svg viewBox="0 0 200 100" style={{ width: '100%', height: '100%', display: 'block', overflow: 'visible' }}>
      <defs>
        <radialGradient id={`${u}-glass`} cx="0.38" cy="0.3" r="0.8">
          <stop offset="0" stopColor="#f2fbff" />
          <stop offset="0.6" stopColor="#cfeaf7" />
          <stop offset="1" stopColor="#9cc6e0" />
        </radialGradient>
        <clipPath id={`${u}-dome`}>
          <circle r="35" />
        </clipPath>
      </defs>
      <ellipse cx="100" cy="97.500" rx="96" ry="2.800" fill="#000" opacity="0.3" />
      {/* lights, draped behind everything */}
      <path d="M3 12 Q52 40 100 6 Q148 40 197 12" stroke="#2f6b3a" strokeWidth="2.200" fill="none" strokeLinecap="round" />
      {GARLAND_BULBS.flatMap(([x, y], i) => [
        <circle key={`l${i}`} cx={x} cy={y} r="2.300" fill={['#ff3b30', '#ffd60a', '#2fb344', '#4fa3ff'][i]} stroke="#1b1b1b" strokeWidth="0.500" />,
        <circle key={`r${i}`} cx={200 - x} cy={y} r="2.300" fill={['#4fa3ff', '#2fb344', '#ffd60a', '#ff3b30'][i]} stroke="#1b1b1b" strokeWidth="0.500" />,
      ])}
      {/* snow underfoot */}
      <path d="M3 98 Q4 89 30 91 T62 90 T96 92 T128 89 T164 91 T197 90 Q200 96 196 100 H4 Q1 100 3 98 Z" fill="#fff" stroke="#d6e4ee" strokeWidth="1" />
      {/* the gift box under the big globe */}
      <rect x="76" y="78" width="48" height="17" rx="1.500" fill="#c8372d" stroke="#7a1f14" strokeWidth="1.200" />
      <rect x="73" y="72" width="54" height="7" rx="1.500" fill="#e0453a" stroke="#7a1f14" strokeWidth="1.200" />
      <rect x="96" y="72" width="8" height="23" fill="#ffd34d" stroke="#b8860b" strokeWidth="0.800" />
      {VILLAGE_GLOBES.map((g, i) => (
        <VillageGlobeArt key={i} g={g} u={u} stamp={i === 0} />
      ))}
      {/* in front: a couple of little pines and a present */}
      {[
        [58, 97, 0.58],
        [172, 98, 0.5],
      ].map(([x, y, s]) => (
        <g key={x} transform={`translate(${x} ${y - 9 * s}) scale(${s})`}>
          <path d={pine} fill="#2f8f3a" stroke="#1d5a24" strokeWidth="1.400" strokeLinejoin="round" />
          <path d="M-6 -12 L0 -22 L6 -12 M-8 2 L0 -9 L8 2" stroke="#fff" strokeWidth="2.400" fill="none" strokeLinecap="round" opacity="0.85" />
          <rect x="-2" y="4" width="4" height="5" fill="#5c3a1e" />
        </g>
      ))}
      <rect x="136" y="88" width="13" height="9" rx="1" fill="#4fa3ff" stroke="#1f5fb3" strokeWidth="0.900" />
      <rect x="141" y="88" width="3" height="9" fill="#fff" />
      <path d="M142.500 88 q-4 -5 -1 -5 q2 0 1 5 q3 -5 5 -3 q1 2 -5 3" fill="#fff" stroke="#c4d6e4" strokeWidth="0.500" />
      {/* snow in front */}
      <path d="M5 100 Q22 94 44 97 T90 96 T140 97 T195 96 Q198 99 195 100 Z" fill="#fff" stroke="#d6e4ee" strokeWidth="0.800" />
      {/* a little magic */}
      <Sparkle x={30} y={36} s={0.9} />
      <Sparkle x={70} y={22} />
      <Sparkle x={133} y={30} s={1.100} />
      <Sparkle x={174} y={46} s={0.8} />
      <Sparkle x={8} y={58} s={0.7} />
      <Sparkle x={194} y={72} s={0.7} />
      <Sparkle x={118} y={62} s={0.6} />
    </svg>
  );
}
