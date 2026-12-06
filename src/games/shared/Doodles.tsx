/**
 * Twelve cute built-in doodles, used as fallbacks for custom doodle art slots
 * (Zen Tile Match tiles, Pocket Sudoku 6×6 stamps). Each has its own color and
 * silhouette so they stay distinguishable for color-blind players.
 */
export const DOODLE_NAMES = ['strawberry', 'lightning bolt', 'cat', 'flower', 'star', 'heart', 'moon', 'teacup', 'leaf', 'rice ball', 'music note', 'mushroom'];
export const DOODLE_COLORS = ['#e8364f', '#f2b705', '#8a8f9c', '#e46fa8', '#f08c1a', '#d63c6b', '#4a6fd1', '#2f9c8f', '#4f9d3a', '#3a3a3a', '#8b5cf6', '#a0612d'];
const KINDS = DOODLE_NAMES.length;

export function Doodle({ kind, className }: { kind: number; className?: string }) {
  const k = ((kind % KINDS) + KINDS) % KINDS;
  return (
    <svg viewBox="0 0 40 40" className={className ?? 'h-full w-full'} aria-hidden="true">
      {k === 0 && (
        <g>
          <path d="M20 12c9 0 13 5 11 12-2 8-7 12-11 13-4-1-9-5-11-13-2-7 2-12 11-12z" fill="#e8364f" stroke="#7a1022" strokeWidth="1.8" />
          {[
            [15, 18],
            [21, 17],
            [26, 20],
            [17, 24],
            [23, 25],
            [20, 31],
          ].map(([x, y], i) => (
            <ellipse key={i} cx={x} cy={y} rx="1" ry="1.5" fill="#ffe27a" />
          ))}
          <path d="M13 12c3-4 5-4 7-2 2-2 4-2 7 2-3 0-5 1-7 3-2-2-4-3-7-3z" fill="#3fae5a" stroke="#1e6b34" strokeWidth="1.4" />
        </g>
      )}
      {k === 1 && <path d="M24 4L10 22h8l-4 14 16-20h-8l4-12z" fill="#ffd23f" stroke="#7a5600" strokeWidth="2" strokeLinejoin="round" />}
      {k === 2 && (
        <g>
          <path d="M8 14l4-9 6 6h4l6-6 4 9v10c0 7-5 11-12 11S8 31 8 24z" fill="#b9bdc8" stroke="#4b4f5c" strokeWidth="1.8" strokeLinejoin="round" />
          <circle cx="15" cy="20" r="2" fill="#2b2e36" />
          <circle cx="25" cy="20" r="2" fill="#2b2e36" />
          <path d="M18 25l2 1.6 2-1.6" stroke="#2b2e36" strokeWidth="1.5" fill="none" strokeLinecap="round" />
          <path d="M5 24h7M5 27l7-1M35 24h-7M35 27l-7-1" stroke="#4b4f5c" strokeWidth="1.1" strokeLinecap="round" />
          <path d="M19.2 23h1.6l-.8 1z" fill="#e46fa8" />
        </g>
      )}
      {k === 3 && (
        <g>
          {[0, 72, 144, 216, 288].map((r) => (
            <ellipse key={r} cx="20" cy="11" rx="5.5" ry="8" fill="#f28dbd" stroke="#a83d75" strokeWidth="1.3" transform={`rotate(${r} 20 20)`} />
          ))}
          <circle cx="20" cy="20" r="5" fill="#ffd23f" stroke="#a87400" strokeWidth="1.3" />
        </g>
      )}
      {k === 4 && (
        <g>
          <path d="M20 4l4.7 10 10.8 1.2-8 7.3 2.3 10.7L20 27.7 10.2 33.2l2.3-10.7-8-7.3L15.3 14z" fill="#ffb238" stroke="#8a4b00" strokeWidth="1.8" strokeLinejoin="round" />
          <circle cx="17" cy="19" r="1.3" fill="#5a3000" />
          <circle cx="23" cy="19" r="1.3" fill="#5a3000" />
          <path d="M17.5 23c1.5 1.4 3.5 1.4 5 0" stroke="#5a3000" strokeWidth="1.3" fill="none" strokeLinecap="round" />
        </g>
      )}
      {k === 5 && <path d="M20 34S6 25.5 6 15.5A7.5 7.5 0 0 1 20 11a7.5 7.5 0 0 1 14 4.5C34 25.5 20 34 20 34z" fill="#ef4f7f" stroke="#8a1a3f" strokeWidth="1.8" />}
      {k === 6 && (
        <g>
          <path d="M25 5a15 15 0 1 0 10 25A12.5 12.5 0 0 1 25 5z" fill="#5b82e8" stroke="#22408f" strokeWidth="1.8" />
          <path d="M30 9l1 2.4 2.5.3-1.9 1.7.5 2.5-2.1-1.3-2.2 1.3.6-2.5-1.9-1.7 2.5-.3z" fill="#ffe27a" />
        </g>
      )}
      {k === 7 && (
        <g>
          <path d="M8 18h20v6a9 9 0 0 1-9 9h-2a9 9 0 0 1-9-9z" fill="#3fb8a8" stroke="#1d6b61" strokeWidth="1.8" />
          <path d="M28 20h2.5a3.5 3.5 0 0 1 0 7H27" fill="none" stroke="#1d6b61" strokeWidth="1.8" />
          <path d="M6 35h26" stroke="#1d6b61" strokeWidth="2" strokeLinecap="round" />
          <path d="M14 13c-2-3 2-4 0-7M20 13c-2-3 2-4 0-7" stroke="#8fb8b2" strokeWidth="1.6" fill="none" strokeLinecap="round" />
        </g>
      )}
      {k === 8 && (
        <g>
          <path d="M8 32C8 16 18 7 33 6c1 15-8 26-25 26z" fill="#6cc04a" stroke="#2f6b1f" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M9 31c6-7 12-13 20-20M16 24l-1-6M21 19l5 1" stroke="#2f6b1f" strokeWidth="1.5" fill="none" strokeLinecap="round" />
        </g>
      )}
      {k === 9 && (
        <g>
          <path d="M20 5c4 0 15 17 15 24 0 4-3 6-7 6H12c-4 0-7-2-7-6 0-7 11-24 15-24z" fill="#fbfbf7" stroke="#55534d" strokeWidth="1.8" strokeLinejoin="round" />
          <rect x="12.5" y="24" width="15" height="11" rx="1.5" fill="#26302a" />
          <circle cx="17" cy="18" r="1.1" fill="#26302a" />
          <circle cx="23" cy="18" r="1.1" fill="#26302a" />
          <path d="M18.5 21c1 .8 2 .8 3 0" stroke="#26302a" strokeWidth="1.1" fill="none" strokeLinecap="round" />
        </g>
      )}
      {k === 10 && (
        <g>
          <path d="M15 8l17-4v22" stroke="#5b2bbf" strokeWidth="3" fill="none" strokeLinejoin="round" />
          <path d="M15 8v23" stroke="#5b2bbf" strokeWidth="3" />
          <ellipse cx="11.5" cy="31" rx="5.5" ry="4.3" fill="#9a6cf7" stroke="#5b2bbf" strokeWidth="1.6" />
          <ellipse cx="28.5" cy="26" rx="5.5" ry="4.3" fill="#9a6cf7" stroke="#5b2bbf" strokeWidth="1.6" />
        </g>
      )}
      {k === 11 && (
        <g>
          <path d="M16 22h8v10a4 4 0 0 1-8 0z" fill="#f4e6cf" stroke="#7a5230" strokeWidth="1.6" />
          <path d="M5 23c0-9 7-15 15-15s15 6 15 15z" fill="#c4743a" stroke="#6b3a16" strokeWidth="1.8" strokeLinejoin="round" />
          <circle cx="13" cy="17" r="2.2" fill="#f7e9cf" />
          <circle cx="22" cy="13" r="2.6" fill="#f7e9cf" />
          <circle cx="28" cy="19" r="1.9" fill="#f7e9cf" />
        </g>
      )}
    </svg>
  );
}
