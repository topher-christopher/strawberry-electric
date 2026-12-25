import { ArtSlot } from '@/components/ArtSlot';
import { artManifest } from '@/config/artManifest';
import { PROFILE_ICON_NAMES, type ProfileIconId } from '@/config/profileIcons';
import { profileIconUri } from '@/components/fallbacks/profileIconArt';

/** A round profile badge. Custom art (`public/assets/room/icons/<id>.png`) wins over the drawing. */
export function ProfileIcon({ id, size, className }: { id: ProfileIconId; size?: number; className?: string }) {
  return (
    <ArtSlot
      art={artManifest.room.icons[id]}
      fallback={<img src={profileIconUri(id)} alt="" draggable={false} className="h-full w-full select-none" />}
      alt={PROFILE_ICON_NAMES[id]}
      badge={false}
      className={className ?? 'shrink-0 rounded-full'}
      style={size ? { width: size, height: size } : undefined}
    />
  );
}
