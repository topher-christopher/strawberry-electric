/** Berry Chords' four dots, drawn in a 40×40 box: strawberry, lightning bolt, emerald, water drop. */
export const DOT_COLORS = ['#ef3e5b', '#f7b500', '#1fa866', '#2fa8e6'] as const;

export function DotGlyph({ kind }: { kind: number }) {
  switch (kind) {
    case 0:
      return (
        <g>
          <path d="M20 37C12 33 5.500 24.500 5.500 17.500 5.500 12 10 9.500 14 10.500c2.300.5 4.500 1.300 6 1.300s3.700-.8 6-1.300c4-1 8.500 1.500 8.500 7C34.500 24.500 28 33 20 37z" fill="#ef3e5b" />
          <path d="M9 16.500c.3-2.600 2.300-3.600 4.300-3.300" stroke="#fff" strokeOpacity="0.55" strokeWidth="2" fill="none" strokeLinecap="round" />
          <path d="M20 12.600c-2.800 2.300-6 2.200-8.600.2 1.800-.7 3.200-1.900 4-3.500-1.600-.4-2.800-1.300-3.600-2.700 2.700-.4 5.200.2 6.800 1.900L19.200 4h2.300l-.2 4.500c1.700-1.700 4.200-2.300 6.900-1.900-.8 1.400-2 2.300-3.600 2.700.8 1.600 2.200 2.800 4 3.500-2.600 2-5.800 2.100-8.600-.2z" fill="#2f9e55" />
          {[
            [13, 19],
            [20, 17.5],
            [27, 19],
            [16.500, 24.500],
            [23.500, 24.500],
            [20, 30.500],
          ].map(([x, y]) => (
            <ellipse key={`${x}${y}`} cx={x} cy={y} rx="1" ry="1.500" fill="#ffd9a0" />
          ))}
        </g>
      );
    case 1:
      return (
        <g>
          <path d="M23.500 3L8.500 22.500h9L14.500 37 31.500 16.500h-9.500z" fill="#f7b500" stroke="#f7b500" strokeWidth="3" strokeLinejoin="round" />
          <path d="M22 6.500L12.500 19" stroke="#fff" strokeOpacity="0.6" strokeWidth="2" strokeLinecap="round" />
        </g>
      );
    case 2:
      return (
        <g strokeLinejoin="round">
          <path d="M13 5h14l7.500 8v14L27 35H13l-7.500-8V13z" fill="#1fa866" stroke="#1fa866" strokeWidth="2" />
          <path d="M15.500 11.500h9l4 4.300v8.400l-4 4.300h-9l-4-4.300v-8.400z" fill="#43cf8b" />
          <path d="M13 5l2.500 6.500h9L27 5z" fill="#7be6b0" />
          <path d="M5.500 13l6 2.800v8.400l-6 2.800z" fill="#37bd7c" />
          <path d="M13 35l2.500-6.500h9L27 35z" fill="#148350" />
          <path d="M15 14.500l3.500-1" stroke="#fff" strokeOpacity="0.8" strokeWidth="1.800" strokeLinecap="round" />
        </g>
      );
    default:
      return (
        <g>
          <path d="M20 3.500C25 11 32.500 17.500 32.500 25a12.500 12.500 0 0 1-25 0C7.500 17.500 15 11 20 3.500z" fill="#2fa8e6" />
          <path d="M12.500 25.500a7.500 7.500 0 0 0 5 6.600" stroke="#fff" strokeOpacity="0.7" strokeWidth="2.400" fill="none" strokeLinecap="round" />
        </g>
      );
  }
}
