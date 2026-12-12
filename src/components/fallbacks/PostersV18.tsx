/**
 * Built-in poster art added in v1.8 (120×160, 3:4): the Concerts set (with
 * Red Rocks), the X-rays, Astoria, and a few one-offs. Stylized nods drawn
 * from simple shapes — drop the real poster into
 * `public/assets/room/posters/<id>.png` and it replaces the drawing.
 */
import { DISPLAY, Poster, starPath } from './PostersArt';

const SERIF = '"DM Serif Display", Georgia, serif';
const HAND = 'Caveat, "Bradley Hand", cursive';

/* ------------------------------------------------------------------ */
/* Concerts                                                            */
/* ------------------------------------------------------------------ */

export function FlipturnPoster({ u }: { u: string }) {
  return (
    <Poster>
      <defs>
        <linearGradient id={`${u}-ft`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffb36b" />
          <stop offset="0.55" stopColor="#ff7b6b" />
          <stop offset="1" stopColor="#1f6f7a" />
        </linearGradient>
      </defs>
      <rect width="120" height="160" fill={`url(#${u}-ft)`} />
      <circle cx="60" cy="62" r="26" fill="#ffe6a8" />
      {[0, 1, 2, 3].map((i) => (
        <rect key={i} x="30" y={58 + i * 7} width="60" height="2.4" fill={`url(#${u}-ft)`} />
      ))}
      {/* the curling wave */}
      <path d="M0 104 C22 86 44 84 60 96 C72 105 70 120 58 120 C50 120 48 112 54 108 C40 104 24 112 0 128 Z" fill="#127482" />
      <path d="M0 116 C30 100 54 112 76 104 C98 96 108 102 120 96 V160 H0 Z" fill="#0d5660" />
      <path d="M8 120 C30 108 50 118 72 112" stroke="#bff3f0" strokeWidth="2" fill="none" strokeLinecap="round" opacity="0.8" />
      <text x="60" y="28" textAnchor="middle" fontFamily={SERIF} fontSize="25" fill="#3a1a2a">
        flipturn
      </text>
      <text x="60" y="150" textAnchor="middle" fontFamily={DISPLAY} fontSize="7.5" fill="#e8fffd" letterSpacing="2">
        LIVE · ON TOUR
      </text>
    </Poster>
  );
}

export function ArcyDrivePoster({ u }: { u: string }) {
  return (
    <Poster>
      <defs>
        <linearGradient id={`${u}-ad`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1a0f3d" />
          <stop offset="0.6" stopColor="#6a1f6e" />
          <stop offset="1" stopColor="#ff6a88" />
        </linearGradient>
      </defs>
      <rect width="120" height="160" fill={`url(#${u}-ad)`} />
      {[12, 30, 88, 104, 70].map((x, i) => (
        <circle key={x} cx={x} cy={14 + (i % 3) * 12} r="0.9" fill="#fff" />
      ))}
      {/* the road to the horizon */}
      <path d="M0 96 H120 V160 H0 Z" fill="#26143a" />
      <path d="M46 96 L74 96 L120 160 L0 160 Z" fill="#3b2a50" />
      {[104, 118, 136].map((y, i) => (
        <rect key={y} x={58 - i * 1.5} y={y} width={4 + i * 3} height={4 + i * 3} fill="#ffd23f" />
      ))}
      {/* a little car with its tail lights on */}
      <rect x="44" y="72" width="32" height="14" rx="5" fill="#e9e3ff" />
      <path d="M49 72 L54 62 H66 L71 72 Z" fill="#c7bdf0" />
      <path d="M55 64 H65 L68 71 H52 Z" fill="#2c1d4a" />
      <circle cx="46" cy="80" r="2.4" fill="#ff3d6e" />
      <circle cx="74" cy="80" r="2.4" fill="#ff3d6e" />
      <rect x="46" y="86" width="5" height="5" rx="1.5" fill="#1a0f2a" />
      <rect x="69" y="86" width="5" height="5" rx="1.5" fill="#1a0f2a" />
      <text x="60" y="34" textAnchor="middle" fontFamily={DISPLAY} fontSize="17" fill="#ffd23f" letterSpacing="1">
        ARCY
      </text>
      <text x="60" y="52" textAnchor="middle" fontFamily={DISPLAY} fontSize="17" fill="#ff8ab0" letterSpacing="1">
        DRIVE
      </text>
    </Poster>
  );
}

export function DjoPoster({ u }: { u: string }) {
  return (
    <Poster>
      <defs>
        <radialGradient id={`${u}-dj`} cx="0.5" cy="0.42" r="0.75">
          <stop offset="0" stopColor="#ffe7a1" />
          <stop offset="1" stopColor="#d9672b" />
        </radialGradient>
      </defs>
      <rect width="120" height="160" fill={`url(#${u}-dj)`} />
      {/* 70s rainbow rings */}
      {['#7a2e8c', '#d23c5a', '#f08a2c', '#f5c542', '#3a8f7a'].map((c, i) => (
        <circle key={c} cx="60" cy="74" r={46 - i * 7} fill="none" stroke={c} strokeWidth="5.5" />
      ))}
      <circle cx="60" cy="74" r="13" fill="#fff1c9" />
      {/* sunglasses + mustache */}
      <rect x="49" y="68" width="9" height="6" rx="2" fill="#2a1a12" />
      <rect x="62" y="68" width="9" height="6" rx="2" fill="#2a1a12" />
      <path d="M58 70 H62" stroke="#2a1a12" strokeWidth="1.5" />
      <path d="M51 80 Q56 76 60 79 Q64 76 69 80 Q64 83 60 81 Q56 83 51 80 Z" fill="#5a3418" />
      <text x="60" y="146" textAnchor="middle" fontFamily={SERIF} fontSize="34" fill="#3b123f" fontStyle="italic">
        Djo
      </text>
    </Poster>
  );
}

export function HippoCampusPoster() {
  return (
    <Poster>
      <rect width="120" height="160" fill="#bfe3d0" />
      <circle cx="96" cy="26" r="13" fill="#ffe08a" />
      {/* a hippo wearing a grad cap */}
      <ellipse cx="60" cy="98" rx="34" ry="24" fill="#a08fc9" />
      <ellipse cx="60" cy="74" rx="24" ry="18" fill="#b3a3da" />
      <ellipse cx="60" cy="84" rx="18" ry="11" fill="#c7b9e6" />
      <circle cx="53" cy="83" r="2" fill="#5b4a85" />
      <circle cx="67" cy="83" r="2" fill="#5b4a85" />
      <circle cx="51" cy="70" r="2.6" fill="#2a2340" />
      <circle cx="69" cy="70" r="2.6" fill="#2a2340" />
      <circle cx="42" cy="59" r="5" fill="#a08fc9" />
      <circle cx="78" cy="59" r="5" fill="#a08fc9" />
      <path d="M40 52 L60 44 L80 52 L60 60 Z" fill="#2a2340" />
      <path d="M60 52 L76 56 V62" stroke="#ffd23f" strokeWidth="1.6" fill="none" />
      <circle cx="76" cy="63" r="2" fill="#ffd23f" />
      <path d="M0 124 Q60 112 120 124 V160 H0 Z" fill="#6fb895" />
      <text x="60" y="26" textAnchor="middle" fontFamily={DISPLAY} fontSize="13" fill="#3b2f6b" letterSpacing="0.5">
        HIPPO
      </text>
      <text x="60" y="40" textAnchor="middle" fontFamily={DISPLAY} fontSize="13" fill="#3b2f6b" letterSpacing="0.5">
        CAMPUS
      </text>
      <text x="60" y="146" textAnchor="middle" fontFamily={DISPLAY} fontSize="6.5" fill="#163d2c" letterSpacing="2">
        ST. PAUL, MN
      </text>
    </Poster>
  );
}

/* ------------------------------------------------------------------ */
/* One-offs                                                            */
/* ------------------------------------------------------------------ */

/** Kipling's Yellow-Dog Dingo, chasing Old Man Kangaroo across the red dirt. */
export function DingoPoster() {
  return (
    <Poster>
      <rect width="120" height="160" fill="#f4dfae" />
      <circle cx="88" cy="40" r="16" fill="#e8743b" />
      <path d="M0 104 Q40 96 120 106 V160 H0 Z" fill="#c4552f" />
      <path d="M0 122 Q60 112 120 124 V160 H0 Z" fill="#a33f24" />
      {/* the dingo, mid-gallop */}
      <path d="M22 98 C30 86 52 84 66 88 C74 80 82 76 88 78 L92 72 L94 80 C98 82 98 88 94 90 L86 92 C80 100 70 100 62 98 L54 108 L50 106 L52 98 C44 98 38 100 32 106 L26 112 L24 108 L28 100 C22 100 16 96 10 92 C16 94 20 96 22 98 Z" fill="#f2b632" stroke="#7a4a12" strokeWidth="1.2" strokeLinejoin="round" />
      <circle cx="88" cy="83" r="1.2" fill="#2a1a08" />
      {/* dust */}
      {[0, 1, 2].map((i) => (
        <circle key={i} cx={14 - i * 4} cy={108 + i * 2} r={3 - i * 0.6} fill="#e9c58a" opacity="0.8" />
      ))}
      <text x="60" y="24" textAnchor="middle" fontFamily={DISPLAY} fontSize="15" fill="#7a2410" letterSpacing="1">
        DINGO!
      </text>
      <text x="60" y="140" textAnchor="middle" fontFamily={SERIF} fontSize="12.5" fill="#fff2d6" fontStyle="italic">
        Yellow-Dog Dingo
      </text>
      <text x="60" y="152" textAnchor="middle" fontFamily={SERIF} fontSize="6" fill="#ffe2b8">
        — R. Kipling, Just So Stories
      </text>
    </Poster>
  );
}

function XrayFrame({ u, children, label, side }: { u: string; children: React.ReactNode; label: string; side: string }) {
  return (
    <Poster>
      <defs>
        <radialGradient id={`${u}-xr`} cx="0.5" cy="0.45" r="0.7">
          <stop offset="0" stopColor="#2e4a63" />
          <stop offset="1" stopColor="#070d14" />
        </radialGradient>
        <filter id={`${u}-glow`} x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="1.4" />
        </filter>
      </defs>
      <rect width="120" height="160" fill={`url(#${u}-xr)`} />
      <g fill="#dfeaf2" opacity="0.92">
        <g filter={`url(#${u}-glow)`} opacity="0.55">
          {children}
        </g>
        {children}
      </g>
      <rect x="8" y="8" width="16" height="16" rx="2" fill="none" stroke="#dfeaf2" strokeWidth="1.2" opacity="0.8" />
      <text x="16" y="20" textAnchor="middle" fontFamily={DISPLAY} fontSize="10" fill="#dfeaf2">
        {side}
      </text>
      <text x="112" y="152" textAnchor="end" fontFamily="ui-monospace, Menlo, monospace" fontSize="6" fill="#9fb6c8" letterSpacing="0.5">
        {label}
      </text>
    </Poster>
  );
}

export function XrayElbowPoster({ u }: { u: string }) {
  return (
    <XrayFrame u={u} label="ELBOW · LAT · 12/04" side="L">
      {/* humerus coming down, radius + ulna going off at an angle */}
      <path d="M44 6 C48 30 50 52 52 70 C46 74 44 82 50 88 C58 92 66 88 68 82 C70 76 66 70 62 68 C60 50 58 28 56 6 Z" />
      <path d="M54 86 C66 100 84 118 104 148 L112 142 C92 112 76 94 64 80 Z" opacity="0.85" />
      <path d="M48 90 C58 108 74 128 92 156 L100 152 C82 124 66 104 56 86 Z" />
      <ellipse cx="60" cy="80" rx="7" ry="5" fill="#070d14" opacity="0.45" />
    </XrayFrame>
  );
}

export function XrayAnklePoster({ u }: { u: string }) {
  return (
    <XrayFrame u={u} label="ANKLE · AP · 01/04" side="R">
      {/* tibia + fibula, the talus, heel and the foot bones */}
      <path d="M40 4 C42 40 44 70 44 88 C40 92 40 98 46 100 H66 C72 98 72 92 68 88 C66 70 64 40 62 4 Z" />
      <path d="M70 4 C72 40 74 70 76 92 L82 92 C80 70 78 40 76 4 Z" opacity="0.85" />
      <path d="M42 104 C46 100 68 100 74 106 C76 112 70 118 58 118 C46 118 40 112 42 104 Z" />
      <path d="M30 122 C36 116 50 118 54 124 C54 132 44 136 34 134 C28 132 26 126 30 122 Z" />
      {[0, 1, 2, 3, 4].map((i) => (
        <rect key={i} x={58 + i * 9} y={120 + i * 1.5} width="6" height={26 - i * 2} rx="3" transform={`rotate(${-12 + i * 4} ${61 + i * 9} ${132})`} />
      ))}
    </XrayFrame>
  );
}

export function ChristmasCarolPoster({ u }: { u: string }) {
  return (
    <Poster>
      <defs>
        <linearGradient id={`${u}-cc`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1b2a3f" />
          <stop offset="1" stopColor="#0c1420" />
        </linearGradient>
      </defs>
      <rect width="120" height="160" fill={`url(#${u}-cc)`} />
      {/* red velvet curtains */}
      <path d="M0 0 H34 C30 40 26 90 34 160 H0 Z" fill="#8c1420" />
      <path d="M120 0 H86 C90 40 94 90 86 160 H120 Z" fill="#8c1420" />
      {[6, 14, 22, 98, 106, 114].map((x) => (
        <path key={x} d={`M${x} 0 C${x - 2} 60 ${x + 2} 110 ${x} 160`} stroke="#5e0d16" strokeWidth="1.4" fill="none" />
      ))}
      <path d="M0 0 H120 V14 C80 22 40 22 0 14 Z" fill="#a51a28" />
      <path d="M0 14 C40 22 80 22 120 14" stroke="#e8b84a" strokeWidth="1.6" fill="none" />
      {/* snow + Scrooge with his candle */}
      {[42, 54, 66, 78, 48, 72, 60].map((x, i) => (
        <circle key={i} cx={x} cy={30 + ((i * 13) % 50)} r="1" fill="#fff" opacity="0.8" />
      ))}
      <rect x="54" y="66" width="12" height="16" fill="#111" />
      <rect x="50" y="81" width="20" height="3" rx="1" fill="#111" />
      <path d="M48 84 C46 104 46 118 44 130 H76 C74 118 74 104 72 84 Z" fill="#1a1a1a" />
      <circle cx="60" cy="90" r="6" fill="#e9d8c4" />
      <rect x="76" y="100" width="3" height="10" fill="#f3ead8" />
      <path d="M77.5 96 C76 98 76 100 77.5 101 C79 100 79 98 77.5 96 Z" fill="#ffd23f" />
      <circle cx="77.5" cy="99" r="7" fill="#ffd23f" opacity="0.18" />
      <text x="60" y="44" textAnchor="middle" fontFamily={SERIF} fontSize="10.5" fill="#f3e3c3">
        A Christmas
      </text>
      <text x="60" y="58" textAnchor="middle" fontFamily={SERIF} fontSize="15" fill="#f3e3c3">
        Carol
      </text>
      <text x="60" y="146" textAnchor="middle" fontFamily={DISPLAY} fontSize="6.5" fill="#e8b84a" letterSpacing="1.4">
        FORD&apos;S THEATRE
      </text>
      <text x="60" y="154" textAnchor="middle" fontFamily={SERIF} fontSize="5.5" fill="#cbb89a">
        Washington, D.C.
      </text>
    </Poster>
  );
}

export function AstoriaFishermenPoster() {
  return (
    <Poster>
      <rect width="120" height="160" fill="#13294b" />
      <rect x="6" y="6" width="108" height="148" fill="none" stroke="#f2b632" strokeWidth="2" />
      {/* a salmon leaping over a fisherman's hook */}
      <path d="M22 88 C34 64 70 56 96 70 C88 76 88 84 96 92 C70 104 36 104 22 88 Z" fill="#e9eef5" stroke="#f2b632" strokeWidth="1.6" />
      <path d="M96 70 L110 60 L106 80 L110 100 L96 92" fill="#e9eef5" stroke="#f2b632" strokeWidth="1.6" strokeLinejoin="round" />
      <circle cx="36" cy="80" r="2.2" fill="#13294b" />
      <path d="M44 92 C54 96 66 96 78 92" stroke="#f2b632" strokeWidth="1.2" fill="none" />
      <path d="M60 120 V134 C60 140 52 140 52 134" stroke="#e9eef5" strokeWidth="2.6" fill="none" strokeLinecap="round" />
      <text x="60" y="30" textAnchor="middle" fontFamily={DISPLAY} fontSize="11" fill="#f2b632" letterSpacing="1">
        FIGHTING
      </text>
      <text x="60" y="46" textAnchor="middle" fontFamily={DISPLAY} fontSize="11" fill="#f2b632" letterSpacing="1">
        FISHERMEN
      </text>
      <text x="60" y="118" textAnchor="middle" fontFamily={SERIF} fontSize="11" fill="#e9eef5">
        Astoria
      </text>
      <text x="60" y="150" textAnchor="middle" fontFamily={DISPLAY} fontSize="5.5" fill="#9fb2cf" letterSpacing="1.6">
        OREGON · EST. 1811
      </text>
    </Poster>
  );
}

export function AstoriaSeaLionsPoster({ u }: { u: string }) {
  return (
    <Poster>
      <defs>
        <linearGradient id={`${u}-sl`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#c9d8de" />
          <stop offset="0.55" stopColor="#9fb7c0" />
          <stop offset="0.56" stopColor="#3f6a78" />
          <stop offset="1" stopColor="#24434e" />
        </linearGradient>
      </defs>
      <rect width="120" height="160" fill={`url(#${u}-sl)`} />
      {/* the Astoria-Megler bridge in the fog */}
      <path d="M0 76 Q30 70 60 74 L76 62 L92 74 Q106 72 120 74" stroke="#6e8790" strokeWidth="2" fill="none" />
      <path d="M76 62 V88 M92 74 V88 M60 74 V88" stroke="#6e8790" strokeWidth="1.2" />
      {/* the little dock, covered in sea lions */}
      <rect x="10" y="106" width="100" height="10" fill="#6b4f3a" />
      {[16, 40, 64, 88, 104].map((x) => (
        <rect key={x} x={x} y="112" width="4" height="20" fill="#4a3628" />
      ))}
      {[
        [22, 100, 1],
        [40, 98, -1],
        [58, 101, 1],
        [76, 97, -1],
        [94, 100, 1],
      ].map(([x, y, f], i) => (
        <g key={i} transform={`translate(${x} ${y}) scale(${f} 1)`}>
          <ellipse cx="0" cy="4" rx="11" ry="5" fill="#5a4636" />
          <path d="M6 2 C10 -6 14 -8 16 -6 C16 -2 14 2 10 4 Z" fill="#5a4636" />
          <circle cx="13" cy="-5" r="0.9" fill="#111" />
        </g>
      ))}
      <path d="M78 92 C82 86 86 86 88 88" stroke="#111" strokeWidth="0" />
      <text x="60" y="28" textAnchor="middle" fontFamily={SERIF} fontSize="17" fill="#24434e">
        Astoria
      </text>
      <text x="60" y="42" textAnchor="middle" fontFamily={DISPLAY} fontSize="6.5" fill="#24434e" letterSpacing="1.8">
        OREGON · SEA LION DOCKS
      </text>
      <text x="60" y="150" textAnchor="middle" fontFamily={HAND} fontSize="13" fill="#e6f2f5">
        arf arf!
      </text>
    </Poster>
  );
}

export function LurayPoster({ u }: { u: string }) {
  return (
    <Poster>
      <defs>
        <linearGradient id={`${u}-lu`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1b0f2a" />
          <stop offset="0.6" stopColor="#3d2347" />
          <stop offset="1" stopColor="#0f2a33" />
        </linearGradient>
      </defs>
      <rect width="120" height="160" fill={`url(#${u}-lu)`} />
      {/* stalactites lit in cave colors */}
      {[
        [8, 46, '#f2c14e'],
        [20, 62, '#ff9f6b'],
        [34, 40, '#ffd9a0'],
        [48, 70, '#e86fa8'],
        [62, 52, '#ffd9a0'],
        [76, 66, '#f2c14e'],
        [90, 44, '#8fd3c7'],
        [104, 60, '#ff9f6b'],
        [116, 38, '#ffd9a0'],
      ].map(([x, h, c], i) => (
        <path key={i} d={`M${(x as number) - 7} 0 L${(x as number) + 7} 0 L${x} ${h} Z`} fill={c as string} opacity="0.9" />
      ))}
      {/* Dream Lake: the stalactites, mirrored */}
      <rect y="104" width="120" height="56" fill="#0f2a33" />
      {[
        [8, 26, '#f2c14e'],
        [34, 22, '#ffd9a0'],
        [48, 36, '#e86fa8'],
        [76, 34, '#f2c14e'],
        [104, 30, '#ff9f6b'],
      ].map(([x, h, c], i) => (
        <path key={i} d={`M${(x as number) - 7} 104 L${(x as number) + 7} 104 L${x} ${104 + (h as number)} Z`} fill={c as string} opacity="0.35" />
      ))}
      <path d="M0 104 H120" stroke="#8fd3c7" strokeWidth="0.8" opacity="0.6" />
      <text x="60" y="88" textAnchor="middle" fontFamily={DISPLAY} fontSize="15" fill="#fff2d6" letterSpacing="1">
        LURAY
      </text>
      <text x="60" y="100" textAnchor="middle" fontFamily={DISPLAY} fontSize="8" fill="#ffd9a0" letterSpacing="2">
        CAVERNS
      </text>
      <text x="60" y="150" textAnchor="middle" fontFamily={SERIF} fontSize="8" fill="#cde9e4">
        Shenandoah Valley · Virginia
      </text>
    </Poster>
  );
}

export function ZenonPoster({ u }: { u: string }) {
  return (
    <Poster>
      <defs>
        <linearGradient id={`${u}-ze`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#1a1350" />
          <stop offset="1" stopColor="#4b1f7a" />
        </linearGradient>
      </defs>
      <rect width="120" height="160" fill={`url(#${u}-ze)`} />
      {[
        [12, 18],
        [30, 40],
        [96, 22],
        [108, 52],
        [16, 70],
        [100, 92],
      ].map(([x, y], i) => (
        <path key={i} d={starPath(x, y, 2.6, 1, 4)} fill="#ffffff" opacity="0.85" />
      ))}
      {/* the space station ring */}
      <ellipse cx="60" cy="74" rx="44" ry="10" fill="none" stroke="#9fe6ff" strokeWidth="2.4" opacity="0.8" />
      {/* Zenon: platinum hair with pink + teal streaks */}
      <path d="M38 76 C36 50 48 38 60 38 C72 38 84 50 82 76 C80 96 72 102 60 102 C48 102 40 96 38 76 Z" fill="#f3efe0" />
      <path d="M44 60 C46 48 52 42 58 42 L54 74 Z" fill="#ff5fa8" />
      <path d="M76 60 C74 48 68 42 62 42 L66 74 Z" fill="#38d6c4" />
      <ellipse cx="60" cy="72" rx="13" ry="15" fill="#f6d6c0" />
      <circle cx="55" cy="70" r="1.6" fill="#2a1a40" />
      <circle cx="65" cy="70" r="1.6" fill="#2a1a40" />
      <path d="M56 78 Q60 81 64 78" stroke="#c4466c" strokeWidth="1.4" fill="none" strokeLinecap="round" />
      <path d="M40 104 C46 96 74 96 80 104 V112 H40 Z" fill="#c0c7d6" />
      <text x="60" y="28" textAnchor="middle" fontFamily={DISPLAY} fontSize="20" fill="#9fe6ff" letterSpacing="2">
        ZENON
      </text>
      <text x="60" y="128" textAnchor="middle" fontFamily={SERIF} fontSize="9" fill="#ffd6f0" fontStyle="italic">
        Girl of the 21st Century
      </text>
      <text x="60" y="148" textAnchor="middle" fontFamily={DISPLAY} fontSize="7" fill="#fff" letterSpacing="1">
        ZETUS LAPETUS!
      </text>
    </Poster>
  );
}
