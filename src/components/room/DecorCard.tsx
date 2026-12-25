/**
 * One decoration as a tile — used by the Decorate grid and the Trophies "Decor"
 * view — plus the thumbnail art and the "how far along am I?" numbers for it.
 */
import type { ReactNode } from 'react';
import { artManifest, isWideTopper } from '@/config/artManifest';
import { ALANI_FLAVORS, HANGERS, POSTERS, TOPPERS, WALLPAPERS, WALL_STRINGS, isOwned, milestoneFor, nextCopy, type DecorId, type ProgressSummary } from '@/config/decorCatalog';
import { milestoneDone, progressText, seasonMissed, seasonOpens, tallyText, type Milestone } from '@/config/milestones';
import { ProfileIcon } from '@/components/ProfileIcon';
import { PROFILE_ICON_IDS, type ProfileIconId } from '@/config/profileIcons';
import { ArtSlot } from '@/components/ArtSlot';
import { AlaniCanArt, PosterArt, TopperArt, WallStringArt } from '@/components/fallbacks/RoomArt';
import { HangerArt } from '@/components/fallbacks/HangersArt';
import { WallpaperArt } from '@/components/fallbacks/Wallpapers';
import { Icon } from '@/components/ui/Icon';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { useArcadeStore } from '@/store/useArcadeStore';
import { cx, formatNumber } from '@/utils/format';

/** A decoration's artwork at thumbnail size (fills its parent's height). */
export function DecorThumb({ id }: { id: DecorId }) {
  const lavaColor = useArcadeStore((s) => s.decor.lavaColor);
  if ((PROFILE_ICON_IDS as readonly string[]).includes(id)) return <ProfileIcon id={id as ProfileIconId} className="h-full rounded-full" />;
  if (POSTERS.some((p) => p.id === id)) {
    const key = id as (typeof POSTERS)[number]['id'];
    return <ArtSlot art={artManifest.room.posters[key]} fallback={<PosterArt id={key} />} badge={false} className="h-full" />;
  }
  if (ALANI_FLAVORS.some((f) => f.id === id)) {
    const key = id as (typeof ALANI_FLAVORS)[number]['id'];
    return <ArtSlot art={artManifest.room.cans[key]} fallback={<AlaniCanArt id={key} />} badge={false} fit="contain" className="h-full" />;
  }
  if (TOPPERS.some((t) => t.id === id)) {
    const key = id as Exclude<(typeof TOPPERS)[number]['id'], 'topper-cans'>;
    const art = key === 'topper-2' ? artManifest.lava[lavaColor] : artManifest.room.toppers[key];
    // A wide (2:1) topper sits letterboxed in the same square as the rest.
    if (isWideTopper(key)) {
      return (
        <div className="flex h-full items-center" style={{ aspectRatio: '1 / 1' }}>
          <ArtSlot art={art} fallback={<TopperArt id={key} />} badge={false} fit="contain" className="w-full" />
        </div>
      );
    }
    return <ArtSlot art={art} fallback={<TopperArt id={key} lava={lavaColor} />} badge={false} fit="contain" className="h-full" />;
  }
  if (WALL_STRINGS.some((w) => w.id === id)) {
    return (
      <div className="h-full" style={{ aspectRatio: '4 / 3' }}>
        <WallStringArt id={id as (typeof WALL_STRINGS)[number]['id']} />
      </div>
    );
  }
  if (WALLPAPERS.some((w) => w.id === id)) {
    const key = id as (typeof WALLPAPERS)[number]['id'];
    return (
      <div className="relative h-full overflow-hidden rounded" style={{ aspectRatio: '4 / 3' }}>
        <ArtSlot art={artManifest.room.wallpapers[key]} fallback={<WallpaperArt id={key} scale={0.36} />} badge={false} fill />
      </div>
    );
  }
  const key = id as (typeof HANGERS)[number]['id'];
  // The Christmas countdown shows a live number, so it is always drawn in code.
  if (key === 'hang-xmas-countdown-26') return <div className="h-full" style={{ aspectRatio: '1 / 1' }}><HangerArt id={key} /></div>;
  // The plant shelf holds a live plant, so it is drawn in code too.
  if (key === 'hang-plant-shelf') return <div className="h-full" style={{ aspectRatio: '6 / 5' }}><HangerArt id={key} /></div>;
  return <ArtSlot art={artManifest.room.hangers[key]} fallback={<HangerArt id={key} />} badge={false} fit="contain" className="h-full" />;
}

export interface DecorStatus {
  owned: boolean;
  /** The milestone itself is done. */
  earned: boolean;
  /** `Times completed: 40`, once earned. */
  tally: string | null;
  milestone: Milestone | undefined;
  /** Locked holiday decor whose season has ended. */
  ended: boolean;
  /** Locked holiday decor whose pack hasn't opened yet, e.g. `Opens Jan 1`. */
  opens: string | null;
  /** Progress toward unlocking (locked) or toward the next poster copy (owned posters). */
  bar: { current: number; target: number; label: string } | null;
  /** `1/2`: copies held / the copy being worked on (posters only). */
  copyBadge: string | null;
}

export function decorStatus(id: DecorId, p: ProgressSummary): DecorStatus {
  const milestone = milestoneFor(id);
  const owned = isOwned(id, p);
  const earned = Boolean(milestone) && milestoneDone(milestone!, p);
  const tally = earned ? tallyText(milestone!, p) : null;
  if (!milestone) return { owned, earned, tally, milestone, ended: false, opens: null, bar: null, copyBadge: null };
  if (!owned) {
    const ended = seasonMissed(milestone, p);
    const opens = seasonOpens(milestone, p);
    const current = Math.min(milestone.value(p), milestone.target);
    return { owned, earned, tally, milestone, ended, opens, bar: ended || opens ? null : { current, target: milestone.target, label: progressText(milestone, p) }, copyBadge: null };
  }
  const copy = POSTERS.some((x) => x.id === id) ? nextCopy(id as (typeof POSTERS)[number]['id'], p) : null;
  return {
    owned,
    earned,
    tally,
    milestone,
    ended: false,
    opens: null,
    bar: copy ? { current: copy.current, target: copy.target, label: `${formatNumber(copy.current)}/${formatNumber(copy.target)} ${copy.unit}` } : null,
    copyBadge: copy ? `${copy.have}/${copy.have + 1}` : null,
  };
}

export function DecorCard({
  name,
  status,
  thumb,
  equipped,
  focused,
  isNew,
  note,
  looks,
  itemKey,
  glow,
  onClick,
}: {
  name: string;
  status: DecorStatus;
  thumb: ReactNode;
  equipped?: boolean;
  focused?: boolean;
  isNew?: boolean;
  /** Line shown when there is no progress bar (e.g. "On Front Left"). */
  note?: string;
  /** How many designs sit behind this card (shown when more than one). */
  looks?: number;
  /** Grid key, so the panel can scroll a card into view (unlock banners). */
  itemKey?: string;
  /** Pulse once to say "this is the one you just unlocked". */
  glow?: boolean;
  onClick: () => void;
}) {
  const locked = !status.owned;
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`${name}${locked ? `, locked${status.milestone ? `: ${status.milestone.desc}` : ''}` : equipped ? ', showing' : ''}`}
      aria-pressed={equipped}
      data-equipped={equipped}
      data-decor-item={itemKey}
      className={cx(
        'relative flex min-w-0 flex-col rounded-lg bg-room-panel/95 p-1 text-center text-room-ink ring-1 transition active:scale-95',
        equipped ? 'ring-2 ring-room-accent' : focused ? 'ring-2 ring-[#ffd166]' : 'ring-room-line/60',
        glow && 'animate-hint',
      )}
    >
      <span className="relative flex h-[50px] w-full justify-center overflow-hidden rounded">
        <span className={cx('flex h-full max-w-full justify-center overflow-hidden', locked && 'opacity-45 grayscale')}>{thumb}</span>
        {looks !== undefined && looks > 1 && <span className="absolute bottom-0 left-0 rounded-tr-md bg-black/70 px-1 text-[8px] font-black uppercase leading-[14px] text-white">{looks} looks</span>}
        {locked && (
          <span className="absolute bottom-0 right-0 grid h-4 w-4 place-items-center rounded-tl-md bg-black/70 text-white">
            <Icon name="lock" size={10} />
          </span>
        )}
      </span>
      {equipped && (
        <span className="absolute -right-1 -top-1 grid h-4 w-4 place-items-center rounded-full bg-room-accent text-white">
          <Icon name="check" size={10} strokeWidth={3.5} />
        </span>
      )}
      {status.copyBadge && !equipped && <span className="absolute -right-1 -top-1 rounded-full bg-[#ffd166] px-1 text-[9px] font-black leading-[14px] text-[#3b2a00]">{status.copyBadge}</span>}
      {status.copyBadge && equipped && <span className="absolute right-2.5 -top-1 rounded-full bg-[#ffd166] px-1 text-[9px] font-black leading-[14px] text-[#3b2a00]">{status.copyBadge}</span>}
      {isNew && <span className="absolute -left-1 -top-1 rounded-full bg-emerald-500 px-1 text-[8px] font-black uppercase leading-[14px] text-white">New</span>}
      <span className="mt-0.5 line-clamp-3 min-h-[22px] text-[10px] font-bold leading-[1.1]">{name}</span>
      <span className="mt-auto block w-full">
        {status.tally && (
          // Two tidy lines on a narrow tile: "Times completed" over the number.
          <span className="block text-emerald-500">
            {status.tally.split(': ').map((part, i) => (
              <span key={i} className={cx('block font-bold leading-[1.15]', i === 0 ? 'text-[7.5px] tracking-tight' : 'text-[10px] tabular-nums')}>
                {part}
              </span>
            ))}
          </span>
        )}
        {status.bar ? (
          <ProgressBar small current={status.bar.current} target={status.bar.target} label={status.bar.label} className="w-full" />
        ) : (
          // A finished tile only needs a note when it says something the tally doesn't.
          (!status.tally || note) && <span className="block truncate text-[9px] leading-[1.15] text-room-muted">{status.ended ? 'Season over' : (status.opens ?? note)}</span>
        )}
      </span>
    </button>
  );
}
