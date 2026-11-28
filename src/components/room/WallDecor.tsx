import { useEffect, useState } from 'react';
import { artManifest, type PosterId, type TopperId } from '@/config/artManifest';
import { TOPPERS, type WallStringId } from '@/config/decorCatalog';
import { ArtSlot } from '@/components/ArtSlot';
import { PosterArt, TopperArt, StringPhotoArt } from '@/components/fallbacks/RoomArt';
import { Icon } from '@/components/ui/Icon';
import { feedback } from '@/utils/feedback';
import { cx } from '@/utils/format';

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
        <div className="grid place-items-center rounded-[3px] border-2 border-dashed border-room-ink/35 bg-room-ink/5 text-room-ink/55" style={{ aspectRatio: '3 / 4.35' }}>
          <Icon name="plus" size={Math.max(14, width * 0.22)} />
        </div>
      )}
      {decorating && <DecorHint active={active} label={label} />}
    </button>
  );
}

export function TvTopper({ id, size, decorating, active, label, onTap }: SlotProps & { id: TopperId | null; size: number }) {
  const [play, setPlay] = useState(0);
  if (!id && !decorating) return null;
  // Outside Decorate mode every topper is a toy: cans fizz, the camera flashes, the rest hop.
  const toy = !decorating && Boolean(id);
  const name = TOPPERS.find((t) => t.id === id)?.name ?? 'TV topper';
  return (
    <button
      type="button"
      onClick={() => {
        if (toy) {
          feedback('pop');
          setPlay((n) => n + 1);
          return;
        }
        onTap();
      }}
      aria-label={decorating ? `${label}: ${id ? 'change topper' : 'add a topper'}` : `${name} — tap to play`}
      aria-pressed={decorating ? active : undefined}
      className="relative block active:scale-95"
      style={{ width: size, height: size }}
    >
      {id ? (
        <div key={id === 'topper-cans' || id === 'topper-camera' ? 'still' : play} className={cx('h-full w-full', play > 0 && id !== 'topper-cans' && id !== 'topper-camera' && 'topper-hop')}>
          <ArtSlot art={artManifest.room.toppers[id]} fallback={<TopperArt id={id} />} fit="contain" className="h-full w-full" badgePosition="tr" />
        </div>
      ) : (
        <div className="grid h-full w-full place-items-center rounded-xl border-2 border-dashed border-room-ink/40 text-[10px] font-bold uppercase text-room-ink/60">
          <Icon name="plus" size={Math.max(14, size * 0.24)} />
        </div>
      )}
      {play > 0 && id === 'topper-cans' && <Fizz key={play} />}
      {play > 0 && id === 'topper-camera' && <span key={play} className="camera-flash" />}
      {decorating && <DecorHint active={active} label={label} />}
    </button>
  );
}

function Fizz() {
  return (
    <span className="pointer-events-none absolute inset-0">
      {[-8, -3, 2, 7, 0, 5, -5, 9].map((dx, i) => (
        <span key={i} className="fizz-bubble" style={{ left: `${(i < 4 ? 18 : 40) + dx * 1.5}%`, bottom: '62%', animationDelay: `${i * 60}ms`, ['--dx' as string]: `${dx}px` }} />
      ))}
    </span>
  );
}

function DecorHint({ active, label }: { active?: boolean; label: string }) {
  return (
    <span className={cx('pointer-events-none absolute -inset-1.5 rounded-md border-2 border-room-accent', active ? 'border-solid shadow-[0_0_12px_rgb(var(--room-accent)/0.6)]' : 'border-dashed animate-pulse-soft')}>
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

/** Whatever hangs across the top of the wall (Decorate → String). */
export function WallString({ kind, lit, width }: { kind: WallStringId; lit: boolean; width: number }) {
  if (kind === 'none') return null;
  if (kind === 'photos') return <PhotoString width={width} />;
  return <BulbString lit={lit} holiday={kind === 'holiday'} />;
}

/** Cozy fairy lights — or big old-school C9 Christmas bulbs. */
function BulbString({ lit, holiday }: { lit: boolean; holiday: boolean }) {
  const colors = holiday ? ['#ff3b30', '#34c759', '#ffcc00', '#0a84ff', '#ff9500'] : ['#ff4f8b', '#ffd166', '#5fe4ff', '#9cff8a', '#c69cff'];
  const bulbs = Array.from({ length: holiday ? 11 : 13 }, (_, i) => i);
  const wire = holiday ? '#1f5a32' : 'rgb(var(--room-ink) / 0.35)';
  return (
    <svg className="pointer-events-none absolute inset-x-0 top-0 h-10 w-full" viewBox="0 0 390 40" preserveAspectRatio="none" aria-hidden="true">
      <path d={WIRE} fill="none" stroke={wire} strokeWidth={holiday ? 1.8 : 1.2} />
      {bulbs.map((i) => {
        const [x, y] = wirePoint(i / (bulbs.length - 1));
        const color = colors[i % colors.length];
        const glow = lit ? { filter: `drop-shadow(0 0 ${holiday ? 5 : 4}px ${color})`, animation: `pulse_soft ${2.4 + (i % 4) * 0.6}s ease-in-out ${i * 0.2}s infinite` } : undefined;
        return holiday ? (
          <g key={i}>
            <rect x={x - 2.2} y={y} width="4.4" height="5" rx="1" fill="#2c6b3f" />
            {/* C9 bulb: a fat teardrop pointing down */}
            <path d={`M${x - 3.6} ${y + 5.5} Q${x - 4.2} ${y + 12} ${x} ${y + 16} Q${x + 4.2} ${y + 12} ${x + 3.6} ${y + 5.5} Z`} fill={color} opacity={lit ? 1 : 0.7} style={glow} />
            <path d={`M${x - 1.6} ${y + 7} Q${x - 2} ${y + 10.5} ${x - 0.6} ${y + 13}`} stroke="#fff" strokeOpacity="0.55" strokeWidth="0.9" fill="none" strokeLinecap="round" />
          </g>
        ) : (
          <g key={i}>
            <line x1={x} y1={y} x2={x} y2={y + 4} stroke="rgb(var(--room-ink) / 0.35)" strokeWidth="1" />
            <ellipse cx={x} cy={y + 8} rx="3" ry="4.4" fill={color} opacity={lit ? 1 : 0.55} style={glow} />
          </g>
        );
      })}
    </svg>
  );
}

/**
 * Twine with wooden clothespins and instant-film photos. Each photo is an
 * art slot (`room/string/photo-N`) — drop in your own pictures.
 * The middle stays clear for the wall clock.
 */
function PhotoString({ width }: { width: number }) {
  const wide = width >= 600;
  const spots = wide ? [0.06, 0.19, 0.32, 0.68, 0.81, 0.94] : [0.07, 0.24, 0.76, 0.93];
  const photoW = Math.round(Math.min(44, Math.max(24, width * 0.066)));
  const tilts = [-7, 5, -4, 6, -5, 4];
  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 z-10 h-10" aria-hidden="true">
      <svg className="absolute inset-0 h-10 w-full" viewBox="0 0 390 40" preserveAspectRatio="none">
        <path d={WIRE} fill="none" stroke="#c8a479" strokeWidth="1.4" />
        <path d={WIRE} fill="none" stroke="#8a6a44" strokeWidth="0.5" strokeDasharray="1.5 2.5" />
      </svg>
      {spots.map((u, i) => {
        const [x, y] = wirePoint(u);
        return (
          <div key={i} className="absolute" style={{ left: `${(x / 390) * 100}%`, top: y - 3, width: photoW, marginLeft: -photoW / 2 }}>
            <div className="photo-sway" style={{ ['--tilt' as string]: `${tilts[i]}deg`, animationDelay: `${i * -1.3}s` }}>
              {/* clothespin */}
              <span className="relative z-10 mx-auto block rounded-[1.5px] bg-gradient-to-r from-[#d9b98c] to-[#b98f5e] shadow-[0_1px_0_rgb(0_0_0/0.3)]" style={{ width: Math.max(4, photoW * 0.16), height: Math.max(8, photoW * 0.36) }}>
                <span className="absolute inset-x-0 top-[55%] h-px bg-[#7a5a36]/70" />
              </span>
              {/* instant film */}
              <div className="-mt-[35%] rounded-[1.5px] bg-[#fbf8f1] p-[7%] pb-[22%] shadow-[0_4px_8px_-3px_rgba(0,0,0,0.55)]">
                <ArtSlot art={artManifest.room.stringPhotos[i]} fallback={<StringPhotoArt index={i} />} badge={false} />
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

/** A working 90s kitchen-style wall clock (handy while watching TV). */
export function WallClock({ size }: { size: number }) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = window.setInterval(() => setNow(new Date()), 15_000);
    return () => window.clearInterval(t);
  }, []);
  const h = now.getHours() % 12;
  const m = now.getMinutes();
  const hourAngle = (h + m / 60) * 30;
  const minuteAngle = m * 6;
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" role="img" aria-label={`Wall clock: ${now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}`}>
      <circle cx="50" cy="52" r="46" fill="#000" opacity="0.25" />
      <circle cx="50" cy="50" r="46" fill="#ff4f8b" />
      <circle cx="50" cy="50" r="39" fill="#fffaf0" />
      {Array.from({ length: 12 }, (_, i) => (
        <rect key={i} x="48.5" y="14" width="3" height={i % 3 === 0 ? 9 : 5} rx="1.5" fill="#2b2233" transform={`rotate(${i * 30} 50 50)`} />
      ))}
      <line x1="50" y1="50" x2="50" y2="30" stroke="#2b2233" strokeWidth="5" strokeLinecap="round" transform={`rotate(${hourAngle} 50 50)`} />
      <line x1="50" y1="50" x2="50" y2="20" stroke="#2b2233" strokeWidth="3" strokeLinecap="round" transform={`rotate(${minuteAngle} 50 50)`} />
      <circle cx="50" cy="50" r="4" fill="#ff4f8b" />
    </svg>
  );
}

