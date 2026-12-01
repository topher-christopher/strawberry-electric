/**
 * Small built-in illustrations: the lettered photos on the two photo strings
 * (until real pictures are dropped into `public/assets/room/string/`), the
 * snapshots the Polaroid prints, and thumbnails for the wall-string options.
 */
import type { WallStringId } from '@/config/decorCatalog';
import { heartPath } from './shapes';

const full = { width: '100%', height: '100%', display: 'block' } as const;

export type PhotoStringId = 'photos' | 'waluigi';

/** The film photos hang three a side; Waluigi's run all the way across. */
export const STRING_WORDS: Record<PhotoStringId, string[]> = {
  photos: ['4', '8', '7', 'C', '♥', 'K'],
  waluigi: ['W', 'A', 'H', 'H', 'H', 'H', 'H', 'H'],
};

const FILM_TINTS = ['#2f5d8a', '#b5482f', '#3f6b4c', '#7a4a86', '#c9496a', '#8a6a2a'];

/** One lettered photo (4:5, 40×50). */
export function StringPhotoArt({ set, index }: { set: PhotoStringId; index: number }) {
  const ch = STRING_WORDS[set][index % STRING_WORDS[set].length];
  const wah = set === 'waluigi';
  const alt = index % 2 === 1;
  const bg = wah ? (alt ? '#ffd400' : '#5b2392') : FILM_TINTS[index % FILM_TINTS.length];
  const ink = wah ? (alt ? '#4a1a7a' : '#ffd400') : '#fff6e0';
  return (
    <svg viewBox="0 0 40 50" style={full} preserveAspectRatio="xMidYMid slice">
      <rect width="40" height="50" fill={bg} />
      {wah ? (
        <path d="M-2 6 L10 14 L18 4 L28 14 L42 6 M-2 46 L10 38 L18 48 L28 38 L42 46" stroke={ink} strokeOpacity="0.45" strokeWidth="2.4" fill="none" />
      ) : (
        <>
          <circle cx="31" cy="10" r="14" fill="#fff" opacity="0.14" />
          <path d="M0 40 Q20 30 40 42 V50 H0 Z" fill="#000" opacity="0.18" />
        </>
      )}
      {ch === '♥' ? (
        <path d={heartPath(20, 26, 12)} fill="#ff3d6e" stroke="#fff6e0" strokeWidth="2" />
      ) : (
        <text x="20" y="37" textAnchor="middle" fontFamily="Bungee, Impact, sans-serif" fontSize="32" fill={ink} stroke={wah ? '#1a0730' : '#00000066'} strokeWidth={wah ? 1.4 : 1} paintOrder="stroke">
          {ch}
        </text>
      )}
    </svg>
  );
}

/** 4:5 snapshot scenes (40×50). */
export function SnapshotArt({ index }: { index: number }) {
  switch (index % 6) {
    case 0: // sunset at the beach
      return (
        <svg viewBox="0 0 40 50" style={full} preserveAspectRatio="xMidYMid slice">
          <rect width="40" height="50" fill="#ff9a76" />
          <rect width="40" height="22" fill="#ffcf8a" />
          <circle cx="20" cy="27" r="9" fill="#fff1b8" />
          <rect y="30" width="40" height="20" fill="#3a7bd5" />
          <path d="M0 34 H40 M4 39 H36" stroke="#a8d4ff" strokeWidth="1" />
          <path d="M0 44 Q20 40 40 44 V50 H0 Z" fill="#f2d39b" />
        </svg>
      );
    case 1: // a heart
      return (
        <svg viewBox="0 0 40 50" style={full} preserveAspectRatio="xMidYMid slice">
          <rect width="40" height="50" fill="#ffd6e5" />
          <path d="M20 38 C6 28 10 14 20 21 C30 14 34 28 20 38 Z" fill="#ff3d6e" />
        </svg>
      );
    case 2: // strawberry
      return (
        <svg viewBox="0 0 40 50" style={full} preserveAspectRatio="xMidYMid slice">
          <rect width="40" height="50" fill="#e9f7df" />
          <path d="M20 16 C31 16 34 23 31 31 C28 39 23 43 20 44 C17 43 12 39 9 31 C6 23 9 16 20 16 Z" fill="#ff2d55" />
          <path d="M13 16 C16 11 20 13 20 15 C20 13 24 11 27 16 C23 15 21 16 20 18 C19 16 17 15 13 16 Z" fill="#3fbf6a" />
          {[[15, 24], [22, 22], [26, 28], [17, 31], [22, 35], [12, 28]].map(([x, y], i) => (
            <ellipse key={i} cx={x} cy={y} rx="0.9" ry="1.4" fill="#ffe66d" />
          ))}
        </svg>
      );
    case 3: // night sky
      return (
        <svg viewBox="0 0 40 50" style={full} preserveAspectRatio="xMidYMid slice">
          <rect width="40" height="50" fill="#1b1f4b" />
          <circle cx="27" cy="16" r="7" fill="#fff4c2" />
          <circle cx="30" cy="14" r="6" fill="#1b1f4b" />
          {[[8, 10], [14, 24], [6, 34], [30, 32], [20, 40], [34, 44]].map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r="0.9" fill="#fff" />
          ))}
          <path d="M0 44 Q12 38 22 43 T40 41 V50 H0 Z" fill="#0d1030" />
        </svg>
      );
    case 4: // cozy couch + TV glow
      return (
        <svg viewBox="0 0 40 50" style={full} preserveAspectRatio="xMidYMid slice">
          <rect width="40" height="50" fill="#3a2a4d" />
          <rect x="11" y="9" width="18" height="13" rx="2" fill="#2a2433" />
          <rect x="13" y="11" width="14" height="9" rx="1.5" fill="#7ff3ff" />
          <path d="M4 36 Q4 30 10 30 H30 Q36 30 36 36 V42 H4 Z" fill="#ff6f91" />
          <rect x="7" y="33" width="26" height="5" rx="2" fill="#ff8fab" />
          <rect x="0" y="42" width="40" height="8" fill="#5a3d2b" />
        </svg>
      );
    default: // palm tree
      return (
        <svg viewBox="0 0 40 50" style={full} preserveAspectRatio="xMidYMid slice">
          <rect width="40" height="50" fill="#9ee3ff" />
          <path d="M0 42 Q20 38 40 42 V50 H0 Z" fill="#f2d39b" />
          <path d="M19 42 Q21 30 24 20 L26 21 Q23 31 22 42 Z" fill="#8a5a2b" />
          {[-50, -10, 30, 70, 120].map((a, i) => (
            <path key={i} d="M25 20 Q33 14 40 19 Q32 17 25 21 Z" fill="#2f9e44" transform={`rotate(${a} 25 20)`} />
          ))}
        </svg>
      );
  }
}

/** One stocking, hanging from y=0 in a 40×54 box. */
export function StockingShape({ index }: { index: number }) {
  const [body, trim] = [
    ['#c8102e', '#fff6ea'],
    ['#1f7a44', '#fff6ea'],
    ['#f3e6cc', '#c8102e'],
  ][index % 3];
  return (
    <g>
      <path d="M20 0 V7" stroke="#e8c877" strokeWidth="2" />
      <path d="M10 8 H30 V32 Q36 36 36 43 Q35 52 25 52 Q13 53 6 46 Q2 40 8 36 Q10 34 10 30 Z" fill={body} stroke="#00000055" strokeWidth="1" strokeLinejoin="round" />
      <path d="M6.600 44 Q10 38 15 42 M28 33 Q36 36 35 44" stroke={trim} strokeWidth="3.400" fill="none" strokeLinecap="round" />
      <rect x="8" y="6" width="24" height="9" rx="3.500" fill={trim} stroke="#00000040" strokeWidth="0.800" />
      {index % 3 === 2 ? (
        <path d={heartPath(20, 27, 5)} fill={trim} />
      ) : (
        <path d="M20 20 V34 M13 27 H27 M15 22 L25 32 M25 22 L15 32" stroke={trim} strokeWidth="1.600" strokeLinecap="round" />
      )}
    </g>
  );
}

/** A six-armed snowflake centred on (0, 0), about 36 across. */
export function SnowflakeShape() {
  return (
    <g strokeLinecap="round" fill="none">
      {/* a blue edge underneath keeps it crisp on pale walls */}
      {[
        ['#4f8fc4', 4.4],
        ['#ffffff', 2.4],
      ].map(([stroke, width]) => (
        <g key={stroke} stroke={stroke as string} strokeWidth={width}>
          {[0, 60, 120, 180, 240, 300].map((a) => (
            <path key={a} d="M0 0 V-16 M0 -10 L-5 -14.500 M0 -10 L5 -14.500 M0 -5.500 L-3.500 -8.500 M0 -5.500 L3.500 -8.500" transform={`rotate(${a})`} />
          ))}
        </g>
      ))}
      <circle r="2.600" fill="#dff3ff" />
    </g>
  );
}

/** 4:3 thumbnails of each wall-string option. */
export function WallStringArt({ id }: { id: WallStringId }) {
  const wire = 'M-4 14 Q30 34 60 18 T124 16';
  const pts = [10, 28, 46, 64, 82, 100, 112];
  const y = (x: number) => (x < 60 ? 14 + (34 - 14) * Math.sin((x / 60) * Math.PI) * 0.62 : 18 - Math.sin(((x - 60) / 64) * Math.PI) * 6);
  const photos = id === 'photos' || id === 'waluigi';
  return (
    <svg viewBox="0 0 120 90" style={full}>
      <rect width="120" height="90" rx="8" fill="#3d2f52" />
      {id === 'none' ? (
        <text x="60" y="52" textAnchor="middle" fontFamily="Bungee, Impact, sans-serif" fontSize="11" fill="#ffffff66">
          — BARE —
        </text>
      ) : (
        <path d={wire} fill="none" stroke={photos ? '#c8a479' : id === 'snowflakes' ? '#dbe9f7' : '#2c7a45'} strokeWidth="2" />
      )}
      {id === 'stockings' &&
        [14, 37, 60, 83, 106].map((x, i) => (
          <g key={x} transform={`translate(${x - 10} ${y(x)}) scale(0.5)`}>
            <StockingShape index={i} />
          </g>
        ))}
      {id === 'holiday' &&
        pts.map((x, i) => {
          const color = ['#ff3b30', '#34c759', '#ffcc00', '#0a84ff', '#ff9500'][i % 5];
          return (
            <g key={i}>
              <circle cx={x} cy={y(x) + 12} r="12" fill={color} opacity="0.3" />
              <path d={`M${x - 5} ${y(x) + 4} Q${x - 6} ${y(x) + 13} ${x} ${y(x) + 19} Q${x + 6} ${y(x) + 13} ${x + 5} ${y(x) + 4} Z`} fill={color} />
              <circle cx={x - 1.500} cy={y(x) + 10} r="1.600" fill="#fff" opacity="0.8" />
            </g>
          );
        })}
      {id === 'snowflakes' &&
        [14, 37, 60, 83, 106].map((x, i) => (
          <g key={x}>
            <path d={`M${x} ${y(x)} V${y(x) + 12 + (i % 2) * 14}`} stroke="#dbe9f7" strokeWidth="0.800" />
            <g transform={`translate(${x} ${y(x) + 20 + (i % 2) * 14}) scale(${i % 2 ? 0.5 : 0.62})`}>
              <SnowflakeShape />
            </g>
          </g>
        ))}
      {photos &&
        (id === 'waluigi' ? [8, 23, 38, 53, 67, 82, 97, 112] : [11, 30, 49, 71, 90, 109]).map((x, i) => (
          <g key={i} transform={`rotate(${[-8, 6, -5, 7][i % 4]} ${x} ${y(x)})`}>
            <rect x={x - 9} y={y(x) + 4} width="18" height="26" rx="1" fill="#fbf8f1" />
            <svg x={x - 7.5} y={y(x) + 5.5} width="15" height="19">
              <StringPhotoArt set={id as PhotoStringId} index={i} />
            </svg>
            <rect x={x - 2} y={y(x) - 2} width="4" height="9" rx="1" fill="#c79b66" />
          </g>
        ))}
    </svg>
  );
}
