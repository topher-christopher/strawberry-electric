/**
 * The pizza box, coffee cup, sardine tin, New Year toast and book toppers (100×100,
 * sitting on y≈96). Drop `public/assets/room/toppers/<id>.png` to replace.
 */
import { Topper } from './ToppersArt';

const DISPLAY = 'Bungee, Impact, sans-serif';

export function PizzaBoxTopper() {
  return (
    <Topper shadow={[50, 47]}>
      {/* lid propped open behind, with a peek of pizza */}
      <path d="M10 66 L18 34 H82 L90 66 Z" fill="#e6dcc4" stroke="#8a7650" strokeWidth="1" strokeLinejoin="round" />
      <text x="50" y="49" textAnchor="middle" fontFamily={DISPLAY} fontSize="8.4" fill="#1d1a18" textLength="56" lengthAdjust="spacingAndGlyphs">
        L&apos;INDUSTRIE
      </text>
      <text x="50" y="58" textAnchor="middle" fontFamily='"DM Serif Display", Georgia, serif' fontSize="6.4" fill="#c8372d">
        Pizzeria · Brooklyn
      </text>
      <ellipse cx="50" cy="74" rx="35" ry="9" fill="#f2b63c" stroke="#a8661e" strokeWidth="1" />
      <ellipse cx="50" cy="73.500" rx="29" ry="6.6" fill="#e2573a" opacity="0.7" />
      {[[34, 73], [50, 71], [66, 75], [45, 77]].map(([x, y], i) => (
        <ellipse key={i} cx={x} cy={y} rx="4.6" ry="2" fill="#fffaf0" />
      ))}
      <path d="M40 71 q3 -2.500 5 0 q-3 2.500 -5 0 Z M58 73 q3 -2.500 5 0 q-3 2.500 -5 0 Z" fill="#3f8a3c" />
      {/* box base */}
      <path d="M8 76 Q50 90 92 76 V90 Q92 95 86 96 H14 Q8 95 8 90 Z" fill="#f4ecd8" stroke="#8a7650" strokeWidth="1" />
      <path d="M12 86 H88" stroke="#c8372d" strokeWidth="2" strokeDasharray="5 3" />
    </Topper>
  );
}

export function MonkCupTopper() {
  return (
    <Topper shadow={[50, 24]}>
      <path d="M44 30 q-6 -8 0 -13 q6 -5 0 -12 M58 30 q-6 -8 0 -13 q5 -4 1 -9" stroke="#fff" strokeWidth="2" fill="none" strokeLinecap="round" opacity="0.7" />
      <path d="M28 42 H72 L66 92 Q66 96 60 96 H40 Q34 96 34 92 Z" fill="#fbf3e2" stroke="#8a7650" strokeWidth="1" />
      <path d="M30.4 60 H69.6 L66.8 82 H33.2 Z" fill="#6b4428" />
      <circle cx="50" cy="71" r="9" fill="#e9d7b4" />
      <path d="M43 76 Q41 66 50 63 Q59 66 57 76 Z" fill="#6b4428" />
      <circle cx="50" cy="71" r="4.4" fill="#e8b48c" />
      <path d="M47.4 70.400 q1.300 1.400 2.600 0 M50.400 70.400 q1.300 1.400 2.600 0" stroke="#3a2010" strokeWidth="0.8" fill="none" />
      <text x="50" y="89" textAnchor="middle" fontFamily={DISPLAY} fontSize="4.6" fill="#6b4428">
        SLEEPY MONK
      </text>
      <path d="M25 36 H75 L73 43 H27 Z" fill="#4a2a14" />
      <path d="M32 30 H68 L70 36 H30 Z" fill="#5c3a1e" />
    </Topper>
  );
}

export function SardinesTopper() {
  return (
    <Topper shadow={[50, 44]}>
      {/* lid peeled back, rolled on its key */}
      <path d="M60 62 H88 Q96 56 92 48 Q86 44 82 50 Q86 52 85 55 H60 Z" fill="#c9ccd6" stroke="#6b6f7a" strokeWidth="1" />
      <path d="M88 48 L96 38 M93 35 a3.500 3.500 0 1 0 7 0 a3.500 3.500 0 1 0 -7 0" stroke="#d9a94a" strokeWidth="2" fill="none" />
      {/* tin */}
      <rect x="8" y="62" width="84" height="14" rx="7" fill="#9aa0ad" stroke="#5a5f6b" strokeWidth="1" />
      <rect x="12" y="64" width="76" height="9" rx="4.500" fill="#f2c85a" />
      {[0, 1, 2].map((i) => (
        <g key={i} transform={`translate(${22 + i * 24} ${68.500}) scale(${i === 1 ? -1 : 1} 1)`}>
          <path d="M-11 0 Q-3 -5 7 0 Q-3 5 -11 0 Z M6 0 L11 -4 V4 Z" fill="#b8d4e0" stroke="#24507a" strokeWidth="0.8" />
          <circle cx="-7" cy="-0.600" r="0.900" fill="#14325c" />
        </g>
      ))}
      <path d="M8 69 V89 Q8 96 16 96 H84 Q92 96 92 89 V69 Q92 76 84 76 H16 Q8 76 8 69 Z" fill="#c8372d" stroke="#7a1f14" strokeWidth="1" />
      <text x="50" y="89.500" textAnchor="middle" fontFamily={DISPLAY} fontSize="9" fill="#fff4de" textLength="62" lengthAdjust="spacingAndGlyphs">
        SARDINHAS
      </text>
    </Topper>
  );
}

export function NewYearTopper() {
  return (
    <Topper shadow={[50, 40]}>
      {/* bottle */}
      <path d="M14 96 V62 Q14 54 20 50 V30 H30 V50 Q36 54 36 62 V96 Z" fill="#1f5a3a" stroke="#0d2f1c" strokeWidth="1" />
      <rect x="19" y="24" width="12" height="14" rx="2" fill="#e8c14e" />
      <rect x="16" y="66" width="18" height="17" rx="1.500" fill="#f6e7c4" />
      <text x="25" y="77" textAnchor="middle" fontFamily={DISPLAY} fontSize="6.4" fill="#7a3d00">
        2027
      </text>
      <path d="M18 60 V90" stroke="#fff" strokeOpacity="0.3" strokeWidth="2" />
      {/* two glasses clinking */}
      {[
        [52, -9],
        [76, 9],
      ].map(([x, r]) => (
        <g key={x} transform={`rotate(${r} ${x} 96)`}>
          <path d={`M${x - 8} 46 H${x + 8} Q${x + 8} 68 ${x} 70 Q${x - 8} 68 ${x - 8} 46 Z`} fill="#ffffff44" stroke="#fff" strokeWidth="1.200" />
          <path d={`M${x - 7} 54 H${x + 7} Q${x + 6} 67 ${x} 68.500 Q${x - 6} 67 ${x - 7} 54 Z`} fill="#ffd45c" />
          <path d={`M${x} 70 V93 M${x - 7} 95 H${x + 7}`} stroke="#fff" strokeWidth="1.800" strokeLinecap="round" />
          <circle cx={x - 2} cy="60" r="1.100" fill="#fff" />
          <circle cx={x + 2} cy="57" r="0.900" fill="#fff" />
        </g>
      ))}
      <path d="M64 36 V28 M57 39 L52 33 M71 39 L76 33" stroke="#ffd166" strokeWidth="2" strokeLinecap="round" />
    </Topper>
  );
}

/** A paperback lying flat on the set, spine toward the room. */
export function SlaughterhouseTopper() {
  return (
    <Topper shadow={[50, 48]}>
      {/* top cover, seen at a slant */}
      <path d="M4 74 L13 62 H95 L96 74 Z" fill="#a82a22" stroke="#4a100c" strokeWidth="1" strokeLinejoin="round" />
      <path d="M17 66 H86" stroke="#f2e3c4" strokeWidth="1" opacity="0.5" />
      {/* spine */}
      <rect x="4" y="74" width="92" height="22" rx="2.500" fill="#c8372d" stroke="#4a100c" strokeWidth="1.200" />
      <rect x="9" y="74.600" width="3.400" height="20.800" fill="#f2e3c4" />
      <rect x="88" y="74.600" width="3.400" height="20.800" fill="#f2e3c4" />
      <text x="50" y="84.500" textAnchor="middle" fontFamily={DISPLAY} fontSize="6.800" fill="#fff4de" textLength="70" lengthAdjust="spacingAndGlyphs">
        SLAUGHTERHOUSE-FIVE
      </text>
      <text x="50" y="92.500" textAnchor="middle" fontFamily='"DM Serif Display", Georgia, serif' fontSize="6" fill="#1c1714" letterSpacing="2">
        VONNEGUT
      </text>
      {/* a bookmark ribbon */}
      <path d="M78 62 L82 62 L84 52 L81 55 L78 52 Z" fill="#f2c418" stroke="#8a6a00" strokeWidth="0.600" />
    </Topper>
  );
}
