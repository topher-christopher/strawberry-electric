/**
 * The SpongeBob and Bikini Bottom posters (120×160). Simple fan drawings —
 * drop real art into `public/assets/room/posters/<id>.png` to replace them.
 */
import { Poster, DISPLAY, starPath } from './PostersArt';
import { SERIF } from './PostersTravel';

/* ------------------------------------------------------------------ */
/* Shared pieces                                                       */
/* ------------------------------------------------------------------ */

const PETAL_COLORS = ['#ff8fb8', '#b7e35a', '#ffd23f', '#c79bff', '#7ee8d2', '#ffa45c'];

/** One of the puffy outlined flowers in the sky. */
export function SkyFlower({ x, y, r, color }: { x: number; y: number; r: number; color: string }) {
  return (
    <g transform={`translate(${x} ${y})`} fill="none" stroke={color} strokeWidth={r * 0.2}>
      {[0, 1, 2, 3, 4].map((i) => (
        <circle key={i} cx={Math.cos((i / 5) * Math.PI * 2) * r * 0.62} cy={Math.sin((i / 5) * Math.PI * 2) * r * 0.62} r={r * 0.44} />
      ))}
      <circle r={r * 0.26} fill={color} stroke="none" />
    </g>
  );
}

function FlowerSky({ flowers }: { flowers: [number, number, number][] }) {
  return (
    <>
      <rect width="120" height="160" fill="#6fcdf0" />
      {flowers.map(([x, y, r], i) => (
        <SkyFlower key={i} x={x} y={y} r={r} color={PETAL_COLORS[i % PETAL_COLORS.length]} />
      ))}
    </>
  );
}

/** The sponge himself, drawn around (0, 0) in roughly a 44×58 box. */
function Sponge({ x, y, s = 1, tilt = 0 }: { x: number; y: number; s?: number; tilt?: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${tilt}) scale(${s})`} stroke="#5a4a10" strokeWidth="1">
      {/* legs and shoes */}
      <path d="M-9 22 V32 M9 22 V32" stroke="#f7e23c" strokeWidth="3.4" />
      <path d="M-15 34 q6 -5 9 0 Z M6 34 q6 -5 9 0 Z" fill="#1d1a14" />
      {/* body */}
      <path d="M-21 -26 Q-14 -30 -7 -26 Q0 -30 7 -26 Q14 -30 21 -26 Q18 -19 21 -12 Q18 -5 20 2 L18 10 H-18 L-20 2 Q-18 -5 -21 -12 Q-18 -19 -21 -26 Z" fill="#f7e23c" />
      {[[-15, -19, 2.6], [15, -17, 2], [-16, 2, 1.8], [15, 3, 2.4], [-12, -8, 1.4]].map(([hx, hy, r], i) => (
        <ellipse key={i} cx={hx} cy={hy} rx={r} ry={r * 0.8} fill="#cbbd2a" stroke="none" />
      ))}
      <rect x="-18" y="10" width="36" height="5" fill="#fff" />
      <rect x="-18" y="15" width="36" height="9" fill="#8a5a28" />
      <path d="M-14 18 h5 M-3 18 h6 M9 18 h5" stroke="#1d1a14" strokeWidth="1.8" />
      <path d="M-2.600 10 H2.600 L3.600 18 L0 21 L-3.600 18 Z" fill="#d62828" />
      {/* face */}
      <circle cx="-6.600" cy="-13" r="7" fill="#fff" />
      <circle cx="6.600" cy="-13" r="7" fill="#fff" />
      <circle cx="-5.600" cy="-12.600" r="3.200" fill="#4fb3e8" />
      <circle cx="5.600" cy="-12.600" r="3.200" fill="#4fb3e8" />
      <circle cx="-5.600" cy="-12.600" r="1.400" fill="#111" stroke="none" />
      <circle cx="5.600" cy="-12.600" r="1.400" fill="#111" stroke="none" />
      <path d="M-9 -20.500 l-1.600 -3 M-5 -20.500 v-3.400 M5 -20.500 v-3.400 M9 -20.500 l1.600 -3" fill="none" />
      <path d="M-13 -3 Q0 11 13 -3" fill="#7a1f14" />
      <path d="M-5.400 1.400 h4.600 v4.600 h-4.600 Z M0.800 1.400 h4.600 v4.600 h-4.600 Z" fill="#fff" />
      <path d="M-1.600 -9 q1.600 5 4 2" fill="#f7e23c" />
    </g>
  );
}

function Banner({ y, h, fill, children }: { y: number; h: number; fill: string; children: React.ReactNode }) {
  return (
    <g>
      <rect y={y} width="120" height={h} fill={fill} />
      {children}
    </g>
  );
}

function Label({ y, size, fill, text, font = DISPLAY, stroke, fit }: { y: number; size: number; fill: string; text: string; font?: string; stroke?: string; fit?: number }) {
  return (
    <text x="60" y={y} textAnchor="middle" fontFamily={font} fontSize={size} fill={fill} stroke={stroke} strokeWidth={stroke ? size * 0.18 : undefined} paintOrder="stroke" textLength={fit} lengthAdjust={fit ? 'spacingAndGlyphs' : undefined}>
      {text}
    </text>
  );
}

/* ------------------------------------------------------------------ */
/* SpongeBob moments                                                   */
/* ------------------------------------------------------------------ */

export function SkyFlowersPoster() {
  return (
    <Poster>
      <FlowerSky flowers={[[18, 22, 15], [92, 34, 19], [26, 66, 11], [104, 86, 13], [14, 106, 16], [64, 52, 8], [96, 128, 11], [50, 14, 7]]} />
      <path d="M0 132 Q30 122 60 130 T120 126 V160 H0 Z" fill="#f2d98a" />
      <Sponge x={60} y={96} s={1.15} tilt={-4} />
      <Label y={151} size={13} fill="#ffe13d" stroke="#1d4a8a" text="SPONGEBOB" fit={102} />
    </Poster>
  );
}

export function BalloonDayPoster() {
  return (
    <Poster>
      <rect width="120" height="160" fill="#bfe9ff" />
      {[
        [26, 52, '#e23b3b'],
        [50, 40, '#ffd23f'],
        [76, 44, '#39b54a'],
        [98, 58, '#c79bff'],
        [62, 62, '#ff8fb8'],
      ].map(([x, y, c], i) => (
        <g key={i}>
          <path d={`M${x} ${(y as number) + 15} Q${((x as number) + 62) / 2} 92 66 108`} stroke="#4a4a55" strokeWidth="0.7" fill="none" />
          <ellipse cx={x as number} cy={y as number} rx="12" ry="15" fill={c as string} stroke="#00000040" />
          <ellipse cx={(x as number) - 4} cy={(y as number) - 5} rx="3" ry="5" fill="#fff" opacity="0.55" />
        </g>
      ))}
      <Sponge x={48} y={104} s={0.95} />
      <Banner y={0} h={24} fill="#e23b3b">
        <Label y={17} size={12} fill="#fff" text="FREE BALLOON" fit={106} />
      </Banner>
      <Banner y={138} h={22} fill="#e23b3b">
        <Label y={154} size={14} fill="#ffe13d" text="DAY!" />
      </Banner>
    </Poster>
  );
}

export function FryCookPoster() {
  return (
    <Poster>
      <rect width="120" height="160" fill="#14407a" />
      {Array.from({ length: 12 }, (_, i) => {
        const a = (i / 12) * Math.PI * 2;
        return <path key={i} d={`M60 76 L${60 + 120 * Math.cos(a)} ${76 + 120 * Math.sin(a)} L${60 + 120 * Math.cos(a + 0.24)} ${76 + 120 * Math.sin(a + 0.24)} Z`} fill="#1f5aa8" />;
      })}
      {/* crossed spatulas behind a flaming grill torch */}
      {[-34, 34].map((a) => (
        <g key={a} transform={`rotate(${a} 60 82)`}>
          <rect x="57.500" y="58" width="5" height="52" rx="2" fill="#8a5428" />
          <path d="M49 34 H71 L68 60 H52 Z" fill="#d7dae2" stroke="#5a5f6b" />
          <path d="M55 40 V53 M60 40 V53 M65 40 V53" stroke="#5a5f6b" strokeWidth="1.400" />
        </g>
      ))}
      <path d="M60 30 C74 46 80 56 72 68 C68 76 52 76 48 68 C42 58 50 52 52 44 C56 52 58 50 60 30 Z" fill="#ff7a1a" />
      <path d="M60 50 C68 58 68 68 60 71 C52 68 52 60 60 50 Z" fill="#ffd23f" />
      <path d="M44 72 H76 L68 108 H52 Z" fill="#ffd23f" stroke="#8a6a00" strokeWidth="1.400" />
      <path d={starPath(60, 88, 9, 4)} fill="#fff4de" />
      <Label y={128} size={15} fill="#ffe13d" stroke="#0a2348" text="FRY COOK" fit={100} />
      <Label y={149} size={20} fill="#fff" stroke="#0a2348" text="GAMES" fit={92} />
      <Label y={16} size={8} fill="#bfe0ff" text="BIKINI BOTTOM" />
    </Poster>
  );
}

export function ImaginationPoster() {
  const bands = ['#ff3b4f', '#ff9500', '#ffd23f', '#36c45a', '#2f9bff', '#8b5cff'];
  return (
    <Poster>
      <rect width="120" height="160" fill="#14102e" />
      {[[14, 18], [34, 38], [96, 22], [104, 52], [60, 14], [22, 62], [78, 34]].map(([x, y], i) => (
        <path key={i} d={starPath(x, y, 3 + (i % 3), 1.2, 4)} fill="#fff4c2" />
      ))}
      {bands.map((c, i) => (
        <path key={c} d={`M${12 + i * 4.600} 98 A${48 - i * 4.600} ${48 - i * 4.600} 0 0 1 ${108 - i * 4.600} 98`} fill="none" stroke={c} strokeWidth="4.800" />
      ))}
      {/* two hands holding the ends */}
      {[22, 98].map((x) => (
        <g key={x}>
          <ellipse cx={x} cy="100" rx="10" ry="8" fill="#f7e23c" stroke="#5a4a10" />
          <path d={`M${x - 6} 95 v-6 M${x - 1} 93 v-7 M${x + 4} 94 v-6`} stroke="#f7e23c" strokeWidth="3.400" strokeLinecap="round" />
        </g>
      ))}
      <Sponge x={60} y={104} s={0.78} />
      <Label y={150} size={13} fill="#fff" stroke="#8b5cff" text="IMAGINATION" fit={106} />
    </Poster>
  );
}

function Jelly({ x, y, s, tilt = 0 }: { x: number; y: number; s: number; tilt?: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${tilt}) scale(${s})`}>
      {[-9, -3, 3, 9].map((dx) => (
        <path key={dx} d={`M${dx} 2 q-5 7 0 13 q5 6 0 12`} stroke="#ff7ac0" strokeWidth="2.400" fill="none" strokeLinecap="round" />
      ))}
      <path d="M-16 4 Q-17 -16 0 -16 Q17 -16 16 4 Q8 0 0 4 Q-8 0 -16 4 Z" fill="#ff9fd6" stroke="#c2447f" strokeWidth="1.200" />
      {[[-8, -7], [2, -11], [8, -4], [-2, -3]].map(([cx, cy], i) => (
        <circle key={i} cx={cx} cy={cy} r="2" fill="#d6479a" />
      ))}
    </g>
  );
}

export function JellyfishPoster() {
  return (
    <Poster>
      <rect width="120" height="160" fill="#4fb8d8" />
      <path d="M0 106 Q30 82 62 108 T120 96 V160 H0 Z" fill="#8ac94f" />
      <path d="M0 124 Q40 106 72 128 T120 120 V160 H0 Z" fill="#5fa83a" />
      <Jelly x={30} y={52} s={1.1} tilt={-12} />
      <Jelly x={88} y={40} s={0.85} tilt={14} />
      <Jelly x={78} y={86} s={1.25} tilt={-6} />
      <Jelly x={22} y={100} s={0.6} />
      {/* the net */}
      <path d="M46 128 L70 94" stroke="#8a5428" strokeWidth="3" strokeLinecap="round" />
      <ellipse cx="78" cy="84" rx="13" ry="10" transform="rotate(-50 78 84)" fill="#ffffff30" stroke="#fff" strokeWidth="1.800" />
      <Banner y={134} h={26} fill="#1d4a6a">
        <Label y={147} size={10.5} fill="#ff9fd6" text="JELLYFISH" fit={90} />
        <Label y={157} size={8} fill="#c8f0a0" text="FIELDS" />
      </Banner>
    </Poster>
  );
}

/* ------------------------------------------------------------------ */
/* Bikini Bottom places                                                */
/* ------------------------------------------------------------------ */

export function EmployeePoster() {
  return (
    <Poster>
      <rect width="120" height="160" fill="#8a5428" />
      {[16, 40, 64, 88, 112].map((x) => (
        <path key={x} d={`M${x} 0 V160`} stroke="#6b3d18" strokeWidth="1.600" />
      ))}
      <rect x="10" y="10" width="100" height="140" rx="4" fill="#f6e7c4" stroke="#e8b33a" strokeWidth="4" />
      <Label y={27} size={9.4} fill="#c8102e" text="THE KRUSTY KRAB" fit={86} />
      <rect x="28" y="36" width="64" height="68" fill="#6fcdf0" stroke="#c9932a" strokeWidth="3" />
      <SkyFlower x={40} y={50} r={8} color="#ff8fb8" />
      <SkyFlower x={82} y={90} r={7} color="#ffd23f" />
      <Sponge x={60} y={74} s={0.98} />
      <path d="M46 50 Q60 36 74 50 Z" fill="#fff" stroke="#1d4a8a" />
      <path d="M46 50 H74" stroke="#1d4a8a" strokeWidth="2" />
      <Label y={121} size={11} fill="#14325c" text="EMPLOYEE" fit={80} />
      <Label y={133} size={7.4} fill="#14325c" text="OF THE MONTH" />
      {[34, 47, 60, 73, 86].map((x) => (
        <path key={x} d={starPath(x, 143, 4.600, 2)} fill="#ffb81f" />
      ))}
    </Poster>
  );
}

export function WeeniePoster() {
  return (
    <Poster>
      <rect width="120" height="160" fill="#bfeee4" />
      {[0, 24, 48, 72, 96].map((x) => (
        <path key={x} d={`M${x} 0 h12 v18 q-6 8 -12 0 Z`} fill="#ff8fb8" />
      ))}
      <rect x="10" y="34" width="100" height="46" rx="22" fill="#7a5cd6" stroke="#fff" strokeWidth="3" />
      <Label y={55} size={14} fill="#fff" text="WEENIE HUT" fit={82} />
      <Label y={73} size={15} fill="#ffe13d" text="JR'S" />
      {/* a very cheerful hot dog */}
      <g transform="translate(60 112)">
        <rect x="-34" y="-9" width="68" height="26" rx="13" fill="#e8a84e" stroke="#8a5a1e" strokeWidth="1.400" />
        <rect x="-39" y="-16" width="78" height="19" rx="9.500" fill="#d6553a" stroke="#7a2010" strokeWidth="1.400" />
        <path d="M-30 -9 q6 -6 12 0 t12 0 t12 0 t12 0 t12 0" stroke="#ffd23f" strokeWidth="2.600" fill="none" strokeLinecap="round" />
        <circle cx="-9" cy="8" r="2.400" fill="#2b1a10" />
        <circle cx="9" cy="8" r="2.400" fill="#2b1a10" />
        <path d="M-7 12 q7 6 14 0" stroke="#2b1a10" strokeWidth="1.600" fill="none" strokeLinecap="round" />
      </g>
      <Label y={150} size={9} fill="#7a5cd6" text="FOUNTAIN DRINKS" fit={88} />
    </Poster>
  );
}

export function SpitoonPoster() {
  return (
    <Poster>
      <rect width="120" height="160" fill="#2a1c16" />
      {[22, 52, 82, 112].map((y) => (
        <path key={y} d={`M0 ${y} H120`} stroke="#46301f" strokeWidth="2" />
      ))}
      <rect x="8" y="10" width="104" height="48" rx="3" fill="#6b4a2a" stroke="#140c06" strokeWidth="2.400" />
      {[[13, 15], [107, 15], [13, 53], [107, 53]].map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r="2" fill="#c9ccd6" />
      ))}
      <Label y={32} size={14} fill="#f2e3c4" text="THE SALTY" fit={82} />
      <Label y={51} size={16} fill="#ff7a4a" text="SPITOON" fit={88} />
      {/* anchor */}
      <g stroke="#c9ccd6" strokeWidth="4.400" fill="none" strokeLinecap="round">
        <circle cx="60" cy="72" r="5" />
        <path d="M60 77 V112 M48 85 H72 M36 98 Q40 116 60 116 Q80 116 84 98 M36 98 l-3 8 M36 98 l8 4 M84 98 l3 8 M84 98 l-8 4" />
      </g>
      {/* the spittoon itself */}
      <path d="M44 120 H76 L72 125 Q86 134 74 142 H46 Q34 134 48 125 Z" fill="#c9932a" stroke="#5a3a08" strokeWidth="1.400" />
      <path d="M47 130 q4 -4 10 -4" stroke="#ffe6a0" strokeWidth="1.800" fill="none" />
      <Label y={154} size={8.4} fill="#f2e3c4" text="TOUGH GUYS ONLY" fit={92} />
    </Poster>
  );
}

export function PineapplePoster() {
  return (
    <Poster>
      <FlowerSky flowers={[[16, 20, 12], [100, 26, 15], [18, 70, 9], [106, 78, 10], [34, 40, 6]]} />
      <path d="M0 126 Q34 116 64 124 T120 120 V160 H0 Z" fill="#f2d98a" />
      {/* leaves */}
      <path d="M60 46 Q46 22 30 24 Q44 32 48 48 Q38 38 26 44 Q42 48 52 56 H68 Q78 48 94 44 Q82 38 72 48 Q76 32 90 24 Q74 22 60 46 Z M60 50 Q52 24 60 8 Q68 24 60 50 Z" fill="#3f9e3a" stroke="#1d5a24" strokeWidth="1.200" />
      <path d="M60 48 C86 48 92 74 90 96 C88 120 76 130 60 130 C44 130 32 120 30 96 C28 74 34 48 60 48 Z" fill="#f29a1f" stroke="#8a4a05" strokeWidth="1.400" />
      <path d="M36 62 L80 124 M32 84 L62 129 M52 50 L90 100 M84 62 L40 124 M88 84 L58 129 M68 50 L30 100" stroke="#c46a05" strokeWidth="1.200" />
      {[[45, 78], [76, 94]].map(([x, y]) => (
        <g key={x}>
          <circle cx={x} cy={y} r="9" fill="#8fe0f4" stroke="#5a7a8a" strokeWidth="2.600" />
          <path d={`M${x - 9} ${y} H${x + 9} M${x} ${y - 9} V${y + 9}`} stroke="#5a7a8a" strokeWidth="1.200" />
        </g>
      ))}
      <path d="M48 130 V112 Q56 100 64 112 V130 Z" fill="#7a9aa8" stroke="#34505c" strokeWidth="1.600" />
      <circle cx="60" cy="118" r="1.600" fill="#34505c" />
      <Label y={150} size={9.4} fill="#7a3d00" text="124 CONCH STREET" fit={100} />
    </Poster>
  );
}

export function GoofyGooberPoster() {
  return (
    <Poster>
      <rect width="120" height="160" fill="#ffb3d1" />
      {Array.from({ length: 30 }, (_, i) => (
        <rect key={i} x={(i * 41) % 114} y={(i * 59) % 152} width="6" height="2.400" rx="1.200" fill={['#2f9bff', '#ffd23f', '#36c45a', '#fff'][i % 4]} transform={`rotate(${(i * 47) % 180} ${(i * 41) % 114} ${(i * 59) % 152})`} />
      ))}
      <Label y={23} size={16} fill="#fff" stroke="#a8186a" text="GOOFY" />
      <Label y={42} size={14} fill="#ffe13d" stroke="#a8186a" text="GOOBER'S" fit={100} />
      {/* the peanut mascot */}
      <path d="M60 52 C78 52 80 70 72 80 C86 90 82 120 60 120 C38 120 34 90 48 80 C40 70 42 52 60 52 Z" fill="#e0a85a" stroke="#7a4a14" strokeWidth="1.600" />
      <path d="M52 94 q8 6 16 0 M50 106 q10 7 20 0" stroke="#b87a30" strokeWidth="1.200" fill="none" />
      <circle cx="53" cy="66" r="4.600" fill="#fff" stroke="#7a4a14" />
      <circle cx="67" cy="66" r="4.600" fill="#fff" stroke="#7a4a14" />
      <circle cx="54" cy="67" r="2" fill="#111" />
      <circle cx="66" cy="67" r="2" fill="#111" />
      <path d="M50 76 Q60 90 70 76 Z" fill="#7a1f14" />
      <path d="M44 54 Q60 40 76 54 Z" fill="#2f9bff" stroke="#14407a" strokeWidth="1.200" />
      <circle cx="60" cy="45" r="3" fill="#ffd23f" />
      <path d="M42 92 L26 78 M78 92 L96 80 M52 119 L48 130 M68 119 L72 130" stroke="#7a4a14" strokeWidth="2.800" strokeLinecap="round" />
      <Label y={145} size={11} fill="#a8186a" text="Ice Cream" font={SERIF} />
      <Label y={156} size={8} fill="#14407a" text="PARTY BOAT" fit={72} />
    </Poster>
  );
}

/* ------------------------------------------------------------------ */

/** Patrick, wide awake in the night with a Krabby Patty. */
export function PatrickPoster() {
  return (
    <Poster>
      <rect width="120" height="160" fill="#1b2456" />
      {/* window with the moon */}
      <rect x="8" y="48" width="30" height="32" rx="3" fill="#0b1130" stroke="#8a6ac0" strokeWidth="2.400" />
      <circle cx="26" cy="60" r="7" fill="#fff1b8" />
      <circle cx="29.500" cy="58" r="6" fill="#0b1130" />
      <path d="M23 48 V80 M8 64 H38" stroke="#8a6ac0" strokeWidth="1.400" />
      {/* the alarm clock */}
      <rect x="82" y="56" width="32" height="18" rx="4" fill="#2b1d1a" stroke="#c98a4a" strokeWidth="1.400" />
      <text x="98" y="69.500" textAnchor="middle" fontFamily="VT323, monospace" fontSize="15" fill="#ff5a5a">
        3:00
      </text>
      {/* Patrick, sitting up */}
      <g stroke="#a8465c" strokeWidth="1.400" strokeLinejoin="round">
        <path d="M60 46 C66 52 72 68 76 82 C88 84 100 92 103 100 C96 106 86 104 80 102 C84 114 86 122 86 134 H34 C34 122 36 114 40 102 C34 104 24 106 17 100 C20 92 32 84 44 82 C48 68 54 52 60 46 Z" fill="#ff9a9a" />
      </g>
      <path d="M36 118 H84 L86 134 H34 Z" fill="#9bd84a" stroke="#4a7a1e" strokeWidth="1.200" />
      {[[44, 125], [60, 128], [75, 124]].map(([x, y]) => (
        <circle key={x} cx={x} cy={y} r="3.400" fill="#9a5ad6" />
      ))}
      {/* sleepy eyes and heavy brows */}
      <ellipse cx="54" cy="74" rx="5" ry="6.400" fill="#fff" stroke="#5a1e30" />
      <ellipse cx="66" cy="74" rx="5" ry="6.400" fill="#fff" stroke="#5a1e30" />
      <circle cx="55" cy="76" r="1.800" fill="#111" />
      <circle cx="65" cy="76" r="1.800" fill="#111" />
      <path d="M49 71 Q54 68 59 71 M61 71 Q66 68 71 71" stroke="#5a1e30" strokeWidth="1.200" fill="#ff9a9a" />
      <path d="M48 65 q6 -4 10 -1 M62 64 q5 -3 10 1" stroke="#2b1014" strokeWidth="2.200" fill="none" strokeLinecap="round" />
      <path d="M49 84 Q60 100 71 84 Z" fill="#7a1f2c" />
      {/* the Krabby Patty, held up in one hand */}
      <g transform="translate(60 106)" stroke="#6b3a10" strokeWidth="1">
        <path d="M-21 -3 Q-20 -17 0 -17 Q20 -17 21 -3 Z" fill="#e8a84e" />
        {[[-10, -10], [0, -13], [9, -9], [-3, -7]].map(([x, y]) => (
          <ellipse key={x} cx={x} cy={y} rx="1.400" ry="0.900" fill="#fff4de" stroke="none" />
        ))}
        <path d="M-23 -3 q4 5 8 0 q4 5 8 0 q4 5 8 0 q4 5 8 0 q4 5 8 0 q3 4 5 0 Z" fill="#7fc93f" />
        <rect x="-20" y="0" width="40" height="3.400" fill="#e2412f" />
        <rect x="-21" y="3" width="42" height="7" rx="3.500" fill="#7a3f1c" />
        <path d="M-20 10 H20 Q19 17 0 17 Q-19 17 -20 10 Z" fill="#d6933e" />
      </g>
      <circle cx="38" cy="110" r="5.600" fill="#ff9a9a" stroke="#a8465c" strokeWidth="1.200" />
      <circle cx="82" cy="110" r="5.600" fill="#ff9a9a" stroke="#a8465c" strokeWidth="1.200" />
      <path d="M0 134 Q60 126 120 134 V160 H0 Z" fill="#4a3a8a" />
      <Label y={21} size={17} fill="#ffe13d" stroke="#0b1130" text="OH BOY," fit={92} />
      <Label y={42} size={19} fill="#ffe13d" stroke="#0b1130" text="3 AM!" />
      <Label y={152} size={8} fill="#bfc8ff" text="MIDNIGHT SNACK" fit={88} />
    </Poster>
  );
}
