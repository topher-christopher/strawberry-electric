/**
 * The wallpapers: solid colours or tiling CSS/SVG patterns, plus optional
 * scenery. Ground scenery (Mario, the mesas) sits at floor level; horizon
 * scenery (Cannon Beach, the Douglas firs, the northern lights) is lifted to
 * the top of the TV so it isn't hidden behind it. Drop
 * `public/assets/room/wallpapers/<id>.png` to replace one with your own image.
 */
import type { CSSProperties } from 'react';
import type { WallpaperId } from '@/config/artManifest';
import { HAYSTACK_PATH } from './shapes';

interface Paper {
  /** Solid or gradient under the tile. */
  base: string;
  tile?: { w: number; h: number; svg: string };
  /** Repeats sideways along the floor, or along the horizon when `horizon` is set. */
  scene?: { w: number; h: number; svg: string };
  /** Lift the scenery to the horizon; `fill` paints everything below it. */
  horizon?: { fill: string };
  /** Stretched across the sky above the horizon (aurora ribbons). */
  sky?: string;
  /** A single landmark standing on the horizon. */
  hero?: 'haystack';
}

const url = (w: number, h: number, body: string) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}' viewBox='0 0 ${w} ${h}'>${body}</svg>`)}")`;

const squares = (rows: string[], palette: Record<string, string>, x: number, y: number, size: number) =>
  rows
    .flatMap((row, r) => [...row].map((ch, c) => (palette[ch] ? `<rect x='${x + c * size}' y='${y + r * size}' width='${size}' height='${size}' fill='${palette[ch]}'/>` : '')))
    .join('');

const dots = (list: [number, number, number][], fill: string, opacity = 1) => list.map(([x, y, r]) => `<circle cx='${x}' cy='${y}' r='${r}' fill='${fill}' opacity='${opacity}'/>`).join('');

const berry = (x: number, y: number) =>
  `<g transform='translate(${x} ${y})'><path d='M0 -8C9 -8 13 -3 11 3C9 10 3 14 0 15C-3 14 -9 10 -11 3C-13 -3 -9 -8 0 -8Z' fill='#e8335c'/><path d='M-8 -8C-5 -13 -2 -12 0 -9C2 -12 5 -13 8 -8C4 -9 2 -7 0 -5C-2 -7 -4 -9 -8 -8Z' fill='#3f9e58'/>${dots([[-5, -1, 1], [4, -2, 1], [0, 4, 1], [-4, 7, 1], [5, 5, 1]], '#ffe8a3')}</g>`;

/** A puffy outlined sky flower. */
const flower = (x: number, y: number, r: number, color: string) =>
  `<g transform='translate(${x} ${y})' fill='none' stroke='${color}' stroke-width='${(r * 0.19).toFixed(1)}'>${[0, 1, 2, 3, 4]
    .map((i) => `<circle cx='${(Math.cos((i / 5) * Math.PI * 2) * r * 0.62).toFixed(1)}' cy='${(Math.sin((i / 5) * Math.PI * 2) * r * 0.62).toFixed(1)}' r='${(r * 0.44).toFixed(1)}'/>`)
    .join('')}<circle r='${(r * 0.26).toFixed(1)}' fill='${color}' stroke='none'/></g>`;

/** One upright bamboo pole filling a 180-tall tile, with a knuckle at `joint`. */
const bamboo = (x: number, w: number, fill: string, joint: number) =>
  `<rect x='${x}' width='${w}' height='180' fill='${fill}'/><rect x='${x + w * 0.18}' width='${w * 0.16}' height='180' fill='#fff' opacity='0.28'/><rect x='${x + w * 0.76}' width='${w * 0.24}' height='180' fill='#000' opacity='0.18'/><path d='M${x} ${joint}q${w / 2} 6 ${w} 0M${x} ${joint + 6}q${w / 2} 6 ${w} 0' fill='none' stroke='#7a5624' stroke-width='2.2'/><path d='M${x} 0V180' stroke='#6b4a22' stroke-width='1.6'/>`;

/** A tiered fir with its foot at (x, base). */
const fir = (x: number, base: number, h: number, w: number, fill: string) => {
  const tiers = 6;
  const left: string[] = [];
  const right: string[] = [];
  for (let i = 1; i <= tiers; i++) {
    const y = base - h + (h * 0.92 * i) / tiers;
    const half = (w / 2) * (0.25 + (0.75 * i) / tiers);
    left.unshift(`L${x - half * 0.45} ${y - 2}`, `L${x - half} ${y + 3}`);
    right.push(`L${x + half} ${y + 3}`, `L${x + half * 0.45} ${y - 2}`);
  }
  left.reverse();
  return `<path d='M${x} ${base - h}${right.join('')}L${x + 2} ${base}H${x - 2}${left.reverse().join('')}Z' fill='${fill}'/>`;
};

/** Curtains of northern lights, drawn in a 400×300 box that stretches to fit. */
const aurora = (strength: number) => {
  const grad = (id: string, color: string) => `<linearGradient id='${id}' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='${color}' stop-opacity='0'/><stop offset='0.55' stop-color='${color}' stop-opacity='${strength}'/><stop offset='1' stop-color='${color}' stop-opacity='0'/></linearGradient>`;
  const rays = Array.from({ length: 26 }, (_, i) => {
    const x = i * 16 + 4;
    const y = 74 + Math.sin(i * 0.7) * 44;
    return `<rect x='${x}' y='${y - 36 - (i % 4) * 10}' width='${3 + (i % 3) * 2}' height='${88 + (i % 5) * 12}' fill='url(#${i % 5 < 3 ? 'g' : 'v'})' opacity='0.55'/>`;
  }).join('');
  const body = `<defs>${grad('g', '#43f0a6')}${grad('v', '#a56bff')}${grad('t', '#38d6d0')}</defs><path d='M-20 60C60 6 120 150 210 84S330 20 420 78V176C330 118 290 190 210 176S60 116 -20 164Z' fill='url(#g)'/><path d='M-20 6C80 70 150 -20 240 46S360 90 420 30V108C350 158 300 112 240 118S80 140 -20 88Z' fill='url(#v)' opacity='0.8'/><path d='M-20 130C70 90 150 196 250 150S370 120 420 160V220C340 196 300 244 220 224S60 196 -20 226Z' fill='url(#t)' opacity='0.65'/>${rays}`;
  return `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 400 300' preserveAspectRatio='none'>${body}</svg>`)}")`;
};

const PAPERS: Record<WallpaperId, Paper> = {
  'wp-lavender': { base: '#cbb6ef' },
  'wp-sage': { base: '#a8bb9b' },
  'wp-strawberry': {
    base: '#ffd9e2',
    tile: { w: 80, h: 80, svg: `${berry(20, 20)}${berry(60, 60)}${dots([[60, 18, 2], [18, 62, 2]], '#fff')}` },
  },
  'wp-wood': {
    base: '#8a5a36',
    tile: {
      w: 120,
      h: 200,
      svg: `<rect x='0' width='38' height='200' fill='#94623b'/><rect x='40' width='46' height='200' fill='#7f5130'/><rect x='88' width='30' height='200' fill='#8f5f39'/><path d='M0 0V200M39 0V200M87 0V200M119 0V200' stroke='#4a2c17' stroke-width='2'/><path d='M12 0C18 50 6 90 14 200M56 0C48 60 68 110 58 200M72 0C78 80 66 120 74 200M102 0C96 70 110 130 100 200' fill='none' stroke='#5e3a20' stroke-width='1' opacity='0.6'/><ellipse cx='62' cy='74' rx='5' ry='9' fill='#5e3a20' opacity='0.7'/>`,
    },
  },
  'wp-mario': {
    base: '#6b8cff',
    tile: { w: 200, h: 170, svg: `${squares(['....WWW....', '..WWWWWWW..', '.WWWWWWWWW.', 'WWWWWWWWWWW', '.WWWWWWWWW.'], { W: '#ffffff' }, 14, 22, 5)}<rect x='130' y='102' width='32' height='32' fill='#7a3e00'/>${squares(['YYYYYYY', 'YYKKKYY', 'YKYYYKY', 'YYYYKYY', 'YYYKYYY', 'YYYYYYY', 'YYYKYYY'], { Y: '#f8b800', K: '#7a3e00' }, 132, 104, 4)}` },
    scene: {
      w: 240,
      h: 96,
      svg: `<path d='M4 64H20V48H36V32H68V48H84V64H100V80H4Z' fill='#3cbc3c' stroke='#0a5a0a' stroke-width='2'/><rect x='164' y='44' width='40' height='36' fill='#3cbc3c' stroke='#0a5a0a' stroke-width='2'/><rect x='158' y='32' width='52' height='14' fill='#3cbc3c' stroke='#0a5a0a' stroke-width='2'/><rect x='168' y='48' width='5' height='30' fill='#9af09a'/><rect y='64' width='240' height='32' fill='#c84c0c'/><path d='M0 65H240M0 80H240M0 95H240' stroke='#3a1400' stroke-width='2'/>${Array.from({ length: 12 }, (_, i) => `<path d='M${i * 20} 65V80M${i * 20 + 10} 80V96' stroke='#3a1400' stroke-width='2'/>`).join('')}`,
    },
  },
  'wp-cannon-beach': {
    base: 'linear-gradient(180deg, #5f8cc0 0%, #c2b2c8 38%, #ffd0a6 60%, #ffe9bd 100%)',
    tile: { w: 220, h: 180, svg: `<path d='M30 44q7-7 14 0q7-7 14 0M150 108q5-5 10 0q5-5 10 0' fill='none' stroke='#39324a' stroke-width='1.6'/>` },
    horizon: { fill: 'linear-gradient(180deg, #4f8398 0%, #34657c 45%, #4a7a86 68%, #d8bf93 69%, #e9d3a8 100%)' },
    scene: { w: 240, h: 34, svg: `<path d='M0 12q15-5 30 0t30 0t30 0M130 24q15-5 30 0t30 0t30 0t30 0M60 30q10-3 20 0t20 0' fill='none' stroke='#dff3f8' stroke-width='2' stroke-linecap='round'/>` },
    hero: 'haystack',
  },
  'wp-red-rocks': {
    base: 'linear-gradient(180deg, #2a1d57 0%, #8a3a7e 38%, #e0637a 66%, #ffb057 100%)',
    tile: { w: 160, h: 130, svg: dots([[20, 18, 1.1], [92, 40, 0.8], [140, 14, 1.3], [56, 64, 0.7]], '#fff', 0.85) },
    scene: { w: 360, h: 150, svg: `<path d='M0 150V70C16 40 34 34 48 52C64 44 78 62 78 84C94 96 96 120 110 128C150 140 190 134 214 122C230 108 226 74 246 62C250 34 276 24 292 40C316 28 330 52 332 78C346 90 350 84 360 70V150Z' fill='#9c3520'/><path d='M14 66Q30 90 28 140M52 60Q56 96 76 134M262 46Q252 90 262 136M300 48Q296 90 314 138' fill='none' stroke='#e0744a' stroke-width='3' opacity='0.7'/>` },
  },
  'wp-cheddar': {
    base: '#f7ad22',
    tile: { w: 110, h: 110, svg: `<ellipse cx='26' cy='28' rx='13' ry='11' fill='#d98a0c'/><ellipse cx='28' cy='31' rx='10' ry='7' fill='#ffc956'/><ellipse cx='82' cy='66' rx='18' ry='15' fill='#d98a0c'/><ellipse cx='84' cy='70' rx='14' ry='10' fill='#ffc956'/><ellipse cx='30' cy='88' rx='7' ry='6' fill='#d98a0c'/><ellipse cx='88' cy='16' rx='5' ry='4' fill='#d98a0c'/>` },
  },
  'wp-twilight': {
    base: 'linear-gradient(180deg, #070d18 0%, #12262f 55%, #35545a 100%)',
    tile: { w: 200, h: 200, svg: dots([[40, 30, 0.9], [150, 70, 0.8], [96, 16, 1], [12, 110, 0.6], [178, 24, 0.7]], '#fff', 0.7) },
    sky: aurora(0.88),
    horizon: { fill: 'linear-gradient(180deg, #07120d 0%, #0b1a15 40%, #050c09 100%)' },
    scene: {
      w: 360,
      h: 190,
      svg: [
        [14, 58, 98, 142, 190, 236, 282, 330].map((x, i) => fir(x, 178, 96 + ((i * 37) % 52), 46, '#17343a')).join(''),
        `<rect y='150' width='360' height='14' fill='#7fa6a8' opacity='0.18'/>`,
        [-6, 36, 76, 120, 164, 214, 258, 306, 354].map((x, i) => fir(x, 190, 70 + ((i * 53) % 74), 52, '#07120d')).join(''),
        `<rect y='184' width='360' height='6' fill='#07120d'/>`,
      ].join(''),
    },
  },
  'wp-candy-cane': {
    base: '#fff8f2',
    tile: { w: 56, h: 56, svg: `<path d='M-14 14L14 -14M0 56L56 0M42 70L70 42' stroke='#d62839' stroke-width='15'/><path d='M-14 42L42 -14M14 70L70 14' stroke='#2f8f4e' stroke-width='4'/>` },
  },
  'wp-newyear': {
    base: 'linear-gradient(180deg, #070b24 0%, #1a1750 60%, #3a2362 100%)',
    tile: {
      w: 240,
      h: 240,
      svg: [
        ...(
          [
            [56, 52, 34, '#ffd166'],
            [178, 128, 42, '#ff5ea8'],
            [66, 186, 24, '#5fe4ff'],
            [196, 28, 18, '#b98cff'],
          ] as const
        ).map(([x, y, r, c]) =>
          Array.from({ length: 14 }, (_, i) => {
            const a = (i / 14) * Math.PI * 2;
            const at = (k: number) => `${(x + r * k * Math.cos(a)).toFixed(1)} ${(y + r * k * Math.sin(a)).toFixed(1)}`;
            return `<path d='M${at(0.35)}L${at(0.82)}' stroke='${c}' stroke-width='2.2' stroke-linecap='round'/><path d='M${at(1)}L${at(1.01)}' stroke='#fff' stroke-width='2.6' stroke-linecap='round'/>`;
          }).join(''),
        ),
        dots([[124, 30, 1.4], [20, 120, 1], [130, 214, 1.6], [226, 196, 1.2], [112, 106, 1]], '#fff'),
      ].join(''),
    },
  },
  'wp-flowers': {
    base: 'linear-gradient(180deg, #62c6ee 0%, #8ad8f4 60%, #b6e8f8 100%)',
    tile: {
      w: 200,
      h: 200,
      svg: [
        flower(40, 42, 28, '#ff8fb8'),
        flower(148, 30, 18, '#b7e35a'),
        flower(112, 106, 34, '#ffd23f'),
        flower(24, 136, 17, '#c79bff'),
        flower(168, 156, 24, '#7ee8d2'),
        flower(76, 176, 13, '#ffa45c'),
      ].join(''),
    },
  },
  'wp-bamboo': {
    base: '#c9a055',
    tile: {
      w: 132,
      h: 180,
      svg: [
        bamboo(0, 24, '#d8b366', 36),
        bamboo(24, 20, '#b98f45', 128),
        bamboo(44, 26, '#e4c27a', 78),
        bamboo(70, 18, '#c49c52', 158),
        bamboo(88, 24, '#d3ac60', 18),
        bamboo(112, 20, '#ac843c', 100),
        // rope lashing across the poles
        `<path d='M0 8Q33 12 66 8T132 8' fill='none' stroke='#6b4a22' stroke-width='5'/><path d='M0 8Q33 12 66 8T132 8' fill='none' stroke='#e9d2a0' stroke-width='1.4' stroke-dasharray='3 4'/>`,
      ].join(''),
    },
  },
  'wp-night-drive': {
    base: 'linear-gradient(180deg, #10122b 0%, #1d1f45 100%)',
    tile: {
      w: 200,
      h: 160,
      svg: [
        `<path d='M0 40H200M0 120H200' stroke='#2b2f5e' stroke-width='34'/><path d='M0 40H200M100 120H300M-100 120H100' stroke='#ffd45a' stroke-width='2.4' stroke-dasharray='16 14' opacity='0.8'/>`,
        ...([[30, 29, '#d3202f', 1], [138, 29, '#f1f3f6', 1], [84, 109, '#3f7fd6', -1], [176, 109, '#c5ccd5', -1]] as [number, number, string, number][]).map(
          ([x, y, c, dir]) =>
            `<g transform='translate(${x} ${y}) scale(${dir} 1)'><path d='M18 7L56 -2V20L18 13Z' fill='#fff3b0' opacity='0.28'/><rect x='-20' y='0' width='40' height='18' rx='7' fill='${c}'/><path d='M-9 3H8Q12 9 8 15H-9Q-12 9 -9 3Z' fill='#1a2130'/><rect x='17' y='2' width='3' height='4' fill='#fff8d0'/><rect x='17' y='12' width='3' height='4' fill='#fff8d0'/><rect x='-20' y='2' width='2.500' height='14' fill='#ff4a3d'/></g>`,
        ),
        dots([[10, 76, 1.2], [58, 82, 1], [104, 76, 1.4], [150, 82, 1], [190, 78, 1.2], [34, 158, 1], [122, 156, 1.200]], '#ffe9a8'),
      ].join(''),
    },
  },
  'wp-paws': {
    base: '#f3dcae',
    tile: {
      w: 150,
      h: 150,
      svg: [
        ...([[34, 38, -18, 1], [112, 112, 16, 1], [118, 34, 8, 0.7], [32, 116, -10, 0.7]] as [number, number, number, number][]).map(
          ([x, y, a, k]) =>
            `<g transform='translate(${x} ${y}) rotate(${a}) scale(${k})' fill='#c58a3c'><path d='M0 -2C9 -2 17 8 15 16C13 23 5 19 0 19C-5 19 -13 23 -15 16C-17 8 -9 -2 0 -2Z'/><ellipse cx='-17' cy='-5' rx='5' ry='7.5'/><ellipse cx='17' cy='-5' rx='5' ry='7.5'/><ellipse cx='-6.5' cy='-14' rx='5' ry='8'/><ellipse cx='6.5' cy='-14' rx='5' ry='8'/></g>`,
        ),
        ...([[76, 72, 11], [76, 4, 7], [76, 146, 7], [4, 76, 7], [146, 76, 7]] as [number, number, number][]).map(
          ([x, y, r]) => `<g transform='translate(${x} ${y}) scale(${r / 10})'><circle r='10' fill='#cfe63f'/><path d='M-8.500 -5Q0 0 -8.500 5M8.500 -5Q0 0 8.500 5' stroke='#fff' stroke-width='1.8' fill='none'/></g>`,
        ),
      ].join(''),
    },
  },
  'wp-waluigi': {
    base: '#4a1a7a',
    tile: { w: 80, h: 72, svg: `<path d='M0 18L20 6L40 18L60 6L80 18' fill='none' stroke='#6b2fa3' stroke-width='9'/><path d='M0 54L20 42L40 54L60 42L80 54' fill='none' stroke='#2b0f45' stroke-width='9'/><path d='M33 26H39V36L44 36V38H33Z' fill='#ffd400' transform='translate(4 -1)'/>` },
  },
};

/** The CSS background for the tiled part of a wallpaper (`scale` shrinks it for thumbnails). */
function wallpaperStyle(p: Paper, scale: number): CSSProperties {
  if (!p.tile) return { background: p.base };
  const { w, h, svg } = p.tile;
  return { background: `${url(w, h, svg)} 0 0 / ${w * scale}px ${h * scale}px repeat, ${p.base}` };
}

/** The rock itself, stretched to fill its box so it can tower up the wall. */
function HaystackRock() {
  return (
    <svg viewBox="8 2 88 69" width="100%" height="100%" preserveAspectRatio="none" style={{ overflow: 'visible' }}>
      <path d={HAYSTACK_PATH} fill="#383044" />
      <path d="M41 14 C35 28 40 36 29 50 C24 57 21 63 17 69 L30 69 C33 60 38 55 41 46 C47 34 38 26 41 14 Z" fill="#4a3f59" />
      <path d="M57 12 C62 28 74 34 76 48 C79 58 84 62 88 69 L74 69 C72 60 66 54 65 44 C62 30 55 24 57 12 Z" fill="#2c2537" />
      <path d="M50 24 C46 38 52 48 45 62" stroke="#5a4d66" strokeWidth="1" fill="none" vectorEffect="non-scaling-stroke" />
      <path d="M8 69.500 q7 -2 14 0 t14 0 t14 0 t14 0 t14 0 t14 0 t10 0" stroke="#eefaff" strokeWidth="2.600" fill="none" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

/**
 * Haystack Rock towering out of the sea on the left (clear of the TV, the
 * toppers and the hanger), with its needles, the sun and gulls to the right.
 */
function HaystackScene({ horizon, rise, wide }: { horizon: number | string; rise?: number; wide?: boolean }) {
  const sea = typeof horizon === 'number' ? `${horizon}px` : horizon;
  return (
    <>
      <svg className="absolute" viewBox="0 0 120 80" style={{ right: '7%', top: '24%', width: 'min(30%, 190px)' }}>
        <circle cx="76" cy="46" r="17" fill="#fff3c4" />
        <path d="M8 22 q7 -7 14 0 q7 -7 14 0 M34 50 q5 -5 10 0 q5 -5 10 0 M70 10 q4 -4 8 0 q4 -4 8 0" stroke="#39324a" strokeWidth="2" fill="none" strokeLinecap="round" />
      </svg>
      <svg className="absolute" viewBox="0 0 60 50" preserveAspectRatio="xMidYMax meet" style={{ right: '9%', width: 'min(17%, 120px)', bottom: `calc(${sea} - 4px)` }}>
        <path d="M6 50 L16 8 L28 50 Z M30 50 L38 28 L48 50 Z" fill="#383044" />
        <path d="M2 48 q7 -3 14 0 t14 0 t14 0 t14 0" stroke="#eefaff" strokeWidth="1.800" fill="none" strokeLinecap="round" />
      </svg>
      <div
        className="absolute"
        style={{
          // Sideways, the back poster covers the edge, so the rock stands a little further in.
          left: wide ? '14%' : '-4%',
          bottom: `calc(${sea} - 10px)`,
          // Reaches past the top of the screen on a phone.
          height: rise === undefined ? '70%' : Math.round(rise * 1.06),
          width: rise === undefined ? '66%' : wide ? '27%' : `min(64%, ${Math.round(rise * 1.15)}px)`,
        }}
      >
        <HaystackRock />
      </div>
    </>
  );
}

/**
 * A complete wallpaper filling its (positioned) parent. `floor` lifts ground
 * scenery above the TV stand. Horizon scenery sits `skyline` pixels up (the top
 * of the TV), with `rise` pixels from there to the top of the screen; thumbnails
 * leave both out.
 */
export function WallpaperArt({ id, scale = 1, floor = 0, skyline, rise, wide }: { id: WallpaperId; scale?: number; floor?: number; skyline?: number; rise?: number; wide?: boolean }) {
  const p = PAPERS[id];
  const horizon: number | string = p.horizon ? (skyline ?? '34%') : floor;
  return (
    <div className="absolute inset-0 overflow-hidden" style={wallpaperStyle(p, scale)}>
      {p.sky && <div className="absolute inset-x-0 top-0" style={{ bottom: horizon, background: `${p.sky} 0 0 / 100% 100% no-repeat` }} />}
      {p.horizon && <div className="absolute inset-x-0 bottom-0" style={{ height: horizon, background: p.horizon.fill }} />}
      {p.hero === 'haystack' && <HaystackScene horizon={horizon} rise={rise} wide={wide} />}
      {p.scene && (
        <div
          className="absolute inset-x-0"
          style={{
            height: p.scene.h * scale,
            // Waves ride just below the horizon; tree and mountain lines stand on it.
            bottom: p.hero ? `calc(${typeof horizon === 'number' ? `${horizon}px` : horizon} - ${p.scene.h * scale + 6}px)` : horizon,
            background: `${url(p.scene.w, p.scene.h, p.scene.svg)} center bottom / ${p.scene.w * scale}px ${p.scene.h * scale}px repeat-x`,
          }}
        />
      )}
    </div>
  );
}
