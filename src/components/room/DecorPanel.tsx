/**
 * Decorate mode panel (replaces the VHS shelf while decorating). Shows every
 * collectible with its unlock requirement/progress; tap an unlocked item to
 * equip it. Posters and the topper can also be tapped directly in the room.
 */
import { artManifest, type PosterId, type TopperId } from '@/config/artManifest';
import { CANS, POSTERS, TOPPERS, LEFT_POSTERS, isUnlocked, ruleLabel, ruleProgress, type ProgressSummary, type UnlockRule } from '@/config/decorCatalog';
import { ArtSlot } from '@/components/ArtSlot';
import { CanArt, PosterArt, TopperArt } from '@/components/fallbacks/RoomArt';
import { Icon } from '@/components/ui/Icon';
import { useArcadeStore } from '@/store/useArcadeStore';
import { feedback } from '@/utils/feedback';
import { cx } from '@/utils/format';
import type { ReactNode } from 'react';

export function DecorPanel({ progress }: { progress: ProgressSummary }) {
  const decor = useArcadeStore((s) => s.decor);
  const unlockAll = useArcadeStore((s) => s.settings.unlockAllDecor);
  const setDecor = useArcadeStore((s) => s.setDecor);

  const total = POSTERS.length + TOPPERS.length + CANS.length;
  const owned = [...POSTERS, ...TOPPERS, ...CANS].filter((i) => isUnlocked(i.rule, progress, unlockAll)).length;

  const equipPoster = (id: PosterId) => {
    feedback('select');
    setDecor(LEFT_POSTERS.includes(id) ? { posterLeft: id } : { posterRight: id });
  };
  const equipTopper = (id: TopperId) => {
    feedback('select');
    setDecor({ topper: decor.topper === id ? null : id });
  };

  return (
    <div className="px-3 pb-2">
      <div className="rounded-xl bg-black/35 p-2 shadow-[inset_0_6px_14px_rgba(0,0,0,0.6)]">
        <div className="mb-1.5 flex items-center justify-between px-1 text-[11px] font-bold uppercase tracking-wider text-white/80">
          <span>Collection {owned}/{total}</span>
          <span className="truncate normal-case tracking-normal text-white/55">Tap posters & topper in the room to swap</span>
        </div>
        <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
          {POSTERS.map((p) => (
            <Item
              key={p.id}
              name={p.name}
              sub={LEFT_POSTERS.includes(p.id) ? 'Left wall' : 'Right wall'}
              rule={p.rule}
              progress={progress}
              unlockAll={unlockAll}
              equipped={decor.posterLeft === p.id || decor.posterRight === p.id}
              onEquip={() => equipPoster(p.id)}
              thumb={<ArtSlot art={artManifest.room.posters[p.id]} fallback={<PosterArt id={p.id} />} badge={false} className="h-full" />}
            />
          ))}
          {TOPPERS.map((t) => (
            <Item
              key={t.id}
              name={t.name}
              sub="TV topper"
              rule={t.rule}
              progress={progress}
              unlockAll={unlockAll}
              equipped={decor.topper === t.id}
              onEquip={() => equipTopper(t.id)}
              thumb={<ArtSlot art={artManifest.room.toppers[t.id]} fallback={<TopperArt id={t.id} />} badge={false} fit="contain" className="h-full" />}
            />
          ))}
          {CANS.map((c) => {
            const unlocked = isUnlocked(c.rule, progress, unlockAll);
            return (
              <Item
                key={c.id}
                name={c.name}
                sub="Energy can"
                rule={c.rule}
                progress={progress}
                unlockAll={unlockAll}
                equipped={unlocked}
                equippedLabel="Collected"
                thumb={unlocked ? <ArtSlot art={artManifest.room.cans[c.id]} fallback={<CanArt id={c.id} />} badge={false} fit="contain" className="h-full" /> : <div className="h-full" style={{ aspectRatio: '1 / 2' }}><CanArt id={c.id} locked /></div>}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
}

function Item({
  name,
  sub,
  rule,
  progress,
  unlockAll,
  equipped,
  equippedLabel = 'Equipped',
  onEquip,
  thumb,
}: {
  name: string;
  sub: string;
  rule: UnlockRule;
  progress: ProgressSummary;
  unlockAll: boolean;
  equipped: boolean;
  equippedLabel?: string;
  onEquip?: () => void;
  thumb: ReactNode;
}) {
  const unlocked = isUnlocked(rule, progress, unlockAll);
  const p = ruleProgress(rule, progress);
  return (
    <button
      type="button"
      disabled={!unlocked || !onEquip}
      onClick={onEquip}
      className={cx(
        'flex w-[92px] shrink-0 flex-col rounded-lg bg-room-panel/90 p-1.5 text-left text-room-ink ring-1 transition',
        equipped && unlocked ? 'ring-2 ring-room-accent' : 'ring-room-line/60',
        unlocked && onEquip && 'active:scale-95',
      )}
    >
      <div className={cx('relative mx-auto h-[52px] w-full overflow-hidden rounded', !unlocked && 'grayscale')}>
        <div className={cx('mx-auto h-full', unlocked ? '' : 'opacity-40')} style={{ width: 'fit-content' }}>
          {thumb}
        </div>
        {!unlocked && (
          <span className="absolute inset-0 grid place-items-center">
            <Icon name="lock" size={18} />
          </span>
        )}
      </div>
      <div className="mt-1 truncate text-[11px] font-bold leading-tight">{name}</div>
      <div className="truncate text-[9px] leading-tight text-room-muted">{unlocked ? (equipped ? equippedLabel : sub) : ruleLabel(rule)}</div>
      {!unlocked && (
        <div className="mt-1 h-1 overflow-hidden rounded-full bg-room-ink/15">
          <div className="h-full rounded-full bg-room-accent" style={{ width: `${(p.current / p.target) * 100}%` }} />
        </div>
      )}
    </button>
  );
}
