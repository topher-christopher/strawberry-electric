/**
 * Decor made for particular people (v1.11): the Tesla set (Paula, Kristee,
 * Chris) and Lynn's golden retrievers, Mississippi and Maryland blue crab.
 * Same rules as the rest: posters 120×160, toppers and hangers 100×100, and a
 * PNG in `public/assets/room/...` replaces any of them.
 */
import type { ReactNode } from 'react';
import { DISPLAY, Poster } from './PostersArt';
import { Topper } from './ToppersArt';

const INK = '#1d1a26';
const full = { width: '100%', height: '100%', display: 'block', overflow: 'visible' } as const;

/* ---------------------------- shared shapes ---------------------------- */

function Wheel({ x, y, r }: { x: number; y: number; r: number }) {
  return (
    <g>
      <circle cx={x} cy={y} r={r} fill="#17151c" />
      <circle cx={x} cy={y} r={r * 0.62} fill="#aab2be" />
      {[0, 72, 144, 216, 288].map((a) => (
        <path key={a} d={`M${x} ${y} V${y - r * 0.6}`} stroke="#4a515c" strokeWidth={r * 0.22} transform={`rotate(${a} ${x} ${y})`} />
      ))}
      <circle cx={x} cy={y} r={r * 0.16} fill="#4a515c" />
    </g>
  );
}

/** A sleek electric sedan from the side, 100 wide, wheels on y = 40. */
export function SedanShape({ body = '#cf1f30', dark = '#8d0f1d' }: { body?: string; dark?: string }) {
  return (
    <g>
      <path d="M3 32 C3 25 8 22 19 20.500 C28 11 36 6.500 50 6.500 C64 6.500 72 12 80 20 C91 21 97 24 97 31 L95.500 36 H5 Z" fill={body} stroke={INK} strokeWidth="1.300" strokeLinejoin="round" />
      <path d="M25 20.500 C32 13.500 38 10.200 47.500 9.900 V20.500 Z M50.500 9.900 C61 10 67 13.500 74 20.500 H50.500 Z" fill="#1c2833" />
      <path d="M30 19 L39 11.800 M56 19 L61 11.300" stroke="#fff" strokeOpacity="0.350" strokeWidth="1.600" />
      <path d="M6 28.500 H94" stroke={dark} strokeWidth="1.100" />
      <path d="M36 24 h6 M58 24 h6" stroke={dark} strokeWidth="1.400" strokeLinecap="round" />
      <path d="M90 24.500 L96 27 L90 27.500 Z" fill="#fff6c8" />
      <path d="M4.500 25.500 L11 24.500 V27 L4 28 Z" fill="#ff5a4a" />
      <Wheel x={22} y={34} r={7.500} />
      <Wheel x={78} y={34} r={7.500} />
    </g>
  );
}

/** The stainless wedge, 100 wide, wheels on the same line. */
export function WedgeShape() {
  return (
    <g>
      <path d="M2 31 L4.500 20 L45 4 L97 19 L98 30 L95 35 H5 Z" fill="#c5ccd5" stroke={INK} strokeWidth="1.300" strokeLinejoin="round" />
      <path d="M4.500 20 L45 4 L97 19 L52 20.500 Z" fill="#e1e6ec" />
      <path d="M27 17.500 L45 7.500 L74 16.800 L52 18.500 Z" fill="#1d2731" />
      <path d="M48 8.500 V18.300" stroke="#c5ccd5" strokeWidth="1.500" />
      <path d="M4.500 20.300 L52 20.700 L97 19.200" stroke="#8b95a1" strokeWidth="1" fill="none" />
      <path d="M88 20.300 L97 19.900" stroke="#fffbe0" strokeWidth="2.200" />
      <path d="M4.300 21.200 L12 21.300" stroke="#ff4a3d" strokeWidth="2.200" />
      <path d="M12 34 L15 25 H29 L32 34 Z M67 34 L70 25 H84 L87 34 Z" fill="#4c535d" />
      <Wheel x={22} y={33.500} r={7.800} />
      <Wheel x={77} y={33.500} r={7.800} />
    </g>
  );
}

function ChargerShape() {
  return (
    <g>
      <path d="M0 0 C0 -8 24 -8 24 0 V52 H0 Z" fill="#f4f5f7" stroke={INK} strokeWidth="1.300" />
      <path d="M5.500 1 C5.500 -3 18.500 -3 18.500 1 V44 H5.500 Z" fill="#c9202f" />
      <path d="M13.500 8 L8 20 H11.800 L10 30 L16.500 17 H12.600 L15 8 Z" fill="#fff" />
      <rect x="-3" y="52" width="30" height="4" rx="1.500" fill="#8f97a3" />
    </g>
  );
}

/** A golden retriever's face around (0,0), about 60 across. */
export function GoldenFace({ tongue = true }: { tongue?: boolean }) {
  return (
    <g>
      <path d="M0 -29 C16 -29 25 -18 25 -3 C25 14 14 29 0 29 C-14 29 -25 14 -25 -3 C-25 -18 -16 -29 0 -29Z" fill="#e8ab4f" />
      <path d="M-22 -19 C-34 -17 -37 5 -30 19 C-22 18 -19 4 -18 -9 Z M22 -19 C34 -17 37 5 30 19 C22 18 19 4 18 -9 Z" fill="#c27f2e" />
      <path d="M-33 6 q3 6 2 12 M33 6 q-3 6 -2 12" stroke="#a5681f" strokeWidth="1.400" fill="none" />
      <path d="M0 -27 C5 -18 6 -8 5 0 H-5 C-6 -8 -5 -18 0 -27Z" fill="#f6cf85" />
      <path d="M0 0 C10 0 15 7 15 13 C15 21 8 27 0 27 C-8 27 -15 21 -15 13 C-15 7 -10 0 0 0Z" fill="#fbe3b4" />
      <path d="M-15 -11 q4 -4 9 -1 M15 -11 q-4 -4 -9 -1" stroke="#c27f2e" strokeWidth="1.800" fill="none" strokeLinecap="round" />
      <circle cx="-10.500" cy="-4" r="3.500" fill="#2a1a12" />
      <circle cx="10.500" cy="-4" r="3.500" fill="#2a1a12" />
      <circle cx="-9.300" cy="-5.200" r="1.200" fill="#fff" />
      <circle cx="11.700" cy="-5.200" r="1.200" fill="#fff" />
      <path d="M-6.500 4.500 Q0 1.500 6.500 4.500 Q5.500 10.500 0 10.500 T-6.500 4.500Z" fill="#2a1a12" />
      {tongue && <path d="M-5 17 H5 V23 C5 29.500 -5 29.500 -5 23 Z" fill="#ff7f97" stroke="#d6536e" strokeWidth="0.900" />}
      <path d="M0 10.500 V14 M-10 14.500 Q-5 19.500 0 14.500 Q5 19.500 10 14.500" stroke="#2a1a12" strokeWidth="1.700" fill="none" strokeLinecap="round" />
    </g>
  );
}

/** A Chesapeake blue crab around (0,0), about 92 across with the claws up. */
export function CrabShape() {
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      <g stroke="#2a62a8" strokeWidth="4" fill="none">
        <path d="M-22 7 L-37 11 L-43 21 M-20 12 L-33 19 L-36 28 M-15 16 L-24 25 L-25 33" />
        <path d="M22 7 L37 11 L43 21 M20 12 L33 19 L36 28 M15 16 L24 25 L25 33" />
      </g>
      <path d="M-22 -2 L-34 -10 M22 -2 L34 -10" stroke="#2a62a8" strokeWidth="6" />
      <g fill="#3f86cf" stroke="#163f73" strokeWidth="1.500">
        <path d="M-32 -7 C-44 -9 -48 -21 -42 -33 C-39 -29 -37 -26 -37 -22 C-34 -26 -31 -29 -27 -30 C-24 -20 -26 -11 -32 -7Z" />
        <path d="M32 -7 C44 -9 48 -21 42 -33 C39 -29 37 -26 37 -22 C34 -26 31 -29 27 -30 C24 -20 26 -11 32 -7Z" />
      </g>
      <path d="M-42 -33 C-39 -29 -37 -26 -37 -22 M42 -33 C39 -29 37 -26 37 -22" stroke="#e2502f" strokeWidth="3" fill="none" />
      <path d="M-27 -30 C-25 -26 -25 -22 -26 -19 M27 -30 C25 -26 25 -22 26 -19" stroke="#e2502f" strokeWidth="3" fill="none" />
      <path d="M-35 3 L-23 -6 Q0 -16 23 -6 L35 3 Q24 19 0 20 Q-24 19 -35 3Z" fill="#6c8f5a" stroke="#2f4a2a" strokeWidth="1.500" />
      <path d="M-24 0 Q0 -10 24 0 Q12 7 0 6 Q-12 7 -24 0Z" fill="#86a970" />
      <path d="M-9 -9 V-15 M9 -9 V-15" stroke="#2f4a2a" strokeWidth="2.400" />
      <circle cx="-9" cy="-16" r="3" fill={INK} />
      <circle cx="9" cy="-16" r="3" fill={INK} />
      <circle cx="-8" cy="-17" r="1" fill="#fff" />
      <circle cx="10" cy="-17" r="1" fill="#fff" />
      <path d="M-7 11 Q0 16 7 11" stroke="#2f4a2a" strokeWidth="1.900" fill="none" />
    </g>
  );
}

function PawShape({ fill, stroke }: { fill: string; stroke?: string }) {
  return (
    <g fill={fill} stroke={stroke} strokeWidth={stroke ? 3 : undefined}>
      <path d="M0 -2 C9 -2 17 8 15 16 C13 23 5 19 0 19 C-5 19 -13 23 -15 16 C-17 8 -9 -2 0 -2Z" />
      <ellipse cx="-17" cy="-5" rx="5" ry="7.500" transform="rotate(-22 -17 -5)" />
      <ellipse cx="17" cy="-5" rx="5" ry="7.500" transform="rotate(22 17 -5)" />
      <ellipse cx="-6.500" cy="-14" rx="5" ry="8" transform="rotate(-7 -6.500 -14)" />
      <ellipse cx="6.500" cy="-14" rx="5" ry="8" transform="rotate(7 6.500 -14)" />
    </g>
  );
}

const Line = ({ y, size, children, fill = '#fff', w }: { y: number; size: number; children: ReactNode; fill?: string; w?: number }) => (
  <text x="60" y={y} textAnchor="middle" fontFamily={DISPLAY} fontSize={size} fill={fill} textLength={w} lengthAdjust={w ? 'spacingAndGlyphs' : undefined}>
    {children}
  </text>
);

/* ------------------------------- posters ------------------------------- */

export function TeslaCoastPoster({ u }: { u: string }) {
  return (
    <Poster>
      <defs>
        <linearGradient id={`${u}-tc`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ff7a59" />
          <stop offset="0.600" stopColor="#ffc36b" />
          <stop offset="1" stopColor="#ffe4a8" />
        </linearGradient>
      </defs>
      <rect width="120" height="160" fill={`url(#${u}-tc)`} />
      <circle cx="60" cy="72" r="25" fill="#fff0b3" />
      {[62, 69, 77, 86].map((y, i) => (
        <rect key={y} x="30" y={y} width="60" height={1.600 + i * 0.700} fill="#ffbf69" />
      ))}
      <rect y="86" width="120" height="30" fill="#2a7f9e" />
      <path d="M50 90 h20 M44 96 h32 M52 102 h22" stroke="#ffe4a8" strokeWidth="1.600" opacity="0.800" />
      <path d="M0 74 L16 66 L30 80 L38 100 L52 116 H0Z" fill="#8a4a4a" />
      <path d="M0 74 L16 66 L22 84 L14 116 H0Z" fill="#6d3540" />
      <path d="M0 116 H120 V160 H0Z" fill="#3b3444" />
      <path d="M0 116 H120" stroke="#e8dcc4" strokeWidth="2.500" />
      <path d="M4 137 h14 M32 137 h14 M60 137 h14 M88 137 h14" stroke="#ffd45a" strokeWidth="2" />
      <g transform="translate(16 87) scale(0.880)">
        <SedanShape />
      </g>
      <Line y={22} size={14} fill="#6d1f2b" w={98}>
        TAKE THE LONG
      </Line>
      <Line y={37} size={14} fill="#6d1f2b" w={74}>
        WAY HOME
      </Line>
      <Line y={152} size={8} fill="#ffd45a">
        ZERO GAS · ALL VIBES
      </Line>
    </Poster>
  );
}

export function TeslaCyberPoster() {
  return (
    <Poster>
      <rect width="120" height="160" fill="#1b1036" />
      <circle cx="60" cy="74" r="31" fill="#ff5fa2" />
      {[66, 74, 82, 90].map((y, i) => (
        <rect key={y} x="26" y={y} width="68" height={2 + i} fill="#1b1036" />
      ))}
      <path d="M0 98 L20 72 L34 92 L50 78 L62 98Z M58 98 L80 70 L96 88 L108 76 L120 92 V98Z" fill="#3a2168" stroke="#6fe8ff" strokeWidth="0.900" />
      <rect y="98" width="120" height="62" fill="#120a26" />
      <g stroke="#ff5fa2" strokeWidth="0.900" opacity="0.850">
        {[98, 103, 110, 120, 134, 152].map((y) => (
          <path key={y} d={`M0 ${y} H120`} />
        ))}
        {[-60, -30, 0, 30, 60, 90, 120, 150, 180].map((x) => (
          <path key={x} d={`M${60 + (x - 60) * 0.350} 98 L${x} 160`} />
        ))}
      </g>
      <g transform="translate(13 87) scale(0.940)">
        <WedgeShape />
      </g>
      <Line y={25} size={15} fill="#6fe8ff" w={104}>
        CYBERTRUCK
      </Line>
      <Line y={150} size={8.500} fill="#fff">
        BUILT DIFFERENT
      </Line>
    </Poster>
  );
}

export function TeslaSpacePoster({ u }: { u: string }) {
  return (
    <Poster>
      <defs>
        <radialGradient id={`${u}-ts`} cx="0.350" cy="0.300" r="0.800">
          <stop offset="0" stopColor="#7fd0ff" />
          <stop offset="0.600" stopColor="#2b78d6" />
          <stop offset="1" stopColor="#123a80" />
        </radialGradient>
      </defs>
      <rect width="120" height="160" fill="#0a0a1c" />
      {Array.from({ length: 34 }, (_, i) => (
        <circle key={i} cx={(i * 47) % 120} cy={(i * 31) % 160} r={0.500 + (i % 3) * 0.400} fill="#fff" opacity={0.500 + (i % 4) * 0.120} />
      ))}
      <circle cx="88" cy="140" r="52" fill={`url(#${u}-ts)`} />
      <path d="M52 118 q14 -8 26 2 t24 -4 q8 8 -4 14 t-28 4 q-16 -2 -18 -16Z M92 146 q14 -4 22 6 v8 h-26 q-4 -8 4 -14Z" fill="#6fbf73" opacity="0.900" />
      <g transform="translate(12 56) rotate(-14 48 20) scale(0.950)">
        <path d="M3 32 C3 25 8 22 22 21 L34 19 H62 L80 20.500 C91 21.500 97 24 97 31 L95.500 36 H5 Z" fill="#cf1f30" stroke={INK} strokeWidth="1.300" strokeLinejoin="round" />
        <path d="M60 19 L68 9 L71 9.500 L66 19.500Z" fill="#9fd6ee" />
        <circle cx="49" cy="8" r="7.500" fill="#f3f4f7" stroke={INK} strokeWidth="1.100" />
        <path d="M46.500 4 Q56 3 56 8.500 Q55 12 47 12Z" fill="#232c3a" />
        <path d="M41 20 Q41 14.500 49 14.500 T58 20Z" fill="#f3f4f7" stroke={INK} strokeWidth="1.100" />
        <path d="M56 18 L66 13" stroke="#f3f4f7" strokeWidth="3.600" strokeLinecap="round" />
        <Wheel x={22} y={34} r={7.500} />
        <Wheel x={78} y={34} r={7.500} />
      </g>
      <Line y={24} size={16} fill="#ffe27a" w={98}>
        DON&apos;T PANIC
      </Line>
      <Line y={38} size={7} fill="#9fd6ee">
        RANGE: 1.5 BILLION MILES
      </Line>
    </Poster>
  );
}

export function TeslaChargePoster() {
  return (
    <Poster>
      <rect width="120" height="160" fill="#0f2c3f" />
      <path d="M0 104 H120 V160 H0Z" fill="#22303a" />
      <path d="M10 104 L2 160 M45 104 L41 160 M80 104 L84 160 M113 104 L120 160" stroke="#e8edf2" strokeWidth="1.400" opacity="0.550" />
      <circle cx="95" cy="34" r="10" fill="#ffefb0" />
      <circle cx="99" cy="31" r="9" fill="#0f2c3f" />
      {[[12, 46], [30, 58], [58, 48], [76, 56], [108, 60], [44, 40]].map(([x, y]) => (
        <circle key={x} cx={x} cy={y} r="1" fill="#fff" />
      ))}
      {[14, 49, 84].map((x) => (
        <g key={x} transform={`translate(${x} 66) scale(0.860)`}>
          <ChargerShape />
        </g>
      ))}
      <path d="M60 96 C60 116 34 108 32 122" stroke="#111" strokeWidth="2.600" fill="none" />
      <g transform="translate(20 107) scale(0.860)">
        <SedanShape body="#f1f3f6" dark="#aab2be" />
      </g>
      <Line y={22} size={11} fill="#ff5a5f" w={60}>
        FULLY
      </Line>
      <Line y={154} size={11} fill="#ff5a5f" w={92}>
        CHARGED
      </Line>
    </Poster>
  );
}

export function GoldenPoster() {
  return (
    <Poster>
      <rect width="120" height="160" fill="#7cc4b0" />
      <circle cx="60" cy="74" r="49" fill="#fff1cf" />
      <path d="M22 134 C24 106 40 98 60 98 C80 98 96 106 98 134Z" fill="#dc9b3f" />
      <path d="M50 104 q10 8 20 0 l-3 26 h-14Z" fill="#f6cf85" />
      <path d="M36 104 Q60 118 84 104 L82 111 Q60 125 38 111Z" fill="#d6284a" />
      <circle cx="60" cy="119" r="5" fill="#ffd23f" stroke="#a8761a" strokeWidth="1.200" />
      <g transform="translate(60 72) scale(1.150)">
        <GoldenFace />
      </g>
      <rect y="130" width="120" height="30" fill="#d6284a" />
      <Line y={151} size={18} w={96}>
        GOOD DOG
      </Line>
    </Poster>
  );
}

export function GoldenBeachPoster() {
  return (
    <Poster>
      <rect width="120" height="160" fill="#9be0f2" />
      <circle cx="60" cy="54" r="12" fill="#fff3b0" />
      <rect y="76" width="120" height="34" fill="#2f9fbf" />
      <path d="M0 82 q10 -5 20 0 t20 0 t20 0 t20 0 t20 0 t20 0 M0 94 q10 -5 20 0 t20 0 t20 0 t20 0 t20 0 t20 0" stroke="#fff" strokeWidth="1.800" fill="none" opacity="0.850" />
      <path d="M0 108 Q30 100 60 107 T120 104 V160 H0Z" fill="#f6dfa8" />
      {/* running golden */}
      <g>
        <path d="M24 92 C10 84 8 70 16 62 C18 72 24 78 34 82Z" fill="#c9852f" />
        <path d="M28 82 C42 76 66 76 82 82 L88 100 C74 110 44 110 30 102Z" fill="#e2a046" />
        <path d="M34 98 L20 120 L27 122 L43 104Z M42 102 L38 124 H45 L52 104Z M72 102 L84 122 L90 118 L80 98Z M78 96 L100 112 L103 106 L86 90Z" fill="#cf8d35" />
        <path d="M40 104 Q56 114 74 104 L72 98 H42Z" fill="#f4cb80" />
        <g transform="translate(91 72) scale(0.740)">
          <GoldenFace tongue={false} />
        </g>
        <path d="M76 88 L110 84" stroke="#7a5230" strokeWidth="5" strokeLinecap="round" />
        <path d="M100 85 l5 -7" stroke="#7a5230" strokeWidth="3" strokeLinecap="round" />
      </g>
      <path d="M6 126 l5 -3 M14 134 l5 -3" stroke="#d9b974" strokeWidth="2" strokeLinecap="round" />
      <Line y={24} size={12} fill="#1b5f7a" w={66}>
        BEST DAY
      </Line>
      <Line y={38} size={12} fill="#1b5f7a" w={44}>
        EVER
      </Line>
      <Line y={150} size={9} fill="#9a6a24">
        STICK ACQUIRED
      </Line>
    </Poster>
  );
}

export function MississippiPoster() {
  const petal = 'M0 0 C-15 -9 -14 -33 0 -40 C14 -33 15 -9 0 0Z';
  return (
    <Poster>
      <rect width="120" height="160" fill="#f7e6c4" />
      <rect x="5" y="5" width="110" height="150" fill="none" stroke="#2f5d4a" strokeWidth="2" />
      <path d="M7 86 H113 V121 H7Z" fill="#c98a4b" />
      <path d="M7 93 q9 -4 18 0 t18 0 t18 0 t18 0 t18 0 t16 0 M7 105 q9 -4 18 0 t18 0 t18 0 t18 0 t18 0 t16 0" stroke="#e8bd85" strokeWidth="1.700" fill="none" />
      {/* riverboat */}
      <g transform="translate(0 -3)">
        <path d="M58 104 H108 L104 113 H62Z" fill="#a3202f" />
        <rect x="64" y="93" width="38" height="11" fill="#fff" stroke="#5a3b22" strokeWidth="0.900" />
        <rect x="68" y="84" width="29" height="9" fill="#fff" stroke="#5a3b22" strokeWidth="0.900" />
        <path d="M67 98.500 h32 M71 88.500 h23" stroke="#2f5d4a" strokeWidth="2.200" strokeDasharray="2.600 2.200" />
        <path d="M76 84 V68 M88 84 V68" stroke="#2b2233" strokeWidth="3.600" />
        <path d="M77 65 q-6 -7 1 -11 q-4 -6 4 -9 M89 65 q-5 -6 1 -11" stroke="#b9b2a4" strokeWidth="3" fill="none" strokeLinecap="round" />
        <circle cx="58" cy="101" r="9.500" fill="none" stroke="#a3202f" strokeWidth="2.200" />
        <path d="M58 91.500 V110.500 M48.500 101 H67.500 M51.500 94.500 L64.500 107.500 M64.500 94.500 L51.500 107.500" stroke="#a3202f" strokeWidth="1.300" />
      </g>
      {/* magnolia */}
      <path d="M36 74 C14 86 10 70 8 60 C24 54 34 62 36 74Z M40 72 C52 90 66 82 70 72 C60 62 46 62 40 72Z M30 50 C14 46 12 32 16 24 C30 28 36 38 30 50Z" fill="#2f6b4a" />
      <g transform="translate(38 58)" stroke="#d9cbb0" strokeWidth="0.900">
        {[0, 60, 120, 180, 240, 300].map((a) => (
          <path key={a} d={petal} transform={`rotate(${a}) scale(0.720)`} fill="#fffaf0" />
        ))}
        {[30, 150, 270].map((a) => (
          <path key={a} d={petal} transform={`rotate(${a}) scale(0.480)`} fill="#fff" />
        ))}
        <circle r="5" fill="#e6b84a" stroke="#a8761a" />
      </g>
      <Line y={137} size={13} fill="#a3202f" w={98}>
        MISSISSIPPI
      </Line>
      <Line y={149} size={7} fill="#2f5d4a">
        THE MAGNOLIA STATE
      </Line>
    </Poster>
  );
}

export function OleMissPoster() {
  return (
    <Poster>
      <rect width="120" height="160" fill="#14213d" />
      <path d="M0 106 H120 V160 H0Z" fill="#ce1126" />
      <path d="M0 104 H120 V108 H0Z" fill="#fff" />
      <rect x="6" y="6" width="108" height="148" fill="none" stroke="#fff" strokeWidth="1.600" />
      {/* football */}
      <g transform="translate(60 72) rotate(-24)">
        <path d="M-31 0 Q0 -28 31 0 Q0 28 -31 0Z" fill="#8a4b22" stroke="#4a2410" strokeWidth="1.600" />
        <path d="M-22 -7.500 Q-17 0 -22 7.500 M22 -7.500 Q17 0 22 7.500" stroke="#fff" strokeWidth="3" fill="none" />
        <path d="M-10 -3 H10 M-7 -6 V0 M-2.500 -6 V0 M2.500 -6 V0 M7 -6 V0" stroke="#fff" strokeWidth="1.700" />
      </g>
      <text x="60" y="37" textAnchor="middle" fontFamily="Caveat, cursive" fontWeight="700" fontSize="33" fill="#fff" stroke="#ce1126" strokeWidth="2" paintOrder="stroke">
        Ole Miss
      </text>
      <Line y={127} size={19} w={88}>
        REBELS
      </Line>
      <Line y={145} size={9.500}>
        HOTTY TODDY!
      </Line>
    </Poster>
  );
}

export function BlueCrabPoster({ u }: { u: string }) {
  return (
    <Poster>
      <defs>
        <clipPath id={`${u}-md`}>
          <rect width="120" height="38" />
        </clipPath>
      </defs>
      <rect width="120" height="160" fill="#fff4d6" />
      {/* a nod to the state flag: black + gold bars, red + white cross */}
      <g clipPath={`url(#${u}-md)`}>
        <rect width="60" height="38" fill="#f2b81c" />
        {[0, 1, 2].map((i) => (
          <rect key={i} x={i * 20 + 10} width="10" height="38" fill="#17151c" />
        ))}
        <path d="M0 0 H60 L0 38Z" fill="#f2b81c" opacity="0" />
        <path d="M0 -2 L64 34 L58 42 L-6 6Z" fill="#f2b81c" />
        <path d="M0 4 L60 38" stroke="#17151c" strokeWidth="3.500" strokeDasharray="6 5" />
        <rect x="60" width="60" height="38" fill="#fff" />
        <path d="M60 0 H90 V19 H60Z M90 19 H120 V38 H90Z" fill="#c8202f" />
        <path d="M90 5 V33 M74 19 H106" stroke="#c8202f" strokeWidth="6" strokeLinecap="round" />
        <path d="M90 5 V19 H74" stroke="#fff" strokeWidth="6" strokeLinecap="round" fill="none" />
      </g>
      <path d="M0 38 H120" stroke="#17151c" strokeWidth="2" />
      <circle cx="60" cy="86" r="38" fill="#bfe3ee" />
      <path d="M22 98 q9 -4 19 0 t19 0 t19 0 t19 0" stroke="#fff" strokeWidth="2" fill="none" />
      <g transform="translate(60 88) scale(1.080)">
        <CrabShape />
      </g>
      <Line y={138} size={14} fill="#c8202f" w={92}>
        MARYLAND
      </Line>
      <Line y={151} size={9} fill="#17151c">
        BLUE CRAB COUNTRY
      </Line>
    </Poster>
  );
}

/* ------------------------------- toppers ------------------------------- */

export function TeslaSedanTopper() {
  return (
    <Topper shadow={[50, 46]}>
      <g transform="translate(0 53)">
        <SedanShape />
      </g>
    </Topper>
  );
}

export function CybertruckTopper() {
  return (
    <Topper shadow={[50, 46]}>
      <g transform="translate(0 53.500)">
        <WedgeShape />
      </g>
    </Topper>
  );
}

export function ChargerTopper() {
  return (
    <Topper shadow={[52, 34]}>
      <path d="M58 44 C84 40 88 60 78 74 C72 84 86 92 92 88" stroke="#17151c" strokeWidth="4" fill="none" strokeLinecap="round" />
      <path d="M88 82 l9 5 -4 7 -8 -5Z" fill="#17151c" />
      <g transform="translate(29 18) scale(1.380)">
        <ChargerShape />
      </g>
      <circle cx="46" cy="69" r="3" fill="#5dff8a">
        <animate attributeName="opacity" values="1;0.250;1" dur="2.200s" repeatCount="indefinite" />
      </circle>
    </Topper>
  );
}

export function GoldenTopper() {
  return (
    <Topper shadow={[50, 36]}>
      <path d="M74 88 C90 88 95 74 88 64 C86 74 80 78 70 80Z" fill="#c9852f" />
      <path d="M28 96 C24 74 34 58 50 58 C66 58 78 74 74 96Z" fill="#e2a046" />
      <path d="M42 62 H58 L56 94 H45Z" fill="#f6cf85" />
      <path d="M37 72 L35 95 H46 V78 M64 72 L66 95 H55 V78" fill="#dc9b3f" />
      <path d="M33 96 q7 -7 14 0Z M54 96 q7 -7 14 0Z" fill="#f6cf85" stroke="#b9752a" strokeWidth="1" />
      <path d="M34 61 Q50 71 66 61 L65 66 Q50 76 35 66Z" fill="#2f7dd6" />
      <circle cx="50" cy="71.500" r="3.400" fill="#ffd23f" stroke="#a8761a" strokeWidth="0.900" />
      <g transform="translate(50 36) scale(1.080)">
        <GoldenFace />
      </g>
      <circle cx="18" cy="89" r="7" fill="#d9f04a" stroke="#93a821" strokeWidth="1" />
      <path d="M12.500 85 Q18 89 13 94 M23 84 Q18.500 89 24 93" stroke="#fff" strokeWidth="1.400" fill="none" />
    </Topper>
  );
}

export function BlueCrabTopper() {
  return (
    <Topper shadow={[50, 38]}>
      <g transform="translate(50 63) scale(1.020)">
        <CrabShape />
      </g>
    </Topper>
  );
}

/* ------------------------------- hangers ------------------------------- */

const glow = (c: string) => ({ ...full, filter: `drop-shadow(0 0 3px ${c}) drop-shadow(0 0 8px ${c})` });

export function TeslaNeon() {
  return (
    <svg viewBox="0 0 100 100" style={glow('#ff2f4a')}>
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d="M8 60 C8 52 14 49 24 48 C33 37 41 32 53 32 C66 32 73 38 81 47 C90 48 94 51 94 60 H86 M70 60 H32 M16 60 H8" stroke="#ff4a5f" strokeWidth="3.600" />
        <path d="M8 60 C8 52 14 49 24 48 C33 37 41 32 53 32 C66 32 73 38 81 47 C90 48 94 51 94 60 H86 M70 60 H32 M16 60 H8" stroke="#ffe3e6" strokeWidth="1.200" />
        <circle cx="24" cy="61" r="7.500" stroke="#7fe9ff" strokeWidth="3" />
        <circle cx="78" cy="61" r="7.500" stroke="#7fe9ff" strokeWidth="3" />
        <path d="M54 6 L44 20 H52 L48 29 L60 15 H52 Z" stroke="#ffe23d" strokeWidth="2.600" />
      </g>
      <text x="51" y="90" textAnchor="middle" fontFamily={DISPLAY} fontSize="17" fill="none" stroke="#ff4a5f" strokeWidth="1.500" textLength="74" lengthAdjust="spacingAndGlyphs">
        TESLA
      </text>
    </svg>
  );
}

export function PawNeon() {
  return (
    <svg viewBox="0 0 100 100" style={glow('#ffae2f')}>
      <g transform="translate(50 47) scale(1.750)" strokeLinejoin="round">
        <PawShape fill="none" stroke="#ffb84a" />
      </g>
      <text x="50" y="96" textAnchor="middle" fontFamily="Caveat, cursive" fontWeight="700" fontSize="14.500" fill="#7fe9ff">
        who&apos;s a good dog?
      </text>
    </svg>
  );
}
