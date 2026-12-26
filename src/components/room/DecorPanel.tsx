/**
 * Decorate mode (replaces the VCR console and shelf while decorating).
 *
 *  ┌ Posters · TV Top · Hanger · Walls · String · Flowers · Icon   what kind of thing
 *  ├ Front Left · Back Left · Back Right · Front Right   which spot
 *  ├ (locked spot: how far until it opens)
 *  ├ grid: Empty · owned items · locked items, closest to unlocking first
 *  └ details for the last item tapped (and variant drawers)
 *
 * Everything can be browsed at any time. Tapping an owned item in an open spot
 * puts it up; tapping anything else previews it on the wall without keeping it.
 */
import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  ALANI_FLAVORS,
  HANGERS,
  LAVA_COLORS,
  POSTERS,
  POSTER_SLOTS,
  SLOT_LABELS,
  TOPPERS,
  TOPPER_SLOTS,
  WALLPAPERS,
  WALL_STRINGS,
  iconsFor,
  isMine,
  ownsIcon,
  posterFamiliesFor,
  shownIcon,
  equipPoster,
  equipTopper,
  isOwned,
  isSlotOpen,
  isWideTopper,
  milestoneFor,
  plantsShown,
  posterCopies,
  shownFlavors,
  slotMilestone,
  toggleFlavor,
  visibleDecor,
  type DecorId,
  type DecorSlot,
  type DecorState,
  type PosterSlot,
  type ProgressSummary,
  type TopperSlot,
} from '@/config/decorCatalog';
import { PROFILE_ICON_NAMES, isFreeIcon, type ProfileIconId } from '@/config/profileIcons';
import type { ProfileId } from '@/config/profiles';
import { ProfileIcon } from '@/components/ProfileIcon';
import { progressText } from '@/config/milestones';
import type { PosterId, TopperId } from '@/config/artManifest';
import { TopperArt } from '@/components/fallbacks/RoomArt';
import { Icon, type IconName } from '@/components/ui/Icon';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { toast } from '@/components/ui/Toast';
import { useArcadeStore } from '@/store/useArcadeStore';
import { feedback } from '@/utils/feedback';
import { cx } from '@/utils/format';
import { DecorCard, DecorThumb, decorStatus, type DecorStatus } from './DecorCard';
import { TopperView } from './WallDecor';
import { FlowerShopCard, OrchidCard } from './GardenCard';
import { orchidThirsty } from '@/config/garden';
import { OrchidArt, VaseThumbArt } from '@/components/fallbacks/PlantsArt';

/** Something being tried on the wall without being equipped. */
export interface DecorPreview {
  slot: DecorSlot;
  id: string;
}

type ItemId = DecorId | 'topper-cans';
type Focus = { key: string; id: ItemId };

/** A spot in the room, or a tab without one: the Flower Shop and the profile icon. */
export type DecorTab = DecorSlot | 'flowers' | 'icon';

const CATEGORIES: { id: string; label: string; icon: IconName; slots: DecorTab[] }[] = [
  { id: 'posters', label: 'Posters', icon: 'poster', slots: ['posterLeft', 'posterLeft2', 'posterRight2', 'posterRight'] },
  { id: 'toppers', label: 'TV Top', icon: 'topper', slots: ['topper', 'topper2'] },
  { id: 'hanger', label: 'Hanger', icon: 'hanger', slots: ['hanger'] },
  { id: 'paper', label: 'Walls', icon: 'wallpaper', slots: ['wallpaper'] },
  { id: 'string', label: 'String', icon: 'garland', slots: ['wallString'] },
  { id: 'flowers', label: 'Flowers', icon: 'flower', slots: ['flowers'] },
  { id: 'icon', label: 'Icon', icon: 'star', slots: ['icon'] },
];

const isPosterSlot = (t: DecorSlot): t is PosterSlot => (POSTER_SLOTS as string[]).includes(t);
const isTopperSlot = (t: DecorSlot): t is TopperSlot => (TOPPER_SLOTS as string[]).includes(t);
const hasVariants = (id: string) => id === 'topper-cans' || id === 'topper-2' || id === 'hang-plant-shelf';
const GARDEN_ITEMS = ['topper-orchid', 'hang-plant-shelf'];

/** One tile in the grid. Poster families hold several designs behind one tile. */
interface GridItem {
  key: string;
  name: string;
  ids: ItemId[];
}

const single = (i: { id: string; name: string }): GridItem => ({ key: i.id, name: i.name, ids: [i.id as ItemId] });

function itemsFor(slot: DecorSlot, who: ProfileId | null): GridItem[] {
  const mine = (i: { id: string }) => isMine(i.id as DecorId, who);
  if (isPosterSlot(slot)) return posterFamiliesFor(who).map((f) => ({ key: f.id, name: f.name, ids: f.variants }));
  if (isTopperSlot(slot)) return TOPPERS.filter((t) => t.id !== 'topper-vase' && mine(t)).map(single); // the vase lives in Flowers
  if (slot === 'wallString') return WALL_STRINGS.filter((w) => w.id !== 'none').map(single);
  return [...(slot === 'wallpaper' ? WALLPAPERS : HANGERS)].filter(mine).map(single);
}

/** The can topper is tracked through its flavors; Pink Slush is the first one earned. */
const statusId = (id: ItemId): DecorId => (id === 'topper-cans' ? 'alani-pink-slush' : id);

const posterName = (id: ItemId) => POSTERS.find((p) => p.id === id)?.name ?? '';

/** Ask the panel to open on one item (from an unlock banner). `n` changes on every request. */
export interface DecorReveal {
  id: string;
  n: number;
}

interface Props {
  progress: ProgressSummary;
  slot: DecorTab;
  onSlot: (slot: DecorTab) => void;
  onPreview: (preview: DecorPreview | null) => void;
  reveal?: DecorReveal | null;
  wide?: boolean;
}

export function DecorPanel(props: Props) {
  if (props.slot === 'icon') return <IconPanel {...props} />;
  if (props.slot === 'flowers') return <FlowersPanel {...props} />;
  return <SpotPanel {...props} slot={props.slot} />;
}

const panelClass = (wide?: boolean) => cx('flex flex-col gap-1.5 rounded-xl bg-black/35 p-2 shadow-[inset_0_6px_14px_rgba(0,0,0,0.6)]', wide ? 'h-[min(250px,32dvh)]' : 'h-[clamp(224px,calc(100dvh_-_462px),350px)]');

/** Posters · TV Top · Hanger · Walls · String · Flowers · Icon */
function CategoryTabs({ slot, progress, onSlot }: Pick<Props, 'slot' | 'progress' | 'onSlot'>) {
  const viewed = useArcadeStore((s) => s.viewedDecor);
  const open = (s: DecorTab) => s === 'icon' || s === 'flowers' || isSlotOpen(s, progress);
  const ids = (s: DecorTab): ItemId[] => (s === 'flowers' ? ['topper-vase'] : s === 'icon' ? iconsFor(progress.profile).filter((i) => !isFreeIcon(i)).map((i) => i as ItemId) : itemsFor(s, progress.profile).flatMap((i) => i.ids));
  return (
    <div className="flex shrink-0 gap-1" role="tablist" aria-label="Decoration types">
      {CATEGORIES.map((c) => {
        const selected = c.slots.includes(slot);
        const shut = c.slots.every((s) => !open(s));
        const fresh = ids(c.slots[0]).some((id) => isOwned(id, progress) && !viewed.includes(statusId(id)));
        return (
          <button
            key={c.id}
            type="button"
            role="tab"
            aria-selected={selected}
            onClick={() => {
              feedback('tap');
              onSlot(c.slots.find(open) ?? c.slots[0]);
            }}
            className={cx(
              'relative flex h-11 min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-lg text-[10px] font-bold leading-none transition active:scale-95',
              selected ? 'bg-room-accent text-white shadow-[0_0_10px_rgb(var(--room-accent)/0.55)]' : 'bg-white/10 text-white/85 ring-1 ring-white/10',
            )}
          >
            <Icon name={c.icon} size={18} />
            <span className="max-w-full truncate">{c.label}</span>
            {shut && <Icon name="lock" size={10} className="absolute right-1 top-1 opacity-70" />}
            {fresh && <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-emerald-400 ring-2 ring-black/50" aria-label="New items" />}
          </button>
        );
      })}
    </div>
  );
}

/** The Flower Shop (what's in the vase, the next stem) and the orchid, in one place. */
function FlowersPanel({ progress, slot, onSlot, onPreview, wide }: Props) {
  const decor = useArcadeStore((s) => s.decor);
  const setDecor = useArcadeStore((s) => s.setDecor);
  const markViewed = useArcadeStore((s) => s.markDecorViewed);
  const shown = visibleDecor(decor, progress);
  const out = plantsShown(shown, progress);
  const vase = isOwned('topper-vase', progress);
  useEffect(() => onPreview(null), [onPreview]);
  useEffect(() => {
    if (vase) markViewed('topper-vase');
  }, [vase, markViewed]);
  return (
    <div className={cx('px-3 pb-2 pt-1.5', wide && 'pb-[max(env(safe-area-inset-bottom),8px)]')}>
      <div className={panelClass(wide)}>
        <CategoryTabs slot={slot} progress={progress} onSlot={onSlot} />
        <div className={cx('min-h-0 flex-1 overflow-y-auto overscroll-contain rounded-lg bg-room-panel p-2 text-room-ink scrollbar-none', wide ? 'grid grid-cols-2 items-start gap-2' : 'space-y-2')}>
          <FlowerShopCard
            owned={vase}
            out={out.vase}
            onPlace={
              vase && !shown.vaseOnTv
                ? () => {
                    feedback('select');
                    setDecor({ vaseOnTv: true });
                  }
                : undefined
            }
            onPutAway={
              shown.vaseOnTv
                ? () => {
                    feedback('select');
                    setDecor({ vaseOnTv: false });
                  }
                : undefined
            }
          />
          <OrchidCard owned={isOwned('topper-orchid', progress)} out={out.orchid} />
        </div>
      </div>
    </div>
  );
}

/** Your profile icon: tap an unlocked one to wear it, a locked one to see how it's earned. */
function IconPanel({ progress, slot, onSlot, onPreview, reveal, wide }: Props) {
  const profile = useArcadeStore((s) => s.profile);
  const viewed = useArcadeStore((s) => s.viewedDecor);
  const setIcon = useArcadeStore((s) => s.setProfileIcon);
  const markViewed = useArcadeStore((s) => s.markDecorViewed);
  const current = shownIcon(profile, progress);
  const [focus, setFocus] = useState<ProfileIconId>((reveal?.id as ProfileIconId) in PROFILE_ICON_NAMES ? (reveal!.id as ProfileIconId) : current);
  useEffect(() => onPreview(null), [onPreview]);
  useEffect(() => {
    if (reveal && reveal.id in PROFILE_ICON_NAMES) setFocus(reveal.id as ProfileIconId);
  }, [reveal]);
  const free: DecorStatus = { owned: true, earned: false, tally: null, milestone: undefined, ended: false, opens: null, bar: null, copyBadge: null };
  const status = (id: ProfileIconId): DecorStatus => (isFreeIcon(id) ? free : decorStatus(id as DecorId, progress));
  const ratio = (id: ProfileIconId) => {
    const s = status(id);
    return s.ended ? -2 : s.opens ? -1 : s.bar ? s.bar.current / s.bar.target : 0;
  };
  const all = iconsFor(progress.profile);
  const sorted = [...all.filter((id) => ownsIcon(id, progress)), ...all.filter((id) => !ownsIcon(id, progress)).sort((a, b) => ratio(b) - ratio(a))];
  const st = status(focus);
  return (
    <div className={cx('px-3 pb-2 pt-1.5', wide && 'pb-[max(env(safe-area-inset-bottom),8px)]')}>
      <div className={panelClass(wide)}>
        <CategoryTabs slot={slot} progress={progress} onSlot={onSlot} />
        <div className="flex shrink-0 items-center gap-2.5 rounded-lg bg-room-panel p-1.5 text-room-ink ring-1 ring-room-line/70">
          <ProfileIcon id={focus} size={46} className={cx('shrink-0 rounded-full', !st.owned && 'opacity-50 grayscale')} />
          <div className="min-w-0 flex-1 leading-tight">
            <div className="truncate text-[13px] font-bold">{PROFILE_ICON_NAMES[focus]}</div>
            <div className="text-[10.5px] leading-[1.2] text-room-muted">{st.milestone ? `${st.milestone.name}: ${st.milestone.desc}` : 'Yours from the start'}</div>
            {st.bar ? (
              <ProgressBar small current={st.bar.current} target={st.bar.target} label={st.bar.label} className="mt-0.5" />
            ) : (
              <div className={cx('text-[10px] font-bold', st.owned ? 'text-emerald-500' : 'text-room-muted')}>{st.owned ? (focus === current ? `Next to ${profile.name}'s name` : 'Unlocked: tap to wear it') : st.ended ? 'This season has ended' : st.opens}</div>
            )}
          </div>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain rounded-lg p-1 scrollbar-none">
          <div className="grid grid-cols-[repeat(auto-fill,minmax(76px,1fr))] gap-1.5">
            {sorted.map((id) => {
              const owned = ownsIcon(id, progress);
              return (
                <DecorCard
                  key={id}
                  itemKey={id}
                  name={PROFILE_ICON_NAMES[id]}
                  status={{ ...status(id), tally: null }}
                  thumb={<ProfileIcon id={id} className="h-full rounded-full" />}
                  equipped={id === current}
                  focused={id === focus}
                  isNew={!isFreeIcon(id) && owned && !viewed.includes(id as DecorId)}
                  note={owned ? 'Yours' : undefined}
                  onClick={() => {
                    setFocus(id);
                    if (!owned) return feedback('tap');
                    feedback('select');
                    if (!isFreeIcon(id)) markViewed(id as DecorId);
                    setIcon(id);
                  }}
                />
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

function SpotPanel({ progress, slot, onSlot, onPreview, reveal, wide }: Props & { slot: DecorSlot }) {
  const who = progress.profile;
  const decor = useArcadeStore((s) => s.decor);
  const viewed = useArcadeStore((s) => s.viewedDecor);
  const setDecor = useArcadeStore((s) => s.setDecor);
  const markViewed = useArcadeStore((s) => s.markDecorViewed);
  const gridRef = useRef<HTMLDivElement>(null);
  /** The tile holding what's in a spot, if it has a drawer to open straight away. */
  const opening = (s: DecorSlot): Focus | null => {
    const id = decor[s] as ItemId | 'none' | null;
    if (!id || id === 'none') return null;
    const item = itemsFor(s, who).find((i) => i.ids.includes(id));
    return item && (item.ids.length > 1 || hasVariants(id)) ? { key: item.key, id } : null;
  };
  /** The tile whose details are showing, and which of its designs. */
  const [focus, setFocus] = useState<Focus | null>(() => opening(slot));

  useEffect(() => {
    setFocus(opening(slot));
    onPreview(null);
    if (gridRef.current) gridRef.current.scrollTop = 0;
    // Only the spot changing should reset the panel.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slot]);
  useEffect(() => () => onPreview(null), [onPreview]);

  // An unlock banner was tapped: open that item's details and scroll its card into view.
  // (Runs after the slot effect above, so the spot change doesn't wipe it.)
  const [glow, setGlow] = useState<string | null>(null);
  useEffect(() => {
    if (!reveal) return;
    const target = (ALANI_FLAVORS.some((f) => f.id === reveal.id) ? 'topper-cans' : reveal.id) as ItemId;
    const item = itemsFor(slot, who).find((i) => i.ids.includes(target));
    if (!item) return;
    setFocus({ key: item.key, id: target });
    if (isOwned(target, progress)) markViewed(statusId(target));
    setGlow(item.key);
    const raf = requestAnimationFrame(() => {
      gridRef.current?.querySelector(`[data-decor-item="${item.key}"]`)?.scrollIntoView({ block: 'center', behavior: 'smooth' });
    });
    const t = window.setTimeout(() => setGlow(null), 2400);
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(t);
    };
    // Only a new reveal request should run this.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reveal]);

  const open = (s: DecorSlot) => isSlotOpen(s, progress);
  const slotOpen = open(slot);
  /** A wide topper needs both TV spots open; everything else only needs this one. */
  const fits = (id: ItemId) => slotOpen && (!isWideTopper(id) || (open('topper') && open('topper2')));
  const category = CATEGORIES.find((c) => c.slots.includes(slot)) ?? CATEGORIES[0];
  const current: string | null = slot === 'wallString' && decor.wallString === 'none' ? null : decor[slot];

  const status = (id: ItemId): DecorStatus => decorStatus(statusId(id), progress);
  const owns = (id: ItemId) => isOwned(id, progress);
  const isNew = (id: ItemId) => owns(id) && !viewed.includes(statusId(id));
  /** How close a locked design is (holiday packs that are shut sort last). */
  const ratio = (id: ItemId) => {
    const s = status(id);
    return s.ended ? -2 : s.opens ? -1 : s.bar ? s.bar.current / s.bar.target : 0;
  };
  /** The design that stands for a tile: what's up here, else one you own, else the closest. */
  const lead = (item: GridItem): ItemId =>
    item.ids.find((id) => id === current) ?? item.ids.find(owns) ?? [...item.ids].sort((a, b) => ratio(b) - ratio(a))[0];

  const equip = (id: ItemId | null) => {
    let patch: Partial<DecorState>;
    if (isPosterSlot(slot)) patch = equipPoster(decor, slot, id as PosterId | null, id ? posterCopies(id as PosterId, progress) : 1);
    else if (isTopperSlot(slot)) patch = equipTopper(decor, slot, id as TopperId | null);
    else patch = { [slot]: slot === 'wallString' ? (id ?? 'none') : id };
    setDecor(patch);
  };

  /** Put a design up if it's yours and the spot is open; otherwise just try it on. */
  const show = (key: string, id: ItemId) => {
    setFocus({ key, id });
    if (owns(id)) markViewed(statusId(id));
    if (owns(id) && fits(id)) {
      feedback('select');
      onPreview(null);
      equip(id);
    } else {
      feedback('tap');
      onPreview({ slot, id });
      if (owns(id) && slotOpen && isWideTopper(id)) {
        const m = slotMilestone('topper2');
        toast(m ? `Needs TV Top Right: ${progressText(m, progress)}` : 'Needs TV Top Right first', { icon: 'lock' });
      }
    }
  };

  const tap = (item: GridItem) => {
    item.ids.filter(owns).forEach((id) => markViewed(statusId(id)));
    show(item.key, lead(item));
  };

  const clear = () => {
    feedback('select');
    setFocus(null);
    onPreview(null);
    equip(null);
  };

  const pickSlot = (s: DecorSlot) => {
    feedback('tap');
    onSlot(s);
  };

  // Owned first (catalog order), then locked with the closest to unlocking up front.
  const items = itemsFor(slot, who);
  const ownedAny = (item: GridItem) => item.ids.some(owns);
  const sorted = [...items.filter(ownedAny), ...items.filter((i) => !ownedAny(i)).sort((a, b) => ratio(lead(b)) - ratio(lead(a)))];

  /** The other spot this tile is already in. */
  const elsewhere = (item: GridItem) => {
    const group: readonly DecorSlot[] = isPosterSlot(slot) ? POSTER_SLOTS : isTopperSlot(slot) ? TOPPER_SLOTS : [];
    const other = group.find((s) => s !== slot && item.ids.includes(decor[s] as ItemId));
    if (other && isWideTopper(item.ids[0])) return 'Both spots';
    return other ? `On ${SLOT_LABELS[other]}` : undefined;
  };

  const note = (item: GridItem) => {
    const other = elsewhere(item);
    if (other) return other;
    if (item.key === 'topper-orchid' && ownedAny(item)) return plantOut('orchid') && orchidThirsty(garden.orchid, Date.now()) ? 'Thirsty 💧' : 'Plant';
    if (item.ids.length > 1) return `${item.ids.filter(owns).length}/${item.ids.length} yours`;
    if (hasVariants(item.key)) return 'Has options';
    if (isWideTopper(item.ids[0])) return ownedAny(item) && !open('topper2') ? 'Needs TV Top Right' : 'Both spots';
    return ownedAny(item) && !status(lead(item)).tally ? 'Yours' : undefined;
  };

  /** A family tile with something unlocked shows its count instead of one design's numbers. */
  const tileStatus = (item: GridItem): DecorStatus => {
    const s = status(lead(item));
    return item.ids.length > 1 && ownedAny(item) ? { ...s, owned: true, tally: null, bar: null, copyBadge: null } : s;
  };

  const flavors = shownFlavors(decor, progress);
  const garden = useArcadeStore((s) => s.garden);
  const plantOut = (plant: 'vase' | 'orchid') => plantsShown(visibleDecor(decor, progress), progress)[plant];
  const thumb = (id: ItemId) =>
    id === 'topper-cans' || id === 'topper-2' ? (
      <div className="h-full" style={{ aspectRatio: '1 / 1' }}>
        <TopperView id={id} flavors={flavors} lava={decor.lavaColor} badge={false} />
      </div>
    ) : (
      <DecorThumb id={id} />
    );

  const lock = slotOpen ? null : slotMilestone(slot);
  const focused = focus ? items.find((i) => i.key === focus.key) : undefined;

  return (
    <div className={cx('px-3 pb-2 pt-1.5', wide && 'pb-[max(env(safe-area-inset-bottom),8px)]')}>
      <div className={panelClass(wide)}>
        <CategoryTabs slot={slot} progress={progress} onSlot={onSlot} />

        {/* Which spot */}
        {category.slots.length > 1 && (
          <div className="flex shrink-0 gap-1" role="tablist" aria-label="Spots">
            {(category.slots as DecorSlot[]).map((s) => (
              <button
                key={s}
                type="button"
                role="tab"
                aria-selected={s === slot}
                onClick={() => pickSlot(s)}
                className={cx(
                  'flex h-7 min-w-0 flex-1 items-center justify-center gap-1 whitespace-nowrap rounded-full text-[10.5px] font-bold transition active:scale-95',
                  s === slot ? 'bg-white text-[#241a33]' : open(s) ? 'bg-white/10 text-white/85' : 'bg-white/5 text-white/45',
                )}
              >
                {!open(s) && <Icon name="lock" size={10} />}
                {SLOT_LABELS[s]}
              </button>
            ))}
          </div>
        )}

        {lock && (
          <div className="flex shrink-0 items-center gap-2 rounded-lg bg-[#ffd166]/15 px-2.5 py-1.5 text-white ring-1 ring-[#ffd166]/50">
            <Icon name="lock" size={16} className="shrink-0 text-[#ffd166]" />
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline justify-between gap-2 text-[11px] font-bold leading-tight">
                <span className="truncate">Spot opens: {lock.desc.toLowerCase()}</span>
                <span className="shrink-0 tabular-nums text-[#ffd166]">{progressText(lock, progress)}</span>
              </div>
              <ProgressBar small current={lock.value(progress)} target={lock.target} className="mt-1 [&>span]:bg-white/20" />
            </div>
          </div>
        )}

        {/* Everything that fits this spot */}
        <div ref={gridRef} className="min-h-0 flex-1 overflow-y-auto overscroll-contain rounded-lg p-1 scrollbar-none">
          <div className="grid grid-cols-[repeat(auto-fill,minmax(76px,1fr))] gap-1.5">
            <button
              type="button"
              onClick={clear}
              disabled={!slotOpen}
              aria-pressed={slotOpen && current === null}
              className={cx('flex min-w-0 flex-col rounded-lg bg-room-panel/95 p-1 text-center text-room-ink ring-1 transition active:scale-95 disabled:opacity-40', slotOpen && current === null ? 'ring-2 ring-room-accent' : 'ring-room-line/60')}
            >
              <span className="grid h-[50px] w-full place-items-center rounded border-2 border-dashed border-room-ink/30 text-room-muted">
                <Icon name="close" size={18} />
              </span>
              <span className="mt-0.5 text-[10px] font-bold leading-[1.1]">{slot === 'wallpaper' ? 'Off' : slot === 'wallString' ? 'Bare Wall' : 'Empty'}</span>
              <span className="mt-auto text-[9px] leading-[1.15] text-room-muted">{slot === 'wallpaper' ? 'Light / dark' : 'Nothing'}</span>
            </button>
            {sorted.map((item) => (
              <DecorCard
                key={item.key}
                itemKey={item.key}
                glow={glow === item.key}
                name={item.name}
                status={tileStatus(item)}
                thumb={thumb(lead(item))}
                equipped={fits(item.ids[0]) && item.ids.some((id) => id === current && owns(id))}
                focused={focus?.key === item.key}
                isNew={item.ids.some(isNew)}
                looks={item.ids.length}
                note={note(item)}
                onClick={() => tap(item)}
              />
            ))}
          </div>
        </div>

        {/* Details for the last tap */}
        {focus && focused && (
          <Details
            key={focused.key}
            name={focused.name}
            status={status(focus.id)}
            thumb={thumb(focus.id)}
            previewing={!(owns(focus.id) && fits(focus.id))}
            caption={focused.ids.length > 1 ? posterName(focus.id) : undefined}
            onClose={() => {
              setFocus(null);
              onPreview(null);
            }}
          >
            {focused.ids.length > 1 && (
              <Drawer label={`${focused.name} designs`}>
                {focused.ids.map((id) => (
                  <Variant key={id} name={posterName(id)} on={focus.id === id} checked={slotOpen && current === id && owns(id)} locked={!owns(id)} onClick={() => show(focused.key, id)}>
                    <DecorThumb id={id as DecorId} />
                  </Variant>
                ))}
              </Drawer>
            )}
            {focused.key === 'topper-cans' && owns('topper-cans') && (
              <Drawer label="Alani Nu flavors">
                {ALANI_FLAVORS.map((f) => {
                  const have = isOwned(f.id, progress);
                  const m = milestoneFor(f.id);
                  return (
                    <Variant
                      key={f.id}
                      name={f.name}
                      on={have && flavors.includes(f.id)}
                      locked={!have}
                      onClick={() => {
                        if (!have) {
                          feedback('invalid');
                          if (m) toast(`${f.name}: ${m.desc.toLowerCase()} (${progressText(m, progress)})`, { icon: 'lock' });
                          return;
                        }
                        markViewed(f.id);
                        const next = toggleFlavor(flavors, f.id);
                        if (next === flavors) toast('Keep one can showing, or pick Empty', { icon: 'info' });
                        else {
                          feedback('select');
                          setDecor({ alaniFlavors: next });
                        }
                      }}
                    >
                      <DecorThumb id={f.id} />
                    </Variant>
                  );
                })}
              </Drawer>
            )}
            {focused.key === 'hang-plant-shelf' && owns('hang-plant-shelf') && (
              <Drawer label="On the shelf">
                {(['orchid', 'vase'] as const).map((plant) => {
                  const id = plant === 'vase' ? 'topper-vase' : 'topper-orchid';
                  const have = owns(id);
                  return (
                    <Variant
                      key={plant}
                      name={plant === 'vase' ? 'Vase & Flowers' : 'Orchid'}
                      on={decor.shelfPlant === plant}
                      locked={!have}
                      onClick={() => {
                        if (!have) {
                          feedback('invalid');
                          const m = milestoneFor(id);
                          if (m) toast(`${m.name}: ${m.desc.toLowerCase()} (${progressText(m, progress)})`, { icon: 'lock' });
                          return;
                        }
                        feedback('select');
                        // Each plant is one object: moving it to the shelf takes it off the TV.
                        const patch: Partial<DecorState> = { shelfPlant: plant };
                        if (plant === 'vase') patch.vaseOnTv = false;
                        if (decor.topper === id) patch.topper = null;
                        if (decor.topper2 === id) patch.topper2 = null;
                        setDecor(patch);
                      }}
                    >
                      <div className="h-full" style={{ aspectRatio: '1 / 1' }}>
                        {plant === 'vase' ? <VaseThumbArt /> : <OrchidArt growth={40} />}
                      </div>
                    </Variant>
                  );
                })}
              </Drawer>
            )}
            {GARDEN_ITEMS.includes(focused.key) && (
              <div className="mt-2 space-y-2">
                {focused.key === 'hang-plant-shelf' && decor.shelfPlant === 'vase' && <FlowerShopCard owned={owns('topper-vase')} out={plantOut('vase')} compact />}
                {(focused.key === 'topper-orchid' || (focused.key === 'hang-plant-shelf' && decor.shelfPlant === 'orchid')) && <OrchidCard owned={owns('topper-orchid')} out={plantOut('orchid')} />}
              </div>
            )}
            {focused.key === 'topper-2' && owns('topper-2') && (
              <Drawer label="Lava lamp colors">
                {LAVA_COLORS.map((c) => (
                  <Variant
                    key={c.id}
                    name={c.name}
                    on={decor.lavaColor === c.id}
                    onClick={() => {
                      feedback('select');
                      setDecor({ lavaColor: c.id });
                    }}
                  >
                    <div className="h-full" style={{ aspectRatio: '1 / 1' }}>
                      <TopperArt id="topper-2" lava={c.id} />
                    </div>
                  </Variant>
                ))}
              </Drawer>
            )}
          </Details>
        )}
      </div>
    </div>
  );
}

/**
 * Name, how it's earned and progress. Items with variants get the pull-out
 * drawer instead; poster families keep a line underneath for the chosen design.
 */
function Details({ name, status, thumb, previewing, caption, onClose, children }: { name: string; status: DecorStatus; thumb: ReactNode; previewing: boolean; caption?: string; onClose: () => void; children?: ReactNode }) {
  const drawer = Array.isArray(children) ? children.find(Boolean) : children;
  const m = status.milestone;
  const other = status.ended ? 'This season has ended' : (status.opens ?? (status.owned && !status.tally ? 'Yours' : null));
  const progress = (
    <>
      {status.tally && <div className="text-[10px] font-bold text-emerald-500">{status.tally}</div>}
      {status.bar ? (
        <ProgressBar small current={status.bar.current} target={status.bar.target} label={status.copyBadge ? `Copy ${status.copyBadge.split('/')[1]} · ${status.bar.label}` : status.bar.label} className="mt-0.5" />
      ) : (
        other && <div className="text-[10px] font-bold text-room-muted">{other}</div>
      )}
    </>
  );
  const how = m && (
    <div className="line-clamp-2 text-[10.5px] leading-[1.2] text-room-muted">
      <span className="font-bold">{m.name}:</span> {m.desc}
    </div>
  );
  const tag = previewing && <span className="ml-1.5 rounded bg-[#ffd166] px-1 text-[9px] font-black uppercase text-[#3b2a00]">Preview</span>;
  return (
    <div className="relative flex shrink-0 flex-col gap-1 rounded-lg bg-room-panel p-1.5 text-room-ink ring-1 ring-room-line/70 animate-fade-up">
      <div className="flex items-stretch gap-2 pr-9">
        {drawer ? (
          <>
            <div className="flex w-[52px] shrink-0 flex-col items-center justify-center">
              <span className="flex h-[42px] justify-center">{thumb}</span>
              <span className="line-clamp-2 text-center text-[9px] font-bold leading-[1.1]">{previewing ? 'Preview' : name}</span>
            </div>
            {drawer}
          </>
        ) : (
          <>
            <span className="flex h-[52px] w-[46px] shrink-0 items-center justify-center overflow-hidden">{thumb}</span>
            <div className="min-w-0 flex-1 leading-tight">
              <div className="truncate text-[12px] font-bold">
                {name}
                {tag}
              </div>
              {how}
              {progress}
            </div>
          </>
        )}
      </div>
      {drawer && caption && (
        <div className="px-1 leading-tight">
          <div className="truncate text-[11px] font-bold">
            {caption}
            {m && <span className="font-normal text-room-muted"> · {m.desc}</span>}
          </div>
          {progress}
        </div>
      )}
      <button type="button" onClick={onClose} aria-label="Close details" className="absolute right-1.5 top-1.5 grid h-7 w-7 place-items-center rounded-full bg-room-ink/10">
        <Icon name="close" size={14} />
      </button>
    </div>
  );
}

/** The pull-out tray of variants that opens to the right of an item. */
function Drawer({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div role="group" aria-label={label} className="drawer-open flex min-w-0 flex-1 gap-1.5 overflow-x-auto rounded-lg border-2 border-room-accent/70 bg-black/30 p-1 scrollbar-none">
      {children}
    </div>
  );
}

function Variant({ name, on, checked = on, locked, onClick, children }: { name: string; on: boolean; checked?: boolean; locked?: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={on}
      aria-label={`${name}${locked ? ' (locked)' : ''}`}
      className={cx('flex w-[56px] shrink-0 flex-col items-center rounded-md bg-room-panel p-0.5 text-room-ink ring-1 active:scale-95', on ? 'ring-2 ring-room-accent' : 'ring-room-line/60')}
    >
      <span className="relative flex h-[38px] w-full justify-center">
        <span className={cx('h-full', locked && 'opacity-35 grayscale')}>{children}</span>
        {locked && (
          <span className="absolute inset-0 grid place-items-center">
            <Icon name="lock" size={14} />
          </span>
        )}
        {checked && !locked && (
          <span className="absolute -right-0.5 -top-0.5 grid h-3.5 w-3.5 place-items-center rounded-full bg-room-accent text-white">
            <Icon name="check" size={9} strokeWidth={3.5} />
          </span>
        )}
      </span>
      <span className="line-clamp-2 text-center text-[8.5px] font-bold leading-[1.05]">{name}</span>
    </button>
  );
}
