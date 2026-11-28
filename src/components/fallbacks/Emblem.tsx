/**
 * The Strawberry Electric emblem — a strawberry with a lightning bolt — drawn in
 * a 100×100 box so it can be dropped into any SVG with a transform. Used by the
 * universal card back, the cans topper, the Zen screensaver and Spider's felt.
 */

export const BERRY_BODY = 'M50 31C72 31 84 43 80 61C76 80 61 93 50 97C39 93 24 80 20 61C16 43 28 31 50 31Z';
export const BERRY_LEAVES = 'M29 31C35 20 44 20 50 27C56 20 65 20 71 31C63 29 56 31 50 36C44 31 37 29 29 31Z';
export const BERRY_STEM = 'M50 27L53 14';
export const BOLT = 'M57 40L39 66H50L44 89L65 58H53L60 40Z';
const SEEDS: [number, number][] = [
  [33, 48],
  [43, 44],
  [67, 48],
  [29, 62],
  [71, 62],
  [36, 76],
  [64, 76],
  [50, 88],
];

/** Full-color emblem as an SVG <g> in 100×100 coordinates. */
export function EmblemGroup({ outline = '#5c0b26', boltColor = '#ffe14d', seedColor = '#ffe8a3', transform }: { outline?: string; boltColor?: string; seedColor?: string; transform?: string }) {
  return (
    <g transform={transform}>
      <path d={BERRY_BODY} fill="#ff2d55" stroke={outline} strokeWidth="4" strokeLinejoin="round" />
      <path d="M33 42C38 36 45 35 50 35" stroke="#ffffff" strokeOpacity="0.45" strokeWidth="4" fill="none" strokeLinecap="round" />
      {SEEDS.map(([x, y], i) => (
        <ellipse key={i} cx={x} cy={y} rx="2" ry="3" fill={seedColor} />
      ))}
      <path d={BERRY_LEAVES} fill="#3fbf6a" stroke="#1d6b3a" strokeWidth="3" strokeLinejoin="round" />
      <path d={BERRY_STEM} stroke="#1d6b3a" strokeWidth="4" strokeLinecap="round" />
      <path d={BOLT} fill={boltColor} stroke={outline} strokeWidth="3.5" strokeLinejoin="round" />
    </g>
  );
}

/** Standalone emblem. */
export function StrawberryEmblem({ size = 40, className }: { size?: number; className?: string }) {
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} className={className} aria-hidden="true">
      <EmblemGroup />
    </svg>
  );
}

/** Stroke-only line art (for embossed watermarks). */
export function EmblemLineArt({ stroke, strokeWidth = 2.6 }: { stroke: string; strokeWidth?: number }) {
  return (
    <g fill="none" stroke={stroke} strokeWidth={strokeWidth} strokeLinejoin="round" strokeLinecap="round">
      <path d={BERRY_BODY} />
      <path d={BERRY_LEAVES} />
      <path d={BERRY_STEM} />
      <path d={BOLT} />
      {SEEDS.map(([x, y], i) => (
        <path key={i} d={`M${x} ${y - 2}v4`} />
      ))}
    </g>
  );
}
