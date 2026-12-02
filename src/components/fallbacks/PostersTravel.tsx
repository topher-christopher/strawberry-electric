/**
 * The travel posters (120×160): Barcelona, Sevilla, Porto, Lisbon and the
 * sardine tin label. Stylized drawings — drop real art into
 * `public/assets/room/posters/<id>.png` to replace any of them.
 */
import { Poster, DISPLAY, starPath } from './PostersArt';

export const SERIF = '"DM Serif Display", Georgia, serif';

/** A city name up top and the sight underneath, on solid bands. */
export function Titles({ city, sight, band, ink, accent }: { city: string; sight: string; band: string; ink: string; accent: string }) {
  return (
    <g>
      <rect width="120" height="26" fill={band} />
      <text x="60" y="18.5" textAnchor="middle" fontFamily={DISPLAY} fontSize="13" fill={ink} letterSpacing="0.5">
        {city}
      </text>
      <rect y="140" width="120" height="20" fill={band} />
      <text x="60" y="153.5" textAnchor="middle" fontFamily={SERIF} fontSize="10" fill={accent}>
        {sight}
      </text>
    </g>
  );
}

function Sky({ id, from, to }: { id: string; from: string; to: string }) {
  return (
    <>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={from} />
          <stop offset="1" stopColor={to} />
        </linearGradient>
      </defs>
      <rect width="120" height="160" fill={`url(#${id})`} />
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Barcelona                                                           */
/* ------------------------------------------------------------------ */

export function SagradaPoster({ u }: { u: string }) {
  const spires: [number, number, number][] = [
    [30, 58, 9],
    [45, 40, 10],
    [60, 32, 12],
    [75, 40, 10],
    [90, 58, 9],
  ];
  return (
    <Poster>
      <Sky id={`${u}-sf`} from="#5aa7d8" to="#ffd9a8" />
      <circle cx="102" cy="46" r="9" fill="#fff0b8" />
      {spires.map(([x, top, w], i) => (
        <g key={x}>
          <path d={`M${x - w / 2} 128 L${x - w / 2} ${top + 26} Q${x - w / 2} ${top + 6} ${x} ${top} Q${x + w / 2} ${top + 6} ${x + w / 2} ${top + 26} L${x + w / 2} 128 Z`} fill={i % 2 ? '#b8845a' : '#c9956a'} stroke="#7a4f32" strokeWidth="0.8" />
          {[0, 1, 2, 3, 4, 5].map((k) => (
            <ellipse key={k} cx={x} cy={top + 20 + k * 11} rx={w * 0.18} ry="3.4" fill="#6b452c" />
          ))}
          <circle cx={x} cy={top - 3} r="2.6" fill={['#d6402f', '#f2c14e', '#fff', '#f2c14e', '#3f8f5a'][i]} />
          <path d={`M${x - 3.4} ${top - 3} H${x + 3.4} M${x} ${top - 7} V${top}`} stroke="#7a4f32" strokeWidth="0.9" />
        </g>
      ))}
      <rect x="22" y="112" width="76" height="22" fill="#a8744c" />
      {[34, 60, 86].map((x) => (
        <path key={x} d={`M${x - 9} 134 V124 Q${x} 110 ${x + 9} 124 V134 Z`} fill="#4f3120" />
      ))}
      <path d="M0 134 Q14 122 26 134 Q36 126 40 134 H0 Z M80 134 Q92 122 104 134 Q112 126 120 134 H80 Z" fill="#3f7a45" />
      <rect y="132" width="120" height="8" fill="#7a5a40" />
      <Titles city="BARCELONA" sight="Sagrada Família" band="#7a3b28" ink="#ffe3b0" accent="#fff4de" />
    </Poster>
  );
}

export function ParkGuellPoster({ u }: { u: string }) {
  const tiles = ['#2f7dd6', '#f2c418', '#e2574a', '#37a86b', '#f28b24', '#ffffff'];
  return (
    <Poster>
      <Sky id={`${u}-pg`} from="#3f9fd8" to="#c8ecff" />
      {/* gingerbread gatehouses */}
      {[
        [26, 62, 1],
        [94, 70, 0.85],
      ].map(([x, y, s], i) => (
        <g key={i} transform={`translate(${x} ${y}) scale(${s})`}>
          <path d="M-17 52 V14 Q0 4 17 14 V52 Z" fill="#c98a4a" stroke="#7a4f22" strokeWidth="1" />
          <path d="M-22 18 Q-12 -4 0 -6 Q12 -4 22 18 Q11 12 0 18 Q-11 12 -22 18 Z" fill="#f6f1e6" stroke="#7a4f22" strokeWidth="1" />
          <path d="M-2 -6 V-26 M-6 -20 H2" stroke="#2f7dd6" strokeWidth="3" strokeLinecap="round" />
          {[-9, 3].map((wx) => (
            <rect key={wx} x={wx} y="22" width="6" height="10" rx="3" fill="#3a2410" />
          ))}
        </g>
      ))}
      {/* the wavy mosaic bench */}
      <path d="M0 106 Q15 92 30 106 T60 106 T90 106 T120 106 V140 H0 Z" fill="#e9dfc8" />
      {Array.from({ length: 40 }, (_, i) => {
        const x = 2 + (i % 20) * 6;
        const y = 106 - Math.sin((x / 30) * Math.PI) * 7 + (i < 20 ? 3 : 11);
        return <path key={i} d={`M${x} ${y} l5 -1 l-1 6 l-4 0 Z`} fill={tiles[(i * 7) % tiles.length]} />;
      })}
      {/* el drac, the mosaic lizard */}
      <path d="M42 134 Q46 122 58 124 Q72 126 74 118 Q82 112 86 120 Q84 128 76 126 Q70 136 56 134 L50 140 L48 133 Z" fill="#2f9e8f" stroke="#145a52" strokeWidth="1" />
      {[[52, 128], [60, 129], [68, 126], [77, 120]].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="2" fill={tiles[i]} />
      ))}
      <Titles city="BARCELONA" sight="Park Güell" band="#145a7a" ink="#fff" accent="#ffe27a" />
    </Poster>
  );
}

export function GothicPoster({ u }: { u: string }) {
  return (
    <Poster>
      <Sky id={`${u}-gq`} from="#1c2448" to="#5a4a6e" />
      <circle cx="60" cy="44" r="7" fill="#fff1c2" />
      {/* alley walls */}
      <path d="M0 26 L40 52 V140 H0 Z" fill="#6e5844" />
      <path d="M120 26 L80 52 V140 H120 Z" fill="#5c493a" />
      {[0, 1, 2, 3].map((r) => (
        <path key={r} d={`M0 ${52 + r * 24} L40 ${70 + r * 18} M120 ${52 + r * 24} L80 ${70 + r * 18}`} stroke="#00000040" strokeWidth="0.8" />
      ))}
      {[10, 26].map((x) =>
        [60, 92].map((y) => <path key={`${x}-${y}`} d={`M${x} ${y + 16} V${y + 5} Q${x + 4} ${y - 4} ${x + 8} ${y + 5} V${y + 16} Z M${112 - x} ${y + 16} V${y + 5} Q${116 - x} ${y - 4} ${120 - x} ${y + 5} V${y + 16} Z`} fill="#ffd27a" />),
      )}
      {/* the carved bridge */}
      <path d="M22 60 H98 V86 Q60 66 22 86 Z" fill="#bfa887" stroke="#5f4c36" strokeWidth="1" />
      <path d="M22 60 Q60 52 98 60" fill="none" stroke="#5f4c36" strokeWidth="2" />
      {[34, 47, 60, 73, 86].map((x) => (
        <path key={x} d={`M${x - 4} 73 V66 Q${x} 58 ${x + 4} 66 V73 Z`} fill="#34283a" />
      ))}
      <path d="M40 140 L52 100 H68 L80 140 Z" fill="#8c7660" />
      <path d="M44 128 H76 M48 114 H72" stroke="#5f4c36" strokeWidth="0.8" />
      <path d="M36 92 h8 v4" stroke="#1d1410" strokeWidth="1.4" fill="none" />
      <path d="M41 96 h6 l-1.500 8 h-3 Z" fill="#ffd27a" />
      <circle cx="44" cy="100" r="9" fill="#ffd27a" opacity="0.28" />
      <Titles city="BARCELONA" sight="Gothic Quarter" band="#231a2e" ink="#ffd27a" accent="#f1e6d4" />
    </Poster>
  );
}

/* ------------------------------------------------------------------ */
/* Sevilla                                                             */
/* ------------------------------------------------------------------ */

export function AlcazarPoster() {
  const arch = (x: number, w: number, top: number) => `M${x} 118 V${top + 20} C${x - 4} ${top + 6} ${x + w * 0.25} ${top} ${x + w / 2} ${top} C${x + w * 0.75} ${top} ${x + w + 4} ${top + 6} ${x + w} ${top + 20} V118 Z`;
  return (
    <Poster>
      <rect width="120" height="160" fill="#d8a263" />
      {Array.from({ length: 96 }, (_, i) => (
        <path key={i} d={starPath(5 + (i % 12) * 10, 31 + Math.floor(i / 12) * 8, 3.4, 1.7, 8)} fill="#f0cc94" />
      ))}
      <path d={arch(38, 44, 46)} fill="#2c5f7a" stroke="#fff0d0" strokeWidth="2.4" />
      <path d={arch(8, 22, 66)} fill="#2c5f7a" stroke="#fff0d0" strokeWidth="2" />
      <path d={arch(90, 22, 66)} fill="#2c5f7a" stroke="#fff0d0" strokeWidth="2" />
      {[34, 86].map((x) => (
        <rect key={x} x={x - 2} y="76" width="4" height="42" fill="#fff0d0" />
      ))}
      {/* courtyard pool */}
      <rect y="116" width="120" height="24" fill="#b9733f" />
      <path d="M46 118 H74 L88 140 H32 Z" fill="#3f93a8" />
      <path d="M52 124 H68 M46 132 H74" stroke="#c8eef2" strokeWidth="1" />
      {[16, 104].map((x) => (
        <g key={x}>
          <rect x={x - 1.5} y="112" width="3" height="16" fill="#6b4423" />
          <circle cx={x} cy="108" r="12" fill="#3f7a3a" />
          {[[-5, -3], [4, 2], [1, -7], [-2, 5]].map(([dx, dy], i) => (
            <circle key={i} cx={x + dx} cy={108 + dy} r="2.4" fill="#f28b24" />
          ))}
        </g>
      ))}
      <Titles city="SEVILLA" sight="Real Alcázar" band="#1f4a63" ink="#ffe3a8" accent="#fff4de" />
    </Poster>
  );
}

export function FlamencoPoster() {
  return (
    <Poster>
      <rect width="120" height="160" fill="#f6c453" />
      <circle cx="60" cy="76" r="46" fill="#f28b3c" />
      {/* fan */}
      <path d="M78 58 L112 36 A40 40 0 0 1 112 76 Z" fill="#1d1420" />
      {[-24, -12, 0, 12, 24].map((a) => (
        <path key={a} d="M78 58 L112 56" stroke="#f6c453" strokeWidth="0.9" transform={`rotate(${a} 78 58)`} />
      ))}
      {/* ruffled dress, mid-turn */}
      <path d="M56 70 L68 70 L72 88 Q86 104 108 108 Q96 114 102 124 Q86 120 82 132 Q70 124 60 136 Q50 124 36 132 Q34 120 14 124 Q30 112 24 102 Q44 102 52 88 Z" fill="#c8102e" />
      <path d="M24 108 Q44 112 52 104 Q62 118 74 106 Q86 116 100 108 M20 122 Q36 122 46 116 Q60 130 76 118 Q88 124 98 120" fill="none" stroke="#7d0a1e" strokeWidth="1.8" />
      {[[40, 108], [58, 100], [70, 118], [86, 112], [50, 122], [64, 112], [32, 118], [92, 118]].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="2" fill="#fff" />
      ))}
      <path d="M55 70 Q52 56 58 52 H66 Q72 58 69 70 Z" fill="#c8102e" />
      <circle cx="62" cy="45" r="7.5" fill="#e8b48c" />
      <path d="M54 44 Q54 34 63 35 Q72 36 70 46 Q66 40 58 42 Z" fill="#1d1420" />
      <circle cx="70" cy="39" r="4.4" fill="#c8102e" />
      <path d="M57 56 Q40 52 44 34 M67 56 Q78 62 80 58" stroke="#e8b48c" strokeWidth="3.4" fill="none" strokeLinecap="round" />
      <Titles city="FLAMENCO" sight="Sevilla" band="#7d0a1e" ink="#ffe3a8" accent="#fff4de" />
    </Poster>
  );
}

export function SevillaCathedralPoster({ u }: { u: string }) {
  return (
    <Poster>
      <Sky id={`${u}-sc`} from="#35548f" to="#ffbe7a" />
      {/* nave and pinnacles */}
      <path d="M4 140 V96 L14 84 L24 96 V90 L38 76 L52 90 V102 L62 92 L72 102 V140 Z" fill="#b98550" stroke="#6b4a2a" strokeWidth="1" />
      {[4, 24, 38, 52, 72].map((x) => (
        <path key={x} d={`M${x - 2} 96 L${x} 78 L${x + 2} 96 Z`} fill="#d6a870" />
      ))}
      <circle cx="38" cy="96" r="8" fill="#3a2a55" stroke="#ffd9a0" strokeWidth="1.4" />
      {[14, 62].map((x) => (
        <path key={x} d={`M${x - 5} 140 V120 Q${x} 108 ${x + 5} 120 V140 Z`} fill="#4a3018" />
      ))}
      {/* La Giralda */}
      <rect x="78" y="62" width="26" height="78" fill="#d29a5c" stroke="#6b4a2a" strokeWidth="1" />
      {[72, 90, 108].map((y) => (
        <path key={y} d={`M86 ${y + 10} V${y + 4} Q91 ${y - 3} 96 ${y + 4} V${y + 10} Z`} fill="#4a3018" />
      ))}
      <rect x="81" y="48" width="20" height="14" fill="#e4b47a" stroke="#6b4a2a" strokeWidth="1" />
      <path d="M85 62 V55 Q91 47 97 55 V62 Z" fill="#35548f" />
      <rect x="85" y="38" width="12" height="10" fill="#d29a5c" stroke="#6b4a2a" strokeWidth="1" />
      <path d="M85 38 Q91 28 97 38 Z" fill="#e4b47a" stroke="#6b4a2a" strokeWidth="1" />
      <path d="M91 32 V28 M91 28 l5 2 l-5 3" stroke="#3a2a14" strokeWidth="1.4" fill="none" />
      <Titles city="SEVILLA" sight="La Catedral" band="#26365c" ink="#ffd9a0" accent="#fff4de" />
    </Poster>
  );
}

export function BetisPoster() {
  return (
    <Poster>
      <rect width="120" height="160" fill="#f7f7f2" />
      {[0, 30, 60, 90].map((x) => (
        <rect key={x} x={x} width="15" height="160" fill="#0d9a4a" />
      ))}
      <circle cx="60" cy="82" r="34" fill="#fff" stroke="#08683a" strokeWidth="3" />
      <path d="M60 68 L73 77 L68 93 H52 L47 77 Z" fill="#16231c" />
      <path d="M60 68 V50 M73 77 L90 70 M68 93 L79 109 M52 93 L41 109 M47 77 L30 70" stroke="#16231c" strokeWidth="2" />
      {[[60, 50], [90, 72], [79, 108], [41, 108], [30, 72]].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="4.4" fill="#16231c" />
      ))}
      <path d={starPath(60, 38, 5, 2.2)} fill="#ffd23f" stroke="#08683a" strokeWidth="0.8" />
      <Titles city="REAL BETIS" sight="Verdiblancos · Sevilla" band="#08683a" ink="#fff" accent="#e8ffe9" />
    </Poster>
  );
}

/* ------------------------------------------------------------------ */
/* Porto                                                               */
/* ------------------------------------------------------------------ */

export function DouroPoster({ u }: { u: string }) {
  return (
    <Poster>
      <Sky id={`${u}-dv`} from="#f0a860" to="#ffe6b0" />
      <circle cx="92" cy="46" r="10" fill="#fff4c8" />
      {/* terraced vineyard hills */}
      <path d="M0 76 Q26 48 62 78 V118 H0 Z" fill="#7d8f3a" />
      <path d="M46 92 Q84 54 120 74 V118 H46 Z" fill="#98a544" />
      {[0, 1, 2, 3, 4].map((i) => (
        <path key={i} d={`M0 ${82 + i * 8} Q28 ${62 + i * 9} 62 ${88 + i * 7} M58 ${92 + i * 6} Q88 ${66 + i * 8} 120 ${82 + i * 7}`} stroke="#4f5c22" strokeWidth="1.2" fill="none" strokeDasharray="3 1.6" />
      ))}
      <path d="M0 112 Q50 102 120 114 V140 H0 Z" fill="#4a7f95" />
      {/* a rabelo boat loaded with barrels */}
      <path d="M18 124 Q36 136 66 126 L62 132 Q38 140 24 131 Z" fill="#5a3418" />
      <path d="M42 124 V102 L58 106 L58 120 L42 118" fill="#f6ead0" stroke="#5a3418" strokeWidth="0.9" />
      {[26, 34, 50].map((x) => (
        <ellipse key={x} cx={x} cy="125" rx="4.4" ry="3.6" fill="#8a5428" stroke="#3a2008" strokeWidth="0.7" />
      ))}
      {/* a glass of port */}
      <path d="M88 102 H108 Q108 120 98 122 Q88 120 88 102 Z" fill="#ffffff55" stroke="#fff" strokeWidth="1.2" />
      <path d="M89 108 H107 Q105 119 98 120 Q91 119 89 108 Z" fill="#8c1030" />
      <path d="M98 122 V134 M90 135 H106" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" />
      <Titles city="PORTO" sight="Douro Valley" band="#6e1230" ink="#ffe0a8" accent="#fff4de" />
    </Poster>
  );
}

export function PortoBridgesPoster({ u }: { u: string }) {
  const houses = ['#e2574a', '#f2c14e', '#f4f1e6', '#4f9ec2', '#e89048', '#7fae6b', '#d96f8a'];
  return (
    <Poster>
      <Sky id={`${u}-pb`} from="#4a6fa8" to="#ffc99a" />
      {/* Ponte Dom Luís I */}
      <path d="M-6 64 H126" stroke="#2b3348" strokeWidth="4" />
      <path d="M2 112 Q60 44 118 112" fill="none" stroke="#2b3348" strokeWidth="3.4" />
      <path d="M10 118 Q60 58 110 118" fill="none" stroke="#2b3348" strokeWidth="2" />
      {Array.from({ length: 13 }, (_, i) => {
        const x = 8 + i * 8.7;
        const t = (x - 2) / 116;
        const y = 112 - 4 * 34 * t * (1 - t);
        return <path key={i} d={`M${x} 64 V${y} L${x + 8.7} 66`} stroke="#2b3348" strokeWidth="0.8" fill="none" />;
      })}
      {/* Ribeira houses */}
      {houses.map((c, i) => {
        const x = i * 17.2;
        const top = 98 + ((i * 7) % 14);
        return (
          <g key={c}>
            <rect x={x} y={top} width="17.4" height={126 - top} fill={c} stroke="#3a2418" strokeWidth="0.5" />
            <path d={`M${x} ${top} l8.7 -7 l8.7 7 Z`} fill="#a8482c" />
            {[top + 4, top + 13].map((y) => (
              <path key={y} d={`M${x + 3} ${y} h4 v5 h-4 Z M${x + 10} ${y} h4 v5 h-4 Z`} fill="#29364f" />
            ))}
          </g>
        );
      })}
      <rect y="125" width="120" height="15" fill="#33688a" />
      <path d="M8 130 h18 M44 134 h26 M88 130 h22" stroke="#bfe0ee" strokeWidth="1.2" />
      <Titles city="PORTO" sight="Ponte Dom Luís I" band="#2b3348" ink="#ffc99a" accent="#fff4de" />
    </Poster>
  );
}

/* ------------------------------------------------------------------ */
/* Lisbon                                                              */
/* ------------------------------------------------------------------ */

export function NataPoster() {
  return (
    <Poster>
      <rect width="120" height="160" fill="#f7f6ef" />
      {/* azulejo tiles */}
      {Array.from({ length: 30 }, (_, i) => {
        const x = (i % 5) * 24;
        const y = 26 + Math.floor(i / 5) * 24;
        return (
          <g key={i} stroke="#2b5ca8" fill="none" strokeWidth="1.2">
            <rect x={x} y={y} width="24" height="24" strokeOpacity="0.45" />
            <path d={`M${x + 12} ${y + 3} Q${x + 15} ${y + 9} ${x + 21} ${y + 12} Q${x + 15} ${y + 15} ${x + 12} ${y + 21} Q${x + 9} ${y + 15} ${x + 3} ${y + 12} Q${x + 9} ${y + 9} ${x + 12} ${y + 3} Z`} />
            <circle cx={x + 12} cy={y + 12} r="2" fill="#f2b134" stroke="none" />
          </g>
        );
      })}
      <ellipse cx="60" cy="104" rx="52" ry="28" fill="#fff" stroke="#2b5ca8" strokeWidth="2.4" />
      {[
        [40, 94],
        [80, 94],
        [60, 112],
      ].map(([x, y], i) => (
        <g key={i}>
          <ellipse cx={x} cy={y + 5} rx="19" ry="11" fill="#c98a3a" />
          <ellipse cx={x} cy={y} rx="19" ry="10.5" fill="#e8b45a" stroke="#a8661e" strokeWidth="1" />
          <ellipse cx={x} cy={y} rx="14" ry="7.4" fill="#ffd45c" />
          <ellipse cx={x - 5} cy={y - 1} rx="4" ry="2.2" fill="#8a4a10" opacity="0.8" />
          <ellipse cx={x + 6} cy={y + 2} rx="3" ry="1.8" fill="#8a4a10" opacity="0.65" />
        </g>
      ))}
      <Titles city="LISBOA" sight="Pastéis de Nata" band="#2b5ca8" ink="#fff" accent="#ffe08a" />
    </Poster>
  );
}

export function TramPoster({ u }: { u: string }) {
  return (
    <Poster>
      <Sky id={`${u}-tr`} from="#6fb4e0" to="#ffe2c2" />
      {/* pastel buildings up the hill */}
      {[
        [0, 52, '#e8a0a8'],
        [22, 66, '#f6d48a'],
        [86, 44, '#a8d4c0'],
        [102, 58, '#f2b07a'],
      ].map(([x, y, c]) => (
        <g key={x as number}>
          <rect x={x as number} y={y as number} width="22" height="80" fill={c as string} />
          <path d={`M${x} ${y} h22 l-3 -6 h-16 Z`} fill="#a8482c" />
          {[6, 22, 38].map((dy) => (
            <path key={dy} d={`M${(x as number) + 4} ${(y as number) + dy} h5 v8 h-5 Z M${(x as number) + 13} ${(y as number) + dy} h5 v8 h-5 Z`} fill="#3a5068" />
          ))}
        </g>
      ))}
      <path d="M0 126 L120 114 V140 H0 Z" fill="#9a8e86" />
      <path d="M0 133 L120 121 M0 139 L120 127" stroke="#5c524c" strokeWidth="1.2" />
      <path d="M0 34 L120 46 M60 40 L56 56" stroke="#2b2233" strokeWidth="0.8" />
      {/* tram 28 */}
      <g transform="rotate(-6 60 94)">
        <rect x="26" y="56" width="68" height="66" rx="9" fill="#ffcc1f" stroke="#6b4a00" strokeWidth="1.4" />
        <rect x="32" y="50" width="56" height="9" rx="4" fill="#f4f1e6" stroke="#6b4a00" strokeWidth="1" />
        {[31, 52, 73].map((x) => (
          <rect key={x} x={x} y="70" width="16" height="22" rx="2" fill="#bfe4f7" stroke="#6b4a00" strokeWidth="1" />
        ))}
        <rect x="46" y="60" width="28" height="8" rx="2" fill="#2b2233" />
        <text x="60" y="66.4" textAnchor="middle" fontFamily={DISPLAY} fontSize="5.6" fill="#ffe27a">
          28 GRAÇA
        </text>
        <rect x="26" y="98" width="68" height="5" fill="#f4f1e6" />
        <circle cx="36" cy="112" r="3.4" fill="#fff4b0" />
        <circle cx="84" cy="112" r="3.4" fill="#fff4b0" />
        <circle cx="40" cy="124" r="6" fill="#2b2233" />
        <circle cx="80" cy="124" r="6" fill="#2b2233" />
      </g>
      {/* "À nossa!" is the Portuguese cheers (to us!) */}
      <Titles city="LISBOA" sight="À nossa!" band="#a8321e" ink="#ffe27a" accent="#fff4de" />
    </Poster>
  );
}

/* ------------------------------------------------------------------ */

function Sardine({ x, y, flip, body }: { x: number; y: number; flip?: boolean; body: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -1 : 1} 1)`}>
      <path d="M-34 0 Q-14 -13 18 -7 Q26 -5 30 0 Q26 5 18 7 Q-14 13 -34 0 Z" fill={body} stroke="#14325c" strokeWidth="1.1" />
      <path d="M28 0 L42 -9 L38 0 L42 9 Z" fill={body} stroke="#14325c" strokeWidth="1.1" strokeLinejoin="round" />
      <path d="M-30 -3 Q-6 -9 24 -3" stroke="#14325c" strokeWidth="2.6" fill="none" opacity="0.55" />
      <path d="M-20 -7 Q-15 0 -20 7" stroke="#14325c" strokeWidth="0.9" fill="none" />
      <circle cx="-26" cy="-2" r="2.4" fill="#fff" stroke="#14325c" strokeWidth="0.7" />
      <circle cx="-26" cy="-2" r="1" fill="#14325c" />
      {[-8, 2, 12].map((dx) => (
        <circle key={dx} cx={dx} cy="1" r="1.3" fill="#14325c" opacity="0.6" />
      ))}
    </g>
  );
}

export function SardinesPoster() {
  return (
    <Poster>
      <rect width="120" height="160" fill="#f6e7c4" />
      <rect x="5" y="5" width="110" height="150" fill="none" stroke="#c8372d" strokeWidth="3" />
      <rect x="10" y="10" width="100" height="140" fill="none" stroke="#14325c" strokeWidth="1" />
      <rect x="10" y="10" width="100" height="28" fill="#c8372d" />
      <text x="60" y="30" textAnchor="middle" fontFamily={DISPLAY} fontSize="13" fill="#fff4de" textLength="88" lengthAdjust="spacingAndGlyphs">
        SARDINHAS
      </text>
      <Sardine x={58} y={58} body="#9fc8d8" />
      <Sardine x={62} y={83} flip body="#f2b134" />
      <Sardine x={58} y={108} body="#e8806a" />
      <rect x="10" y="123" width="100" height="27" fill="#14325c" />
      <text x="60" y="137" textAnchor="middle" fontFamily={SERIF} fontSize="11" fill="#fff4de">
        à portuguesa
      </text>
      <text x="60" y="146.5" textAnchor="middle" fontFamily={DISPLAY} fontSize="5.4" fill="#f2b134" letterSpacing="2">
        IN OLIVE OIL
      </text>
    </Poster>
  );
}
