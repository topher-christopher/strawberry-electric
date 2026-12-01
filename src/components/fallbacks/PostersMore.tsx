/**
 * Built-in poster art added in v1.3 (120×160, 3:4). Stylized nods drawn from
 * simple shapes — drop the real poster you want into
 * `public/assets/room/posters/<id>.png` and it replaces the drawing.
 */
import { Poster, DISPLAY, starPath } from './PostersArt';
import { AlaniCanShape, CanShadeDef, HAYSTACK_PATH, Paw, heartPath } from './shapes';
import { ALANI_FLAVORS } from '@/config/decorCatalog';

const SERIF = '"DM Serif Display", Georgia, serif';

function Pine({ x, y, s, fill }: { x: number; y: number; s: number; fill: string }) {
  return <path transform={`translate(${x} ${y}) scale(${s})`} d="M0 -30 L7 -18 H3 L11 -7 H6 L15 5 H3 V10 H-3 V5 H-15 L-6 -7 H-11 L-3 -18 H-7 Z" fill={fill} />;
}

export function TwilightPoster({ u }: { u: string }) {
  return (
    <Poster>
      <defs>
        <linearGradient id={`${u}-tw`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#05070b" />
          <stop offset="0.55" stopColor="#263a45" />
          <stop offset="1" stopColor="#0a1013" />
        </linearGradient>
      </defs>
      <rect width="120" height="160" fill={`url(#${u}-tw)`} />
      <circle cx="92" cy="28" r="11" fill="#dfe9ee" opacity="0.85" />
      {[8, 26, 44, 62, 80, 98, 114].map((x, i) => (
        <Pine key={x} x={x} y={60 + (i % 3) * 5} s={0.9 + (i % 2) * 0.35} fill="#152329" />
      ))}
      <rect y="62" width="120" height="14" fill="#8fa7b0" opacity="0.18" />
      {/* two pale hands holding a red apple */}
      <path d="M-2 128 C18 118 26 100 40 92 C46 89 48 94 44 98 C52 104 56 110 55 118 C42 130 26 142 -2 152 Z" fill="#e8dcd4" />
      <path d="M122 128 C102 118 94 100 80 92 C74 89 72 94 76 98 C68 104 64 110 65 118 C78 130 94 142 122 152 Z" fill="#e8dcd4" />
      <path d="M60 78 C70 70 84 78 80 94 C77 108 67 114 60 109 C53 114 43 108 40 94 C36 78 50 70 60 78 Z" fill="#c4121f" />
      <path d="M48 84 Q50 78 56 79" stroke="#ff8f8f" strokeWidth="2.6" fill="none" strokeLinecap="round" />
      <path d="M60 78 Q60 70 66 66" stroke="#5a3a1e" strokeWidth="2" fill="none" strokeLinecap="round" />
      <text x="60" y="144" textAnchor="middle" fontFamily={SERIF} fontSize="25" fill="#f4f1ee" letterSpacing="1">
        twilight
      </text>
    </Poster>
  );
}

export function NoahKahnPoster() {
  return (
    <Poster>
      <rect width="120" height="160" fill="#f2e3c6" />
      <circle cx="86" cy="52" r="17" fill="#e9a13b" />
      <path d="M0 92 L30 52 L52 82 L74 58 L120 100 V160 H0 Z" fill="#b5602f" />
      <path d="M0 108 L24 84 L52 108 L86 80 L120 112 V160 H0 Z" fill="#7d4527" />
      <path d="M0 118 Q60 104 120 120 V160 H0 Z" fill="#3f4d36" />
      {[12, 24, 98, 110].map((x, i) => (
        <Pine key={x} x={x} y={112 + (i % 2) * 6} s={0.62} fill="#2b3a28" />
      ))}
      {/* cabin */}
      <path d="M46 112 L60 99 L74 112 Z" fill="#4a2b1a" />
      <rect x="49" y="111" width="22" height="14" fill="#8a5636" />
      <rect x="56" y="115" width="8" height="10" fill="#ffd77a" />
      <text x="60" y="22" textAnchor="middle" fontFamily={DISPLAY} fontSize="13.5" fill="#43291a" letterSpacing="0.5">
        NOAH KAHN
      </text>
      <path d="M22 28 H98" stroke="#43291a" strokeWidth="1" />
      <text x="60" y="38" textAnchor="middle" fontFamily={SERIF} fontSize="8.5" fill="#8a4a28" letterSpacing="2">
        STICK SEASON
      </text>
      <text x="60" y="148" textAnchor="middle" fontFamily={SERIF} fontSize="9" fill="#f2e3c6" letterSpacing="1.5">
        live from Vermont
      </text>
    </Poster>
  );
}

export function RedRocksPoster({ u }: { u: string }) {
  return (
    <Poster>
      <defs>
        <linearGradient id={`${u}-rr`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2a1d57" />
          <stop offset="0.45" stopColor="#c2457a" />
          <stop offset="0.75" stopColor="#ffb057" />
        </linearGradient>
      </defs>
      <rect width="120" height="160" fill={`url(#${u}-rr)`} />
      {[[14, 14], [38, 22], [70, 10], [102, 20], [90, 34]].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="0.9" fill="#fff" />
      ))}
      <path d="M-4 126 V66 C6 50 16 48 22 56 C30 52 36 62 36 74 C44 84 44 104 50 126 Z" fill="#a83a22" />
      <path d="M124 126 V50 C112 38 100 42 96 56 C86 58 86 72 82 84 C74 96 74 112 68 126 Z" fill="#8f2f1c" />
      <path d="M4 64 Q16 76 14 120 M26 66 Q28 90 40 118 M104 52 Q100 80 108 122 M88 70 Q80 94 84 120" stroke="#e0744a" strokeWidth="2" fill="none" opacity="0.7" />
      {/* seating tiers + stage lights */}
      {[0, 1, 2, 3].map((i) => (
        <path key={i} d={`M${30 - i * 8} ${112 + i * 6} Q60 ${122 + i * 6} ${90 + i * 8} ${112 + i * 6}`} stroke="#ffd9a0" strokeWidth="2" fill="none" />
      ))}
      <path d="M52 110 L40 80 M60 110 V76 M68 110 L80 80" stroke="#fff4b0" strokeWidth="2.4" opacity="0.65" />
      <rect x="48" y="106" width="24" height="8" rx="1" fill="#1d1230" />
      <rect y="134" width="120" height="26" fill="#241238" />
      <text x="60" y="148" textAnchor="middle" fontFamily={DISPLAY} fontSize="13" fill="#ffcf8a">
        RED ROCKS
      </text>
      <text x="60" y="156.5" textAnchor="middle" fontFamily={DISPLAY} fontSize="5.4" fill="#fff" letterSpacing="2">
        COLORADO
      </text>
    </Poster>
  );
}

export function AlaniPoster({ u }: { u: string }) {
  const shade = `${u}-al-shade`;
  return (
    <Poster>
      <defs>
        <linearGradient id={`${u}-al`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffd3e8" />
          <stop offset="0.55" stopColor="#e3d2ff" />
          <stop offset="1" stopColor="#d3ffd0" />
        </linearGradient>
        <CanShadeDef id={shade} />
      </defs>
      <rect width="120" height="160" fill={`url(#${u}-al)`} />
      {[[16, 52, 5], [104, 46, 3.4], [20, 118, 3], [100, 120, 5.4], [60, 40, 2.6]].map(([x, y, r], i) => (
        <circle key={i} cx={x} cy={y} r={r} fill="none" stroke="#fff" strokeWidth="1.6" />
      ))}
      {ALANI_FLAVORS.map((f, i) => (
        <g key={f.id} transform={`translate(${[10, 44, 78][i]} ${[58, 48, 58][i]}) rotate(${[-9, 0, 9][i]} 16 32) scale(1.28)`}>
          <AlaniCanShape body={f.body} band={f.band} flavor={f.flavor} shade={shade} />
        </g>
      ))}
      <text x="60" y="27" textAnchor="middle" fontFamily="system-ui, sans-serif" fontWeight="900" fontSize="25" letterSpacing="-1" fill="#2b2233">
        alani nu
      </text>
      <text x="60" y="148" textAnchor="middle" fontFamily={DISPLAY} fontSize="10" fill="#d6337c" letterSpacing="3">
        ENERGY
      </text>
    </Poster>
  );
}

export function HaystackPoster({ u }: { u: string }) {
  return (
    <Poster>
      <defs>
        <linearGradient id={`${u}-hs`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#4f7fb8" />
          <stop offset="0.5" stopColor="#f3b8a0" />
          <stop offset="0.68" stopColor="#ffdd9e" />
        </linearGradient>
      </defs>
      <rect width="120" height="160" fill={`url(#${u}-hs)`} />
      <circle cx="26" cy="68" r="11" fill="#fff3c4" />
      <path d="M78 32 q4 -4 8 0 q4 -4 8 0 M92 46 q3 -3 6 0 q3 -3 6 0" stroke="#39324a" strokeWidth="1.3" fill="none" />
      <rect y="102" width="120" height="58" fill="#4d7f95" />
      <path d={HAYSTACK_PATH} transform="translate(22 34) scale(0.98 0.98)" fill="#38303f" />
      <path d="M106 103 L110 84 L115 103 Z M12 103 L17 92 L21 103 Z" fill="#38303f" />
      <path d="M36 104 C46 116 62 124 74 120 C84 114 92 110 98 104" fill="#38303f" opacity="0.35" />
      {[108, 116, 126].map((y, i) => (
        <path key={y} d={`M${8 + i * 6} ${y} q8 -3 16 0 t16 0 M${70 - i * 4} ${y + 3} q8 -3 16 0 t16 0`} stroke="#cfeaf2" strokeWidth="1.2" fill="none" />
      ))}
      <path d="M0 132 Q60 124 120 134 V160 H0 Z" fill="#e7cfa4" />
      <text x="60" y="146" textAnchor="middle" fontFamily={DISPLAY} fontSize="9.6" fill="#38303f">
        HAYSTACK ROCK
      </text>
      <text x="60" y="155.5" textAnchor="middle" fontFamily={SERIF} fontSize="7" fill="#7a4f35" letterSpacing="1">
        Cannon Beach, Oregon
      </text>
    </Poster>
  );
}

export function ChapmanPoster() {
  return (
    <Poster>
      <rect width="120" height="160" fill="#a50034" />
      <rect x="5" y="5" width="110" height="150" fill="none" stroke="#fff" strokeWidth="1.6" />
      <rect x="8.5" y="8.5" width="103" height="143" fill="none" stroke="#a7a8aa" strokeWidth="0.8" />
      <text x="60" y="30" textAnchor="middle" fontFamily={SERIF} fontSize="17" fill="#fff" letterSpacing="1.5">
        CHAPMAN
      </text>
      <text x="60" y="41" textAnchor="middle" fontFamily={SERIF} fontSize="7.4" fill="#f1d9df" letterSpacing="3.5">
        UNIVERSITY
      </text>
      <Paw fill="#fff" transform="translate(30 46) scale(1)" />
      <text x="60" y="132" textAnchor="middle" fontFamily={DISPLAY} fontSize="19" fill="#fff" textLength="94" lengthAdjust="spacingAndGlyphs">
        PAWS UP!
      </text>
      <path d={starPath(26, 144, 3.4, 1.5)} fill="#fff" />
      <path d={starPath(60, 144, 3.4, 1.5)} fill="#fff" />
      <path d={starPath(94, 144, 3.4, 1.5)} fill="#fff" />
    </Poster>
  );
}

/** The art-deco crown and tower, drawn centred on x=60 with its base at y=130. */
export function ChryslerTower({ stroke = '#16233f' }: { stroke?: string }) {
  return (
    <g stroke={stroke} strokeLinejoin="round">
      <path d="M60 4 L61.2 30 H58.8 Z" fill="#eef2f6" strokeWidth="0.6" />
      {/* seven-tier sunburst crown */}
      {[
        [30, 5, 40],
        [38, 8, 49],
        [46, 11, 59],
        [55, 14, 70],
      ].map(([top, half, bottom], i) => (
        <g key={i}>
          <path d={`M${60 - half} ${bottom} C${60 - half} ${top + 5} ${60 - half * 0.35} ${top} 60 ${top} C${60 + half * 0.35} ${top} ${60 + half} ${top + 5} ${60 + half} ${bottom} Z`} fill={i % 2 ? '#c8d2dc' : '#e6ecf2'} strokeWidth="0.8" />
          {[-0.55, 0, 0.55].map((k) => (
            <path key={k} d={`M${60 + k * half} ${bottom - 2} l${-2} 0 l2 -6 l2 6 Z`} fill="#ffdc86" strokeWidth="0.3" />
          ))}
        </g>
      ))}
      <path d="M45 70 H75 V92 H80 V130 H40 V92 H45 Z" fill="#aebacb" strokeWidth="0.9" />
      {/* eagle ledges */}
      <path d="M45 92 L36 89 L45 96 Z M75 92 L84 89 L75 96 Z" fill="#e6ecf2" strokeWidth="0.6" />
      {[49, 54, 59, 64, 69].map((x) => (
        <path key={x} d={`M${x + 1} 74 V128`} stroke="#ffdc86" strokeWidth="1.6" strokeDasharray="2.4 2.2" />
      ))}
    </g>
  );
}

export function ChryslerPoster({ u }: { u: string }) {
  return (
    <Poster>
      <defs>
        <linearGradient id={`${u}-ch`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#101a36" />
          <stop offset="1" stopColor="#35507e" />
        </linearGradient>
      </defs>
      <rect width="120" height="160" fill={`url(#${u}-ch)`} />
      {Array.from({ length: 13 }, (_, i) => {
        const a = Math.PI + (i / 12) * Math.PI;
        return <path key={i} d={`M60 52 L${60 + 100 * Math.cos(a - 0.05)} ${52 + 100 * Math.sin(a - 0.05)} L${60 + 100 * Math.cos(a + 0.05)} ${52 + 100 * Math.sin(a + 0.05)} Z`} fill="#d9a94a" opacity="0.28" />;
      })}
      <path d="M0 130 V104 H12 V94 H24 V112 H34 V130 Z M86 130 V100 H96 V88 H106 V108 H120 V130 Z" fill="#0c1228" />
      <ChryslerTower />
      <rect y="130" width="120" height="30" fill="#e8c877" />
      <text x="60" y="144" textAnchor="middle" fontFamily={DISPLAY} fontSize="9" fill="#16233f">
        CHRYSLER BUILDING
      </text>
      <text x="60" y="155" textAnchor="middle" fontFamily={SERIF} fontSize="8" fill="#16233f" letterSpacing="5">
        NEW YORK
      </text>
      <rect x="3" y="3" width="114" height="154" fill="none" stroke="#e8c877" strokeWidth="1.4" />
    </Poster>
  );
}

export function TillamookPoster() {
  return (
    <Poster>
      <rect width="120" height="160" fill="#f7ead0" />
      <rect width="120" height="46" fill="#14325c" />
      <text x="60" y="25" textAnchor="middle" fontFamily={SERIF} fontSize="21" fill="#fff">
        Tillamook
      </text>
      <text x="60" y="38" textAnchor="middle" fontFamily={DISPLAY} fontSize="6" fill="#ffc63d" letterSpacing="2">
        COUNTY CREAMERY
      </text>
      {/* little sailing ship */}
      <path d="M44 66 H78 L73 74 H50 Z" fill="#7a4a24" />
      <path d="M59 65 V50" stroke="#7a4a24" strokeWidth="1.4" />
      <path d="M61 51 Q76 56 61 64 Z M57 53 Q46 58 57 64 Z" fill="#14325c" />
      <path d="M36 76 q6 -3 12 0 t12 0 t12 0 t12 0" stroke="#3b8fc4" strokeWidth="1.6" fill="none" />
      <path d="M0 96 Q34 78 68 92 T120 88 V160 H0 Z" fill="#6aa84f" />
      {/* cheddar block with a slice */}
      <path d="M22 100 L38 90 H92 L76 100 Z" fill="#ffd45c" />
      <path d="M76 100 L92 90 V114 L76 126 Z" fill="#e08f10" />
      <rect x="22" y="100" width="54" height="26" fill="#f7a81b" />
      <path d="M86 128 L106 122 V132 L86 138 Z" fill="#f7a81b" stroke="#c97c0c" strokeWidth="0.8" />
      <text x="49" y="117" textAnchor="middle" fontFamily={DISPLAY} fontSize="8.6" fill="#7a3d00">
        CHEDDAR
      </text>
      <text x="60" y="152" textAnchor="middle" fontFamily={DISPLAY} fontSize="9" fill="#fff">
        OREGON · SINCE 1909
      </text>
    </Poster>
  );
}

export function WallaceGromitPoster() {
  return (
    <Poster>
      <rect width="120" height="160" fill="#7fb2a6" />
      {[10, 30, 50, 70, 90, 110].map((x) => (
        <rect key={x} x={x - 2} y="0" width="4" height="160" fill="#fff" opacity="0.14" />
      ))}
      <circle cx="97" cy="42" r="13" fill="#ffe08a" />
      <circle cx="92" cy="38" r="2.6" fill="#f2c14e" />
      <circle cx="101" cy="47" r="1.8" fill="#f2c14e" />
      <text x="60" y="15" textAnchor="middle" fontFamily={DISPLAY} fontSize="10.5" fill="#7a1f14" stroke="#fff4d6" strokeWidth="2.4" paintOrder="stroke">
        WALLACE
      </text>
      <text x="60" y="27" textAnchor="middle" fontFamily={DISPLAY} fontSize="10.5" fill="#7a1f14" stroke="#fff4d6" strokeWidth="2.4" paintOrder="stroke">
        &amp; GROMIT
      </text>
      {/* Wallace */}
      <g stroke="#3a2418" strokeWidth="1">
        <path d="M14 128 Q14 94 38 94 Q62 94 62 128 Z" fill="#3f8a4a" />
        <path d="M31 94 L38 106 L45 94 Z" fill="#fff" />
        <path d="M36 98 L38 112 L41 98 Z" fill="#c8372d" />
        <ellipse cx="17" cy="66" rx="5.5" ry="8" fill="#f4c19a" />
        <ellipse cx="59" cy="66" rx="5.5" ry="8" fill="#f4c19a" />
        <ellipse cx="38" cy="66" rx="20" ry="27" fill="#f4c19a" />
        <ellipse cx="33" cy="55" rx="5" ry="6" fill="#fff" />
        <ellipse cx="43" cy="55" rx="5" ry="6" fill="#fff" />
        <path d="M18 76 Q38 98 58 76 Q38 84 18 76 Z" fill="#fff" />
        <ellipse cx="38" cy="66" rx="5" ry="6.5" fill="#eaa886" />
      </g>
      <circle cx="34.5" cy="56" r="1.8" fill="#111" />
      <circle cx="41.5" cy="56" r="1.8" fill="#111" />
      {/* Gromit */}
      <g stroke="#5a3a1c" strokeWidth="1">
        <path d="M68 128 Q68 100 86 100 Q104 100 104 128 Z" fill="#e3b778" />
        <ellipse cx="86" cy="82" rx="15" ry="19" fill="#e3b778" />
        <path d="M74 70 Q56 74 62 102 Q72 100 76 82 Z" fill="#8a5a30" />
        <path d="M98 70 Q116 74 110 102 Q100 100 96 82 Z" fill="#8a5a30" />
        <ellipse cx="86" cy="93" rx="12" ry="9" fill="#ecc690" />
        <ellipse cx="86" cy="90" rx="5" ry="3.8" fill="#2b2018" />
        <circle cx="81" cy="76" r="4.6" fill="#fff" />
        <circle cx="91" cy="76" r="4.6" fill="#fff" />
        <path d="M75 70 Q80 66 85 71 M87 71 Q92 66 97 70" fill="none" strokeWidth="2.4" strokeLinecap="round" />
      </g>
      <circle cx="82" cy="76.5" r="1.6" fill="#111" />
      <circle cx="90" cy="76.5" r="1.6" fill="#111" />
      <rect y="128" width="120" height="32" fill="#7a1f14" />
      <path d="M12 150 L36 136 V150 Z" fill="#ffd23f" />
      <circle cx="29" cy="146" r="1.8" fill="#d9a400" />
      <text x="76" y="143" textAnchor="middle" fontFamily={DISPLAY} fontSize="8.4" fill="#fff4d6">
        CRACKING
      </text>
      <text x="76" y="154" textAnchor="middle" fontFamily={DISPLAY} fontSize="8.4" fill="#ffd23f">
        CHEESE!
      </text>
    </Poster>
  );
}

export function VetterPoster() {
  return (
    <Poster>
      <rect width="120" height="160" fill="#f6efdd" />
      <rect width="120" height="58" fill="#17356b" />
      {[16, 38, 60, 82, 104].map((x) => (
        <path key={x} d={starPath(x, 11, 5, 2.1)} fill="#f6efdd" />
      ))}
      <text x="60" y="34" textAnchor="middle" fontFamily={DISPLAY} fontSize="14" fill="#fff">
        THINK
      </text>
      <text x="60" y="51" textAnchor="middle" fontFamily={DISPLAY} fontSize="14" fill="#ffd166">
        BETTER
      </text>
      <rect y="58" width="120" height="5" fill="#c8372d" />
      <text x="60" y="92" textAnchor="middle" fontFamily={DISPLAY} fontSize="22" fill="#c8372d">
        VOTE
      </text>
      <text x="60" y="120" textAnchor="middle" fontFamily={DISPLAY} fontSize="24" fill="#17356b" textLength="100" lengthAdjust="spacingAndGlyphs">
        VETTER
      </text>
      <rect x="49" y="130" width="22" height="22" rx="2" fill="#fff" stroke="#17356b" strokeWidth="2.4" />
      <path d="M53 140 L59 147 L76 126" stroke="#c8372d" strokeWidth="4.4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <path d={heartPath(24, 141, 6)} fill="#c8372d" />
      <path d={heartPath(96, 141, 6)} fill="#c8372d" />
    </Poster>
  );
}

/** A bold paperback-style design: bombers over a dark city and one small bird. */
export function SlaughterhousePoster() {
  const plane = (x: number, y: number, s: number) => (
    <path key={`${x}-${y}`} transform={`translate(${x} ${y}) scale(${s})`} d="M-11 0 H-3 L1 -9 H4 L3 0 H10 L12 -4 H14 L13 1.500 L14 7 H12 L10 3 H3 L4 12 H1 L-3 3 H-11 Q-14 1.500 -11 0 Z" fill="#1c1714" />
  );
  return (
    <Poster>
      <rect width="120" height="160" fill="#c8372d" />
      <circle cx="60" cy="80" r="40" fill="#f2e3c4" />
      <text x="60" y="104" textAnchor="middle" fontFamily={DISPLAY} fontSize="68" fill="#1c1714">
        5
      </text>
      {plane(22, 56, 0.8)}
      {plane(96, 50, 1)}
      {plane(92, 88, 0.6)}
      {/* ruined skyline */}
      <path d="M0 136 V116 L8 118 V104 L14 110 V122 H22 V108 L27 100 L31 112 V124 H44 V116 H52 V126 H66 V114 L70 118 L74 106 V124 H86 V102 L92 112 L96 108 V120 H108 V110 L114 114 L120 106 V136 Z" fill="#1c1714" />
      <path d="M20 90 q4 -5 8 -1 q4 -6 9 -3 q-3 1 -4 4 q-2 5 -8 4 q-3 -1 -5 -4 Z" fill="#c8372d" />
      <text x="60" y="19" textAnchor="middle" fontFamily={DISPLAY} fontSize="10.500" fill="#f2e3c4" textLength="108" lengthAdjust="spacingAndGlyphs">
        SLAUGHTERHOUSE
      </text>
      <text x="60" y="33" textAnchor="middle" fontFamily={DISPLAY} fontSize="11" fill="#1c1714" letterSpacing="4">
        FIVE
      </text>
      <rect y="136" width="120" height="24" fill="#1c1714" />
      <text x="60" y="152" textAnchor="middle" fontFamily={SERIF} fontSize="11" fill="#f2e3c4" letterSpacing="1">
        Kurt Vonnegut
      </text>
    </Poster>
  );
}
