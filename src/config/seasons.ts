/**
 * Limited holiday packs. Each is its own set of milestones that only count play
 * inside its dates; anything earned is kept for good. Add next year's pack here
 * (and its milestones in `milestones.ts`).
 */
export interface Season {
  name: string;
  /** First and last day, `YYYY-MM-DD`, both included. */
  start: string;
  end: string;
}

export const SEASONS = {
  'xmas-2026': { name: 'Christmas 2026', start: '2026-11-15', end: '2027-01-01' },
  'newyear-2027': { name: "New Year's 2027", start: '2026-12-25', end: '2027-01-31' },
} satisfies Record<string, Season>;

export type SeasonId = keyof typeof SEASONS;
export const SEASON_IDS = Object.keys(SEASONS) as SeasonId[];

export type SeasonState = 'upcoming' | 'live' | 'over';

/** `today` and the season dates are all `YYYY-MM-DD`, so they compare as text. */
export function seasonState(id: SeasonId, today: string): SeasonState {
  const s = SEASONS[id];
  return today < s.start ? 'upcoming' : today > s.end ? 'over' : 'live';
}

const daysBetween = (from: string, to: string) => {
  const at = (key: string) => {
    const [y, m, d] = key.split('-').map(Number);
    return Date.UTC(y, m - 1, d);
  };
  return Math.max(0, Math.round((at(to) - at(from)) / 86_400_000));
};

/** Whole days after `today` until the season's last day (0 = ends today). */
export function seasonDaysLeft(id: SeasonId, today: string): number {
  return daysBetween(today, SEASONS[id].end);
}

/** Whole days from `today` until the season opens (0 once it has). */
export function seasonDaysUntil(id: SeasonId, today: string): number {
  return daysBetween(today, SEASONS[id].start);
}

/** `Jan 1` */
export function seasonDay(key: string): string {
  return new Date(`${key}T12:00:00`).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}
