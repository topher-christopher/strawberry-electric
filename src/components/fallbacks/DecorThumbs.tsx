/**
 * Small built-in illustrations: the clothespin photos on the Film Photo String
 * (until real pictures are dropped into `public/assets/room/string/`), plus
 * thumbnails for the wall-string options and the room upgrades.
 */
import type { WallStringId } from '@/config/decorCatalog';

const full = { width: '100%', height: '100%', display: 'block' } as const;

/** 4:5 snapshot scenes (40×50). */
export function StringPhotoArt({ index }: { index: number }) {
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

/** 4:3 thumbnails of each wall-string option. */
export function WallStringArt({ id }: { id: WallStringId }) {
  const wire = 'M-4 14 Q30 34 60 18 T124 16';
  const pts = [10, 28, 46, 64, 82, 100, 112];
  const y = (x: number) => (x < 60 ? 14 + (34 - 14) * Math.sin((x / 60) * Math.PI) * 0.62 : 18 - Math.sin(((x - 60) / 64) * Math.PI) * 6);
  return (
    <svg viewBox="0 0 120 90" style={full}>
      <rect width="120" height="90" rx="8" fill="#3d2f52" />
      {id === 'none' ? (
        <text x="60" y="52" textAnchor="middle" fontFamily="Bungee, Impact, sans-serif" fontSize="11" fill="#ffffff66">
          — BARE —
        </text>
      ) : (
        <path d={wire} fill="none" stroke={id === 'photos' ? '#c8a479' : id === 'holiday' ? '#2c7a45' : '#ffffff70'} strokeWidth="2" />
      )}
      {id === 'lights' &&
        pts.map((x, i) => <ellipse key={i} cx={x} cy={y(x) + 8} rx="4" ry="5.6" fill={['#ff4f8b', '#ffd166', '#5fe4ff', '#9cff8a', '#c69cff'][i % 5]} />)}
      {id === 'holiday' &&
        pts.map((x, i) => (
          <path key={i} d={`M${x - 5} ${y(x) + 4} Q${x - 6} ${y(x) + 13} ${x} ${y(x) + 19} Q${x + 6} ${y(x) + 13} ${x + 5} ${y(x) + 4} Z`} fill={['#ff3b30', '#34c759', '#ffcc00', '#0a84ff', '#ff9500'][i % 5]} />
        ))}
      {id === 'photos' &&
        [16, 44, 76, 104].map((x, i) => (
          <g key={i} transform={`rotate(${[-8, 6, -5, 7][i]} ${x} ${y(x)})`}>
            <rect x={x - 11} y={y(x) + 2} width="22" height="27" rx="1" fill="#fbf8f1" />
            <rect x={x - 9} y={y(x) + 4} width="18" height="18" fill={['#ff9a76', '#ff3d6e', '#3a7bd5', '#2f9e44'][i]} />
            <rect x={x - 2} y={y(x) - 4} width="4" height="9" rx="1" fill="#c79b66" />
          </g>
        ))}
    </svg>
  );
}

/** 4:3 thumbnails for the room upgrades. */
export function SlotUpgradeArt({ id }: { id: string }) {
  if (id === 'slot-topper-2') {
    return (
      <svg viewBox="0 0 120 90" style={full}>
        <rect width="120" height="90" rx="8" fill="#3d2f52" />
        <rect x="26" y="40" width="68" height="44" rx="8" fill="#24212b" />
        <rect x="32" y="45" width="56" height="32" rx="5" fill="#7ff3ff" opacity="0.8" />
        <rect x="34" y="20" width="16" height="20" rx="3" fill="#ff3d6e" />
        <rect x="38" y="16" width="8" height="5" rx="1.5" fill="#cfd3dc" />
        <path d="M74 40 L66 20 L64 20 M74 40 L84 18" stroke="#c9ccd3" strokeWidth="2.4" strokeLinecap="round" />
        <path d="M62 40 Q62 30 74 30 Q86 30 86 40 Z" fill="#2c2833" />
        <text x="60" y="13" textAnchor="middle" fontFamily="Bungee, Impact, sans-serif" fontSize="9" fill="#ffd166">
          ×2
        </text>
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 120 90" style={full}>
      <rect width="120" height="90" rx="8" fill="#3d2f52" />
      {[
        [8, 10, -4, '#d53f8c'],
        [30, 22, 4, '#ffd166'],
        [70, 22, -3, '#5fe4ff'],
        [92, 10, 5, '#62c94a'],
      ].map(([x, y, r, c], i) => (
        <g key={i} transform={`rotate(${r} ${(x as number) + 10} ${(y as number) + 14})`}>
          <rect x={x as number} y={y as number} width="20" height="28" rx="1" fill="#f7f1e6" />
          <rect x={(x as number) + 2} y={(y as number) + 2} width="16" height="24" fill={c as string} />
        </g>
      ))}
      <rect x="34" y="58" width="52" height="28" rx="6" fill="#24212b" />
      <rect x="39" y="62" width="42" height="19" rx="4" fill="#7ff3ff" opacity="0.8" />
    </svg>
  );
}
