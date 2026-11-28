/**
 * Decorate mode panel (replaces the VHS shelf while decorating).
 *
 * Top row: the room's spots — Left / Right wall posters, their second spots
 * (Gallery Wall upgrade), TV top 1 + 2 (Double Stack upgrade), the wall
 * string, and the can collection. Tapping a spot in the room picks it too.
 * Below: everything that fits that spot, with unlock progress for locked items.
 */
import { useEffect, useRef, type ReactNode } from 'react';
import { artManifest, type PosterId, type TopperId } from '@/config/artManifest';
import {
  CANS,
  POSTERS,
  POSTER_SLOTS,
  SLOT_LABELS,
  SLOT_UPGRADES,
  TOPPERS,
  TOPPER_SLOTS,
  WALL_STRINGS,
  allUnlockables,
  equipPoster,
  equipTopper,
  isUnlocked,
  ruleLabel,
  ruleProgress,
  slotRule,
  type DecorSlot,
  type PosterSlot,
  type ProgressSummary,
  type TopperSlot,
  type UnlockRule,
  type WallStringId,
} from '@/config/decorCatalog';
import { ArtSlot } from '@/components/ArtSlot';
import { CanArt, PosterArt, TopperArt, WallStringArt } from '@/components/fallbacks/RoomArt';
import { Icon } from '@/components/ui/Icon';
import { toast } from '@/components/ui/Toast';
import { useArcadeStore } from '@/store/useArcadeStore';
import { feedback } from '@/utils/feedback';
import { cx } from '@/utils/format';

export type PanelTab = DecorSlot | 'cans';

const TABS: { id: PanelTab; label: string; emoji: string }[] = [
  { id: 'posterLeft', label: 'Left', emoji: '🖼️' },
  { id: 'posterRight', label: 'Right', emoji: '🖼️' },
  { id: 'posterLeft2', label: 'Left 2', emoji: '🖼️' },
  { id: 'posterRight2', label: 'Right 2', emoji: '🖼️' },
  { id: 'topper', label: 'TV top', emoji: '📺' },
  { id: 'topper2', label: 'TV top 2', emoji: '📺' },
  { id: 'wallString', label: 'String', emoji: '✨' },
  { id: 'cans', label: 'Cans', emoji: '🥫' },
];

const isPosterSlot = (t: PanelTab): t is PosterSlot => (POSTER_SLOTS as string[]).includes(t);
const isTopperSlot = (t: PanelTab): t is TopperSlot => (TOPPER_SLOTS as string[]).includes(t);

export function DecorPanel({ progress, tab, onTab }: { progress: ProgressSummary; tab: PanelTab; onTab: (t: PanelTab) => void }) {
  const decor = useArcadeStore((s) => s.decor);
  const unlockAll = useArcadeStore((s) => s.settings.unlockAllDecor);
  const setDecor = useArcadeStore((s) => s.setDecor);
  const itemsRef = useRef<HTMLDivElement>(null);
  const chipsRef = useRef<HTMLDivElement>(null);

  const all = allUnlockables();
  const owned = all.filter((i) => isUnlocked(i.rule, progress, unlockAll)).length;
  const slotOpen = (t: PanelTab) => t === 'cans' || isUnlocked(slotRule(t), progress, unlockAll);

  // Whenever the spot changes, bring its chip and its equipped item into view.
  useEffect(() => {
    centerIn(chipsRef.current, '[aria-selected="true"]');
    centerIn(itemsRef.current, '[data-equipped="true"]');
  }, [tab]);

  const pickTab = (t: PanelTab) => {
    if (!slotOpen(t)) {
      const up = SLOT_UPGRADES.find((u) => u.slots.includes(t as DecorSlot));
      const p = up ? ruleProgress(up.rule, progress) : null;
      feedback('invalid');
      if (up && p) toast(`${up.name} unlocks at ${ruleLabel(up.rule).toLowerCase()} (${p.current}/${p.target})`, { icon: 'lock' });
      return;
    }
    feedback('tap');
    onTab(t);
  };

  const holder = (id: string, slots: readonly string[], self: string): string | null => {
    const other = slots.find((s) => s !== self && decor[s as keyof typeof decor] === id);
    return other ? SLOT_LABELS[other as DecorSlot] : null;
  };

  let items: ReactNode;
  if (isPosterSlot(tab)) {
    const slot = tab;
    const equip = (id: PosterId | null) => {
      feedback('select');
      setDecor(equipPoster(decor, slot, id));
    };
    items = (
      <>
        <EmptyItem equipped={decor[slot] === null} onEquip={() => equip(null)} />
        {POSTERS.map((p) => (
          <Item
            key={p.id}
            name={p.name}
            sub={holder(p.id, POSTER_SLOTS, slot) ? `On ${holder(p.id, POSTER_SLOTS, slot)}` : 'Poster'}
            rule={p.rule}
            progress={progress}
            unlockAll={unlockAll}
            equipped={decor[slot] === p.id}
            onEquip={() => equip(p.id)}
            thumb={<ArtSlot art={artManifest.room.posters[p.id]} fallback={<PosterArt id={p.id} />} badge={false} className="h-full" />}
          />
        ))}
      </>
    );
  } else if (isTopperSlot(tab)) {
    const slot = tab;
    const equip = (id: TopperId | null) => {
      feedback('select');
      setDecor(equipTopper(decor, slot, id));
    };
    items = (
      <>
        <EmptyItem equipped={decor[slot] === null} onEquip={() => equip(null)} />
        {TOPPERS.map((t) => (
          <Item
            key={t.id}
            name={t.name}
            sub={holder(t.id, TOPPER_SLOTS, slot) ? `On ${holder(t.id, TOPPER_SLOTS, slot)}` : 'TV topper'}
            rule={t.rule}
            progress={progress}
            unlockAll={unlockAll}
            equipped={decor[slot] === t.id}
            onEquip={() => equip(t.id)}
            thumb={<ArtSlot art={artManifest.room.toppers[t.id]} fallback={<TopperArt id={t.id} />} badge={false} fit="contain" className="h-full" />}
          />
        ))}
      </>
    );
  } else if (tab === 'wallString') {
    const equip = (id: WallStringId) => {
      feedback('select');
      setDecor({ wallString: id });
    };
    items = WALL_STRINGS.map((w) => (
      <Item
        key={w.id}
        name={w.name}
        sub="Wall string"
        rule={w.rule}
        progress={progress}
        unlockAll={unlockAll}
        equipped={decor.wallString === w.id}
        onEquip={() => equip(w.id)}
        thumb={
          <div className="h-full" style={{ aspectRatio: '4 / 3' }}>
            <WallStringArt id={w.id} />
          </div>
        }
      />
    ));
  } else {
    items = CANS.map((c) => {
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
          thumb={
            unlocked ? (
              <ArtSlot art={artManifest.room.cans[c.id]} fallback={<CanArt id={c.id} />} badge={false} fit="contain" className="h-full" />
            ) : (
              <div className="h-full" style={{ aspectRatio: '1 / 2' }}>
                <CanArt id={c.id} locked />
              </div>
            )
          }
        />
      );
    });
  }

  return (
    <div className="px-3 pb-2">
      <div className="rounded-xl bg-black/35 p-2 shadow-[inset_0_6px_14px_rgba(0,0,0,0.6)]">
        <div ref={chipsRef} className="-mx-0.5 mb-1.5 flex items-center gap-1 overflow-x-auto px-0.5 pb-0.5 scrollbar-none" role="tablist" aria-label="Room spots">
          <span className="shrink-0 rounded-full bg-white/10 px-2 py-1 font-crt text-[15px] leading-none text-white/80" title="Decor collected">
            {owned}/{all.length}
          </span>
          {TABS.map((t) => {
            const open = slotOpen(t.id);
            const selected = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => pickTab(t.id)}
                className={cx(
                  'flex h-7 shrink-0 items-center gap-1 rounded-full px-2.5 text-[11px] font-bold transition active:scale-95',
                  selected ? 'bg-room-accent text-white shadow-[0_0_10px_rgb(var(--room-accent)/0.55)]' : open ? 'bg-white/10 text-white/85 ring-1 ring-white/15' : 'bg-white/5 text-white/40',
                )}
              >
                <span aria-hidden="true" className="text-[11px]">
                  {open ? t.emoji : '🔒'}
                </span>
                {t.label}
              </button>
            );
          })}
        </div>
        <div ref={itemsRef} className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
          {items}
        </div>
      </div>
    </div>
  );
}

/** Scroll a horizontal row so the matching child sits in the middle (or the start if none). */
function centerIn(row: HTMLElement | null, selector: string) {
  if (!row) return;
  const el = row.querySelector<HTMLElement>(selector);
  if (!el) {
    row.scrollLeft = 0;
    return;
  }
  const offset = el.getBoundingClientRect().left - row.getBoundingClientRect().left + row.scrollLeft;
  row.scrollLeft = offset - row.clientWidth / 2 + el.clientWidth / 2;
}

function EmptyItem({ equipped, onEquip }: { equipped: boolean; onEquip: () => void }) {
  return (
    <button
      type="button"
      onClick={onEquip}
      data-equipped={equipped}
      className={cx('flex w-[76px] shrink-0 flex-col rounded-lg bg-room-panel/90 p-1.5 text-left text-room-ink ring-1 transition active:scale-95', equipped ? 'ring-2 ring-room-accent' : 'ring-room-line/60')}
    >
      <div className="grid h-[52px] w-full place-items-center rounded border-2 border-dashed border-room-ink/30 text-room-muted">
        <Icon name="close" size={18} />
      </div>
      <div className="mt-1 truncate text-[11px] font-bold leading-tight">Empty</div>
      <div className="truncate text-[9px] leading-tight text-room-muted">{equipped ? 'Nothing here' : 'Take it down'}</div>
    </button>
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
      data-equipped={equipped && unlocked}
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
