/**
 * The Flower Shop and the orchid's care card (v1.8): what's in the vase and
 * how long it has left, the next stem being worked toward (the repeatable
 * flower achievements), and how the orchid is doing. Shown in Decorate (on
 * the Flowers tab, the vase / orchid / plant shelf) and in Trophies.
 */
import { useEffect, useState } from 'react';
import { FLOWERS, FLOWER_BY_ID, bloomAge, daysLeft, orchidGrowth, orchidStage, orchidThirsty, vaseThirsty, MOIST_DAYS, VASE_WATER_DAYS } from '@/config/garden';
import { FlowerArt, OrchidArt } from '@/components/fallbacks/PlantsArt';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { arcade, useArcadeStore } from '@/store/useArcadeStore';
import { feedback } from '@/utils/feedback';
import { cx, formatNumber } from '@/utils/format';

const DAY = 86_400_000;

function useNow(ms = 60_000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), ms);
    return () => window.clearInterval(t);
  }, [ms]);
  return now;
}

/** `onPlace` / `onPutAway`: move the vase onto or off the TV (passed only when that's possible). */
export function FlowerShopCard({ owned, out, compact, onPlace, onPutAway }: { owned: boolean; out: boolean; compact?: boolean; onPlace?: () => void; onPutAway?: () => void }) {
  const garden = useArcadeStore((s) => s.garden);
  const now = useNow();
  const vase = garden.vase && bloomAge(garden.vase, now) < 1 ? garden.vase : null;
  const want = FLOWERS[garden.next];
  const paused = Boolean(vase || garden.stem);
  const thirsty = vaseThirsty(vase, now);
  return (
    <div className="rounded-2xl bg-room-ink/5 p-3 ring-1 ring-room-line/60">
      <div className="flex items-center gap-2">
        <span className="text-lg" aria-hidden="true">💐</span>
        <div className="min-w-0 flex-1">
          <div className="text-[10px] font-bold uppercase tracking-wider text-room-muted">Flower Shop</div>
          <div className="text-sm font-bold leading-snug">
            {!owned ? 'Open the present in your mail to start growing flowers' : vase ? `${FLOWER_BY_ID[vase.flower].name} ${out ? 'in the vase' : 'saved'} · ${daysLeft(vase, now)} day${daysLeft(vase, now) === 1 ? '' : 's'} left` : garden.stem ? `${FLOWER_BY_ID[garden.stem].name} waiting: put the vase out` : 'The vase is empty'}
          </div>
          {vase && <div className="text-[11px] leading-snug text-room-muted">{!out ? "Put away: it stays just as fresh until you put it back out." : thirsty ? 'Thirsty! A drink keeps it fresh longer.' : `Watered. It will want a drink about every ${VASE_WATER_DAYS} days.`}</div>}
        </div>
        {vase && thirsty && (
          <button
            type="button"
            onClick={() => {
              feedback('select');
              arcade().waterVase();
            }}
            className="h-10 shrink-0 rounded-xl bg-sky-500 px-3 text-xs font-bold text-white shadow-key active:translate-y-px"
          >
            💧 Water
          </button>
        )}
        {onPlace && (
          <button type="button" onClick={onPlace} className="h-10 shrink-0 rounded-xl bg-room-accent px-3 text-xs font-bold text-white shadow-key active:translate-y-px">
            Put on TV
          </button>
        )}
      </div>
      {onPutAway && (
        <button type="button" onClick={onPutAway} className="mt-2 h-10 w-full rounded-xl bg-room-ink/10 px-3 text-xs font-bold active:translate-y-px">
          {vase ? 'Put away and save the flower' : 'Put the vase away'}
        </button>
      )}
      {owned && (
        <div className="mt-2">
          <div className="flex justify-between text-[11px] font-semibold">
            <span>
              Next: {want.emoji} {want.name} <span className="font-normal text-room-muted">(lasts ~{want.lifeDays} days)</span>
            </span>
            <span className="tabular-nums text-room-muted">
              {formatNumber(Math.min(garden.banked, want.goal))}/{formatNumber(want.goal)} games
            </span>
          </div>
          <ProgressBar current={garden.banked} target={want.goal} small className="mt-1" />
          <p className="mt-1 text-[10px] leading-snug text-room-muted">
            {paused ? 'Paused while a flower is blooming or waiting. Games only count toward the next stem while the vase is empty.' : 'Games played while the vase is empty grow the next stem. Each flower can be earned again and again.'}
          </p>
        </div>
      )}
      {!compact && (
        <div className="mt-2 grid grid-cols-5 gap-1.5">
          {FLOWERS.map((f) => {
            const times = garden.earned[f.id] ?? 0;
            const on = vase?.flower === f.id;
            return (
              <div key={f.id} className={cx('flex flex-col items-center rounded-xl p-1 ring-1', on ? 'bg-room-accent/15 ring-room-accent/60' : 'ring-room-line/50')} title={f.blurb}>
                <div className="h-10 w-10" style={{ opacity: times || on ? 1 : 0.35 }}>
                  <FlowerArt id={f.id} age={on && vase ? bloomAge(vase, now) : 0.15} />
                </div>
                <span className="w-full truncate text-center text-[9px] font-bold leading-tight">{f.name}</span>
                <span className="text-[9px] text-room-muted">{times ? `×${times}` : '—'}</span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function OrchidCard({ owned, out }: { owned: boolean; out: boolean }) {
  const garden = useArcadeStore((s) => s.garden);
  const now = useNow();
  const growth = orchidGrowth(garden, now, out);
  const stage = orchidStage(growth);
  const thirsty = orchidThirsty(garden.orchid, now);
  const moistLeft = garden.orchid.watered === null ? 0 : Math.max(0, Math.ceil((garden.orchid.watered + MOIST_DAYS * DAY - now) / DAY));
  return (
    <div className="rounded-2xl bg-room-ink/5 p-3 ring-1 ring-room-line/60">
      <div className="flex items-center gap-3">
        <div className="h-14 w-14 shrink-0">
          <OrchidArt growth={growth} thirsty={owned && out && thirsty} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-[10px] font-bold uppercase tracking-wider text-room-muted">Orchid</div>
          <div className="text-sm font-bold">{owned ? stage.label : 'Not yours yet'}</div>
          <div className="text-[11px] text-room-muted">
            {!owned
              ? 'Your first plant: it grows a little every day it is out and watered.'
              : !out
                ? 'Resting: put it on the TV or the plant shelf to grow.'
                : thirsty
                  ? 'Thirsty! Tap it (or Water) to keep it growing.'
                  : `Soil moist for about ${moistLeft} more day${moistLeft === 1 ? '' : 's'} · ${growth.toFixed(1)} happy days`}
          </div>
        </div>
        {owned && out && (
          <button
            type="button"
            onClick={() => {
              feedback('select');
              arcade().waterOrchid();
            }}
            className={cx('h-10 shrink-0 rounded-xl px-3 text-xs font-bold active:translate-y-px', thirsty ? 'bg-sky-500 text-white shadow-key' : 'bg-room-ink/10')}
          >
            💧 Water
          </button>
        )}
      </div>
    </div>
  );
}
