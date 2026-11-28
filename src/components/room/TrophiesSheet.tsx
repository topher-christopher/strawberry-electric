/**
 * Trophies & collection (tap the 🏆 pill): milestone trophies plus every
 * collectible — posters, TV toppers and the Strawberry Electric can series —
 * with live unlock progress.
 */
import type { ReactNode } from 'react';
import { artManifest } from '@/config/artManifest';
import { CANS, POSTERS, SLOT_UPGRADES, TOPPERS, WALL_STRINGS, allUnlockables, isUnlocked, ruleLabel, ruleProgress, type ProgressSummary, type UnlockRule } from '@/config/decorCatalog';
import { TROPHIES, countPlayed, trophyStatus, type TrophyContext } from '@/config/achievements';
import { Sheet } from '@/components/ui/Sheet';
import { Icon } from '@/components/ui/Icon';
import { ArtSlot } from '@/components/ArtSlot';
import { CanArt, PosterArt, SlotUpgradeArt, TopperArt, WallStringArt } from '@/components/fallbacks/RoomArt';
import { useArcadeStore } from '@/store/useArcadeStore';
import { cx } from '@/utils/format';

export function TrophiesSheet({ open, onClose, progress }: { open: boolean; onClose: () => void; progress: ProgressSummary }) {
  const stats = useArcadeStore((s) => s.stats);
  const dailyStats = useArcadeStore((s) => s.dailyStats);
  const unlockAll = useArcadeStore((s) => s.settings.unlockAllDecor);
  const ctx: TrophyContext = {
    progress,
    gamesPlayed: countPlayed(stats),
    bestCombo: stats['bento-blocks'].bestMetrics['best-combo']?.value ?? 0,
    dailyPlayed: dailyStats.played,
    dailyBestDay: dailyStats.bestDay,
  };
  const earned = TROPHIES.filter((t) => trophyStatus(t, ctx).done).length;
  const decor = allUnlockables();
  const owned = decor.filter((d) => isUnlocked(d.rule, progress, unlockAll)).length;

  return (
    <Sheet
      open={open}
      onClose={onClose}
      tall
      title={
        <span className="flex items-center gap-2 font-display text-base tracking-wide">
          <Icon name="trophy" className="text-[#ffd166]" /> Trophies
        </span>
      }
    >
      <div className="grid grid-cols-3 gap-2">
        <Summary label="Trophies" value={`${earned}/${TROPHIES.length}`} />
        <Summary label="Clears" value={String(progress.totalClears)} />
        <Summary label="Collection" value={`${owned}/${decor.length}`} />
      </div>

      <h3 className="mb-2 mt-4 text-xs font-bold uppercase tracking-[0.2em] text-room-muted">Milestones</h3>
      <ul className="grid grid-cols-2 gap-2">
        {TROPHIES.map((t) => {
          const s = trophyStatus(t, ctx);
          return (
            <li key={t.id} className={cx('relative rounded-2xl p-2.5 ring-1', s.done ? 'bg-[#ffd166]/10 ring-[#ffd166]/60' : 'bg-room-ink/5 ring-room-line/60')}>
              <div className="flex items-start gap-2">
                <span className={cx('grid h-10 w-10 shrink-0 place-items-center rounded-xl text-[22px]', s.done ? 'bg-[#ffd166]/25' : 'bg-room-ink/10 grayscale')} aria-hidden="true">
                  {t.emoji}
                </span>
                <span className="min-w-0">
                  <span className="block pr-4 text-[13px] font-bold leading-tight">{t.name}</span>
                  <span className="block text-[11px] leading-snug text-room-muted">{t.desc}</span>
                </span>
              </div>
              {s.done ? (
                <span className="absolute right-2 top-2 text-[#ffd166]">
                  <Icon name="check" size={16} strokeWidth={3} />
                </span>
              ) : (
                <Progress current={s.current} target={t.target} />
              )}
            </li>
          );
        })}
      </ul>

      <h3 className="mb-2 mt-5 text-xs font-bold uppercase tracking-[0.2em] text-room-muted">Room upgrades</h3>
      <ul className="grid grid-cols-2 gap-2">
        {SLOT_UPGRADES.map((u) => (
          <Collectible key={u.id} name={u.name} sub={u.desc} rule={u.rule} progress={progress} unlockAll={unlockAll} thumb={<div className="aspect-[4/3] h-full"><SlotUpgradeArt id={u.id} /></div>} />
        ))}
      </ul>

      <h3 className="mb-2 mt-5 text-xs font-bold uppercase tracking-[0.2em] text-room-muted">Collection</h3>
      <ul className="grid grid-cols-3 gap-2 pb-3">
        {POSTERS.map((p) => (
          <Collectible key={p.id} name={p.name} rule={p.rule} progress={progress} unlockAll={unlockAll} thumb={<ArtSlot art={artManifest.room.posters[p.id]} fallback={<PosterArt id={p.id} />} badge={false} className="h-full" />} />
        ))}
        {TOPPERS.map((t) => (
          <Collectible key={t.id} name={t.name} rule={t.rule} progress={progress} unlockAll={unlockAll} thumb={<ArtSlot art={artManifest.room.toppers[t.id]} fallback={<TopperArt id={t.id} />} badge={false} fit="contain" className="h-full" />} />
        ))}
        {WALL_STRINGS.filter((w) => w.id !== 'none').map((w) => (
          <Collectible key={w.id} name={w.name} sub="Wall string" rule={w.rule} progress={progress} unlockAll={unlockAll} thumb={<div className="aspect-[4/3] h-full"><WallStringArt id={w.id} /></div>} />
        ))}
        {CANS.map((c) => {
          const unlocked = isUnlocked(c.rule, progress, unlockAll);
          return (
            <Collectible
              key={c.id}
              name={c.name}
              sub={c.flavor}
              rule={c.rule}
              progress={progress}
              unlockAll={unlockAll}
              thumb={unlocked ? <ArtSlot art={artManifest.room.cans[c.id]} fallback={<CanArt id={c.id} />} badge={false} fit="contain" className="h-full" /> : <div className="h-full" style={{ aspectRatio: '1 / 2' }}><CanArt id={c.id} locked /></div>}
            />
          );
        })}
      </ul>
    </Sheet>
  );
}

function Summary({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-room-ink/5 px-2 py-2.5 text-center ring-1 ring-room-line/60">
      <div className="text-[10px] font-bold uppercase tracking-wider text-room-muted">{label}</div>
      <div className="font-crt text-[24px] leading-none tabular-nums">{value}</div>
    </div>
  );
}

function Progress({ current, target }: { current: number; target: number }) {
  return (
    <div className="mt-2 flex items-center gap-1.5">
      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-room-ink/15">
        <div className="h-full rounded-full bg-room-accent" style={{ width: `${(current / target) * 100}%` }} />
      </div>
      <span className="text-[10px] font-bold tabular-nums text-room-muted">
        {current}/{target}
      </span>
    </div>
  );
}

function Collectible({ name, sub, rule, progress, unlockAll, thumb }: { name: string; sub?: string; rule: UnlockRule; progress: ProgressSummary; unlockAll: boolean; thumb: ReactNode }) {
  const unlocked = isUnlocked(rule, progress, unlockAll);
  const p = ruleProgress(rule, progress);
  return (
    <li className="flex flex-col rounded-xl bg-room-ink/5 p-1.5 ring-1 ring-room-line/60">
      <div className={cx('relative h-[60px] overflow-hidden rounded', !unlocked && 'grayscale')}>
        <div className={cx('mx-auto h-full', !unlocked && 'opacity-40')} style={{ width: 'fit-content' }}>
          {thumb}
        </div>
        {!unlocked && (
          <span className="absolute inset-0 grid place-items-center">
            <Icon name="lock" size={18} />
          </span>
        )}
      </div>
      <div className="mt-1 truncate text-[11px] font-bold leading-tight">{name}</div>
      <div className="truncate text-[9px] leading-tight text-room-muted">{unlocked ? sub ?? 'Unlocked' : ruleLabel(rule)}</div>
      {!unlocked && (
        <div className="mt-1 h-1 overflow-hidden rounded-full bg-room-ink/15">
          <div className="h-full rounded-full bg-room-accent" style={{ width: `${(p.current / p.target) * 100}%` }} />
        </div>
      )}
    </li>
  );
}
