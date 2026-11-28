import { useEffect, useState } from 'react';
import { artManifest, type PosterId, type TopperId } from '@/config/artManifest';
import { ArtSlot } from '@/components/ArtSlot';
import { PosterArt, TopperArt } from '@/components/fallbacks/RoomArt';
import { feedback } from '@/utils/feedback';
import { cx } from '@/utils/format';

export function WallPoster({ id, width, decorating, onTap, tilt = 0 }: { id: PosterId; width: number; decorating: boolean; onTap: () => void; tilt?: number }) {
  return (
    <button
      type="button"
      onClick={onTap}
      disabled={!decorating}
      aria-label={decorating ? 'Swap poster' : undefined}
      className={cx('relative block shrink-0 transition-transform', decorating ? 'cursor-pointer active:scale-95' : 'cursor-default')}
      style={{ width, transform: `rotate(${tilt}deg)` }}
    >
      {/* Tape corners */}
      <span className="absolute -left-1 -top-1 z-10 h-3 w-5 -rotate-45 bg-white/40" />
      <span className="absolute -right-1 -top-1 z-10 h-3 w-5 rotate-45 bg-white/40" />
      <div className="rounded-[3px] bg-[#f7f1e6] p-[5%] shadow-[0_8px_16px_-6px_rgba(0,0,0,0.6)]">
        <ArtSlot art={artManifest.room.posters[id]} fallback={<PosterArt id={id} />} className="rounded-[2px]" />
      </div>
      {decorating && <DecorHint />}
    </button>
  );
}

export function TvTopper({ id, size, decorating, onTap }: { id: TopperId | null; size: number; decorating: boolean; onTap: () => void }) {
  const [fizz, setFizz] = useState(0);
  if (!id && !decorating) return null;
  // Outside Decorate mode the cans topper is a toy: tap for fizz.
  const toy = !decorating && id === 'topper-cans';
  return (
    <button
      type="button"
      onClick={() => {
        if (toy) {
          feedback('pop');
          setFizz((n) => n + 1);
          return;
        }
        onTap();
      }}
      disabled={!decorating && !toy}
      aria-label={decorating ? 'Swap TV topper' : toy ? 'Strawberry Electric cans — tap for fizz' : undefined}
      className={cx('relative block', (decorating || toy) && 'active:scale-95')}
      style={{ width: size, height: size }}
    >
      {id ? (
        <ArtSlot art={artManifest.room.toppers[id]} fallback={<TopperArt id={id} />} fit="contain" className="h-full w-full" badgePosition="tr" />
      ) : (
        <div className="grid h-full w-full place-items-center rounded-xl border-2 border-dashed border-room-ink/40 text-[10px] font-bold uppercase text-room-ink/60">Topper</div>
      )}
      {fizz > 0 && <Fizz key={fizz} />}
      {decorating && <DecorHint />}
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

function DecorHint() {
  return (
    <span className="pointer-events-none absolute -inset-1.5 rounded-md border-2 border-dashed border-room-accent animate-pulse-soft">
      <span className="absolute -bottom-2 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-room-accent px-1.5 py-px text-[9px] font-bold uppercase text-white">tap</span>
    </span>
  );
}

/** Cozy fairy lights strung across the top of the wall. */
export function StringLights({ lit }: { lit: boolean }) {
  const colors = ['#ff4f8b', '#ffd166', '#5fe4ff', '#9cff8a', '#c69cff'];
  const bulbs = Array.from({ length: 13 }, (_, i) => i);
  return (
    <svg className="pointer-events-none absolute inset-x-0 top-0 h-10 w-full" viewBox="0 0 390 40" preserveAspectRatio="none" aria-hidden="true">
      <path d="M-5 6 Q 97 34 195 10 T 395 8" fill="none" stroke="rgb(var(--room-ink) / 0.35)" strokeWidth="1.2" />
      {bulbs.map((i) => {
        // Sample the two quadratic Bézier segments of the wire so bulbs hang on it.
        const u = i / (bulbs.length - 1);
        const [p0, p1, p2] = u <= 0.5 ? [[-5, 6], [97, 34], [195, 10]] : [[195, 10], [293, -14], [395, 8]];
        const t = u <= 0.5 ? u * 2 : (u - 0.5) * 2;
        const q = (k: number) => (1 - t) * (1 - t) * p0[k] + 2 * (1 - t) * t * p1[k] + t * t * p2[k];
        const x = q(0);
        const y = q(1);
        const color = colors[i % colors.length];
        return (
          <g key={i}>
            <line x1={x} y1={y} x2={x} y2={y + 4} stroke="rgb(var(--room-ink) / 0.35)" strokeWidth="1" />
            <ellipse
              cx={x}
              cy={y + 8}
              rx="3"
              ry="4.4"
              fill={color}
              opacity={lit ? 1 : 0.55}
              style={lit ? { filter: `drop-shadow(0 0 4px ${color})`, animation: `pulse_soft ${2.4 + (i % 4) * 0.6}s ease-in-out ${i * 0.2}s infinite` } : undefined}
            />
          </g>
        );
      })}
    </svg>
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
