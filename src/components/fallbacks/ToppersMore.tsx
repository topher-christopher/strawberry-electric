/**
 * Toppers added in v1.3 (100×100, sitting on y≈96).
 * Drop `public/assets/room/toppers/<id>.png` (transparent, 1:1) to replace.
 */
import { Topper } from './ToppersArt';
import { HAYSTACK_PATH } from './shapes';
import { ChryslerTower } from './PostersMore';

export function PolaroidTopper() {
  return (
    <Topper shadow={[50, 38]}>
      {/* body */}
      <path d="M20 42 Q20 36 26 36 H74 Q80 36 80 42 L86 74 H14 Z" fill="#f4f1ea" stroke="#8f8a80" strokeWidth="1" strokeLinejoin="round" />
      <path d="M14 74 H86 V90 Q86 96 80 96 H20 Q14 96 14 90 Z" fill="#e3ded2" stroke="#8f8a80" strokeWidth="1" />
      {/* picture slot */}
      <rect x="23" y="85" width="54" height="4" rx="2" fill="#26242a" />
      {/* rainbow stripe */}
      {['#e23b3b', '#f28b24', '#f2c418', '#39b54a', '#2f7dd6'].map((c, i) => (
        <rect key={c} x={45 + i * 2} y="60" width="2.05" height="22" fill={c} />
      ))}
      <circle cx="50" cy="55" r="17" fill="#2c2a31" stroke="#111" strokeWidth="1" />
      <circle cx="50" cy="55" r="11" fill="#17161b" stroke="#6b6f7a" strokeWidth="1.4" />
      <circle cx="50" cy="55" r="6" fill="#31476f" />
      <path d="M46 52 Q49 49 53 50" stroke="#fff" strokeOpacity="0.6" strokeWidth="1.4" fill="none" strokeLinecap="round" />
      <rect x="24" y="41" width="12" height="9" rx="1.5" fill="#bcd6e8" stroke="#6b6f7a" strokeWidth="0.8" />
      <rect x="66" y="41" width="9" height="9" rx="1.5" fill="#2c2a31" />
      <circle cx="74" cy="66" r="3.2" fill="#e23b3b" stroke="#8a1c1c" strokeWidth="0.8" />
    </Topper>
  );
}

export function HaystackFrameTopper({ u }: { u: string }) {
  return (
    <Topper shadow={[50, 42]}>
      <path d="M64 86 L82 96 H70 Z" fill="#5c3a1e" />
      <rect x="10" y="34" width="80" height="60" rx="3" fill="#a9713f" stroke="#5c3a1e" strokeWidth="1.2" />
      <rect x="13" y="37" width="74" height="54" rx="2" fill="none" stroke="#d6a36b" strokeWidth="1" />
      <defs>
        <clipPath id={`${u}-hf`}>
          <rect x="17" y="41" width="66" height="46" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${u}-hf)`}>
        <rect x="17" y="41" width="66" height="30" fill="#f6bfa2" />
        <rect x="17" y="41" width="66" height="14" fill="#8fb3d6" />
        <circle cx="30" cy="62" r="5" fill="#fff3c4" />
        <rect x="17" y="69" width="66" height="18" fill="#4d7f95" />
        <path d={HAYSTACK_PATH} transform="translate(32 41) scale(0.46 0.44)" fill="#38303f" />
        <path d="M71 72 L74 62 L78 72 Z" fill="#38303f" />
        <path className="topper-wave" d="M10 75 q6 -3 12 0 t12 0 t12 0 t12 0 t12 0 t12 0 t12 0" stroke="#dff3f8" strokeWidth="1.2" fill="none" />
        <path d="M17 80 Q50 76 83 81 V87 H17 Z" fill="#e7cfa4" />
      </g>
    </Topper>
  );
}

export function ChryslerTopper() {
  return (
    <Topper shadow={[50, 24]}>
      <g transform="translate(5 3) scale(0.75 0.68)">
        <ChryslerTower stroke="#4a5568" />
      </g>
      <rect x="30" y="90" width="40" height="6" rx="1.5" fill="#2b2b30" stroke="#111" strokeWidth="0.8" />
      <rect x="38" y="91.6" width="24" height="2.6" rx="0.8" fill="#d9a94a" />
    </Topper>
  );
}

export function TillamookCartonTopper() {
  return (
    <Topper shadow={[52, 44]}>
      {/* lid, leaning to the side */}
      <g transform="rotate(-24 82 84)">
        <ellipse cx="82" cy="84" rx="15" ry="9" fill="#14325c" stroke="#0b1d38" strokeWidth="1" />
        <ellipse cx="82" cy="83" rx="10" ry="5.4" fill="none" stroke="#ffc63d" strokeWidth="1" />
      </g>
      {/* spoon poking out */}
      <path d="M48 56 L70 20" stroke="#c9ccd6" strokeWidth="4" strokeLinecap="round" />
      <ellipse cx="72" cy="17" rx="4.6" ry="7" transform="rotate(32 72 17)" fill="#e4e7ee" stroke="#9aa0ad" strokeWidth="0.8" />
      {/* tub */}
      <path d="M17 48 H65 L60 92 Q60 96 54 96 H28 Q22 96 22 92 Z" fill="#fbf3e2" stroke="#8f7a52" strokeWidth="1" />
      <path d="M18.6 62 H63.4 L61.4 80 H20.6 Z" fill="#14325c" />
      <text x="41" y="73" textAnchor="middle" fontFamily='"DM Serif Display", Georgia, serif' fontSize="10" fill="#fff">
        Tillamook
      </text>
      <text x="41" y="89" textAnchor="middle" fontFamily="Bungee, Impact, sans-serif" fontSize="4.2" fill="#a0561c">
        ICE CREAM
      </text>
      {/* open top: scraped empty */}
      <ellipse cx="41" cy="48" rx="24.6" ry="7.4" fill="#e9dcc0" stroke="#8f7a52" strokeWidth="1.2" />
      <ellipse cx="41" cy="49" rx="20" ry="5" fill="#c9b690" />
      <path d="M30 49 q6 3 12 0 M44 51 q4 1.500 9 -1" stroke="#f3e6c8" strokeWidth="1.4" fill="none" strokeLinecap="round" />
    </Topper>
  );
}
