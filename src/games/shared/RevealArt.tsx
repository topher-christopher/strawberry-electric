/** The secret sketches behind Arrow Tap-Away's blocks (and Pop Them!'s optional background). Used when no reveal-N art file has been dropped in. */
export function RevealArt({ index }: { index: number }) {
  const notes = ["you're my favorite show", 'best couch buddy', 'sweet dreams, sweet pea'];
  return (
    <svg viewBox="0 0 200 200" className="h-full w-full" preserveAspectRatio="xMidYMid slice">
      <rect width="200" height="200" fill="#fff7fb" />
      <g opacity="0.25">
        {Array.from({ length: 10 }, (_, i) => (
          <line key={i} x1="0" x2="200" y1={20 + i * 19} y2={20 + i * 19} stroke="#c7b8e8" strokeWidth="1" />
        ))}
      </g>
      {index === 0 && (
        <g stroke="#3d3553" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
          <rect x="44" y="52" width="112" height="84" rx="16" fill="#ffd6e6" />
          <rect x="58" y="64" width="72" height="58" rx="10" fill="#fff" />
          <path d="M94 104s-16-9-16-19a8 8 0 0 1 16-3 8 8 0 0 1 16 3c0 10-16 19-16 19z" fill="#ff6fa5" />
          <circle cx="143" cy="80" r="5" fill="#a8e6da" />
          <circle cx="143" cy="100" r="5" fill="#ffe4a0" />
          <path d="M84 52l-14-20M116 52l14-20" fill="none" />
          <path d="M70 136l-6 12M130 136l6 12" fill="none" />
        </g>
      )}
      {index === 1 && (
        <g stroke="#3d3553" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
          <path d="M34 120c0-14 8-22 20-22h92c12 0 20 8 20 22v22H34z" fill="#cdbdf7" />
          <rect x="24" y="110" width="22" height="40" rx="10" fill="#b9a2ef" />
          <rect x="154" y="110" width="22" height="40" rx="10" fill="#b9a2ef" />
          <path d="M44 150v10M156 150v10" />
          <circle cx="78" cy="86" r="16" fill="#ffe4a0" />
          <circle cx="122" cy="86" r="16" fill="#ffb3d1" />
          <path d="M100 66s-10-6-10-12a5 5 0 0 1 10-2 5 5 0 0 1 10 2c0 6-10 12-10 12z" fill="#ff6fa5" />
          <circle cx="73" cy="84" r="1.5" fill="#3d3553" />
          <circle cx="83" cy="84" r="1.5" fill="#3d3553" />
          <circle cx="117" cy="84" r="1.5" fill="#3d3553" />
          <circle cx="127" cy="84" r="1.5" fill="#3d3553" />
          <path d="M74 92c3 3 6 3 8 0M118 92c3 3 6 3 8 0" fill="none" strokeWidth="2" />
        </g>
      )}
      {index === 2 && (
        <g stroke="#3d3553" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
          <path d="M100 50c34 0 48 18 42 44-6 28-26 46-42 50-16-4-36-22-42-50-6-26 8-44 42-44z" fill="#ff7aa2" />
          <path d="M74 50c8-14 18-16 26-8 8-8 18-6 26 8-12-2-18 2-26 8-8-6-14-10-26-8z" fill="#8fd3a3" />
          <circle cx="88" cy="88" r="3" fill="#3d3553" />
          <circle cx="112" cy="88" r="3" fill="#3d3553" />
          <path d="M92 102c5 5 11 5 16 0" fill="none" />
          <circle cx="80" cy="98" r="5" fill="#ffb3c9" stroke="none" />
          <circle cx="120" cy="98" r="5" fill="#ffb3c9" stroke="none" />
          <path d="M40 60l6 6M46 60l-6 6M156 44l6 6M162 44l-6 6M160 120l5 5M165 120l-5 5" strokeWidth="2.5" />
        </g>
      )}
      <text x="100" y="182" textAnchor="middle" fontSize="15" fontFamily="'DM Serif Display', Georgia, serif" fill="#3d3553">
        {notes[index % 3]}
      </text>
    </svg>
  );
}
