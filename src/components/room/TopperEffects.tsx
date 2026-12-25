/**
 * What happens when a TV topper is tapped. Each effect is mounted fresh per
 * tap (keyed by the tap count) and ends invisible. Overlays use the topper's
 * 100×100 box; the camera flash and the Polaroid print leave it for the screen.
 */
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import type { TopperId } from '@/config/artManifest';
import { SnapshotArt } from '@/components/fallbacks/DecorThumbs';
import { heartPath } from '@/components/fallbacks/shapes';
import { ThrownPeel } from '@/components/fallbacks/ToppersMario';
import { countdownLines, useToday } from '@/components/fallbacks/HangersHoliday';
import { VILLAGE_GLOBES, globeCentre } from '@/components/fallbacks/ToppersHoliday';
import { daysUntilChristmas } from '@/config/seasons';
import { useReducedMotion } from '@/hooks/useReducedMotion';

/** Toppers that stay put when tapped (everything else gives a little hop too). */
export const STILL_TOPPERS: TopperId[] = ['topper-vase', 'topper-orchid', 'topper-pete', 'topper-cans', 'topper-camera', 'topper-polaroid', 'topper-2', 'topper-gamecube', 'topper-haystack', 'topper-chrysler', 'topper-pizza', 'topper-monk-cup', 'topper-sardines', 'topper-newyear', 'topper-slaughterhouse', 'topper-snowglobe-village-26'];

interface Props {
  id: TopperId;
  /** The topper's box on screen, for effects that leave it. */
  anchor: () => DOMRect | null;
}

export function TopperEffect({ id, anchor }: Props) {
  switch (id) {
    case 'topper-cans':
      return <Fizz />;
    case 'topper-camera':
      return <CameraFlash anchor={anchor} />;
    case 'topper-polaroid':
      return <PolaroidPrint anchor={anchor} />;
    case 'topper-2':
      return <LavaSurge />;
    case 'topper-gamecube':
      return <GameCubeBoot />;
    case 'topper-1':
      return <Signal />;
    case 'topper-xmas-tree':
      return <Snow />;
    case 'topper-dinos':
      return <Bubble text="RAWR!" color="#2f8f3a" />;
    case 'topper-beanies':
      return <Hearts />;
    case 'topper-tillamook':
      return <Bubble text="moo!" color="#14325c" />;
    case 'topper-haystack':
      return <Gull />;
    case 'topper-chrysler':
      return <Sparkles />;
    case 'topper-pizza':
      return <HotSlice />;
    case 'topper-monk-cup':
      return <Steam />;
    case 'topper-sardines':
      return <FishHop />;
    case 'topper-newyear':
      return <Popper />;
    case 'topper-slaughterhouse':
      return <Songbird />;
    case 'topper-waluigi':
      return (
        <>
          <Sparkles color="#b98cff" />
          <Bubble text="WAHHH!" color="#5b2392" />
        </>
      );
    case 'topper-shy-guy':
      return (
        <>
          <Hearts />
          <Bubble text="...hi!" color="#c8372d" />
        </>
      );
    case 'topper-mario-kart':
      return <BananaToss />;
    case 'topper-banana':
      return (
        <>
          <Sparkles color="#ffe033" />
          <Bubble text="wheee!" color="#b88400" />
        </>
      );
    case 'topper-snowglobe-26':
      return <GlobeFlurry />;
    case 'topper-snowglobe-village-26':
      return <VillageFlurry />;
    case 'topper-tesla':
      return <DriveOff text="whirrr..." color="#c9202f" />;
    case 'topper-cybertruck':
      return <ShatterProof />;
    case 'topper-supercharger':
      return (
        <>
          <Signal />
          <Bubble text="1,000 miles!" color="#1c8f4a" />
        </>
      );
    case 'topper-golden':
      return (
        <>
          <Hearts />
          <Bubble text="WOOF!" color="#a8681c" />
        </>
      );
    case 'topper-blue-crab':
      return <Bubble text="snip snip!" color="#1f5da8" />;
    // The living toppers react on their own (sway, watering, Pete getting up).
    case 'topper-vase':
      return <Sparkles color="#ffd6ec" />;
    case 'topper-orchid':
    case 'topper-pete':
      return null;
  }
}

const layer = 'pointer-events-none absolute inset-0';
const overlay = { width: '100%', height: '100%', display: 'block', overflow: 'visible' } as const;
const delay = (ms: number): CSSProperties => ({ animationDelay: `${ms}ms` });

function Fizz() {
  return (
    <span className={layer}>
      {[-8, -3, 2, 7, 0, 5, -5, 9, -10, 4].map((dx, i) => (
        <span key={i} className="fizz-bubble" style={{ left: `${22 + ((i * 17) % 56)}%`, bottom: '62%', animationDelay: `${i * 60}ms`, ['--dx' as string]: `${dx}px` }} />
      ))}
    </span>
  );
}

/** A proper flash: a burst at the camera and a quick wash across the whole room. */
function CameraFlash({ anchor }: { anchor: () => DOMRect | null }) {
  const [rect] = useState(anchor);
  return (
    <>
      <span className="camera-flash" />
      {rect &&
        createPortal(
          <div
            className="screen-flash"
            aria-hidden="true"
            style={{ ['--fx' as string]: `${rect.left + rect.width * 0.35}px`, ['--fy' as string]: `${rect.top + rect.height * 0.7}px` }}
          />,
          document.body,
        )}
    </>
  );
}

/** The photo slides out of the slot, develops, then drops off the bottom of the screen. */
function PolaroidPrint({ anchor }: { anchor: () => DOMRect | null }) {
  const [rect] = useState(anchor);
  const [shot] = useState(() => Math.floor(Math.random() * 6));
  const [gone, setGone] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    const el = ref.current;
    if (!el || !rect) return;
    const w = el.offsetWidth;
    const fall = window.innerHeight - rect.bottom + el.offsetHeight + 80;
    const drift = rect.left < window.innerWidth / 2 ? -w * 0.5 : w * 0.5;
    const anim = el.animate(
      reduced
        ? [
            { transform: 'translate(0, 70%)', opacity: 1 },
            { transform: 'translate(0, 70%)', opacity: 1, offset: 0.8 },
            { transform: 'translate(0, 70%)', opacity: 0 },
          ]
        : [
            { transform: 'translate(0, 0) scale(0.7)', clipPath: 'inset(100% 0 0 0)', opacity: 1, easing: 'ease-out' },
            { transform: 'translate(0, 62%) scale(1)', clipPath: 'inset(0% 0 0 0)', offset: 0.22 },
            { transform: 'translate(0, 70%) rotate(-3deg) scale(1.12)', offset: 0.62, easing: 'cubic-bezier(0.5, 0, 0.9, 0.4)' },
            { transform: `translate(${drift}px, ${fall}px) rotate(${drift > 0 ? 38 : -38}deg) scale(1.12)`, clipPath: 'inset(0% 0 0 0)', opacity: 0.9 },
          ],
      { duration: reduced ? 1800 : 3200, fill: 'forwards' },
    );
    anim.onfinish = () => setGone(true);
    return () => anim.cancel();
  }, [rect, reduced]);

  if (!rect || gone) return null;
  const w = Math.max(54, rect.width * 0.72);
  return createPortal(
    <div
      ref={ref}
      aria-hidden="true"
      className="pointer-events-none fixed z-40 rounded-[3px] bg-[#fbf8f1] shadow-[0_10px_20px_-6px_rgba(0,0,0,0.65)]"
      style={{ left: rect.left + (rect.width - w) / 2, top: rect.top + rect.height * 0.62, width: w, padding: w * 0.07, paddingBottom: w * 0.24 }}
    >
      <div className="relative overflow-hidden" style={{ aspectRatio: '4 / 5' }}>
        <SnapshotArt index={shot} />
        <div className="polaroid-develop absolute inset-0 bg-[#3a2f2a]" />
      </div>
    </div>,
    document.body,
  );
}

/** The lamp heats up: it glows hard and a rush of wax rises. */
function LavaSurge() {
  return (
    <span className={layer}>
      <span className="lava-glow" />
      <svg viewBox="0 0 100 100" style={overlay}>
        {[
          [46, 6, 0],
          [55, 4.5, 250],
          [50, 3.4, 520],
          [44, 3, 800],
          [56, 5, 1050],
        ].map(([x, r, d], i) => (
          <circle key={i} cx={x} cy="66" r={r} fill="#fff3a8" className="lava-blob" style={delay(d)} />
        ))}
      </svg>
    </span>
  );
}

/** A mini disc drops in, then the console projects its rolling-cube logo. */
function GameCubeBoot() {
  return (
    <span className={layer}>
      <svg viewBox="0 0 100 100" style={overlay}>
        <g className="gc-disc">
          <ellipse cx="40.5" cy="45" rx="13" ry="5" fill="#d9dee8" stroke="#6b6f7a" strokeWidth="0.8" />
          <ellipse cx="40.5" cy="45" rx="8" ry="3" fill="#a9c7ff" />
          <ellipse cx="40.5" cy="45" rx="2.4" ry="1" fill="#2a215c" />
        </g>
        {/* projection beam */}
        <path className="gc-beam" d="M30 45 L4 -52 H78 L52 45 Z" fill="#9d8cff" />
        {/* isometric cube "G" */}
        <g className="gc-logo" fill="none" strokeLinejoin="round" strokeLinecap="round">
          <path d="M41 -48 L64 -35 V-9 L41 4 L18 -9 V-35 Z" stroke="#c9beff" strokeWidth="2.4" />
          <path className="gc-trace" pathLength="1" d="M41 -40 L26 -31.500 V-13.500 L41 -5 L56 -13.500 V-22 L41 -13.500" stroke="#fff" strokeWidth="5.5" />
          <path className="gc-cube" d="M41 -31 L49 -26.500 L41 -22 L33 -26.500 Z" fill="#b7a8ff" stroke="#fff" strokeWidth="1.2" />
        </g>
      </svg>
    </span>
  );
}

function Signal() {
  return (
    <span className={layer}>
      <svg viewBox="0 0 100 100" style={overlay} fill="none" stroke="#9ff4ff" strokeLinecap="round">
        {[16, 86].map((x) =>
          [8, 15, 22].map((r, i) => <circle key={`${x}-${r}`} cx={x} cy={x < 50 ? 10 : 14} r={r} strokeWidth="2" className="signal-ring" style={delay(i * 160)} />),
        )}
        <path className="signal-zap" d="M20 12 L32 6 L40 18 L52 8 L62 20 L72 10 L82 14" strokeWidth="2.4" />
      </svg>
    </span>
  );
}

function Snow() {
  return (
    <span className={layer}>
      <svg viewBox="0 0 100 100" style={overlay}>
        {Array.from({ length: 14 }, (_, i) => (
          <circle key={i} cx={22 + ((i * 29) % 58)} cy="8" r={1.2 + (i % 3) * 0.6} fill="#fff" className="snow-flake" style={delay(i * 90)} />
        ))}
        {[[38, 69], [44, 56], [57, 72], [56, 42], [46, 44]].map(([x, y], i) => (
          <circle key={`l${i}`} cx={x} cy={y} r="2.6" fill={['#ffd60a', '#ff3b30', '#5fe4ff'][i % 3]} className="tree-light" style={delay(i * 140)} />
        ))}
      </svg>
    </span>
  );
}

function Bubble({ text, color }: { text: string; color: string }) {
  return (
    <span className={layer}>
      <span className="speech-pop" style={{ color }}>
        {text}
      </span>
    </span>
  );
}

function Hearts() {
  return (
    <span className={layer}>
      <svg viewBox="0 0 100 100" style={overlay}>
        {[22, 45, 68, 34, 58, 80].map((x, i) => (
          <path key={i} d={heartPath(x, 44, 6 + (i % 3))} fill="#ff4f7b" className="float-note" style={delay(i * 130)} />
        ))}
      </svg>
    </span>
  );
}

/** A seagull glides across the picture while a wave rolls in. */
function Gull() {
  return (
    <span className={layer}>
      <svg viewBox="0 0 100 100" style={overlay}>
        <g className="gull-fly">
          <path d="M6 52 q6 -8 12 0 q6 -8 12 0" stroke="#2b2233" strokeWidth="2.2" fill="none" strokeLinecap="round" />
        </g>
        <path className="wave-roll" d="M17 78 q8 -6 16 0 t16 0 t16 0 t16 0 V87 H17 Z" fill="#cfeaf2" />
      </svg>
    </span>
  );
}

/** A slice lifts out of the box, trailing a cheese pull. */
function HotSlice() {
  return (
    <span className={layer}>
      <svg viewBox="0 0 100 100" style={overlay}>
        <g className="slice-lift">
          <path d="M50 74 Q47 64 50 54" stroke="#ffe08a" strokeWidth="2.6" fill="none" strokeLinecap="round" />
          <path d="M34 30 Q50 22 66 30 L50 58 Z" fill="#f2b63c" stroke="#a8661e" strokeWidth="1.4" strokeLinejoin="round" />
          <path d="M33 30 Q50 20 67 30" stroke="#c9823a" strokeWidth="5" fill="none" strokeLinecap="round" />
          <circle cx="44" cy="35" r="3" fill="#fffaf0" />
          <circle cx="55" cy="42" r="2.6" fill="#fffaf0" />
          <path d="M50 34 q3 -3 5 0 q-3 3 -5 0 Z" fill="#3f8a3c" />
        </g>
      </svg>
    </span>
  );
}

/** Speed lines and a very quiet motor. */
function DriveOff({ text, color }: { text: string; color: string }) {
  return (
    <span className={layer}>
      <svg viewBox="0 0 100 100" style={overlay}>
        {[62, 74, 86].map((y, i) => (
          <path key={y} d={`M4 ${y} h-16`} stroke="#bfefff" strokeWidth="2.400" strokeLinecap="round" className="speed-line" style={delay(i * 70)} />
        ))}
      </svg>
      <span className="speech-pop" style={{ color }}>
        {text}
      </span>
    </span>
  );
}

/** A steel ball hits the "armor" glass. Whoops. */
function ShatterProof() {
  return (
    <span className={layer}>
      <svg viewBox="0 0 100 100" style={overlay}>
        <g className="tree-light" stroke="#fff" strokeWidth="1.200" fill="none" strokeLinecap="round">
          <path d="M42 66 l-9 -6 M42 66 l-7 6 M42 66 l3 -9 M42 66 l10 -4 M42 66 l8 6 M42 66 l-1 8 M37 61 l4 -3 5 1 4 5 -2 5 -6 1 -5 -4Z" />
        </g>
      </svg>
      <span className="speech-pop" style={{ color: '#4c535d' }}>
        ...oops!
      </span>
    </span>
  );
}

/** Fresh steam, and a very sleepy "zzz". */
function Steam() {
  return (
    <span className={layer}>
      <svg viewBox="0 0 100 100" style={overlay}>
        {[36, 50, 64].map((x, i) => (
          <path key={x} d={`M${x} 30 q-8 -9 0 -16 q8 -7 0 -16`} stroke="#fff" strokeWidth="3" fill="none" strokeLinecap="round" className="float-note" style={delay(i * 160)} />
        ))}
        {['z', 'z', 'Z'].map((z, i) => (
          <text key={i} x={70 + i * 9} y={34 - i * 11} fontSize={11 + i * 3} fontFamily="Bungee, Impact, sans-serif" fill="#fff4de" className="float-note" style={delay(300 + i * 220)}>
            {z}
          </text>
        ))}
      </svg>
    </span>
  );
}

/** One sardine leaps out of the tin and flops back in, cheering "À nossa!". */
function FishHop() {
  return (
    <span className={layer}>
      <svg viewBox="0 0 100 100" style={overlay}>
        <g className="fish-hop">
          <path d="M34 62 Q48 52 64 62 Q48 72 34 62 Z M62 62 L72 54 V70 Z" fill="#b8d4e0" stroke="#24507a" strokeWidth="1.4" strokeLinejoin="round" />
          <circle cx="40" cy="60.500" r="1.800" fill="#14325c" />
        </g>
      </svg>
      {/* "À nossa!" is the Portuguese cheers (to us!) */}
      <span className="speech-pop" style={{ color: '#c8372d' }}>
        À nossa!
      </span>
    </span>
  );
}

/** Loose pages flutter up and a little bird takes off. */
function Songbird() {
  return (
    <span className={layer}>
      <svg viewBox="0 0 100 100" style={overlay}>
        {[26, 44, 62].map((x, i) => (
          <path key={x} d={`M${x} 62 q6 -4 14 -1 l-2 9 q-7 -3 -13 1 Z`} fill="#fff6e2" stroke="#8a7650" strokeWidth="0.8" className="float-note" style={delay(i * 140)} />
        ))}
        <g className="gull-fly">
          <path d="M8 50 q6 -9 14 -3 l6 -2 l-4 6 q-6 8 -13 2 l-6 1 Z" fill="#7fb8e8" stroke="#24507a" strokeWidth="1" />
          <circle cx="22" cy="47" r="1.1" fill="#111" />
        </g>
      </svg>
      <span className="speech-pop" style={{ color: '#24507a' }}>
        tweet!
      </span>
    </span>
  );
}

/** The cork pops and confetti rains. */
function Popper() {
  return (
    <span className={layer}>
      <svg viewBox="0 0 100 100" style={overlay}>
        <rect x="21" y="18" width="8" height="10" rx="3" fill="#c79b66" className="cork-pop" />
        {Array.from({ length: 22 }, (_, i) => (
          <rect key={i} x="24" y="24" width="4" height="2.400" fill={['#ffd166', '#ff5ea8', '#5fe4ff', '#b98cff', '#9cff8a'][i % 5]} className="confetti-bit" style={{ ['--dx' as string]: `${((i * 37) % 110) - 40}px`, ['--dy' as string]: `${-24 - ((i * 23) % 44)}px`, ...delay((i % 6) * 40) }} />
        ))}
      </svg>
    </span>
  );
}

/** Windows light up and the spire twinkles (or sparks fly, in another colour). */
function Sparkles({ color = '#fff4b0' }: { color?: string }) {
  return (
    <span className={layer}>
      <svg viewBox="0 0 100 100" style={overlay}>
        {[[50, 6], [41, 34], [59, 44], [45, 58], [57, 66], [43, 76], [52, 82]].map(([x, y], i) => (
          <path key={i} d={`M${x} ${y - 7}Q${x} ${y} ${x + 7} ${y}Q${x} ${y} ${x} ${y + 7}Q${x} ${y} ${x - 7} ${y}Q${x} ${y} ${x} ${y - 7}Z`} fill={color} className="twinkle" style={delay(i * 150)} />
        ))}
      </svg>
    </span>
  );
}

/** The kart tosses a banana peel out the back: it tumbles, lands in the road and wobbles. */
function BananaToss() {
  return (
    <span className={layer}>
      <svg viewBox="0 0 100 100" style={overlay}>
        {[66, 76, 86].map((y, i) => (
          <path key={y} d={`M8 ${y} h-12`} stroke="#fff" strokeWidth="2.400" strokeLinecap="round" className="speed-line" style={delay(i * 70)} />
        ))}
        <g transform="translate(14 72)">
          <g className="banana-throw">
            <ThrownPeel />
          </g>
        </g>
      </svg>
      <span className="speech-pop" style={{ color: '#b88400' }}>
        BANANA!
      </span>
    </span>
  );
}

/** Christmas countdown hanger: snow drifts down and the bubble says exactly how many sleeps are left. */
export function CountdownCheer() {
  const days = daysUntilChristmas(useToday());
  const text = days === 0 ? 'MERRY CHRISTMAS!' : `${days} ${days === 1 ? 'sleep' : 'sleeps'}!`;
  const { small } = countdownLines(days);
  return (
    <span className={layer} aria-label={`${days} ${small}`}>
      <svg viewBox="0 0 100 100" style={overlay}>
        {Array.from({ length: 12 }, (_, i) => (
          <circle key={i} cx={14 + ((i * 31) % 74)} cy="6" r={1.2 + (i % 3) * 0.6} fill="#fff" className="snow-flake" style={delay(i * 80)} />
        ))}
        {[[20, 20], [80, 24], [50, 8]].map(([x, y], i) => (
          <circle key={`l${i}`} cx={x} cy={y} r="2.600" fill={['#ff3b30', '#2fb344', '#ffd60a'][i]} className="tree-light" style={delay(i * 140)} />
        ))}
      </svg>
      <span className="speech-pop" style={{ color: '#c8372d' }}>
        {text}
      </span>
    </span>
  );
}

/** Shake it: a flurry swirls up inside the dome, then settles. */
function GlobeFlurry() {
  return (
    <span className={layer}>
      <svg viewBox="0 0 100 100" style={overlay}>
        {Array.from({ length: 28 }, (_, i) => {
          const a = (i * 137.5 * Math.PI) / 180;
          const r = 6 + ((i * 7) % 26);
          return (
            <circle
              key={i}
              cx={50 + r * Math.cos(a)}
              cy={46 + r * Math.sin(a) * 0.8}
              r={1.2 + (i % 3) * 0.5}
              fill="#fff"
              stroke="#9cc6e0"
              strokeWidth="0.3"
              className="globe-flake"
              style={{ ['--dx' as string]: `${((i * 13) % 21) - 10}px`, ...delay((i % 8) * 70) }}
            />
          );
        })}
      </svg>
    </span>
  );
}

/** Shake the whole village: a flurry swirls up in every globe at once, a little out of step, then settles. */
function VillageFlurry() {
  return (
    <span className={layer}>
      <svg viewBox="0 0 200 100" style={overlay}>
        {VILLAGE_GLOBES.flatMap((g, gi) => {
          const [cx, cy] = globeCentre(g);
          const count = Math.max(8, Math.round(g.r * 0.7));
          return Array.from({ length: count }, (_, i) => {
            const a = ((i + gi * 3) * 137.5 * Math.PI) / 180;
            const r = (g.r * (0.15 + ((i * 7) % 20) / 30)) % (g.r * 0.9);
            return (
              <circle
                key={`${gi}-${i}`}
                cx={cx + r * Math.cos(a)}
                cy={cy + r * Math.sin(a) * 0.8}
                r={0.9 + (i % 3) * 0.4}
                fill="#fff"
                stroke="#9cc6e0"
                strokeWidth="0.250"
                className="globe-flake"
                style={{ ['--dx' as string]: `${((i * 13) % 15) - 7}px`, ...delay(((i + gi) % 8) * 70) }}
              />
            );
          });
        })}
      </svg>
    </span>
  );
}
