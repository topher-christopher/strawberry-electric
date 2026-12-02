/**
 * Limited holiday packs. Each is its own set of milestones that only count play
 * inside its dates; anything earned is kept for good. Add next year's pack here
 * (and its milestones in `milestones.ts`).
 *
 * Holiday decor carries its year so a later Christmas can add its own: ids end in the
 * two-digit year (`topper-snowglobe-26`) and names say it (`Snow Globe '26`). Older
 * ids that predate the rule keep their ids (they are saved in the room) but their
 * names carry the year too.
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

// TODO — Fourth of July pack (waiting until closer to the Fourth of July to reveal).
// Plan: a short season around July 4 with a few "Bad Day to Be a Hot Dog" designs
// (poster, topper, maybe a string/hanger), each id ending `-27`. Uncomment, add its
// milestones in `milestones.ts` and its art ids in `artManifest.ts` when it's time:
//   'july4-2027': { name: 'Fourth of July 2027', start: '2027-06-27', end: '2027-07-07' },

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

/** Days from `today` (`YYYY-MM-DD`) until the next Christmas Day (0 on the day itself). */
export function daysUntilChristmas(today: string): number {
  const year = Number(today.slice(0, 4));
  return daysBetween(today, today > `${year}-12-25` ? `${year + 1}-12-25` : `${year}-12-25`);
}

/** `Jan 1` */
export function seasonDay(key: string): string {
  return new Date(`${key}T12:00:00`).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}
