/**
 * Who's playing (v1.11). Four people share the app, each on their own device
 * (or two: a phone and an iPad keep separate saves, both signed in as the same
 * person). The profile lives inside the save itself, so backups, exports and
 * imports carry it along.
 *
 * To send something to one person:
 *   - a letter:       add `to: ['lynn']` to it in `letters.ts`
 *   - decor / trophy: add `audience: ['lynn']` to its milestone in `milestones.ts`
 *   - a front tape:   `pinned` below
 * Leave the list off and everyone gets it. An `admin` profile (Chris) sees
 * every decoration made for anyone; letters stay private to their reader.
 */
import type { GameId } from './gameIds';
import type { ProfileIconId } from './profileIcons';

export const PROFILE_IDS = ['kristee', 'chris', 'lynn', 'paula'] as const;
export type ProfileId = (typeof PROFILE_IDS)[number];
export const isProfileId = (v: unknown): v is ProfileId => typeof v === 'string' && (PROFILE_IDS as readonly string[]).includes(v);

export interface ProfileDef {
  id: ProfileId;
  /** Pre-filled on the sign-in screen; each person can change it. */
  defaultName: string;
  /** Icon until they choose one (always one of the free ones). */
  icon: ProfileIconId;
  color: string;
  /** Gets every decoration made for anybody. */
  admin?: boolean;
  /** This tape always sits first on the front shelf, and is in the VCR on day one. */
  pinned?: GameId;
  /** The taped-up note behind the logo. */
  logoNote: string;
}

export const PROFILES: Record<ProfileId, ProfileDef> = {
  kristee: { id: 'kristee', defaultName: 'Kristee', icon: 'icon-strawberry', color: '#ff4f8b', logoNote: 'Hi! Have fun tapping, I love you.' },
  chris: { id: 'chris', defaultName: 'Chris', icon: 'icon-bolt', color: '#3fa9f5', admin: true, logoNote: 'Hi! Have fun tapping, I love you.' },
  lynn: { id: 'lynn', defaultName: 'Lynn', icon: 'icon-tape', color: '#f2a531', logoNote: 'Hi Mom! Have fun tapping, I love you.' },
  paula: { id: 'paula', defaultName: 'Paula', icon: 'icon-tile', color: '#3fae7a', pinned: 'mahjong', logoNote: 'Hi! The table is set. Have fun!' },
};

export const NAME_MAX = 14;

/** What the save stores about its owner. `id` is null until someone signs in. */
export interface ProfileState {
  id: ProfileId | null;
  name: string;
  icon: ProfileIconId | null;
}

export const emptyProfile = (): ProfileState => ({ id: null, name: '', icon: null });

export const cleanName = (name: string): string => name.replace(/\s+/g, ' ').trim().slice(0, NAME_MAX);

export function profileName(p: ProfileState): string {
  return cleanName(p.name) || (p.id ? PROFILES[p.id].defaultName : '');
}

export type Audience = readonly ProfileId[];

/** Is something made for `audience` shown to this person? (No list = everyone.) */
export function isFor(audience: Audience | undefined, who: ProfileId | null | undefined): boolean {
  if (!audience) return true;
  if (!who) return false;
  return Boolean(PROFILES[who].admin) || audience.includes(who);
}
