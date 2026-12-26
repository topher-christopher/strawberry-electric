import { useEffect, useRef, useState, type ReactNode } from 'react';
import { artManifest, type AlaniId, type HangerId, type LavaId, type PosterId, type TopperId } from '@/config/artManifest';
import { HANGERS, TOPPERS, type WallStringId } from '@/config/decorCatalog';
import { ArtSlot } from '@/components/ArtSlot';
import { AlaniCanArt, PosterArt, StringPhotoArt, TopperArt } from '@/components/fallbacks/RoomArt';
import { HangerArt, HANGER_WIDTH, NEON_HANGERS } from '@/components/fallbacks/HangersArt';
import { SnowflakeShape, StockingShape } from '@/components/fallbacks/DecorThumbs';
import type { PhotoStringId } from '@/components/fallbacks/DecorThumbs';
import { Icon } from '@/components/ui/Icon';
import { feedback } from '@/utils/feedback';
import { cx } from '@/utils/format';
import { CountdownCheer, STILL_TOPPERS, TopperEffect } from './TopperEffects';
import { LiveOrchid, LivePete, LiveVase } from './LivePlants';
import { PlantShelf } from '@/components/fallbacks/HangersV18';
import type { ShelfPlant } from '@/config/decorCatalog';

interface SlotProps {
  decorating: boolean;
  /** This spot is the one the Decorate panel is editing. */
  active?: boolean;
  label: string;
  onTap: () => void;
}

export function WallPoster({ id, width, decorating, active, label, onTap, tilt = 0 }: SlotProps & { id: PosterId | null; width: number; tilt?: number }) {
  if (!id && !decorating) return null;
  return (
    <button
      type="button"
      onClick={onTap}
      disabled={!decorating}
      aria-label={decorating ? `${label}: ${id ? 'change poster' : 'hang a poster'}` : undefined}
      aria-pressed={decorating ? active : undefined}
      className={cx('relative block shrink-0 transition-transform', decorating ? 'cursor-pointer active:scale-95' : 'cursor-default')}
      style={{ width, transform: `rotate(${tilt}deg)` }}
    >
      {id ? (
        <>
          {/* Tape corners */}
          <span className="absolute -left-1 -top-1 z-10 h-3 w-5 -rotate-45 bg-white/40" />
          <span className="absolute -right-1 -top-1 z-10 h-3 w-5 rotate-45 bg-white/40" />
          <div className="rounded-[3px] bg-[#f7f1e6] p-[5%] shadow-[0_8px_16px_-6px_rgba(0,0,0,0.6)]">
            <ArtSlot art={artManifest.room.posters[id]} fallback={<PosterArt id={id} />} className="rounded-[2px]" />
          </div>
        </>
      ) : (
        <div className="grid place-items-center rounded-[3px] border-2 border-dashed border-room-ink/35 bg-room-panel/35 text-room-ink/70" style={{ aspectRatio: '3 / 4.35' }}>
          <Icon name="plus" size={Math.max(14, width * 0.22)} />
        </div>
      )}
      {decorating && <DecorHint active={active} label={label} />}
    </button>
  );
}

/** Where each can sits (percent of the topper box) for 1, 2 or 3 flavors. */
const CAN_SPOTS: { left: number; top: number; rotate: number }[][] = [
  [{ left: 35, top: 37, rotate: 0 }],
  [
    { left: 19, top: 37, rotate: -4 },
    { left: 51, top: 36, rotate: 3 },
  ],
  [
    { left: 10, top: 37, rotate: -4 },
    { left: 40, top: 35, rotate: 3 },
    // the third one lies on its side in front, opening toward the right
    { left: 53, top: 52, rotate: 90 },
  ],
];

/** The can topper: one, two or all three Alani Nu flavors. */
export function CansTopperView({ flavors }: { flavors: AlaniId[] }) {
  const spots = CAN_SPOTS[Math.max(0, Math.min(3, flavors.length) - 1)];
  return (
    <div className="relative h-full w-full">
      <span className="absolute bottom-[1%] left-[10%] h-[5%] w-[82%] rounded-[50%] bg-black/30" />
      {flavors.map((f, i) => (
        <div key={f} className="absolute h-[60%] w-[30%]" style={{ left: `${spots[i].left}%`, top: `${spots[i].top}%`, transform: `rotate(${spots[i].rotate}deg)` }}>
          <ArtSlot art={artManifest.room.cans[f]} fallback={<AlaniCanArt id={f} empty={spots[i].rotate === 90} />} fit="contain" className="h-full w-full" badge={i === 0} />
        </div>
      ))}
    </div>
  );
}

/** Any topper's artwork, honouring the chosen can flavors and lamp color. The living ones get the tap count (`play`). */
export function TopperView({ id, flavors, lava, badge = true, play = 0, live = true }: { id: TopperId; flavors: AlaniId[]; lava: LavaId; badge?: boolean; play?: number; live?: boolean }) {
  if (id === 'topper-cans') return <CansTopperView flavors={flavors.length ? flavors : ['alani-pink-slush']} />;
  // Decorating shows the real flower too, just without the watering (the key keeps old taps from replaying).
  if (id === 'topper-vase') return <LiveVase key={live ? 'live' : 'still'} play={live ? play : 0} still={!live} />;
  if (live && id === 'topper-orchid') return <LiveOrchid play={play} />;
  if (live && id === 'topper-pete') return <LivePete play={play} />;
  const art = id === 'topper-2' ? artManifest.lava[lava] : artManifest.room.toppers[id];
  return <ArtSlot key={art.id} art={art} fallback={<TopperArt id={id} lava={lava} />} fit="contain" className="h-full w-full" badge={badge} badgePosition="tr" />;
}

/** `width` is wider than `size` for a wide topper, which spans both TV spots. */
export function TvTopper({ id, size, width = size, flavors, lava, decorating, active, label, onTap }: SlotProps & { id: TopperId | null; size: number; width?: number; flavors: AlaniId[]; lava: LavaId }) {
  const [play, setPlay] = useState(0);
  const ref = useRef<HTMLButtonElement>(null);
  if (!id && !decorating) return null;
  // Outside Decorate mode every topper is a toy with its own trick.
  const toy = !decorating && Boolean(id);
  const name = TOPPERS.find((t) => t.id === id)?.name ?? 'TV topper';
  const spans = width > size;
  const hops = Boolean(id) && !STILL_TOPPERS.includes(id!);
  return (
    <button
      ref={ref}
      type="button"
      onClick={() => {
        if (toy) {
          feedback('pop');
          setPlay((n) => n + 1);
          return;
        }
        onTap();
      }}
      aria-label={decorating ? `${spans ? 'TV top, both spots' : label}: ${id ? 'change topper' : 'add a topper'}` : `${name} — tap to play`}
      aria-pressed={decorating ? active : undefined}
      className="relative block shrink-0 active:scale-95"
      style={{ width, height: size }}
    >
      {id ? (
        <div key={hops ? play : 'still'} className={cx('h-full w-full', play > 0 && hops && 'topper-hop')}>
          <TopperView id={id} flavors={flavors} lava={lava} play={play} live={!decorating} />
        </div>
      ) : (
        <div className="grid h-full w-full place-items-center rounded-xl border-2 border-dashed border-room-ink/40 bg-room-panel/35 text-[10px] font-bold uppercase text-room-ink/70">
          <Icon name="plus" size={Math.max(14, size * 0.24)} />
        </div>
      )}
      {toy && play > 0 && <TopperEffect key={`${id}-${play}`} id={id!} anchor={() => ref.current?.getBoundingClientRect() ?? null} />}
      {decorating && <DecorHint active={active} label={label} />}
    </button>
  );
}

/** Counts up every 30–60 seconds, so neon signs can stutter now and then. */
function useRandomFlicker(enabled: boolean): [number, () => void] {
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (!enabled) return;
    let timer = 0;
    const schedule = () => {
      timer = window.setTimeout(() => {
        setCount((c) => c + 1);
        schedule();
      }, 30_000 + Math.random() * 30_000);
    };
    schedule();
    return () => window.clearTimeout(timer);
  }, [enabled]);
  return [count, () => setCount((c) => c + 1)];
}

/** The centre spot on the wall, above the TV. */
export function WallHanger({ id, size, lit, decorating, active, label, onTap, plant = null }: SlotProps & { id: HangerId | null; size: number; lit: boolean; plant?: ShelfPlant | null }) {
  const [play, setPlay] = useState(0);
  const neon = Boolean(id) && NEON_HANGERS.includes(id!);
  const [flicker, flickerNow] = useRandomFlicker(neon);
  if (!id && !decorating) return null;
  const name = HANGERS.find((h) => h.id === id)?.name ?? 'Wall hanger';
  return (
    <button
      type="button"
      onClick={() => {
        if (decorating) {
          onTap();
          return;
        }
        feedback('pop');
        if (neon) flickerNow();
        else setPlay((n) => n + 1);
      }}
      aria-label={decorating ? `${label}: ${id ? 'change what hangs here' : 'hang something'}` : name}
      aria-pressed={decorating ? active : undefined}
      className="relative block shrink-0 active:scale-95"
      style={{ width: size * ((id && HANGER_WIDTH[id]) || 1), height: size }}
    >
      {id ? (
        <div key={flicker} className={cx('h-full w-full', neon && flicker > 0 && 'neon-flicker', neon && !lit && 'saturate-[0.9]')}>
          {id === 'hang-plant-shelf' ? (
            // The shelf holds the live vase or orchid (a tap waters the orchid).
            <div className="relative h-full w-full">
              <PlantShelf />
              <div className="absolute" style={{ left: '22%', width: '56%', bottom: '17%', height: '78%' }}>
                {plant === 'vase' && <LiveVase play={play} />}
                {plant === 'orchid' && <LiveOrchid play={play} />}
                {!plant && <span className="absolute bottom-0 left-1/2 -translate-x-1/2 text-[10px] font-bold text-room-ink/60">{decorating ? 'empty' : ''}</span>}
              </div>
            </div>
          ) : id === 'hang-xmas-countdown-26' ? (
            // Its number is live, so it is always drawn in code.
            <HangerArt id={id} play={play} />
          ) : (
            <ArtSlot art={artManifest.room.hangers[id]} fallback={<HangerArt id={id} play={play} />} fit="contain" className="!overflow-visible h-full w-full" badgePosition="bl" />
          )}
        </div>
      ) : (
        <div className="grid h-full w-full place-items-center rounded-full border-2 border-dashed border-room-ink/40 bg-room-panel/35 text-room-ink/70">
          <Icon name="plus" size={Math.max(14, size * 0.24)} />
        </div>
      )}
      {!decorating && play > 0 && id === 'hang-xmas-countdown-26' && <CountdownCheer key={play} />}
      {decorating && <DecorHint active={active} label={label} />}
    </button>
  );
}

function DecorHint({ active, label }: { active?: boolean; label: string }): ReactNode {
  return (
    <span className={cx('pointer-events-none absolute -inset-1.5 rounded-md border-2 border-room-accent', active ? 'z-20 border-solid shadow-[0_0_12px_rgb(var(--room-accent)/0.6)]' : 'border-dashed animate-pulse-soft')}>
      <span className={cx('absolute -bottom-2 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full px-1.5 py-px text-[9px] font-bold uppercase text-white', active ? 'bg-room-accent' : 'bg-room-accent/80')}>
        {active ? label : 'tap'}
      </span>
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* Wall strings                                                         */
/* ------------------------------------------------------------------ */

/** The wire: two quadratic Bézier segments across a 390×40 box. */
const WIRE = 'M-5 6 Q 97 34 195 10 T 395 8';

function wirePoint(u: number): [number, number] {
  const [p0, p1, p2] = u <= 0.5 ? [[-5, 6], [97, 34], [195, 10]] : [[195, 10], [293, -14], [395, 8]];
  const t = u <= 0.5 ? u * 2 : (u - 0.5) * 2;
  const q = (k: number) => (1 - t) * (1 - t) * p0[k] + 2 * (1 - t) * t * p1[k] + t * t * p2[k];
  return [q(0), q(1)];
}

/** Two even swags for lights and snowflakes, so nothing is pushed off the top of the wall. */
const SWAG = 'M-5 5 Q 97 31 195 8 Q 293 31 395 5';

function swagPoint(u: number): [number, number] {
  const [p0, p1, p2] = u <= 0.5 ? [[-5, 5], [97, 31], [195, 8]] : [[195, 8], [293, 31], [395, 5]];
  const t = u <= 0.5 ? u * 2 : (u - 0.5) * 2;
  const q = (k: number) => (1 - t) * (1 - t) * p0[k] + 2 * (1 - t) * t * p1[k] + t * t * p2[k];
  return [q(0), q(1)];
}

/** Whatever hangs across the top of the wall (Decorate → String). */
export function WallString({ kind, width }: { kind: WallStringId; width: number }) {
  if (kind === 'none') return null;
  if (kind === 'photos' || kind === 'waluigi') return <PhotoString set={kind} width={width} />;
  if (kind === 'stockings') return <StockingString width={width} />;
  if (kind === 'snowflakes') return <SnowflakeString width={width} />;
  return <ChristmasBulbs width={width} />;
}

const bulbWidth = (width: number) => Math.round(Math.min(26, Math.max(15, width * 0.04)));
const flakeWidth = (width: number) => Math.round(Math.min(38, Math.max(20, width * 0.058)));

/** Big old-school C9 bulbs that glow and dim in turn. */
function ChristmasBulbs({ width }: { width: number }) {
  const w = bulbWidth(width);
  const colors = ['#ff2d20', '#20e05a', '#ffd000', '#1e8bff', '#ff7a00'];
  const count = Math.round(Math.min(24, Math.max(11, width / 36)));
  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 z-10 h-10" role="img" aria-label="A string of glowing Christmas lights">
      <svg className="absolute inset-0 h-10 w-full" viewBox="0 0 390 40" preserveAspectRatio="none">
        <path d={SWAG} fill="none" stroke="#1f5a32" strokeWidth="2.2" />
      </svg>
      {Array.from({ length: count }, (_, i) => {
        const [x, y] = swagPoint(0.025 + (i / (count - 1)) * 0.95);
        const color = colors[i % colors.length];
        const delay = `${(i % 3) * -0.6}s`;
        return (
          <div key={i} className="absolute" style={{ left: `${(x / 390) * 100}%`, top: y - 2, width: w, marginLeft: -w / 2 }}>
            <span className="xmas-halo" style={{ background: `radial-gradient(closest-side, ${color}, ${color}99 32%, transparent 72%)`, animationDelay: delay }} />
            <svg viewBox="0 0 20 32" className="relative block w-full">
              <rect x="6" y="0" width="8" height="9" rx="1.5" fill="#2c6b3f" />
              <path d="M6 3 H14 M6 6 H14" stroke="#17412a" strokeWidth="1" />
              <g className="xmas-bulb" style={{ animationDelay: delay }}>
                <path d="M4.500 10 Q2 21 10 31 Q18 21 15.500 10 Z" fill={color} />
                <ellipse cx="10" cy="18" rx="3.400" ry="6" fill="#fff" opacity="0.45" />
                <path d="M7 12.500 Q5.500 18 8 23" stroke="#fff" strokeOpacity="0.8" strokeWidth="1.400" fill="none" strokeLinecap="round" />
              </g>
            </svg>
          </div>
        );
      })}
    </div>
  );
}

/** Paper-white snowflakes hung at different lengths from a silver thread. */
function SnowflakeString({ width }: { width: number }) {
  const w = flakeWidth(width);
  const count = Math.round(Math.min(20, Math.max(10, width / 38)));
  const drops = [4, 18, 8, 22, 2, 14];
  const sizes = [1, 0.72, 0.88, 0.66, 0.95, 0.8];
  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 z-10 h-10" role="img" aria-label="A string of hanging snowflakes">
      <svg className="absolute inset-0 h-10 w-full" viewBox="0 0 390 40" preserveAspectRatio="none">
        <path d={SWAG} fill="none" stroke="#7fa9cf" strokeWidth="1.4" />
      </svg>
      {Array.from({ length: count }, (_, i) => {
        const [x, y] = swagPoint(0.03 + (i / (count - 1)) * 0.94);
        const size = Math.round(w * sizes[i % sizes.length]);
        return (
          <div key={i} className="absolute" style={{ left: `${(x / 390) * 100}%`, top: y, width: size, marginLeft: -size / 2 }}>
            <div className="photo-sway" style={{ ['--tilt' as string]: `${[-6, 5, -3, 7][i % 4]}deg`, animationDelay: `${i * -0.7}s` }}>
              <span className="mx-auto block w-px bg-[#7fa9cf]" style={{ height: drops[i % drops.length] * flakeDrop(width) }} />
              <svg viewBox="-20 -20 40 40" className="flake-glint block w-full" style={{ animationDelay: `${i * -0.45}s` }}>
                <SnowflakeShape />
              </svg>
            </div>
          </div>
        );
      })}
    </div>
  );
}

/**
 * Where the photos clip on (0–1 along the wire). The film photos hang three a
 * side so the middle stays clear; Waluigi's run all the way across.
 */
const PHOTO_SPOTS: Record<PhotoStringId, number[]> = {
  photos: [0.06, 0.17, 0.28, 0.72, 0.83, 0.94],
  waluigi: [0.06, 0.186, 0.312, 0.437, 0.563, 0.688, 0.814, 0.94],
};

/** How wide each string photo is on a wall of this width. */
function photoWidth(set: PhotoStringId, width: number): number {
  const base = Math.round(Math.min(58, Math.max(28, width * 0.088)));
  return set === 'waluigi' ? Math.min(base, Math.round(width * 0.092), 52) : base;
}

const stockingWidth = (width: number) => Math.round(Math.min(54, Math.max(26, width * 0.084)));

/** Snowflakes hang shorter on phones so they stay off the posters. */
const flakeDrop = (width: number) => (width < 500 ? 0.5 : 1);

/**
 * Where the wall hanger may start: just under whatever crosses the middle of the
 * wall. The lights and snowflakes swag up in the centre, so they need less room.
 */
export function hangerClearance(kind: WallStringId, width: number): number {
  if (kind === 'waluigi' || kind === 'stockings') return stringHeight(kind, width) + 4;
  if (kind === 'holiday') return Math.round(bulbWidth(width) * 1.6 + 12);
  if (kind === 'snowflakes') return Math.round(flakeWidth(width) + 22 * flakeDrop(width) + 6);
  return 14;
}

/** How far down the wall a string reaches. */
export function stringHeight(kind: WallStringId, width: number): number {
  if (kind === 'photos' || kind === 'waluigi') return Math.round(photoWidth(kind, width) * 1.45 + 10);
  if (kind === 'stockings') return Math.round(stockingWidth(width) * 1.35 + 12);
  if (kind === 'holiday') return Math.round(bulbWidth(width) * 1.6 + 20);
  if (kind === 'snowflakes') return Math.round(flakeWidth(width) + 22 * flakeDrop(width) + 20);
  return 30;
}

/** Red, green and cream stockings hung the whole way across. */
function StockingString({ width }: { width: number }) {
  const w = stockingWidth(width);
  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 z-10 h-10" role="img" aria-label="A string of Christmas stockings">
      <svg className="absolute inset-0 h-10 w-full" viewBox="0 0 390 40" preserveAspectRatio="none">
        <path d={WIRE} fill="none" stroke="#1f5a32" strokeWidth="2.2" />
        <path d={WIRE} fill="none" stroke="#c8372d" strokeWidth="1" strokeDasharray="3 5" />
      </svg>
      {PHOTO_SPOTS.waluigi.map((u, i) => {
        const [x, y] = wirePoint(u);
        return (
          <div key={i} className="absolute" style={{ left: `${(x / 390) * 100}%`, top: y - 1, width: w, marginLeft: -w / 2 }}>
            <div className="photo-sway" style={{ ['--tilt' as string]: `${[-5, 4, -3, 5][i % 4]}deg`, animationDelay: `${i * -0.9}s` }}>
              <svg viewBox="0 0 40 54" className="block w-full overflow-visible drop-shadow-[0_3px_4px_rgba(0,0,0,0.45)]">
                <StockingShape index={i} />
              </svg>
            </div>
          </div>
        );
      })}
    </div>
  );
}

/**
 * Twine with wooden clothespins and instant-film photos that spell something
 * out (487 C♥K, or WAHHHHHH). Each photo is an art slot, so your own pictures
 * can replace them.
 */
function PhotoString({ set, width }: { set: PhotoStringId; width: number }) {
  const photoW = photoWidth(set, width);
  const tilts = [-7, 5, -4, 6, -5, 4];
  const art = set === 'photos' ? artManifest.room.stringPhotos : artManifest.room.wahPhotos;
  const twine = set === 'photos' ? '#c8a479' : '#ffd400';
  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 z-10 h-10" role="img" aria-label={set === 'photos' ? 'Photo string spelling 487 C heart K' : 'Photo string spelling WAHHHHHH'}>
      <svg className="absolute inset-0 h-10 w-full" viewBox="0 0 390 40" preserveAspectRatio="none">
        <path d={WIRE} fill="none" stroke={twine} strokeWidth="1.4" />
        <path d={WIRE} fill="none" stroke={set === 'photos' ? '#8a6a44' : '#5b2392'} strokeWidth="0.5" strokeDasharray="1.5 2.5" />
      </svg>
      {PHOTO_SPOTS[set].map((u, i) => {
        const [x, y] = wirePoint(u);
        return (
          <div key={i} className="absolute" style={{ left: `${(x / 390) * 100}%`, top: y - 3, width: photoW, marginLeft: -photoW / 2 }}>
            <div className="photo-sway" style={{ ['--tilt' as string]: `${tilts[i % tilts.length]}deg`, animationDelay: `${i * -1.3}s` }}>
              {/* clothespin */}
              <span className="relative z-10 mx-auto block rounded-[1.5px] bg-gradient-to-r from-[#d9b98c] to-[#b98f5e] shadow-[0_1px_0_rgb(0_0_0/0.3)]" style={{ width: Math.max(4, photoW * 0.14), height: Math.max(8, photoW * 0.28) }}>
                <span className="absolute inset-x-0 top-[55%] h-px bg-[#7a5a36]/70" />
              </span>
              {/* instant film */}
              <div className="-mt-[22%] rounded-[1.5px] bg-[#fbf8f1] p-[6%] pb-[18%] shadow-[0_4px_8px_-3px_rgba(0,0,0,0.55)]">
                <ArtSlot art={art[i]} fallback={<StringPhotoArt set={set} index={i} />} badge={false} />
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
