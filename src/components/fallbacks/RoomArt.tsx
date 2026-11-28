/**
 * Built-in vector art for the living-room decor slots. Shown until matching
 * PNGs are dropped into `public/assets/room/...` (see artManifest.ts).
 */
import type { CanId, PosterId, TopperId } from '@/config/artManifest';
import { useId } from 'react';
import { CANS } from '@/config/decorCatalog';
import { EmblemGroup } from './Emblem';
import { BeaniesTopper, CameraTopper, DinosTopper, GameCubeTopper, XmasTreeTopper } from './ToppersArt';
import { BabyGoatsPoster, ChristmasPoster, DkJamboreePoster, JurassicParkPoster, MarioBrosPoster, MarioPartyPoster, Poster487, SonicPoster, WaluigiPoster } from './PostersArt';

export { StringPhotoArt, WallStringArt, SlotUpgradeArt } from './DecorThumbs';

/** Unique, selector-safe SVG id prefix (duplicate ids break gradients in hidden copies). */
function useSvgId(): string {
  return 'se' + useId().replace(/[^a-zA-Z0-9]/g, '');
}

const full = { width: '100%', height: '100%', display: 'block' } as const;

export function PosterArt({ id }: { id: PosterId }) {
  const u = useSvgId();
  switch (id) {
    case 'poster-christmas':
      return <ChristmasPoster u={u} />;
    case 'poster-mario-bros':
      return <MarioBrosPoster />;
    case 'poster-sonic':
      return <SonicPoster u={u} />;
    case 'poster-baby-goats':
      return <BabyGoatsPoster />;
    case 'poster-mario-party':
      return <MarioPartyPoster u={u} />;
    case 'poster-waluigi':
      return <WaluigiPoster />;
    case 'poster-dk-jamboree':
      return <DkJamboreePoster u={u} />;
    case 'poster-jurassic-park':
      return <JurassicParkPoster u={u} />;
    case 'poster-487':
      return <Poster487 />;
    case 'poster-left-1':
      return (
        <svg viewBox="0 0 120 160" style={full} preserveAspectRatio="xMidYMid slice">
          <defs>
            <linearGradient id={`${u}-pl1-sky`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#2b1055" />
              <stop offset="0.55" stopColor="#d53f8c" />
              <stop offset="1" stopColor="#ff9a5a" />
            </linearGradient>
            <linearGradient id={`${u}-pl1-sun`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#ffe66d" />
              <stop offset="1" stopColor="#ff5e7e" />
            </linearGradient>
            <clipPath id={`${u}-pl1-clip`}>
              <circle cx="60" cy="78" r="30" />
            </clipPath>
          </defs>
          <rect width="120" height="160" fill={`url(#${u}-pl1-sky)`} />
          {[18, 30, 12, 44].map((x, i) => (
            <circle key={i} cx={x + i * 20} cy={14 + (i % 2) * 10} r="0.9" fill="#fff" opacity="0.8" />
          ))}
          <g clipPath={`url(#${u}-pl1-clip)`}>
            <rect x="28" y="46" width="64" height="64" fill={`url(#${u}-pl1-sun)`} />
            {[0, 1, 2, 3, 4].map((i) => (
              <rect key={i} x="28" y={84 + i * 5} width="64" height={1.5 + i * 0.6} fill="#2b1055" opacity="0.85" />
            ))}
          </g>
          <rect x="0" y="104" width="120" height="56" fill="#1a0b33" />
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <line key={`h${i}`} x1="0" x2="120" y1={108 + i * i * 1.6 + i * 3} y2={108 + i * i * 1.6 + i * 3} stroke="#ff5ec4" strokeWidth="0.8" opacity="0.8" />
          ))}
          {[-60, -36, -12, 12, 36, 60, 84, 108, 132, 156, 180].map((x, i) => (
            <line key={`v${i}`} x1="60" y1="104" x2={x} y2="160" stroke="#ff5ec4" strokeWidth="0.7" opacity="0.7" />
          ))}
          <text x="60" y="150" textAnchor="middle" fontFamily="Bungee, Impact, sans-serif" fontSize="11" fill="#7ff3ff" letterSpacing="1">
            NEON SUNSET
          </text>
        </svg>
      );
    case 'poster-left-2':
      return (
        <svg viewBox="0 0 120 160" style={full} preserveAspectRatio="xMidYMid slice">
          <rect width="120" height="160" fill="#0f1a3d" />
          <circle cx="78" cy="44" r="22" fill="#fff4c2" />
          <circle cx="88" cy="38" r="20" fill="#0f1a3d" />
          {[
            [16, 20],
            [30, 52],
            [100, 80],
            [22, 88],
            [60, 16],
            [104, 18],
          ].map(([x, y], i) => (
            <path key={i} d={`M${x} ${y - 3}l1 2.2 2.4.3-1.8 1.6.5 2.4-2.1-1.2-2.1 1.2.5-2.4-1.8-1.6 2.4-.3z`} fill="#fff4c2" />
          ))}
          <rect x="8" y="96" width="104" height="26" fill="#111" />
          {Array.from({ length: 12 }, (_, i) => (
            <g key={i}>
              <rect x={11 + i * 8.6} y="98" width="4" height="3" rx="0.6" fill="#f2f2f2" />
              <rect x={11 + i * 8.6} y="117" width="4" height="3" rx="0.6" fill="#f2f2f2" />
            </g>
          ))}
          <rect x="12" y="103" width="30" height="12" fill="#ff5e7e" opacity="0.85" />
          <rect x="45" y="103" width="30" height="12" fill="#7fd1ff" opacity="0.85" />
          <rect x="78" y="103" width="30" height="12" fill="#ffd166" opacity="0.85" />
          <text x="60" y="138" textAnchor="middle" fontFamily="Bungee, Impact, sans-serif" fontSize="12" fill="#ff5e7e">
            MIDNIGHT
          </text>
          <text x="60" y="152" textAnchor="middle" fontFamily="Bungee, Impact, sans-serif" fontSize="10" fill="#fff4c2" letterSpacing="2">
            MOVIE
          </text>
        </svg>
      );
    case 'poster-right-1':
      return (
        <svg viewBox="0 0 120 160" style={full} preserveAspectRatio="xMidYMid slice">
          <rect width="120" height="160" fill="#ff8fb8" />
          {[0, 1, 2, 3, 4, 5, 6].map((i) => (
            <path key={i} d={`M0 ${20 + i * 20} q15 -8 30 0 t30 0 t30 0 t30 0`} stroke="#ffd1e3" strokeWidth="3" fill="none" />
          ))}
          <g transform="translate(60 74)">
            <path d="M0 -34c22 0 34 12 30 30-4 20-18 36-30 40-12-4-26-20-30-40-4-18 8-30 30-30z" fill="#ff2d55" stroke="#7a0f2d" strokeWidth="2.5" />
            {[
              [-14, -14],
              [0, -18],
              [14, -14],
              [-18, 0],
              [-6, -4],
              [8, -4],
              [18, 0],
              [-10, 10],
              [4, 12],
              [14, 8],
              [-2, 24],
            ].map(([x, y], i) => (
              <ellipse key={i} cx={x} cy={y} rx="1.6" ry="2.4" fill="#ffe66d" />
            ))}
            <path d="M-16 -32c6-10 12-12 16-6 4-6 10-4 16 6-8-2-12 0-16 4-4-4-8-6-16-4z" fill="#3fbf6a" stroke="#1d6b3a" strokeWidth="2" />
            <path d="M8 -6l-12 18h9l-5 16 14-21h-9l6-13z" fill="#fff35c" stroke="#7a0f2d" strokeWidth="1.5" strokeLinejoin="round" />
          </g>
          <rect x="10" y="128" width="100" height="22" rx="4" fill="#7a0f2d" />
          <text x="60" y="143.5" textAnchor="middle" fontFamily="Bungee, Impact, sans-serif" fontSize="10.5" fill="#ffd1e3">
            STRAWBERRY WAVE
          </text>
        </svg>
      );
    case 'poster-right-2':
      return (
        <svg viewBox="0 0 120 160" style={full} preserveAspectRatio="xMidYMid slice">
          <defs>
            <pattern id={`${u}-pr2-check`} width="16" height="16" patternUnits="userSpaceOnUse">
              <rect width="16" height="16" fill="#1b1b2f" />
              <rect width="8" height="8" fill="#2c2c54" />
              <rect x="8" y="8" width="8" height="8" fill="#2c2c54" />
            </pattern>
          </defs>
          <rect width="120" height="160" fill={`url(#${u}-pr2-check)`} />
          <g transform="translate(60 70)">
            <rect x="-30" y="16" width="60" height="16" rx="5" fill="#ff3d6e" />
            <rect x="-4" y="-20" width="8" height="38" rx="3" fill="#cfd3dc" />
            <circle cx="0" cy="-24" r="12" fill="#ff3d6e" stroke="#fff" strokeWidth="2" />
            <circle cx="-4" cy="-28" r="3" fill="#fff" opacity="0.7" />
            <circle cx="18" cy="24" r="4" fill="#ffd166" />
            <circle cx="-18" cy="24" r="4" fill="#7fe7ff" />
          </g>
          {[
            [18, 22],
            [100, 30],
            [24, 120],
            [96, 112],
          ].map(([x, y], i) => (
            <path key={i} d={`M${x} ${y - 6}l1.8 4 4.4.5-3.3 3 .9 4.4L${x} ${y + 3.6}l-3.8 2.3.9-4.4-3.3-3 4.4-.5z`} fill="#ffd166" />
          ))}
          <text x="60" y="134" textAnchor="middle" fontFamily="Bungee, Impact, sans-serif" fontSize="13" fill="#ffd166">
            ARCADE
          </text>
          <text x="60" y="150" textAnchor="middle" fontFamily="Bungee, Impact, sans-serif" fontSize="13" fill="#7fe7ff">
            CHAMP
          </text>
        </svg>
      );
  }
}

/** One branded Strawberry Electric can (20×46) drawn at the origin. */
function BrandedCan({ shade, empty }: { shade: string; empty?: boolean }) {
  return (
    <g>
      <rect x="0" y="4" width="20" height="42" rx="3.5" fill={empty ? '#e9356a' : '#ff3d6e'} />
      <rect x="0" y="17" width="20" height="13" fill={empty ? '#ffd9e4' : '#ffe3ec'} />
      {/* emblem badge */}
      <circle cx="10" cy="23.5" r="5.6" fill="#3b1238" />
      <EmblemGroup transform="translate(5.2 17.9) scale(0.096)" outline="#3b1238" />
      <text x="10" y="40.5" textAnchor="middle" fontFamily="Bungee, Impact, sans-serif" fontSize="4.6" fill="#fff">SE</text>
      <rect x="0" y="4" width="20" height="42" rx="3.5" fill={`url(#${shade})`} />
      <rect x="1.5" y="0.8" width="17" height="4.4" rx="1.6" fill="#d7dae2" />
      <rect x="6.5" y="0" width="7" height="2" rx="1" fill={empty ? '#9aa0ad' : '#eef0f4'} />
      {empty && <path d="M3 12c3 1.5 5 1 7-.6M12 36c2.5-1 4.6-.4 6 1" stroke="#7a0f2d" strokeOpacity="0.55" strokeWidth="1.1" fill="none" strokeLinecap="round" />}
    </g>
  );
}

function CansTopper({ u }: { u: string }) {
  const shade = `${u}-can-shade`;
  return (
    <svg viewBox="0 0 100 100" style={full}>
      <defs>
        <linearGradient id={shade} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#000" stopOpacity="0.32" />
          <stop offset="0.3" stopColor="#fff" stopOpacity="0.4" />
          <stop offset="0.45" stopColor="#fff" stopOpacity="0" />
          <stop offset="0.85" stopColor="#000" stopOpacity="0.1" />
          <stop offset="1" stopColor="#000" stopOpacity="0.38" />
        </linearGradient>
      </defs>
      {/* contact shadow */}
      <ellipse cx="54" cy="97.5" rx="44" ry="3" fill="#000" opacity="0.3" />
      {/* two upright, full cans */}
      <g transform="translate(13 31) scale(1.3) rotate(-4 10 46)">
        <BrandedCan shade={shade} />
      </g>
      <g transform="translate(41 29) scale(1.3) rotate(3 10 46)">
        <BrandedCan shade={shade} />
      </g>
      {/* one empty can lying on its side in front, opening toward the right */}
      <g transform="translate(98 72) rotate(90) scale(1.3)">
        <BrandedCan shade={shade} empty />
      </g>
    </svg>
  );
}

export function TopperArt({ id }: { id: TopperId }) {
  const u = useSvgId();
  if (id === 'topper-cans') return <CansTopper u={u} />;
  if (id === 'topper-xmas-tree') return <XmasTreeTopper />;
  if (id === 'topper-camera') return <CameraTopper u={u} />;
  if (id === 'topper-dinos') return <DinosTopper />;
  if (id === 'topper-beanies') return <BeaniesTopper />;
  if (id === 'topper-gamecube') return <GameCubeTopper />;
  if (id === 'topper-1') {
    return (
      <svg viewBox="0 0 100 100" style={full}>
        <line x1="50" y1="80" x2="16" y2="10" stroke="#c9ccd6" strokeWidth="3" strokeLinecap="round" />
        <line x1="50" y1="80" x2="86" y2="14" stroke="#c9ccd6" strokeWidth="3" strokeLinecap="round" />
        <circle cx="16" cy="10" r="4.5" fill="#ff3d6e" />
        <circle cx="86" cy="14" r="4.5" fill="#ff3d6e" />
        <path d="M24 100c0-18 12-28 26-28s26 10 26 28z" fill="#2c2833" />
        <path d="M30 92c2-10 10-15 20-15" stroke="#ffffff" strokeOpacity="0.25" strokeWidth="3" fill="none" strokeLinecap="round" />
        <rect x="44" y="84" width="12" height="5" rx="2" fill="#4b4654" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 100 100" style={full}>
      <defs>
        <linearGradient id={`${u}-lava-glass`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffb3d1" />
          <stop offset="1" stopColor="#ff5e9a" />
        </linearGradient>
        <clipPath id={`${u}-lava-clip`}>
          <path d="M40 18h20l10 54H30z" />
        </clipPath>
      </defs>
      <path d="M42 4h16l2 14H40z" fill="#9aa0ad" />
      <path d="M40 18h20l10 54H30z" fill={`url(#${u}-lava-glass)`} />
      <g clipPath={`url(#${u}-lava-clip)`}>
        <circle cx="46" cy="60" r="7" fill="#ffe66d">
          <animate attributeName="cy" values="64;30;64" dur="7s" repeatCount="indefinite" />
        </circle>
        <circle cx="56" cy="40" r="5" fill="#ffe66d">
          <animate attributeName="cy" values="30;62;30" dur="9s" repeatCount="indefinite" />
        </circle>
        <circle cx="50" cy="70" r="9" fill="#ffd23f" />
      </g>
      <path d="M44 22l-6 44" stroke="#fff" strokeOpacity="0.4" strokeWidth="2" strokeLinecap="round" />
      <path d="M30 72h40l6 24H24z" fill="#9aa0ad" />
      <path d="M30 72h40l1.5 6h-43z" fill="#c4c9d3" />
    </svg>
  );
}

export function CanArt({ id, locked }: { id: CanId; locked?: boolean }) {
  const can = CANS.find((c) => c.id === id) ?? CANS[0];
  const body = locked ? '#2d2838' : can.body;
  const band = locked ? '#3a3448' : can.band;
  const bolt = locked ? '#4a4458' : can.bolt;
  const gid = `${useSvgId()}-can`;
  return (
    <svg viewBox="0 0 50 100" style={full}>
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#000" stopOpacity="0.35" />
          <stop offset="0.28" stopColor="#fff" stopOpacity="0.38" />
          <stop offset="0.42" stopColor="#fff" stopOpacity="0" />
          <stop offset="0.85" stopColor="#000" stopOpacity="0.1" />
          <stop offset="1" stopColor="#000" stopOpacity="0.4" />
        </linearGradient>
      </defs>
      <rect x="6" y="10" width="38" height="84" rx="7" fill={body} />
      <rect x="6" y="40" width="38" height="22" fill={band} />
      <path d="M28 30l-11 22h8l-4 18 13-24h-8l5-16z" fill={bolt} stroke={locked ? 'none' : '#00000055'} strokeWidth="1" strokeLinejoin="round" />
      {!locked && (
        <>
          <circle cx="16" cy="78" r="4" fill="#ff2d55" stroke="#fff" strokeWidth="1" />
          <path d="M14 74.5c1-1.6 3-1.6 4 0" stroke="#3fbf6a" strokeWidth="1.5" fill="none" />
          <text x="31" y="82" textAnchor="middle" fontFamily="Bungee, Impact, sans-serif" fontSize="7" fill="#fff">SE</text>
        </>
      )}
      <rect x="6" y="10" width="38" height="84" rx="7" fill={`url(#${gid})`} />
      <rect x="8" y="5" width="34" height="8" rx="3" fill={locked ? '#3a3448' : '#cfd3dc'} />
      <rect x="18" y="3" width="14" height="4" rx="2" fill={locked ? '#4a4458' : '#e7e9ee'} />
      {locked && (
        <text x="25" y="58" textAnchor="middle" fontFamily="Bungee, Impact, sans-serif" fontSize="16" fill="#6c6480">
          ?
        </text>
      )}
    </svg>
  );
}
