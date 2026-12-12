/**
 * Wall hangers added in v1.8 (100×100; the shelves hang wider, see
 * `HANGER_WIDTH`). Drop `public/assets/room/hangers/<id>.png` to replace one.
 * The plant shelf's plant is live (it's the vase or the orchid), so only the
 * shelf itself is drawn here.
 */
import type { ReactNode } from 'react';

const full = { width: '100%', height: '100%', display: 'block', overflow: 'visible' } as const;
const STITCH = '"Courier New", ui-monospace, monospace';

/** A wooden embroidery hoop with a cream fabric face. */
function Hoop({ children }: { children: ReactNode }) {
  return (
    <svg viewBox="0 0 100 100" style={full}>
      <path d="M50 2 L46 9 H54 Z" fill="#8a5a2b" />
      <rect x="45" y="6" width="10" height="6" rx="1.5" fill="#b07a42" stroke="#6b4423" strokeWidth="0.8" />
      <circle cx="50" cy="54" r="44" fill="#c08a4e" />
      <circle cx="50" cy="54" r="40.5" fill="#f6efdd" />
      {/* the weave */}
      <circle cx="50" cy="54" r="40.5" fill="url(#none)" />
      <g opacity="0.12" stroke="#8a7a5a" strokeWidth="0.4">
        {Array.from({ length: 20 }, (_, i) => (
          <path key={`v${i}`} d={`M${12 + i * 4} 14 V94`} />
        ))}
        {Array.from({ length: 20 }, (_, i) => (
          <path key={`h${i}`} d={`M10 ${16 + i * 4} H90`} />
        ))}
      </g>
      <circle cx="50" cy="54" r="42.5" fill="none" stroke="#9a6a36" strokeWidth="1.6" />
      {children}
    </svg>
  );
}

/** A tiny cross-stitched flower. */
function Posy({ x, y, color }: { x: number; y: number; color: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      {[
        [0, -3],
        [3, 0],
        [0, 3],
        [-3, 0],
      ].map(([dx, dy], i) => (
        <path key={i} d={`M${dx - 1.4} ${dy - 1.4} l2.8 2.8 M${dx + 1.4} ${dy - 1.4} l-2.8 2.8`} stroke={color} strokeWidth="1.1" />
      ))}
      <path d="M-1 -1 l2 2 M1 -1 l-2 2" stroke="#e8b84a" strokeWidth="1.1" />
      <path d="M0 5 V11 M0 8 l-3 -2" stroke="#5f8f4e" strokeWidth="1.1" fill="none" />
    </g>
  );
}

export function SoItGoesStitch() {
  return (
    <Hoop>
      <text x="50" y="52" textAnchor="middle" fontFamily={STITCH} fontWeight={700} fontSize="12.5" fill="#3f5f9a" letterSpacing="0.5" style={{ fontStyle: 'italic' }}>
        so it
      </text>
      <text x="50" y="66" textAnchor="middle" fontFamily={STITCH} fontWeight={700} fontSize="12.5" fill="#3f5f9a" letterSpacing="0.5" style={{ fontStyle: 'italic' }}>
        goes
      </text>
      {/* little stitched dashes under the words */}
      <path d="M30 72 H70" stroke="#c4466c" strokeWidth="1.2" strokeDasharray="2 1.6" />
      <Posy x={26} y={34} color="#c4466c" />
      <Posy x={74} y={34} color="#7c5cff" />
      <Posy x={50} y={80} color="#e86f51" />
    </Hoop>
  );
}

export function JanFourthStitch() {
  return (
    <Hoop>
      <path d="M50 40 C50 36 44 32 40 36 C36 40 40 46 50 52 C60 46 64 40 60 36 C56 32 50 36 50 40 Z" fill="none" stroke="#c4466c" strokeWidth="1.6" strokeDasharray="2.2 1.2" />
      <text x="50" y="64" textAnchor="middle" fontFamily={STITCH} fontWeight={700} fontSize="9.5" fill="#3f5f9a">
        January 4th
      </text>
      <text x="50" y="76" textAnchor="middle" fontFamily={STITCH} fontWeight={700} fontSize="10.5" fill="#3f5f9a">
        2025
      </text>
      <path d="M28 82 H72" stroke="#5f8f4e" strokeWidth="1.2" strokeDasharray="2 1.6" />
      <Posy x={22} y={58} color="#e86f51" />
      <Posy x={78} y={58} color="#c4466c" />
    </Hoop>
  );
}

/** The porthole window into the Krusty Krab kitchen: brass ring, rope, bubbles, a patty on the grill. */
export function KrustyWindow() {
  return (
    <svg viewBox="0 0 100 100" style={full}>
      <circle cx="50" cy="50" r="46" fill="#8a5a2b" />
      {/* rope ring */}
      <circle cx="50" cy="50" r="44" fill="none" stroke="#d9b57a" strokeWidth="5" strokeDasharray="4 2.4" />
      <circle cx="50" cy="50" r="37" fill="#b98a3e" stroke="#6b4423" strokeWidth="1.5" />
      {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
        <circle key={a} cx={50 + 33.5 * Math.cos((a * Math.PI) / 180)} cy={50 + 33.5 * Math.sin((a * Math.PI) / 180)} r="1.6" fill="#ffe39a" />
      ))}
      <circle cx="50" cy="50" r="30" fill="#7ec8e3" />
      {/* the kitchen: grill, a patty with a spatula over it */}
      <rect x="22" y="58" width="56" height="14" fill="#6a6f78" />
      <rect x="22" y="56" width="56" height="3" fill="#9aa0a8" />
      <ellipse cx="46" cy="57" rx="9" ry="3" fill="#7a4a24" />
      <path d="M58 40 L66 54" stroke="#c9ccd6" strokeWidth="2.4" strokeLinecap="round" />
      <rect x="62" y="52" width="9" height="5" rx="1" fill="#c9ccd6" transform="rotate(20 66 54)" />
      {/* bubbles */}
      {[
        [30, 34, 3],
        [36, 26, 2],
        [70, 30, 2.6],
        [40, 44, 1.6],
      ].map(([x, y, r], i) => (
        <circle key={i} cx={x} cy={y} r={r} fill="none" stroke="#e8fbff" strokeWidth="1" />
      ))}
      <path d="M28 36 A24 24 0 0 1 46 22" stroke="#ffffff" strokeOpacity="0.55" strokeWidth="2.4" fill="none" strokeLinecap="round" />
    </svg>
  );
}

/** A little wooden shelf of shot glasses from everywhere. */
export function ShotGlassShelf() {
  const glasses = [
    { c: '#ff6fae', t: 'NYC' },
    { c: '#7ec8e3', t: 'BCN' },
    { c: '#ffd23f', t: '★' },
    { c: '#9bd17a', t: 'PDX' },
    { c: '#c79cff', t: '♥' },
    { c: '#ff9f6b', t: 'LIS' },
  ];
  return (
    <svg viewBox="0 0 150 100" style={full}>
      {[34, 76].map((y, row) => (
        <g key={y}>
          {glasses.slice(row * 3, row * 3 + 3).map((g, i) => {
            const x = 22 + i * 40 + (row ? 14 : 0);
            return (
              <g key={i}>
                <path d={`M${x} ${y - 22} H${x + 18} L${x + 16} ${y} H${x + 2} Z`} fill="#ffffff" fillOpacity="0.55" stroke="#9aa7b4" strokeWidth="0.9" />
                <path d={`M${x + 2.6} ${y - 6} H${x + 15.4} L${x + 15} ${y - 1.5} H${x + 3} Z`} fill="#ffffff" fillOpacity="0.5" />
                <rect x={x + 3} y={y - 17} width="12" height="7" rx="1" fill={g.c} />
                <text x={x + 9} y={y - 11.6} textAnchor="middle" fontSize="5" fontWeight={800} fill="#2a2238" fontFamily="system-ui">
                  {g.t}
                </text>
                <path d={`M${x + 2} ${y - 20} V${y - 4}`} stroke="#ffffff" strokeOpacity="0.7" strokeWidth="1" />
              </g>
            );
          })}
          <rect x="6" y={y} width="138" height="6" rx="1" fill="#9a6a36" />
          <rect x="6" y={y + 6} width="138" height="2" fill="#6b4423" />
          <path d={`M16 ${y + 8} L24 ${y + 16} M134 ${y + 8} L126 ${y + 16}`} stroke="#4a3020" strokeWidth="2" />
        </g>
      ))}
    </svg>
  );
}

/** The plant shelf with nothing on it (the live vase or orchid stands on top). */
export function PlantShelf({ children }: { children?: ReactNode }) {
  return (
    <svg viewBox="0 0 120 100" style={full}>
      {children}
      <rect x="8" y="80" width="104" height="7" rx="1.5" fill="#b07a42" />
      <rect x="8" y="87" width="104" height="2.5" fill="#6b4423" />
      <path d="M22 89 L30 98 M98 89 L90 98" stroke="#4a3020" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M12 82 H108" stroke="#ffffff" strokeOpacity="0.25" strokeWidth="1" />
    </svg>
  );
}
