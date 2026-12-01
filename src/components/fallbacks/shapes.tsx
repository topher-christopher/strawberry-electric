/** Small SVG pieces shared by posters, toppers, hangers and wallpapers. */

/** Haystack Rock, in a 100×70 box sitting on y=70. */
export const HAYSTACK_PATH = 'M10 70 C14 56 18 52 22 40 C25 30 30 28 34 18 C39 6 50 3 57 8 C64 12 63 20 70 27 C76 33 76 44 82 52 C86 58 89 63 94 70 Z';

/** A heart centred on (cx, cy); `s` is roughly half its width. */
export function heartPath(cx: number, cy: number, s: number): string {
  return `M${cx} ${cy + s * 0.9} C${cx - s * 1.4} ${cy - s * 0.1} ${cx - s * 0.7} ${cy - s} ${cx} ${cy - s * 0.35} C${cx + s * 0.7} ${cy - s} ${cx + s * 1.4} ${cy - s * 0.1} ${cx} ${cy + s * 0.9} Z`;
}

/** A panther paw print in a 60×60 box. */
export function Paw({ fill, transform }: { fill: string; transform?: string }) {
  return (
    <g transform={transform} fill={fill}>
      <path d="M30 28 C40 28 50 40 47 48 C45 55 36 50 30 50 C24 50 15 55 13 48 C10 40 20 28 30 28 Z" />
      <ellipse cx="10" cy="27" rx="6" ry="8.5" transform="rotate(-25 10 27)" />
      <ellipse cx="22" cy="14" rx="6" ry="9" transform="rotate(-8 22 14)" />
      <ellipse cx="38" cy="14" rx="6" ry="9" transform="rotate(8 38 14)" />
      <ellipse cx="50" cy="27" rx="6" ry="8.5" transform="rotate(25 50 27)" />
    </g>
  );
}

/** An Alani Nu-style slim can, drawn in a 25×50 box. */
export function AlaniCanShape({ body, band, flavor, shade, empty }: { body: string; band: string; flavor: string; shade: string; empty?: boolean }) {
  return (
    <g>
      <rect x="1.5" y="4" width="22" height="45" rx="4" fill={body} />
      <rect x="1.5" y="16" width="22" height="20" fill={band} />
      <text x="12.5" y="26.5" textAnchor="middle" fontFamily="system-ui, sans-serif" fontWeight="800" fontSize="8.2" letterSpacing="-0.3" fill="#2b2233">
        alani
      </text>
      <text x="12.5" y="32.5" textAnchor="middle" fontFamily="system-ui, sans-serif" fontWeight="700" fontSize="3.4" fill={body} textLength="19" lengthAdjust="spacingAndGlyphs">
        {flavor}
      </text>
      <circle cx="12.5" cy="42" r="2.6" fill="#fff" opacity="0.85" />
      <rect x="1.5" y="4" width="22" height="45" rx="4" fill={`url(#${shade})`} />
      <rect x="3.5" y="0.8" width="18" height="4.6" rx="1.8" fill="#d7dae2" />
      <rect x="9" y="0" width="7" height="2" rx="1" fill={empty ? '#9aa0ad' : '#eef0f4'} />
      {empty && <path d="M5 11c3 1.5 6 1 8-.6M14 40c2.500-1 4.600-.4 6 1" stroke="#000" strokeOpacity="0.28" strokeWidth="1.1" fill="none" strokeLinecap="round" />}
    </g>
  );
}

export function CanShadeDef({ id }: { id: string }) {
  return (
    <linearGradient id={id} x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stopColor="#000" stopOpacity="0.28" />
      <stop offset="0.3" stopColor="#fff" stopOpacity="0.42" />
      <stop offset="0.45" stopColor="#fff" stopOpacity="0" />
      <stop offset="0.85" stopColor="#000" stopOpacity="0.08" />
      <stop offset="1" stopColor="#000" stopOpacity="0.34" />
    </linearGradient>
  );
}
