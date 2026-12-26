/**
 * The living toppers (v1.8): the vase (whatever flower is blooming, at its
 * real age), the orchid (grows while watered; tap to water) and Pete the
 * penguin (falls over now and then; tap to pick him up). State lives in the
 * arcade store's `garden` (see `config/garden.ts`); the room tends it.
 */
import { useEffect, useRef, useState } from 'react';
import { artManifest } from '@/config/artManifest';
import { FLOWER_BY_ID, VASE_WATER_DAYS, bloomAge, orchidGrowth, orchidThirsty, vaseThirsty } from '@/config/garden';
import { ArtSlot } from '@/components/ArtSlot';
import { DizzyStars, FlowerArt, OrchidArt, PeteArt, VaseArt, VaseThumbArt, wiltLook } from '@/components/fallbacks/PlantsArt';
import { toast } from '@/components/ui/Toast';
import { arcade, useArcadeStore } from '@/store/useArcadeStore';
import { feedback } from '@/utils/feedback';
import { cx } from '@/utils/format';

/** Re-renders every `ms` so ages and thirst stay current while the room is open. */
function useNow(ms = 60_000): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), ms);
    return () => window.clearInterval(t);
  }, [ms]);
  return now;
}

/** A bouncing 💧 beside a plant that wants a drink. The first time, it says what to do. */
function ThirstyBadge({ hint }: { hint: boolean }) {
  return (
    <span className={cx('absolute z-10 flex items-center whitespace-nowrap', hint ? 'bottom-[104%] left-1/2 -translate-x-1/2' : 'left-[72%] top-0')} aria-hidden="true">
      <span className={cx('water-bounce flex h-7 items-center gap-1 rounded-full bg-white text-[#1d5f8a] shadow-[0_3px_8px_rgb(0_0_0/0.45)] ring-2 ring-[#5cc3f5]', hint ? 'pl-1.5 pr-2.5' : 'w-7 justify-center')}>
        <span className="text-[14px] leading-none">💧</span>
        {hint && <span className="text-[12px] font-extrabold leading-none">Tap to water</span>}
      </span>
    </span>
  );
}

/** Drops falling after a watering (`n` changes each time). */
function Drops({ n }: { n: number }) {
  if (!n) return null;
  return (
    <>
      {[0, 1, 2, 3].map((i) => (
        <span key={`${n}-${i}`} className="water-drop pointer-events-none absolute text-[11px]" style={{ left: `${30 + i * 12}%`, top: '18%', animationDelay: `${i * 90}ms` }}>
          💧
        </span>
      ))}
    </>
  );
}

/** The vase and whatever's blooming in it (or nothing: an empty vase). A tap waters a thirsty flower. */
export function LiveVase({ play = 0, still = false }: { play?: number; still?: boolean }) {
  const vase = useArcadeStore((s) => s.garden.vase);
  const now = useNow();
  const age = bloomAge(vase, now);
  const blooming = vase && age < 1;
  const look = wiltLook(age);
  const thirsty = !still && vaseThirsty(vase, now);
  const [sway, setSway] = useState(0);
  const [drops, setDrops] = useState(0);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (!play) return;
    setSway((n) => n + 1);
    const v = arcade().garden.vase;
    if (!v || !vaseThirsty(v, Date.now())) return;
    arcade().waterVase();
    setDrops((n) => n + 1);
    // Short on purpose: pop-ups are one line on a small phone.
    toast(v.watered === null ? `Watered! 💧 Next in ${VASE_WATER_DAYS} days` : "Watered! 💧 It'll last longer", { icon: 'sparkle' });
  }, [play]);
  // The water line drops between drinks.
  const sinceDrink = vase?.watered ? Math.min(1, Math.max(0, (now - vase.watered) / (VASE_WATER_DAYS * 86_400_000))) : 1;
  // Trying the vase on before there's a flower for it: the catalog picture.
  if (still && !blooming) return <VaseThumbArt />;
  return (
    <div className="relative h-full w-full">
      {blooming && (
        <div
          key={sway}
          className={cx('absolute inset-0', sway > 0 && 'vase-sway')}
          style={{ transformOrigin: '50% 62%' }}
          aria-label={`${FLOWER_BY_ID[vase.flower].name} in the vase`}
        >
          <ArtSlot
            art={artManifest.room.flowers[vase.flower]}
            fallback={<FlowerArt id={vase.flower} age={age} />}
            fit="contain"
            className="h-full w-full"
            badge={false}
            // Custom flower art can't droop petal by petal, so the whole stem bows and fades.
            style={{ filter: look.filter }}
          />
        </div>
      )}
      <div className="absolute inset-0">
        <ArtSlot art={artManifest.room.toppers['topper-vase']} fallback={<VaseArt water={blooming ? 0.75 - sinceDrink * 0.5 : 0.2} />} fit="contain" className="h-full w-full" badge={false} />
      </div>
      {thirsty && <ThirstyBadge hint={vase?.watered === null} />}
      <Drops n={drops} />
    </div>
  );
}

/** The orchid: grows while out and watered. A tap waters it. */
export function LiveOrchid({ play = 0 }: { play?: number }) {
  const garden = useArcadeStore((s) => s.garden);
  const now = useNow();
  const thirsty = orchidThirsty(garden.orchid, now);
  const growth = orchidGrowth(garden, now, true);
  const [drops, setDrops] = useState(0);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (!play) return;
    const wasThirsty = orchidThirsty(arcade().garden.orchid, Date.now());
    arcade().waterOrchid();
    setDrops((n) => n + 1);
    feedback('select');
    toast(wasThirsty ? 'Watered the orchid 💧 It will keep growing for a few days.' : 'A little more water 💧 The soil was still damp.', { icon: 'sparkle' });
  }, [play]);
  return (
    <div className="relative h-full w-full">
      <ArtSlot art={artManifest.room.toppers['topper-orchid']} fallback={<OrchidArt growth={growth} thirsty={thirsty} />} fit="contain" className="h-full w-full" badge={false} />
      {thirsty && <ThirstyBadge hint={garden.orchid.watered === null} />}
      <Drops n={drops} />
    </div>
  );
}

const FALL_MIN = 120_000;
const FALL_MAX = 300_000;

/** Pete: falls over every few minutes while the room is open; tap to stand him back up. */
export function LivePete({ play = 0, idle = true }: { play?: number; idle?: boolean }) {
  const down = useArcadeStore((s) => s.garden.peteDown);
  const [bubble, setBubble] = useState<{ n: number; text: string } | null>(null);
  const [hop, setHop] = useState(0);
  const first = useRef(true);

  // Now and then, Pete topples over (only while the room is showing him).
  useEffect(() => {
    if (!idle || down) return;
    const t = window.setTimeout(() => {
      arcade().setPeteDown(true);
      feedback('tap');
    }, FALL_MIN + Math.random() * (FALL_MAX - FALL_MIN));
    return () => window.clearTimeout(t);
  }, [idle, down]);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (!play) return;
    if (arcade().garden.peteDown) {
      arcade().setPeteDown(false);
      setBubble({ n: play, text: 'Thanks!' });
    } else setBubble({ n: play, text: ['Pete!', 'Noot!', 'Brr!', 'Hi!'][play % 4] });
    setHop((h) => h + 1);
  }, [play]);

  return (
    <div className="relative h-full w-full">
      <div
        key={hop}
        className={cx('h-full w-full transition-transform duration-500 ease-[cubic-bezier(0.5,1.6,0.4,1)]', hop > 0 && !down && 'topper-hop')}
        style={{ transform: down ? 'rotate(-86deg) translate(-18%, 4%)' : undefined, transformOrigin: '50% 92%' }}
      >
        <ArtSlot art={artManifest.room.toppers['topper-pete']} fallback={<PeteArt />} fit="contain" className="h-full w-full" badge={false} />
      </div>
      {down && <DizzyStars style={{ position: 'absolute', left: '10%', top: '40%', width: '40%', animation: 'pete-dizzy 2.4s linear infinite' }} />}
      {bubble && (
        <span key={bubble.n} className="pointer-events-none absolute -top-3 left-1/2 whitespace-nowrap rounded-full bg-white px-1.5 py-px text-[10px] font-bold text-[#1f2430] shadow animate-float-up">
          {bubble.text}
        </span>
      )}
    </div>
  );
}
