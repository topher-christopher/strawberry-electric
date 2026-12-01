/**
 * Built-in art for the milestone TV toppers (100×100, sitting on y≈96).
 * Drop `public/assets/room/toppers/<id>.png` (transparent, 1:1) to replace.
 */
import type { ReactNode } from 'react';

const full = { width: '100%', height: '100%', display: 'block' } as const;

export function Topper({ children, shadow = [50, 44] }: { children: ReactNode; shadow?: [number, number] }) {
  return (
    <svg viewBox="0 0 100 100" style={full}>
      <ellipse cx={shadow[0]} cy="97.5" rx={shadow[1]} ry="2.8" fill="#000" opacity="0.3" />
      {children}
    </svg>
  );
}

function Heart({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M0 3.4 C-5 0 -3.2 -3.6 0 -1.4 C3.2 -3.6 5 0 0 3.4 Z" fill="#e3262f" stroke="#ffd34d" strokeWidth="0.6" />
    </g>
  );
}

/* ------------------------------------------------------------------ */

/** The sad little tree: sparse branches, one red ornament bending the top, a blue blanket. */
export function XmasTreeTopper() {
  const tufts: [number, number][] = [
    [36, 68], [40, 70], [44, 72], [62, 70], [58, 72], [66, 69], [40, 56], [44, 58], [60, 55], [56, 57], [45, 44], [48, 46], [56, 42], [54, 44], [50, 86], [49, 66], [51, 52],
  ];
  return (
    <Topper shadow={[50, 24]}>
      <path d="M33 96 H67 L63 88 H37 Z" fill="#8b5a2b" stroke="#5c3a1e" strokeWidth="1" />
      <path d="M37 88 H63" stroke="#b07a45" strokeWidth="1.4" />
      <g stroke="#5c3a1e" strokeLinecap="round" fill="none">
        <path d="M50 90 Q49 62 51 36 Q53 27 60 27 Q64 28 64 33" strokeWidth="2.6" />
        <path d="M50 77 L34 67 M50 76 L66 68 M50 63 L38 55 M50 61 L62 54 M51 49 L43 43 M51 47 L57 41" strokeWidth="1.4" />
      </g>
      {tufts.map(([x, y], i) => (
        <g key={i} stroke="#3f8a3c" strokeWidth="1.3" strokeLinecap="round">
          <path d={`M${x} ${y} l-2.2 -2 M${x} ${y} l2.2 -2 M${x} ${y} l0 -2.8`} />
        </g>
      ))}
      <path d="M64 33 V37" stroke="#9aa0ad" strokeWidth="0.8" />
      <rect x="62.6" y="36" width="2.8" height="2" rx="0.5" fill="#c9ccd3" />
      <circle cx="64" cy="42" r="4.4" fill="#e0262f" />
      <circle cx="62.6" cy="40.6" r="1.3" fill="#fff" opacity="0.6" />
      {/* blue blanket wrapped round the base */}
      <path d="M36 91 Q37 81 50 79 Q63 81 64 91 Q58 95 50 93 Q42 95 36 91 Z" fill="#3a6fd8" stroke="#23479c" strokeWidth="1" strokeLinejoin="round" />
      <path d="M42 82 Q44 88 43 93 M55 81 Q53 87 56 93" stroke="#23479c" strokeWidth="0.9" fill="none" />
      <path d="M61 85 Q66 89 67 95 Q63 94 61 90 Z" fill="#3a6fd8" stroke="#23479c" strokeWidth="0.9" />
    </Topper>
  );
}

/* ------------------------------------------------------------------ */

function Canister({ x, y, w, h, label, upright = false }: { x: number; y: number; w: number; h: number; label: string; upright?: boolean }) {
  // Drawn horizontally (lying on its side) unless upright.
  if (upright) {
    return (
      <g>
        <rect x={x} y={y} width={w} height={h} rx="1.5" fill="#b8bcc6" stroke="#3b3f48" strokeWidth="0.9" />
        <rect x={x} y={y + h * 0.22} width={w} height={h * 0.56} fill={label} />
        <rect x={x - 0.8} y={y - 1.6} width={w + 1.6} height="3" rx="1" fill="#2b2b30" />
        <rect x={x + w * 0.6} y={y - 3.6} width={w * 0.24} height="2.4" fill="#2b2b30" />
        <path d={`M${x + w} ${y + h * 0.3} h4 q1.6 0 1.6 1.6 v${h * 0.3} h-5.6 Z`} fill="#c06a1c" />
      </g>
    );
  }
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx="1.5" fill="#b8bcc6" stroke="#3b3f48" strokeWidth="0.9" />
      <rect x={x + w * 0.2} y={y} width={w * 0.6} height={h} fill={label} />
      <rect x={x - 1.6} y={y - 0.8} width="3" height={h + 1.6} rx="1" fill="#2b2b30" />
      <rect x={x + w - 1.4} y={y - 0.8} width="3" height={h + 1.6} rx="1" fill="#2b2b30" />
      <rect x={x + w * 0.24} y={y + h * 0.3} width={w * 0.52} height={h * 0.18} fill="#fff" opacity="0.55" />
    </g>
  );
}

/** A 35mm rangefinder-style camera with a little stack of film canisters. */
export function CameraTopper({ u }: { u: string }) {
  return (
    <Topper shadow={[52, 46]}>
      <defs>
        <radialGradient id={`${u}-lens`} cx="0.4" cy="0.35" r="0.7">
          <stop offset="0" stopColor="#6d8fbf" />
          <stop offset="0.5" stopColor="#24324d" />
          <stop offset="1" stopColor="#0d1220" />
        </radialGradient>
      </defs>
      {/* camera */}
      <rect x="12" y="48" width="7" height="5" rx="1" fill="#9aa0ad" />
      <rect x="50" y="47" width="6" height="6" rx="1.2" fill="#9aa0ad" />
      <rect x="51" y="45.4" width="4" height="2" rx="1" fill="#e3262f" />
      <path d="M22 53 L26 43 H42 L46 53 Z" fill="#b9bcc4" stroke="#5a5f6b" strokeWidth="0.9" strokeLinejoin="round" />
      <rect x="8" y="52" width="54" height="10" rx="3" fill="#cfd2d9" stroke="#5a5f6b" strokeWidth="0.9" />
      <rect x="8" y="59" width="54" height="34" rx="3.5" fill="#26262b" stroke="#111" strokeWidth="0.9" />
      <rect x="8" y="65" width="54" height="22" fill="#1a1a1e" />
      {Array.from({ length: 24 }, (_, i) => (
        <circle key={i} cx={11 + (i % 12) * 4.5} cy={68 + Math.floor(i / 12) * 14} r="0.5" fill="#333" />
      ))}
      <rect x="12" y="62" width="9" height="4.4" rx="0.8" fill="#8fa3b8" stroke="#5a5f6b" strokeWidth="0.6" />
      <rect x="49" y="62" width="9" height="4.4" rx="0.8" fill="#8fa3b8" stroke="#5a5f6b" strokeWidth="0.6" />
      <circle cx="35" cy="76" r="14" fill="#3a3d44" stroke="#111" strokeWidth="0.9" />
      <circle cx="35" cy="76" r="11" fill="#1d1e22" stroke="#6b6f7a" strokeWidth="0.8" strokeDasharray="1 1.6" />
      <circle cx="35" cy="76" r="7.4" fill={`url(#${u}-lens)`} />
      <path d="M30.5 72 Q33 69.5 36.5 70" stroke="#fff" strokeOpacity="0.5" strokeWidth="1.2" fill="none" strokeLinecap="round" />
      {/* film canisters */}
      <Canister x={66} y={86} w={28} h={10} label="#ffc72c" />
      <Canister x={68} y={75} w={26} h={10} label="#ff7a1a" />
      <Canister x={73} y={55} w={12} h={19} label="#2bb673" upright />
    </Topper>
  );
}

/* ------------------------------------------------------------------ */

/** A pile of plastic dinosaur toys. */
export function DinosTopper() {
  const shine = { stroke: '#fff', strokeOpacity: 0.4, strokeWidth: 1.4, fill: 'none', strokeLinecap: 'round' as const };
  return (
    <Topper>
      {/* long-neck (back) */}
      <g fill="#8e5cd9" stroke="#5b2fa3" strokeWidth="1" strokeLinejoin="round">
        <path d="M40 74 Q26 70 14 82 Q28 77 42 81 Z" />
        {[47, 53, 63, 69].map((x) => (
          <rect key={x} x={x} y="78" width="5" height="16" rx="1.5" />
        ))}
        <ellipse cx="58" cy="74" rx="20" ry="11" />
        <path d="M68 70 Q80 52 78 28 Q78 20 85 20 Q92 21 91 27 Q90 31 85 31 Q85 54 76 76 Z" />
      </g>
      <circle cx="87" cy="24.5" r="1.1" fill="#2b1a40" />
      <path d="M48 67 Q56 64 64 66" {...shine} />
      {/* T. rex (front left) */}
      <g fill="#3fae49" stroke="#1f6b28" strokeWidth="1" strokeLinejoin="round">
        <path d="M22 76 Q10 86 4 96 Q16 92 30 82 Z" />
        <path d="M27 78 L25 95 H34 L33 81 Z" />
        <path d="M34 76 L38 95 H45 L40 76 Z" />
        <ellipse cx="31" cy="68" rx="10" ry="14" transform="rotate(-14 31 68)" />
        <path d="M27 50 Q26 40 36 40 L46 42 Q49 48 44 53 L32 56 Q27 56 27 50 Z" />
        <path d="M37 62 L43 66" />
      </g>
      <path d="M33 50 L45 49" stroke="#1f6b28" strokeWidth="0.9" />
      <circle cx="37" cy="45" r="1.3" fill="#10301a" />
      <path d="M25 62 Q27 56 31 55" {...shine} />
      {/* triceratops (front right) with a little stegosaurus riding on top */}
      <g fill="#f08a24" stroke="#a5520c" strokeWidth="1" strokeLinejoin="round">
        {[60, 66, 76, 82].map((x) => (
          <rect key={x} x={x} y="88" width="5" height="8" rx="1.5" />
        ))}
        <ellipse cx="72" cy="87" rx="15" ry="8" />
        <circle cx="86" cy="80" r="8.5" fill="#e06d10" />
        <ellipse cx="91" cy="85" rx="6.5" ry="5" />
      </g>
      <path d="M90 79 L97 72 L93 80 Z M86 78 L88 70 L89 78 Z M95 84 L99.5 82 L96.5 86 Z" fill="#fff5e0" stroke="#a5520c" strokeWidth="0.6" />
      <circle cx="91" cy="83" r="1" fill="#4a2206" />
      <path d="M62 83 Q70 80 78 82" {...shine} />
      <g fill="#f2cd32" stroke="#b08a00" strokeWidth="0.9" strokeLinejoin="round">
        <path d="M60 76 L64 70 L67 76 L70 69 L73 76 L76 71 L78 77 Z" fill="#e09a00" />
        <ellipse cx="69" cy="78" rx="10" ry="4.6" />
        <path d="M59 78 L54 80 L59 81 Z" />
        <circle cx="79" cy="77" r="3" />
      </g>
    </Topper>
  );
}

/* ------------------------------------------------------------------ */

/** A heap of bean-bag plush animals, each with a red heart tag. */
export function BeaniesTopper() {
  const stitch = { stroke: '#000', strokeOpacity: 0.18, strokeWidth: 0.8, strokeDasharray: '1.4 1.4', fill: 'none' };
  return (
    <Topper shadow={[50, 46]}>
      {/* frog, flopped on the bottom left */}
      <g fill="#5cb85c" stroke="#2f7a2f" strokeWidth="1">
        <ellipse cx="10" cy="92" rx="8" ry="3.6" />
        <ellipse cx="30" cy="87" rx="21" ry="9" />
        <circle cx="19" cy="78" r="4.6" />
        <circle cx="30" cy="77" r="4.6" />
      </g>
      <circle cx="19" cy="78" r="2.4" fill="#fff" />
      <circle cx="30" cy="77" r="2.4" fill="#fff" />
      <circle cx="19.4" cy="78.4" r="1.2" fill="#111" />
      <circle cx="30.4" cy="77.4" r="1.2" fill="#111" />
      <path d="M18 85 Q24 89 32 85" stroke="#2f7a2f" strokeWidth="1" fill="none" />
      <path d="M12 88 Q30 96 48 88" {...stitch} />
      {/* elephant, bottom right */}
      <g fill="#7fb2e5" stroke="#3d6fa3" strokeWidth="1">
        <ellipse cx="70" cy="88" rx="20" ry="8.6" />
        <ellipse cx="80" cy="79" rx="7" ry="8.4" fill="#a9cdf0" />
        <circle cx="88" cy="80" r="8.4" />
        <path d="M95 83 Q100 88 96 94 Q94 96 93 93 Q96 89 91 86 Z" />
      </g>
      <circle cx="90" cy="78" r="1.1" fill="#111" />
      <path d="M52 90 Q70 97 88 90" {...stitch} />
      <Heart x={79} y={88} s={1.1} />
      {/* pig, peeking top left */}
      <g fill="#f7a6c0" stroke="#c4627f" strokeWidth="1">
        <path d="M17 60 L15 51 L23 56 Z" />
        <path d="M33 58 L37 50 L38 59 Z" />
        <circle cx="27" cy="66" r="10" />
        <ellipse cx="27" cy="69" rx="5" ry="3.6" fill="#f58bb0" />
      </g>
      <circle cx="25.4" cy="69" r="0.9" fill="#8a2f4b" />
      <circle cx="28.6" cy="69" r="0.9" fill="#8a2f4b" />
      <circle cx="23" cy="63" r="1" fill="#111" />
      <circle cx="31" cy="63" r="1" fill="#111" />
      <Heart x={15} y={60} s={0.9} />
      {/* purple bear, sitting on top */}
      <g fill="#8b6fd6" stroke="#5a3fa5" strokeWidth="1">
        <ellipse cx="44" cy="80" rx="5" ry="4" />
        <ellipse cx="62" cy="80" rx="5" ry="4" />
        <ellipse cx="53" cy="70" rx="13" ry="12" />
        <ellipse cx="41" cy="68" rx="4" ry="6" transform="rotate(25 41 68)" />
        <ellipse cx="65" cy="68" rx="4" ry="6" transform="rotate(-25 65 68)" />
        <circle cx="44" cy="42" r="4.6" />
        <circle cx="62" cy="42" r="4.6" />
        <circle cx="53" cy="50" r="11" />
      </g>
      <ellipse cx="53" cy="54" rx="5.2" ry="4" fill="#efe6ff" />
      <ellipse cx="53" cy="52.6" rx="1.8" ry="1.3" fill="#2b2233" />
      <circle cx="49" cy="48" r="1.2" fill="#2b2233" />
      <circle cx="57" cy="48" r="1.2" fill="#2b2233" />
      <path d="M45 74 Q53 78 61 74" {...stitch} />
      <path d="M62.8 44 L65 47.5" stroke="#c9ccd3" strokeWidth="0.6" />
      <Heart x={66} y={50} s={1.2} />
    </Topper>
  );
}

/* ------------------------------------------------------------------ */

/** An indigo lunchbox-cube console with its handle up and a controller plugged in. */
export function GameCubeTopper() {
  return (
    <Topper shadow={[52, 46]}>
      {/* handle (behind) */}
      <path d="M28 44 Q28 31 39 31 H58 Q67 31 67 42" stroke="#3a2f78" strokeWidth="4.2" fill="none" strokeLinecap="round" />
      {/* cube */}
      <g stroke="#2a215c" strokeWidth="1" strokeLinejoin="round">
        <path d="M12 52 L27 40 H69 L54 52 Z" fill="#7363c4" />
        <path d="M54 52 L69 40 V82 L54 94 Z" fill="#45388a" />
        <rect x="12" y="52" width="42" height="42" fill="#5a4ca8" />
      </g>
      <ellipse cx="40.5" cy="46" rx="13" ry="4.4" fill="#8576d4" stroke="#4b3e95" strokeWidth="0.9" />
      <ellipse cx="40.5" cy="46" rx="3.4" ry="1.2" fill="#5a4ca8" />
      <rect x="16" y="58" width="5" height="5" rx="1.2" fill="#3a2f78" />
      <circle cx="18.5" cy="60.5" r="1.2" fill="#9be08a" />
      <rect x="17" y="72" width="14" height="2.6" rx="1" fill="#2e2563" />
      <rect x="35" y="72" width="14" height="2.6" rx="1" fill="#2e2563" />
      {[16, 25, 34, 43].map((x) => (
        <rect key={x} x={x} y="83" width="7" height="6" rx="1.4" fill="#2e2563" />
      ))}
      {/* controller + cord */}
      <path d="M68 86 Q60 70 48 86 Q42 92 19.5 87" stroke="#2e2563" strokeWidth="1.3" fill="none" />
      <path d="M66 86 Q66 77 74 77 H90 Q98 77 98 85 Q98 94 92 95 Q88 95 86 91 H78 Q76 95 72 95 Q66 94 66 86 Z" fill="#5a4ca8" stroke="#2a215c" strokeWidth="1" />
      <circle cx="73" cy="83" r="3" fill="#9aa0ad" stroke="#2a215c" strokeWidth="0.6" />
      <circle cx="89" cy="83" r="3.2" fill="#39b54a" />
      <circle cx="84" cy="87.5" r="1.9" fill="#e23b3b" />
      <circle cx="93.6" cy="80" r="1.3" fill="#d6d8de" />
      <circle cx="85" cy="80.4" r="1.6" fill="#f2c418" />
    </Topper>
  );
}
