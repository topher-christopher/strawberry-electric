/**
 * The wall hangers (100×100), the spot in the middle of the wall above the TV.
 * Drop `public/assets/room/hangers/<id>.png` to replace any of them. Neon signs
 * are bare lit tubes (no backing board); every one needs some `neon-weak` tubes,
 * which stutter during a flicker.
 */
import { useEffect, useState, type ReactNode } from 'react';
import { PawNeon, TeslaNeon } from './PersonalArt';
import type { HangerId } from '@/config/artManifest';
import { XmasCountdownHanger } from './HangersHoliday';
import { JanFourthStitch, KrustyWindow, PlantShelf, ShotGlassShelf, SoItGoesStitch } from './HangersV18';
import { OrchidArt } from './PlantsArt';
import { BERRY_BODY, BERRY_LEAVES, BERRY_STEM, BOLT } from './Emblem';

const full = { width: '100%', height: '100%', display: 'block', overflow: 'visible' } as const;
const DISPLAY = 'Bungee, Impact, sans-serif';

export const NEON_HANGERS: HangerId[] = ['hang-berry-neon', 'hang-wahh-neon', 'hang-cheese-neon', 'hang-newyear', 'hang-tesla-neon', 'hang-paw-neon'];

/** How much wider than tall a hanger hangs (the pennant needs room to be read). */
export const HANGER_WIDTH: Partial<Record<HangerId, number>> = { 'hang-vetter': 1.45, 'hang-shot-glasses': 1.5, 'hang-plant-shelf': 1.2 };

/** A glass tube: a soft edge so it reads on pale walls, halo, solid colour, white-hot core. */
function Tube({ d, color, width = 3.2, weak }: { d: string; color: string; width?: number; weak?: boolean }) {
  const common = { d, fill: 'none', strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  return (
    <g className={weak ? 'neon-weak' : undefined}>
      <path {...common} stroke="#160a22" strokeWidth={width * 1.75} opacity="0.46" />
      <path {...common} stroke={color} strokeWidth={width * 2.6} opacity="0.22" />
      <path {...common} stroke={color} strokeWidth={width} style={{ filter: `drop-shadow(0 0 3px ${color}) drop-shadow(0 0 7px ${color})` }} />
      <path {...common} stroke="#fff" strokeWidth={width * 0.3} opacity="0.9" />
    </g>
  );
}

/** The sign itself: nothing behind the tubes, so the wall shows through. */
function Sign({ children }: { children: ReactNode }) {
  return (
    <svg viewBox="0 0 100 100" style={full}>
      {children}
    </svg>
  );
}

function BerryNeon() {
  return (
    <Sign>
      <g transform="translate(8 5) scale(0.84)">
        <Tube d={BERRY_BODY} color="#ff2d6e" />
        <Tube d={BERRY_LEAVES} color="#37f08a" width={2.8} />
        <Tube d={BERRY_STEM} color="#37f08a" width={2.8} />
        <Tube d={BOLT} color="#ffe63d" weak />
      </g>
    </Sign>
  );
}

const W = (x: number) => `M${x} 36 L${x + 4.5} 66 L${x + 10} 47 L${x + 15.5} 66 L${x + 20} 36`;
const A = (x: number) => `M${x} 66 L${x + 8} 36 L${x + 16} 66 M${x + 3.5} 55 H${x + 12.5}`;
const H = (x: number) => `M${x} 36 V66 M${x + 12} 36 V66 M${x} 51 H${x + 12}`;

function WahhNeon() {
  return (
    <Sign>
      <Tube d={W(10)} color="#b45cff" />
      <Tube d={A(35)} color="#ffe63d" weak />
      <Tube d={H(57)} color="#b45cff" weak />
      <Tube d={H(76)} color="#ffe63d" />
      <Tube d="M14 78 L28 73 L42 78 L56 73 L70 78 L86 73" color="#b45cff" width={2} />
      <Tube d="M24 24 L30 20 M70 20 L78 25 M50 16 V23" color="#ffe63d" width={2} />
    </Sign>
  );
}

function CheeseNeon() {
  return (
    <Sign>
      <Tube d="M14 50 L72 24 Q86 34 86 50 Z" color="#ffd21f" weak />
      <Tube d="M14 50 H86 V74 H14 Z" color="#ffd21f" />
      <Tube d="M26 62 a5 5 0 1 0 10 0 a5 5 0 1 0 -10 0 M52 66 a3.500 3.500 0 1 0 7 0 a3.500 3.500 0 1 0 -7 0 M68 58 a5.500 5.500 0 1 0 11 0 a5.500 5.500 0 1 0 -11 0" color="#ff9a1f" width={2.4} weak />
      <Tube d="M56 40 a5 4 0 1 0 10 0 a5 4 0 1 0 -10 0" color="#ff9a1f" width={2.2} />
    </Sign>
  );
}

const TWO = (x: number) => `M${x} 40 Q${x} 33 ${x + 8} 33 Q${x + 15} 33 ${x + 15} 41 Q${x + 15} 47 ${x} 64 H${x + 16}`;

function NewYearNeon() {
  return (
    <Sign>
      <Tube d={TWO(9)} color="#ffd21f" />
      <Tube d="M37 33 Q29 33 29 49 Q29 64 37 64 Q45 64 45 49 Q45 33 37 33 Z" color="#ff5ea8" weak />
      <Tube d={TWO(51)} color="#5fe4ff" weak />
      <Tube d="M74 33 H91 L80 64" color="#ffd21f" />
      <Tube d="M18 20 V28 M14 24 H22 M80 74 V86 M74 80 H86 M46 76 L50 84 L54 76" color="#fff2a8" width={1.8} />
    </Sign>
  );
}

/** A mirror ball on a chain, turning all the time; tap to speed it up. */
function DiscoBall({ play }: { play: number }) {
  const [boost, setBoost] = useState(false);
  useEffect(() => {
    if (play === 0) return;
    setBoost(true);
    const t = window.setTimeout(() => setBoost(false), 3500);
    return () => window.clearTimeout(t);
  }, [play]);
  const spots: [number, number, number, string][] = [
    [8, 30, 3, '#fff2a8'],
    [92, 40, 2.4, '#8fe8ff'],
    [14, 82, 2.4, '#ff9ad0'],
    [86, 84, 3, '#c9a8ff'],
    [50, 100, 2, '#fff'],
    [96, 12, 1.8, '#ff9ad0'],
    [2, 56, 1.8, '#8fe8ff'],
  ];
  return (
    <svg viewBox="0 0 100 100" style={full} className={boost ? 'disco-boost' : undefined}>
      <defs>
        <clipPath id="disco-clip">
          <circle cx="50" cy="54" r="34" />
        </clipPath>
        <radialGradient id="disco-shade" cx="0.36" cy="0.32" r="0.75">
          <stop offset="0" stopColor="#fff" stopOpacity="0.55" />
          <stop offset="0.45" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#0a0620" stopOpacity="0.65" />
        </radialGradient>
      </defs>
      <g className="disco-spots">
        {spots.map(([x, y, r, c], i) => (
          <circle key={i} cx={x} cy={y} r={r} fill={c} opacity="0.85" style={{ filter: `drop-shadow(0 0 3px ${c})` }} />
        ))}
      </g>
      <path d="M50 0 V20" stroke="#c9ccd6" strokeWidth="1.6" strokeDasharray="3 1.4" />
      <rect x="44" y="16" width="12" height="6" rx="2" fill="#9aa0ad" />
      <g clipPath="url(#disco-clip)">
        <rect x="14" y="18" width="72" height="72" fill="#6f7894" />
        <g className="disco-turn">
          {Array.from({ length: 108 }, (_, i) => {
            const col = i % 12;
            const row = Math.floor(i / 12);
            return <rect key={i} x={-10 + col * 8} y={20 + row * 8} width="7" height="7" fill={['#dfe6f5', '#aab5d2', '#8d99bb', '#f4f7ff', '#b9a8e0', '#9fd4e6'][(col % 3) + (row % 2) * 3]} />;
          })}
        </g>
      </g>
      <circle cx="50" cy="54" r="34" fill="url(#disco-shade)" />
      <path d="M36 36 l2 6 l6 2 l-6 2 l-2 6 l-2 -6 l-6 -2 l6 -2 Z" fill="#fff" />
    </svg>
  );
}

function Hoop({ play }: { play: number }) {
  return (
    <svg viewBox="0 0 100 100" style={full}>
      <rect x="12" y="6" width="76" height="52" rx="5" fill="#f7f7f5" stroke="#2b2233" strokeWidth="2.4" />
      <rect x="35" y="24" width="30" height="22" fill="none" stroke="#e23b3b" strokeWidth="3" />
      {play > 0 && (
        <g key={play} className="hoop-shot">
          <circle cx="50" cy="30" r="11" fill="#f08a24" stroke="#7a3a08" strokeWidth="1.4" />
          <path d="M39 30 H61 M50 19 V41 M42 22 Q50 30 42 38 M58 22 Q50 30 58 38" stroke="#7a3a08" strokeWidth="0.9" fill="none" />
        </g>
      )}
      <g key={`net-${play}`} className={play > 0 ? 'hoop-net' : undefined}>
        <path d="M32 54 L40 82 H60 L68 54 M38 55 L52 82 M50 55 L40 78 M50 55 L60 78 M62 55 L48 82 M35 64 H65 M38 73 H62" stroke="#fff" strokeWidth="1.5" fill="none" />
      </g>
      <ellipse cx="50" cy="54" rx="19" ry="4.6" fill="none" stroke="#ff5a1f" strokeWidth="3.6" />
      <rect x="44" y="45" width="12" height="6" rx="1.5" fill="#ff5a1f" />
      {play === 0 && (
        <g>
          <circle cx="80" cy="82" r="11" fill="#f08a24" stroke="#7a3a08" strokeWidth="1.4" />
          <path d="M69 82 H91 M80 71 V93 M72 74 Q80 82 72 90 M88 74 Q80 82 88 90" stroke="#7a3a08" strokeWidth="0.9" fill="none" />
        </g>
      )}
    </svg>
  );
}

function RecordDisc({ play }: { play: number }) {
  return (
    <svg viewBox="0 0 100 100" style={full}>
      <circle cx="51" cy="53" r="45" fill="#000" opacity="0.25" />
      <g key={play} className={play > 0 ? 'record-spin' : undefined}>
        <circle cx="50" cy="50" r="45" fill="#151318" />
        {[40, 35, 30, 25].map((r) => (
          <circle key={r} cx="50" cy="50" r={r} fill="none" stroke="#3a3640" strokeWidth="0.8" />
        ))}
        <path d="M18 30 A38 38 0 0 1 40 13 M82 70 A38 38 0 0 1 60 87" stroke="#fff" strokeOpacity="0.28" strokeWidth="5" fill="none" strokeLinecap="round" />
        <circle cx="50" cy="50" r="17" fill="#e9a13b" />
        <text x="50" y="43" textAnchor="middle" fontFamily={DISPLAY} fontSize="6" fill="#43291a">
          SIDE A
        </text>
        <text x="50" y="62" textAnchor="middle" fontFamily={DISPLAY} fontSize="4.6" fill="#43291a">
          33⅓ RPM
        </text>
        <circle cx="50" cy="50" r="2.6" fill="#f7f1e6" />
      </g>
      {play > 0 && (
        <g key={`notes-${play}`} fill="#fff" fontSize="15">
          <text x="80" y="24" className="float-note">♪</text>
          <text x="10" y="34" className="float-note" style={{ animationDelay: '0.25s' }}>♫</text>
        </g>
      )}
    </svg>
  );
}

/** A wide pennant (160×100) with both lines big enough to read from the couch. */
function Pennant({ play }: { play: number }) {
  return (
    <svg viewBox="0 0 160 100" style={full}>
      <path d="M5 6 V96" stroke="#b98f5e" strokeWidth="4" strokeLinecap="round" />
      <circle cx="5" cy="5" r="4" fill="#e8c877" />
      <g key={play} className={play > 0 ? 'pennant-wave' : undefined} style={{ transformOrigin: '8px 50px' }}>
        <path d="M7 8 L158 34 V66 L7 92 Z" fill="#17356b" stroke="#0b1d3f" strokeWidth="1.6" strokeLinejoin="round" />
        <path d="M7 8 L16 9.600 V90.400 L7 92 Z" fill="#c8372d" />
        <text x="21" y="46" fontFamily={DISPLAY} fontSize="17" fill="#fff" textLength="120" lengthAdjust="spacingAndGlyphs">
          THINK BETTER
        </text>
        <text x="21" y="70" fontFamily={DISPLAY} fontSize="20" fill="#ffd166" textLength="126" lengthAdjust="spacingAndGlyphs">
          VOTE VETTER
        </text>
      </g>
    </svg>
  );
}

function Clock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = window.setInterval(() => setNow(new Date()), 15_000);
    return () => window.clearInterval(t);
  }, []);
  const h = now.getHours() % 12;
  const m = now.getMinutes();
  return (
    <svg viewBox="0 0 100 100" style={full} role="img" aria-label={`Wall clock: ${now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}`}>
      <circle cx="50" cy="52" r="46" fill="#000" opacity="0.25" />
      <circle cx="50" cy="50" r="46" fill="#ff4f8b" />
      <circle cx="50" cy="50" r="39" fill="#fffaf0" />
      {Array.from({ length: 12 }, (_, i) => (
        <rect key={i} x="48.5" y="14" width="3" height={i % 3 === 0 ? 9 : 5} rx="1.5" fill="#2b2233" transform={`rotate(${i * 30} 50 50)`} />
      ))}
      <line x1="50" y1="50" x2="50" y2="30" stroke="#2b2233" strokeWidth="5" strokeLinecap="round" transform={`rotate(${(h + m / 60) * 30} 50 50)`} />
      <line x1="50" y1="50" x2="50" y2="20" stroke="#2b2233" strokeWidth="3" strokeLinecap="round" transform={`rotate(${m * 6} 50 50)`} />
      <circle cx="50" cy="50" r="4" fill="#ff4f8b" />
    </svg>
  );
}

/** `play` counts taps (0 = resting). */
export function HangerArt({ id, play = 0 }: { id: HangerId; play?: number }) {
  switch (id) {
    case 'hang-clock':
      return <Clock />;
    case 'hang-berry-neon':
      return <BerryNeon />;
    case 'hang-hoop':
      return <Hoop play={play} />;
    case 'hang-record':
      return <RecordDisc play={play} />;
    case 'hang-wahh-neon':
      return <WahhNeon />;
    case 'hang-vetter':
      return <Pennant play={play} />;
    case 'hang-cheese-neon':
      return <CheeseNeon />;
    case 'hang-disco':
      return <DiscoBall play={play} />;
    case 'hang-newyear':
      return <NewYearNeon />;
    case 'hang-xmas-countdown-26':
      return <XmasCountdownHanger />;
    case 'hang-stitch-so-it-goes':
      return <SoItGoesStitch />;
    case 'hang-stitch-jan-4':
      return <JanFourthStitch />;
    case 'hang-krusty-window':
      return <KrustyWindow />;
    case 'hang-shot-glasses':
      return <ShotGlassShelf />;
    case 'hang-tesla-neon':
      return <TeslaNeon />;
    case 'hang-paw-neon':
      return <PawNeon />;
    case 'hang-plant-shelf':
      // Thumbnail: the shelf with an orchid on it (the room shows the live plant).
      return (
        <PlantShelf>
          <g transform="translate(30 6) scale(0.62)">
            <foreignObject width="100" height="100">
              <OrchidArt growth={40} />
            </foreignObject>
          </g>
        </PlantShelf>
      );
  }
}
