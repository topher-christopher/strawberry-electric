/**
 * The Waluigi, Shy Guy, go-kart and banana-peel toppers (100×100, sitting on y≈96).
 * Drop `public/assets/room/toppers/<id>.png` (transparent, 1:1) to replace any of them.
 */
import { Topper } from './ToppersArt';

const OUTLINE = '#1a0730';

/** A tiny Waluigi, arms flung out mid-"WAH!". */
export function WaluigiTopper() {
  return (
    <Topper shadow={[50, 30]}>
      {/* boots + legs */}
      <ellipse cx="40" cy="93.500" rx="9" ry="3.800" fill="#2b2233" />
      <ellipse cx="60" cy="93.500" rx="9" ry="3.800" fill="#2b2233" />
      <path d="M37 80 H47 V92 H37 Z M53 80 H63 V92 H53 Z" fill="#2b2f6b" stroke={OUTLINE} strokeWidth="1" />
      {/* arms flung out */}
      <path d="M33 66 Q20 62 14 50" stroke="#7a3cb8" strokeWidth="8" fill="none" strokeLinecap="round" />
      <path d="M67 66 Q80 62 86 50" stroke="#7a3cb8" strokeWidth="8" fill="none" strokeLinecap="round" />
      <circle cx="13" cy="47" r="5.600" fill="#fff" stroke={OUTLINE} strokeWidth="1" />
      <circle cx="87" cy="47" r="5.600" fill="#fff" stroke={OUTLINE} strokeWidth="1" />
      {/* torso: purple shirt, navy overalls */}
      <path d="M32 66 Q50 60 68 66 L70 84 H30 Z" fill="#7a3cb8" stroke={OUTLINE} strokeWidth="1.200" strokeLinejoin="round" />
      <path d="M38 70 H62 L65 86 Q50 91 35 86 Z" fill="#2b2f6b" stroke={OUTLINE} strokeWidth="1" strokeLinejoin="round" />
      <circle cx="42" cy="72.500" r="2" fill="#ffd400" />
      <circle cx="58" cy="72.500" r="2" fill="#ffd400" />
      {/* head */}
      <ellipse cx="29" cy="44" rx="3.400" ry="4.600" fill="#f6c79d" stroke={OUTLINE} strokeWidth="1" />
      <ellipse cx="71" cy="44" rx="3.400" ry="4.600" fill="#f6c79d" stroke={OUTLINE} strokeWidth="1" />
      <path d="M30 34 Q30 60 50 65 Q70 60 70 34 Q50 40 30 34 Z" fill="#f6c79d" stroke={OUTLINE} strokeWidth="1.200" strokeLinejoin="round" />
      {/* cap with the upside-down L */}
      <path d="M27 32 Q27 8 50 8 Q73 8 73 32 Z" fill="#6b2fa3" stroke={OUTLINE} strokeWidth="1.400" strokeLinejoin="round" />
      <path d="M24 33 Q50 22 76 33 Q70 40 50 37.500 Q30 40 24 33 Z" fill="#4e1f7a" stroke={OUTLINE} strokeWidth="1.200" strokeLinejoin="round" />
      <circle cx="50" cy="19" r="6.600" fill="#ffd400" stroke={OUTLINE} strokeWidth="1" />
      <path d="M46.400 15.400 H54 V18.200 H49.200 V24.200 H46.400 Z" fill="#6b2fa3" />
      {/* face: eyes, brows, long nose, mustache */}
      <path d="M36 40 L46 43 M64 40 L54 43" stroke={OUTLINE} strokeWidth="2" strokeLinecap="round" />
      <ellipse cx="42.500" cy="46" rx="3.400" ry="4.400" fill="#fff" stroke={OUTLINE} strokeWidth="0.800" />
      <ellipse cx="57.500" cy="46" rx="3.400" ry="4.400" fill="#fff" stroke={OUTLINE} strokeWidth="0.800" />
      <circle cx="43.500" cy="47" r="1.600" fill={OUTLINE} />
      <circle cx="56.500" cy="47" r="1.600" fill={OUTLINE} />
      <path d="M47 46 Q56 45 58 53 Q59 60 53 61 Q46 59 46 52 Z" fill="#f4a3a8" stroke="#b85c64" strokeWidth="1" strokeLinejoin="round" />
      <path d="M31 59 Q38 52 50 58 Q62 52 69 59 Q64 65 50 61 Q36 65 31 59 Z" fill="#1a1a1a" />
    </Topper>
  );
}

/** A Shy Guy figure: red hood, white mask, small round "oh". */
export function ShyGuyTopper() {
  return (
    <Topper shadow={[50, 28]}>
      {/* feet */}
      <ellipse cx="38" cy="94" rx="9" ry="3.600" fill="#f5f0e0" stroke="#3a2a1a" strokeWidth="1" />
      <ellipse cx="62" cy="94" rx="9" ry="3.600" fill="#f5f0e0" stroke="#3a2a1a" strokeWidth="1" />
      {/* robe */}
      <path d="M28 92 Q24 66 34 54 H66 Q76 66 72 92 Q50 98 28 92 Z" fill="#d62828" stroke="#7a1010" strokeWidth="1.400" strokeLinejoin="round" />
      <path d="M36 62 Q50 70 64 62" stroke="#7a1010" strokeWidth="1" fill="none" opacity="0.5" />
      {/* hands */}
      <circle cx="30" cy="74" r="4.400" fill="#f5f0e0" stroke="#3a2a1a" strokeWidth="1" />
      <circle cx="70" cy="74" r="4.400" fill="#f5f0e0" stroke="#3a2a1a" strokeWidth="1" />
      {/* hood */}
      <path d="M26 56 Q18 12 50 8 Q82 12 74 56 Z" fill="#d62828" stroke="#7a1010" strokeWidth="1.400" strokeLinejoin="round" />
      <path d="M34 20 Q42 12 52 12" stroke="#ff7a6e" strokeWidth="3" fill="none" strokeLinecap="round" opacity="0.7" />
      {/* mask */}
      <ellipse cx="50" cy="38" rx="15" ry="20" fill="#f7f2e2" stroke="#2b2233" strokeWidth="1.400" />
      <ellipse cx="43.500" cy="31" rx="2.800" ry="5.600" fill="#1a1a1a" />
      <ellipse cx="56.500" cy="31" rx="2.800" ry="5.600" fill="#1a1a1a" />
      <ellipse cx="50" cy="49" rx="2.800" ry="3.600" fill="#1a1a1a" />
      <path d="M38 22 Q50 16 62 22" stroke="#d9cfae" strokeWidth="1" fill="none" />
    </Topper>
  );
}

/** A little red go-kart, driver hunched over the wheel, exhaust at the back. */
export function MarioKartTopper() {
  return (
    <Topper shadow={[50, 44]}>
      {/* exhaust pipes */}
      <rect x="6" y="73" width="10" height="5" rx="2" fill="#c9ccd6" stroke="#6b6f7a" strokeWidth="0.800" />
      <rect x="6" y="80" width="10" height="5" rx="2" fill="#c9ccd6" stroke="#6b6f7a" strokeWidth="0.800" />
      {/* driver */}
      <path d="M36 70 Q34 56 46 54 Q58 54 58 70 Z" fill="#2f6fd6" stroke="#14325c" strokeWidth="1" strokeLinejoin="round" />
      <path d="M56 62 Q64 64 70 68" stroke="#e8362d" strokeWidth="5" fill="none" strokeLinecap="round" />
      <circle cx="72" cy="68" r="3.400" fill="#fff" stroke="#14325c" strokeWidth="0.800" />
      <circle cx="46" cy="44" r="11.500" fill="#f6c79d" stroke="#6b4a2a" strokeWidth="1" />
      <path d="M34.500 44 Q34 30 47 30 Q60 30 58 44 Z" fill="#e8362d" stroke="#8a1612" strokeWidth="1" strokeLinejoin="round" />
      <path d="M56 41 Q66 40 68 45 Q60 46 56 44 Z" fill="#e8362d" stroke="#8a1612" strokeWidth="1" strokeLinejoin="round" />
      <circle cx="46" cy="35.500" r="4" fill="#fff" />
      <path d="M43.600 38 V33.400 L46 36 L48.400 33.400 V38" stroke="#e8362d" strokeWidth="1.300" fill="none" strokeLinejoin="round" />
      <circle cx="53.500" cy="46" r="1.600" fill="#1a1a1a" />
      <path d="M50 52 Q54 54 58 51" stroke="#1a1a1a" strokeWidth="1.200" fill="none" strokeLinecap="round" />
      {/* steering wheel */}
      <path d="M62 56 L68 70" stroke="#2b2233" strokeWidth="2.200" strokeLinecap="round" />
      <ellipse cx="62" cy="55" rx="5" ry="2.200" fill="none" stroke="#2b2233" strokeWidth="1.800" transform="rotate(-18 62 55)" />
      {/* kart body */}
      <path d="M10 82 Q12 68 30 68 H60 Q82 68 92 82 V88 H10 Z" fill="#e8362d" stroke="#8a1612" strokeWidth="1.400" strokeLinejoin="round" />
      <path d="M18 76 Q30 71 52 73" stroke="#ff8a7e" strokeWidth="2.600" fill="none" strokeLinecap="round" opacity="0.8" />
      <path d="M12 86 H90" stroke="#8a1612" strokeWidth="1.400" />
      <rect x="78" y="79" width="9" height="4" rx="2" fill="#fff4b0" stroke="#8a1612" strokeWidth="0.800" />
      {/* wheels */}
      {[
        [27, 11],
        [72, 11],
      ].map(([x, r]) => (
        <g key={x}>
          <circle cx={x} cy="86" r={r} fill="#2b2233" stroke="#0f0b14" strokeWidth="1" />
          <circle cx={x} cy="86" r={r * 0.5} fill="#c9ccd6" stroke="#6b6f7a" strokeWidth="0.800" />
          <circle cx={x} cy="86" r="1.600" fill="#6b6f7a" />
        </g>
      ))}
    </Topper>
  );
}

/** The banana peel from the kart tracks: splayed on the ground, with a very pleased face. */
export function BananaTopper() {
  return (
    <Topper shadow={[50, 38]}>
      {/* splayed peel petals */}
      <path d="M38 84 Q14 80 8 90 Q22 99 42 93 Z" fill="#ffe033" stroke="#b88400" strokeWidth="1.400" strokeLinejoin="round" />
      <path d="M62 84 Q86 80 92 90 Q78 99 58 93 Z" fill="#ffe033" stroke="#b88400" strokeWidth="1.400" strokeLinejoin="round" />
      <path d="M36 88 Q50 100 64 88 Q50 94 36 88 Z" fill="#f2c200" stroke="#b88400" strokeWidth="1.200" strokeLinejoin="round" />
      {/* body of the banana */}
      <path d="M43 28 Q36 58 34 86 Q50 94 66 86 Q64 58 57 28 Q50 22 43 28 Z" fill="#ffe94d" stroke="#b88400" strokeWidth="1.600" strokeLinejoin="round" />
      <path d="M44 34 Q40 58 40 80" stroke="#fff6a8" strokeWidth="3.600" fill="none" strokeLinecap="round" opacity="0.8" />
      {/* brown stem tip */}
      <path d="M43 28 Q50 12 57 28 Q50 24 43 28 Z" fill="#7a4a10" stroke="#4a2a08" strokeWidth="1.200" strokeLinejoin="round" />
      {/* face */}
      <ellipse cx="44.500" cy="55" rx="4" ry="5.600" fill="#fff" stroke="#3a2a08" strokeWidth="1" />
      <ellipse cx="55.500" cy="55" rx="4" ry="5.600" fill="#fff" stroke="#3a2a08" strokeWidth="1" />
      <circle cx="45.500" cy="56" r="2.300" fill="#1a1a1a" />
      <circle cx="54.500" cy="56" r="2.300" fill="#1a1a1a" />
      <circle cx="46.200" cy="55" r="0.800" fill="#fff" />
      <circle cx="55.200" cy="55" r="0.800" fill="#fff" />
      <path d="M41 68 Q50 78 59 68" stroke="#3a2a08" strokeWidth="2.200" fill="none" strokeLinecap="round" />
      <circle cx="38.500" cy="64" r="2.600" fill="#ff9aa8" opacity="0.7" />
      <circle cx="61.500" cy="64" r="2.600" fill="#ff9aa8" opacity="0.7" />
    </Topper>
  );
}

/** The loose peel the kart tosses out (drawn small, around its own origin). */
export function ThrownPeel() {
  return (
    <g>
      <path d="M-6 3 Q-12 2 -13 6 Q-8 9 -2 7 Z M6 3 Q12 2 13 6 Q8 9 2 7 Z" fill="#ffe033" stroke="#b88400" strokeWidth="1" strokeLinejoin="round" />
      <path d="M-3 -9 Q-5 2 -5 6 Q0 8 5 6 Q5 2 3 -9 Q0 -11 -3 -9 Z" fill="#ffe94d" stroke="#b88400" strokeWidth="1" strokeLinejoin="round" />
      <path d="M-3 -9 Q0 -16 3 -9 Q0 -11 -3 -9 Z" fill="#7a4a10" />
    </g>
  );
}
