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
