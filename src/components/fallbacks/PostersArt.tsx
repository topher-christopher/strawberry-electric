/**
 * Built-in poster art for the milestone posters (120×160, 3:4). These are
 * stylized nods drawn from simple shapes — drop the real poster you want into
 * `public/assets/room/posters/<id>.png` and it replaces the drawing.
 */
import type { ReactNode } from 'react';

const full = { width: '100%', height: '100%', display: 'block' } as const;
export const DISPLAY = 'Bungee, Impact, sans-serif';

export function Poster({ children }: { children: ReactNode }) {
  return (
    <svg viewBox="0 0 120 160" style={full} preserveAspectRatio="xMidYMid slice">
      {children}
    </svg>
  );
}

export function starPath(cx: number, cy: number, outer: number, inner: number, points = 5): string {
  const pts: string[] = [];
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = (Math.PI / points) * i - Math.PI / 2;
    pts.push(`${(cx + r * Math.cos(a)).toFixed(2)} ${(cy + r * Math.sin(a)).toFixed(2)}`);
  }
  return `M${pts.join(' L')} Z`;
}

function heartPath(cx: number, cy: number, s: number): string {
  return `M${cx} ${cy + s * 0.9} C${cx - s * 1.4} ${cy - s * 0.1} ${cx - s * 0.7} ${cy - s} ${cx} ${cy - s * 0.35} C${cx + s * 0.7} ${cy - s} ${cx + s * 1.4} ${cy - s * 0.1} ${cx} ${cy + s * 0.9} Z`;
}

/** Pixel sprite from strings ('.' = empty). */
function Sprite({ rows, palette, x, y, size }: { rows: string[]; palette: Record<string, string>; x: number; y: number; size: number }) {
  return (
    <g shapeRendering="crispEdges">
      {rows.flatMap((row, r) =>
        [...row].map((ch, c) => (palette[ch] ? <rect key={`${r}-${c}`} x={x + c * size} y={y + r * size} width={size + 0.04} height={size + 0.04} fill={palette[ch]} /> : null)),
      )}
    </g>
  );
}

/* ------------------------------------------------------------------ */

export function ChristmasPoster({ u }: { u: string }) {
  const snow: [number, number, number][] = [
    [12, 14, 1.2], [30, 30, 0.9], [50, 10, 1.1], [84, 18, 1.3], [104, 34, 1], [18, 52, 1], [100, 60, 1.2], [94, 8, 0.8], [70, 34, 0.7], [10, 82, 0.9], [108, 88, 0.8], [40, 22, 0.6],
  ];
  const ornaments: [number, number, string][] = [
    [53, 52, '#ff3b30'], [67, 68, '#2d8cff'], [46, 76, '#ffcc00'], [75, 88, '#ff3b30'], [57, 94, '#ffcc00'], [40, 99, '#2d8cff'], [83, 101, '#ffcc00'], [62, 81, '#ff3b30'],
  ];
  return (
    <Poster>
      <defs>
        <linearGradient id={`${u}-xm-sky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0d2547" />
          <stop offset="1" stopColor="#1d4a3c" />
        </linearGradient>
      </defs>
      <rect width="120" height="160" fill={`url(#${u}-xm-sky)`} />
      {snow.map(([x, y, r], i) => (
        <circle key={i} cx={x} cy={y} r={r} fill="#fff" opacity="0.85" />
      ))}
      <path d="M0 116 Q30 108 60 114 T120 110 V160 H0Z" fill="#eef5ff" />
      <rect x="56.5" y="102" width="7" height="12" fill="#6b4423" />
      <path d="M60 28 L83 62 H72 L89 85 H76 L95 107 H25 L44 85 H31 L48 62 H37 Z" fill="#2f8f4e" stroke="#1b5a31" strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M45 60 Q60 68 75 58 M36 83 Q60 93 84 81 M30 104 Q60 113 91 101" stroke="#ffe08a" strokeWidth="2" fill="none" strokeDasharray="0.1 3.4" strokeLinecap="round" />
      {ornaments.map(([x, y, c], i) => (
        <circle key={i} cx={x} cy={y} r="2.7" fill={c} stroke="#fff" strokeOpacity="0.5" strokeWidth="0.6" />
      ))}
      <path d={starPath(60, 25, 7.5, 3.2)} fill="#ffd60a" stroke="#fff3b0" strokeWidth="0.8" />
      {/* presents */}
      <rect x="22" y="104" width="17" height="13" rx="1.5" fill="#d62839" />
      <rect x="29" y="104" width="3" height="13" fill="#ffd166" />
      <rect x="22" y="109" width="17" height="3" fill="#ffd166" />
      <path d="M30.5 104c-4-5-8-1-3 0M30.5 104c4-5 8-1 3 0" stroke="#ffd166" strokeWidth="1.4" fill="none" />
      <rect x="82" y="106" width="15" height="11" rx="1.5" fill="#2d6cdf" />
      <rect x="88" y="106" width="3" height="11" fill="#fff" />
      <rect x="82" y="110" width="15" height="2.6" fill="#fff" />
      {/* candy-cane frame */}
      <rect x="3" y="3" width="114" height="154" fill="none" stroke="#fff" strokeWidth="4" />
      <rect x="3" y="3" width="114" height="154" fill="none" stroke="#d62839" strokeWidth="4" strokeDasharray="6 6" />
      <text x="60" y="136" textAnchor="middle" fontFamily={DISPLAY} fontSize="14" fill="#d62839">
        MERRY
      </text>
      <text x="60" y="150" textAnchor="middle" fontFamily={DISPLAY} fontSize="9.5" fill="#1d6b3f" letterSpacing="1">
        &amp; BRIGHT
      </text>
    </Poster>
  );
}

/* ------------------------------------------------------------------ */

const PLUMBER = [
  '...RRRRR..',
  '..RRRRRRRR',
  '..BBBSSKS.',
  '.BSBSSSKSS',
  '.BSBBSSSMS',
  '.BBSSSMMMM',
  '...SSSSSS.',
  '..RROORR..',
  '.RRROORRR.',
  'RRRROOORRR',
  'SSROYOYRSS',
  'SSSOOOOSSS',
  'SSOOOOOOSS',
  '..OOO.OOO.',
  '.BBB...BBB',
  'BBBB..BBBB',
];
const PLUMBER_PAL = { R: '#d82800', B: '#7a4a12', S: '#ffb27c', K: '#111', M: '#3a1e00', O: '#2848d8', Y: '#ffd400' };
const CLOUD = ['..WWW...', '.WWWWWW.', 'WWWWWWWW', '.WWWWWW.'];
const MUSHROOM = ['..RRRR..', '.RWWRRR.', 'RWWRRWWR', 'RRRRRRRR', '.SSSSSS.', '..SSSS..'];

export function MarioBrosPoster() {
  return (
    <Poster>
      <rect width="120" height="160" fill="#6b8cff" />
      <Sprite rows={CLOUD} palette={{ W: '#fff' }} x={10} y={30} size={2.6} />
      <Sprite rows={CLOUD} palette={{ W: '#fff' }} x={80} y={42} size={2.2} />
      <text x="61" y="21" textAnchor="middle" fontFamily={DISPLAY} fontSize="12.5" fill="#1b1b4a">
        MARIO BROS.
      </text>
      <text x="60" y="20" textAnchor="middle" fontFamily={DISPLAY} fontSize="12.5" fill="#fff">
        MARIO BROS.
      </text>
      {/* bricks + ? block */}
      {[6, 38].map((x) => (
        <g key={x}>
          <rect x={x} y="64" width="16" height="16" fill="#c84c0c" stroke="#3a1400" strokeWidth="1" />
          <path d={`M${x} 72 H${x + 16} M${x + 8} 64 V72 M${x + 4} 72 V80 M${x + 12} 72 V80`} stroke="#3a1400" strokeWidth="0.9" />
        </g>
      ))}
      <rect x="22" y="64" width="16" height="16" fill="#f8b800" stroke="#7a3e00" strokeWidth="1.2" />
      {[
        [24, 66],
        [35, 66],
        [24, 77],
        [35, 77],
      ].map(([x, y], i) => (
        <rect key={i} x={x} y={y} width="1.4" height="1.4" fill="#7a3e00" />
      ))}
      <text x="30.6" y="76.6" textAnchor="middle" fontFamily={DISPLAY} fontSize="11" fill="#7a3e00">
        ?
      </text>
      <text x="30" y="76" textAnchor="middle" fontFamily={DISPLAY} fontSize="11" fill="#fff">
        ?
      </text>
      <ellipse cx="30" cy="54" rx="3.4" ry="5" fill="#ffd400" stroke="#a86b00" strokeWidth="1" />
      {/* pipe */}
      <rect x="85" y="104" width="24" height="24" fill="#3cbc3c" stroke="#0a5a0a" strokeWidth="1.2" />
      <rect x="82" y="96" width="30" height="9" fill="#3cbc3c" stroke="#0a5a0a" strokeWidth="1.2" />
      <rect x="88" y="105" width="3" height="23" fill="#9af09a" />
      <rect x="85" y="97" width="3" height="7" fill="#9af09a" />
      <Sprite rows={MUSHROOM} palette={{ R: '#e43b2c', W: '#fff', S: '#f6d7b0' }} x={64} y={116} size={2} />
      <Sprite rows={PLUMBER} palette={PLUMBER_PAL} x={40} y={84} size={2.75} />
      {/* ground */}
      <rect x="0" y="128" width="120" height="32" fill="#c84c0c" />
      {[128, 136, 144, 152].map((y, r) => (
        <g key={y}>
          <line x1="0" x2="120" y1={y} y2={y} stroke="#3a1400" strokeWidth="0.9" />
          {Array.from({ length: 8 }, (_, i) => (
            <line key={i} x1={i * 16 + (r % 2 ? 8 : 0)} x2={i * 16 + (r % 2 ? 8 : 0)} y1={y} y2={y + 8} stroke="#3a1400" strokeWidth="0.9" />
          ))}
        </g>
      ))}
    </Poster>
  );
}

/* ------------------------------------------------------------------ */

export function SonicPoster({ u }: { u: string }) {
  const bumpers: [number, number, number, string][] = [
    [30, 52, 13, '#ff3b6b'],
    [90, 46, 13, '#ffd400'],
    [62, 28, 9, '#38d97a'],
  ];
  return (
    <Poster>
      <defs>
        <linearGradient id={`${u}-so-table`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#16105a" />
          <stop offset="1" stopColor="#5a1d8f" />
        </linearGradient>
        <radialGradient id={`${u}-so-ball`} cx="0.38" cy="0.32" r="0.75">
          <stop offset="0" stopColor="#6fb4ff" />
          <stop offset="0.6" stopColor="#1f50d8" />
          <stop offset="1" stopColor="#0d2a7a" />
        </radialGradient>
      </defs>
      <rect width="120" height="160" fill={`url(#${u}-so-table)`} />
      {/* rails */}
      <path d="M6 128 V40 Q6 6 60 6 Q114 6 114 40 V128" fill="none" stroke="#5fe4ff" strokeWidth="3" />
      <path d="M12 96 L34 112 M108 96 L86 112" stroke="#5fe4ff" strokeWidth="3" strokeLinecap="round" />
      {bumpers.map(([x, y, r, c]) => (
        <g key={c}>
          <circle cx={x} cy={y} r={r} fill={c} stroke="#fff" strokeWidth="2" />
          <path d={starPath(x, y, r * 0.55, r * 0.24)} fill="#fff" />
        </g>
      ))}
      {[[20, 24], [102, 22], [16, 74], [104, 72], [44, 40]].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="3" fill="none" stroke="#ffd400" strokeWidth="1.8" />
      ))}
      {/* speed trail into the spin-dash ball */}
      <path d="M22 106 Q30 88 46 82 M28 114 Q40 98 50 94 M40 118 Q46 108 56 104" stroke="#9fd4ff" strokeWidth="2.4" fill="none" strokeLinecap="round" />
      <g stroke="#0d2a7a" strokeWidth="1.2" strokeLinejoin="round">
        <path d="M66 58 L72 70 L88 66 L84 80 L98 88 L84 92 L88 108 L74 102 L66 114 L60 101 L44 104 L50 90 L38 80 L53 76 L52 62 L62 70 Z" fill="#1f50d8" />
        <circle cx="68" cy="86" r="19" fill={`url(#${u}-so-ball)`} />
      </g>
      <path d="M57 80 Q68 66 80 80 M56 92 Q68 104 80 92" stroke="#bfe0ff" strokeWidth="2.6" fill="none" strokeLinecap="round" />
      <ellipse cx="76" cy="84" rx="5" ry="6.5" fill="#fff" />
      <circle cx="77.4" cy="85" r="2.6" fill="#111" />
      <ellipse cx="72" cy="95" rx="7" ry="4" fill="#f6d0a4" />
      {/* flippers */}
      <path d="M26 116 Q28 110 34 112 L55 124 Q56 128 52 128 L28 122 Z" fill="#ff3b4f" stroke="#fff" strokeWidth="1.4" />
      <path d="M94 116 Q92 110 86 112 L65 124 Q64 128 68 128 L92 122 Z" fill="#ff3b4f" stroke="#fff" strokeWidth="1.4" />
      <text x="60" y="143" textAnchor="middle" fontFamily={DISPLAY} fontSize="15" fill="#fff" stroke="#0d2a7a" strokeWidth="1.6" paintOrder="stroke">
        SONIC
      </text>
      <text x="60" y="156" textAnchor="middle" fontFamily={DISPLAY} fontSize="12" fill="#ffd400" stroke="#7a1030" strokeWidth="1.4" paintOrder="stroke" letterSpacing="1">
        PINBALL
      </text>
    </Poster>
  );
}

/* ------------------------------------------------------------------ */

function Goat({ x, y, s = 1, flip = false, coat = '#fff', patch }: { x: number; y: number; s?: number; flip?: boolean; coat?: string; patch?: string }) {
  const line = '#7a6656';
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -s : s} ${s})`} strokeLinejoin="round">
      {[-11, -5, 6, 12].map((lx) => (
        <g key={lx}>
          <rect x={lx - 1.8} y="4" width="3.6" height="14" rx="1.5" fill={coat} stroke={line} strokeWidth="0.8" />
          <rect x={lx - 1.8} y="16" width="3.6" height="2.4" rx="0.8" fill="#4a3a30" />
        </g>
      ))}
      <path d="M-16 -2 q-5 -3 -3 -8" stroke={line} strokeWidth="1.6" fill="none" strokeLinecap="round" />
      <ellipse cx="0" cy="0" rx="17" ry="10" fill={coat} stroke={line} strokeWidth="0.9" />
      {patch && <path d="M-6 -9 Q4 -11 8 -4 Q2 4 -8 2 Q-12 -4 -6 -9 Z" fill={patch} />}
      <path d="M10 -4 Q14 -12 18 -14 L22 -8 Q18 -2 14 2 Z" fill={coat} stroke={line} strokeWidth="0.8" />
      <ellipse cx="20" cy="-16" rx="8.5" ry="7.5" fill={coat} stroke={line} strokeWidth="0.9" />
      <ellipse cx="25" cy="-12.5" rx="5" ry="4" fill="#fde2d6" />
      <ellipse cx="12" cy="-18" rx="6" ry="2.5" transform="rotate(-25 12 -18)" fill={patch ?? coat} stroke={line} strokeWidth="0.8" />
      <ellipse cx="17" cy="-23" rx="1.4" ry="2.4" fill="#e9dccb" stroke={line} strokeWidth="0.5" />
      <ellipse cx="22" cy="-23.5" rx="1.4" ry="2.4" fill="#e9dccb" stroke={line} strokeWidth="0.5" />
      <circle cx="22" cy="-17" r="1.5" fill="#2b2233" />
      <circle cx="22.5" cy="-17.6" r="0.5" fill="#fff" />
      <ellipse cx="27.5" cy="-13" rx="1.1" ry="0.8" fill="#f28aa0" />
    </g>
  );
}

export function BabyGoatsPoster() {
  return (
    <Poster>
      <rect width="120" height="160" fill="#c4e9ff" />
      <circle cx="100" cy="24" r="11" fill="#ffe066" />
      <path d="M0 98 Q40 78 80 94 T120 88 V160 H0 Z" fill="#a3dc84" />
      <path d="M0 116 Q50 102 120 118 V160 H0 Z" fill="#7cc35e" />
      {[
        [12, 126, '#fff'],
        [26, 136, '#ff9fc0'],
        [96, 130, '#fff'],
        [108, 140, '#ffe066'],
        [70, 140, '#ff9fc0'],
      ].map(([x, y, c], i) => (
        <circle key={i} cx={x as number} cy={y as number} r="1.8" fill={c as string} />
      ))}
      {[
        [62, 50, 4],
        [74, 40, 3],
        [52, 38, 2.6],
      ].map(([x, y, sz], i) => (
        <path key={i} d={heartPath(x, y, sz)} fill="#ff6f91" />
      ))}
      <Goat x={38} y={98} />
      <Goat x={92} y={92} s={0.78} flip coat="#fff7ee" patch="#b07a4f" />
      <rect x="12" y="132" width="96" height="18" rx="9" fill="#fff" />
      <text x="60" y="145" textAnchor="middle" fontFamily={DISPLAY} fontSize="10.5" fill="#ff6f91">
        BABY GOATS
      </text>
    </Poster>
  );
}

/* ------------------------------------------------------------------ */

export function MarioPartyPoster({ u }: { u: string }) {
  const spaces = Array.from({ length: 9 }, (_, i) => {
    const x = 10 + i * 12.5;
    return { x, y: 118 + Math.sin(i * 0.9) * 6, c: ['#2f7dff', '#ff3b4f', '#2f7dff', '#36c45a'][i % 4] };
  });
  const confetti: [number, number, string, number][] = [
    [12, 20, '#ffd23f', 20], [30, 44, '#36c45a', -30], [100, 18, '#ff3b4f', 45], [108, 96, '#5fe4ff', -10], [16, 92, '#ff8bd8', 60], [50, 14, '#5fe4ff', 15], [88, 82, '#ffd23f', -40],
  ];
  const title = 'PARTY';
  const colors = ['#ff3b4f', '#ffd23f', '#36c45a', '#2f7dff', '#ff8bd8'];
  return (
    <Poster>
      <defs>
        <linearGradient id={`${u}-mp-bg`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2a1a8f" />
          <stop offset="1" stopColor="#8b2fe0" />
        </linearGradient>
      </defs>
      <rect width="120" height="160" fill={`url(#${u}-mp-bg)`} />
      {Array.from({ length: 12 }, (_, i) => (
        <path key={i} d={`M60 62 L${60 + 120 * Math.cos((i * Math.PI) / 6)} ${62 + 120 * Math.sin((i * Math.PI) / 6)} L${60 + 120 * Math.cos(((i + 0.5) * Math.PI) / 6)} ${62 + 120 * Math.sin(((i + 0.5) * Math.PI) / 6)} Z`} fill="#fff" opacity="0.07" />
      ))}
      {confetti.map(([x, y, c, r], i) => (
        <rect key={i} x={x} y={y} width="5" height="2.4" fill={c} transform={`rotate(${r} ${x} ${y})`} />
      ))}
      {/* the die */}
      <g transform="rotate(-10 52 64)">
        <path d="M34 50 L46 42 H74 L62 50 Z" fill="#ffffff" stroke="#2a1a8f" strokeWidth="1.4" strokeLinejoin="round" />
        <path d="M62 50 L74 42 V70 L62 78 Z" fill="#cfd0ea" stroke="#2a1a8f" strokeWidth="1.4" strokeLinejoin="round" />
        <rect x="34" y="50" width="28" height="28" fill="#f2f2fb" stroke="#2a1a8f" strokeWidth="1.4" />
        {[
          [41, 57],
          [55, 57],
          [48, 64],
          [41, 71],
          [55, 71],
        ].map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r="2.6" fill="#ff3b4f" />
        ))}
        <circle cx="68" cy="56" r="1.6" fill="#ff3b4f" />
        <circle cx="68" cy="65" r="1.6" fill="#ff3b4f" />
        <ellipse cx="60" cy="46" rx="2.4" ry="1.2" fill="#ff3b4f" />
      </g>
      <path d={starPath(94, 38, 13, 5.6)} fill="#ffd23f" stroke="#fff6b0" strokeWidth="1.2" strokeLinejoin="round" />
      <path d={starPath(22, 66, 5, 2.2)} fill="#ffd23f" />
      <path d={starPath(104, 70, 4, 1.8)} fill="#ffd23f" />
      {/* board spaces */}
      <path d={`M${spaces.map((p) => `${p.x} ${p.y}`).join(' L')}`} stroke="#fff" strokeOpacity="0.5" strokeWidth="2" fill="none" strokeDasharray="2 3" />
      {spaces.map((p, i) => (
        <circle key={i} cx={p.x} cy={p.y} r="4.6" fill={p.c} stroke="#fff" strokeWidth="1.3" />
      ))}
      <text x="60" y="140" textAnchor="middle" fontFamily={DISPLAY} fontSize="11" fill="#fff" letterSpacing="2">
        MARIO
      </text>
      <text x="60" y="155" textAnchor="middle" fontFamily={DISPLAY} fontSize="15" stroke="#1b0f5c" strokeWidth="1.6" paintOrder="stroke">
        {[...title].map((ch, i) => (
          <tspan key={i} fill={colors[i % colors.length]}>
            {ch}
          </tspan>
        ))}
      </text>
    </Poster>
  );
}

/* ------------------------------------------------------------------ */

export function WaluigiPoster() {
  return (
    <Poster>
      <rect width="120" height="160" fill="#2b0f45" />
      {[18, 52, 86].map((x, i) => (
        <path key={i} d={`M${x} 0 l10 20 l-8 4 l12 22 l-8 4 l14 26`} stroke="#4b1d75" strokeWidth="5" fill="none" strokeLinejoin="round" />
      ))}
      <text x="22" y="30" fontFamily={DISPLAY} fontSize="19" fill="#ffd400" stroke="#2b0f45" strokeWidth="1.5" paintOrder="stroke" transform="rotate(-9 22 30)">
        WAH!
      </text>
      {/* cap */}
      <path d="M24 82 Q22 44 60 41 Q98 44 96 82 Z" fill="#6b2fa3" stroke="#1a0730" strokeWidth="1.6" />
      <path d="M36 50 Q48 44 58 44" stroke="#9a62d4" strokeWidth="3" fill="none" strokeLinecap="round" />
      <circle cx="60" cy="62" r="11.5" fill="#ffd400" stroke="#1a0730" strokeWidth="1.2" />
      <path d="M53.5 55 H67 V59.4 H58.2 V70 H53.5 Z" fill="#6b2fa3" />
      <path d="M12 84 Q60 70 108 84 Q102 95 60 92 Q18 95 12 84 Z" fill="#4e1f7a" stroke="#1a0730" strokeWidth="1.6" />
      {/* face */}
      <path d="M43 96 L55 93 M77 96 L65 93" stroke="#1a0730" strokeWidth="2.4" strokeLinecap="round" />
      <ellipse cx="50" cy="101" rx="4" ry="5.4" fill="#fff" stroke="#1a0730" strokeWidth="1" />
      <ellipse cx="70" cy="101" rx="4" ry="5.4" fill="#fff" stroke="#1a0730" strokeWidth="1" />
      <circle cx="51.2" cy="102" r="1.9" fill="#1a0730" />
      <circle cx="68.8" cy="102" r="1.9" fill="#1a0730" />
      <path d="M37 118 L43 111 L49 116 L54 111 L60 115 L66 111 L71 116 L77 111 L83 118 Q60 125 37 118 Z" fill="#1a1a1a" />
      <path d="M55.5 101 Q63.5 100 66 109 Q68.5 119 65.5 130 Q58.5 121 55 110 Z" fill="#f4a3a8" stroke="#b85c64" strokeWidth="1.1" strokeLinejoin="round" />
      <path d="M58 104 Q61 104 62 108" stroke="#fff" strokeOpacity="0.55" strokeWidth="1.1" fill="none" strokeLinecap="round" />
      <text x="60" y="150" textAnchor="middle" fontFamily={DISPLAY} fontSize="13" fill="#ffd400" stroke="#1a0730" strokeWidth="1.4" paintOrder="stroke" letterSpacing="1">
        WALUIGI
      </text>
    </Poster>
  );
}

/* ------------------------------------------------------------------ */

function Barrel({ x, y, label }: { x: number; y: number; label?: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d="M2 0 Q-2 17 2 34 H32 Q36 17 32 0 Z" fill="#a0642d" stroke="#4a2a10" strokeWidth="1.2" />
      {[9, 17, 25].map((sx) => (
        <path key={sx} d={`M${sx} 1 Q${sx + (sx - 17) * 0.15} 17 ${sx} 33`} stroke="#7a4a1e" strokeWidth="0.9" fill="none" />
      ))}
      <rect x="0.6" y="5" width="32.8" height="3.4" fill="#3b3b40" />
      <rect x="0.6" y="25.6" width="32.8" height="3.4" fill="#3b3b40" />
      {label && (
        <text x="17" y="21.5" textAnchor="middle" fontFamily={DISPLAY} fontSize="10" fill="#d62828" stroke="#4a2a10" strokeWidth="0.6" paintOrder="stroke">
          {label}
        </text>
      )}
    </g>
  );
}

export function DkJamboreePoster({ u }: { u: string }) {
  const flags = ['#ff3b4f', '#ffd23f', '#36c45a', '#2f7dff', '#ff8bd8', '#ff9500', '#5fe4ff', '#ffd23f'];
  return (
    <Poster>
      <defs>
        <linearGradient id={`${u}-dk-bg`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0d3a1b" />
          <stop offset="1" stopColor="#2e7d32" />
        </linearGradient>
      </defs>
      <rect width="120" height="160" fill={`url(#${u}-dk-bg)`} />
      <path d="M60 18 L24 128 H96 Z" fill="#ffe680" opacity="0.12" />
      {[
        [-6, 40, -30],
        [124, 54, 30],
        [-4, 110, -60],
        [126, 116, 60],
      ].map(([x, y, r], i) => (
        <ellipse key={i} cx={x} cy={y} rx="28" ry="9" fill="#1b5e20" transform={`rotate(${r} ${x} ${y})`} />
      ))}
      <path d="M0 10 Q60 26 120 10" stroke="#f3e2c0" strokeWidth="1" fill="none" />
      {flags.map((c, i) => {
        const x = 7 + i * 15;
        const y = 10 + Math.sin((i / 7) * Math.PI) * 11;
        return <path key={i} d={`M${x - 5} ${y} L${x + 5} ${y} L${x} ${y + 9} Z`} fill={c} />;
      })}
      <Barrel x={22} y={92} />
      <Barrel x={60} y={92} />
      <Barrel x={41} y={58} label="DK" />
      {/* bananas */}
      <g transform="translate(96 108) rotate(-15)" stroke="#a87400" strokeWidth="0.9" strokeLinejoin="round">
        {[-8, 0, 8].map((dx, i) => (
          <path key={i} d={`M${dx} -12 Q${dx - 9} 0 ${dx + 2} 14 Q${dx - 4} 0 ${dx + 3} -12 Z`} fill="#ffd84d" transform={`rotate(${(i - 1) * 16} 0 -12)`} />
        ))}
        <rect x="-3" y="-17" width="6" height="6" rx="1.5" fill="#6b4a12" />
      </g>
      <path d={`M14 40 l2 4 4.5.6-3.3 3 .8 4.4-4-2.2-4 2.2.8-4.4-3.3-3 4.5-.6z`} fill="#ffd23f" />
      <path d={`M104 34 l1.4 3 3.2.4-2.4 2.2.6 3.2-2.8-1.6-2.8 1.6.6-3.2-2.4-2.2 3.2-.4z`} fill="#ffd23f" />
      <text x="60" y="140" textAnchor="middle" fontFamily={DISPLAY} fontSize="8.5" fill="#fff" letterSpacing="1.5">
        DONKEY KONG
      </text>
      <text x="60" y="154" textAnchor="middle" fontFamily={DISPLAY} fontSize="13" fill="#ffd84d" stroke="#5a3815" strokeWidth="1.4" paintOrder="stroke">
        JAMBOREE
      </text>
    </Poster>
  );
}

/* ------------------------------------------------------------------ */

function Palm({ x, y = 0, s = 1, flip = false }: { x: number; y?: number; s?: number; flip?: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -s : s} ${s})`} fill="#170c08">
      <path d="M0 130 Q4 100 12 76 L15 77 Q8 102 5 130 Z" />
      {[-60, -25, 10, 40, 75].map((a, i) => (
        <path key={i} d="M13 76 Q28 66 40 74 Q28 70 13 78 Z" transform={`rotate(${a} 13 76)`} />
      ))}
    </g>
  );
}

export function JurassicParkPoster({ u }: { u: string }) {
  return (
    <Poster>
      <defs>
        <linearGradient id={`${u}-jp-sky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2f1a40" />
          <stop offset="0.48" stopColor="#d4480f" />
          <stop offset="0.78" stopColor="#ffb347" />
        </linearGradient>
      </defs>
      <rect width="120" height="160" fill={`url(#${u}-jp-sky)`} />
      <circle cx="60" cy="74" r="34" fill="#ffe08a" opacity="0.95" />
      <circle cx="60" cy="74" r="40" fill="none" stroke="#ffe08a" strokeOpacity="0.25" strokeWidth="5" />
      {/* T. rex silhouette, mid-roar against the sun */}
      <path
        d="M50 46 L38 43 L27 45 L21 48 L24 51 L36 54 L24 57 L23 60 L38 62 L46 66 L50 74 L52 76 L47 80 L49 81.5 L55 78 L60 84 L62 88 L58 100 L51 103 L63 103 L66 92 L70 90 L72 92 L75 101 L69 104 L82 104 L82 90 L86 84 L116 66 L88 71 L75 65 L62 57 L54 50 Z"
        fill="#170c08"
        strokeLinejoin="round"
      />
      <circle cx="40" cy="47" r="1.1" fill="#ffb347" />
      <Palm x={-6} y={52} s={0.62} />
      <Palm x={126} y={52} s={0.62} flip />
      <path d="M0 108 Q8 100 16 106 Q24 98 32 105 Q42 99 50 106 Q60 100 70 106 Q80 99 90 105 Q100 98 108 105 Q114 100 120 104 V160 H0 Z" fill="#170c08" />
      <text x="60" y="140" textAnchor="middle" fontFamily={DISPLAY} fontSize="13" fill="#ffcf33" stroke="#7a1d0c" strokeWidth="1" paintOrder="stroke" letterSpacing="0.5">
        JURASSIC
      </text>
      <text x="60" y="154.5" textAnchor="middle" fontFamily={DISPLAY} fontSize="13" fill="#ffcf33" stroke="#7a1d0c" strokeWidth="1" paintOrder="stroke" letterSpacing="3">
        PARK
      </text>
    </Poster>
  );
}

/* ------------------------------------------------------------------ */

export function Poster487() {
  return (
    <Poster>
      <rect width="120" height="160" fill="#f3ead7" />
      <rect x="6" y="6" width="108" height="148" fill="none" stroke="#2b2233" strokeWidth="1.2" />
      <rect x="9" y="9" width="102" height="142" fill="none" stroke="#2b2233" strokeWidth="0.5" />
      <text x="63" y="99" textAnchor="middle" fontFamily={DISPLAY} fontSize="46" textLength="94" lengthAdjust="spacingAndGlyphs" fill="#2f5d8a">
        487
      </text>
      <text x="60" y="96" textAnchor="middle" fontFamily={DISPLAY} fontSize="46" textLength="94" lengthAdjust="spacingAndGlyphs" fill="#ff3d6e">
        487
      </text>
    </Poster>
  );
}
