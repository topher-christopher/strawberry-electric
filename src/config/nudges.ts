/**
 * Little home-screen nudges ("just 1 more win to unlock …") built from the same
 * derived progress the trophies use — nothing stored. `nudgesFor()` lists every
 * candidate with a weight; `pickNudge()` chooses one at random, favouring the
 * ones that are closest to paying off.
 */
import { collectiblesFor, type DecorKind } from './decorCatalog';
import { PLAYABLE_IDS as GAME_IDS } from './gameIds';
import { DAILY_TAPES, dailyLineup } from '@/utils/daily';
import { getGame } from './gamesRegistry';
import { MILESTONES, milestoneDone, seasonMissed, seasonOpens, type Milestone } from './milestones';
import { isFor } from './profiles';
import type { ProgressSummary } from './progress';

export interface Nudge {
  /** Stable, so the same message isn't shown twice in a row. */
  id: string;
  text: string;
  /** What a tap does. */
  action: 'trophies' | 'daily' | null;
  kind: 'close' | 'tip';
  weight: number;
}

const KIND_NOUN: Record<DecorKind, string> = {
  poster: 'poster',
  topper: 'TV topper',
  alani: 'can',
  string: 'wall string',
  wallpaper: 'wallpaper',
  hanger: 'wall hanger',
  icon: 'profile icon',
};

/** "the Oh Boy, 3 AM poster" — what finishing the milestone gives. */
function rewardLabel(m: Milestone, collectibles: ReturnType<typeof collectiblesFor>): string {
  if (m.slots?.length) return `the ${m.name} spot`;
  const found = m.rewards.map((r) => collectibles.find((c) => c.id === r)).filter((c) => c !== undefined);
  if (found.length === 0) return `the ${m.name} trophy`;
  const first = found[0]!;
  const label = `${first.name} ${KIND_NOUN[first.kind]}`;
  return found.length > 1 ? `the ${label} + ${found.length - 1} more` : `the ${label}`;
}

const singular = (unit: string) => unit.replace(/s$/, '');
const list = (items: string[]) => (items.length <= 2 ? items.join(' and ') : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`);

/** How far away a milestone has to be (in its own units) to be worth mentioning. */
function reach(m: Milestone): number {
  if (m.unit === 'days' || m.unit === 'weekend days') return 2;
  return Math.min(10, Math.max(2, Math.ceil(m.target * 0.1)));
}

function closeNudge(m: Milestone, p: ProgressSummary, collectibles: ReturnType<typeof collectiblesFor>): Nudge | null {
  if (milestoneDone(m, p) || seasonMissed(m, p) || seasonOpens(m, p)) return null;
  // The sticky note on the TV already says there's a present.
  if (m.unit === 'presents') return null;
  const remaining = m.target - m.value(p);
  if (remaining <= 0) return null;
  const R = rewardLabel(m, collectibles);
  const weight = 1 + (2 * (m.target - remaining)) / m.target + (remaining === 1 ? 1.5 : 0);
  const make = (text: string, action: Nudge['action'] = 'trophies'): Nudge => ({ id: `close:${m.id}`, text, action, kind: 'close', weight });

  // Goals over a set: name the tape(s) that are missing.
  if (m.needs) {
    const missing = m.needs.missing(p);
    const daily = m.unit === '9/9 days';
    if (missing.length === 0 || (daily && remaining > 1)) return null;
    // "Any 9 tapes" goals: more tapes could count than are needed, so suggest the closest ones.
    if (!daily && missing.length > remaining) {
      if (remaining > 2) return null;
      const more = remaining === 1 ? '1 more tape' : `${remaining} more tapes`;
      return make(`${m.needs.verb} ${more} (like ${missing.slice(0, 2).join(' or ')}) to unlock ${R}!`);
    }
    if (missing.length > 2) return null;
    return make(`${m.needs.verb} ${list(missing)} to unlock ${R}!`, daily ? 'daily' : 'trophies');
  }
  // "best"-style records (streaks, win streaks) don't have a tidy "N more".
  if (m.best) return null;
  if (remaining > reach(m)) return null;

  if (m.unit === 'days') {
    if (remaining === 1) return make(p.playedToday ? `Come back tomorrow to unlock ${R}!` : `Play a game today to unlock ${R}!`);
    return make(`${remaining} more days of play to unlock ${R}!`);
  }
  if (m.unit === 'times' || m.unit === 'modes' || m.unit === 'records') return make(`${m.name}: ${remaining} to go for ${R}!`);
  const unit = remaining === 1 ? singular(m.unit) : m.unit;
  return make(`Just ${remaining === 1 ? '1' : remaining} more ${unit} to unlock ${R}!`);
}

function tips(p: ProgressSummary): Nudge[] {
  const out: Nudge[] = [{ id: 'tip:trophies', text: "Tap the trophy to see what you're closest to unlocking!", action: 'trophies', kind: 'tip', weight: 0.25 }];
  const left = dailyLineup(p.today).filter((id) => !p.dailyToday.includes(id)).length;
  if (left > 0) {
    out.push({
      id: 'tip:daily',
      text: left === DAILY_TAPES ? "Today's Daily Tapes are ready — keep that streak going!" : `${left} Daily Tape${left === 1 ? '' : 's'} left today — tap 🔥 to jump in!`,
      action: 'daily',
      kind: 'tip',
      weight: 0.35,
    });
  }
  const fresh = GAME_IDS.filter((id) => p.games[id].plays === 0);
  if (fresh.length && p.totalPlays > 5) out.push({ id: 'tip:fresh', text: `You haven't tried ${getGame(fresh[0]).shortTitle} yet — pop the tape in!`, action: null, kind: 'tip', weight: 0.3 });
  return out;
}

/** Every nudge that makes sense right now, with weights. */
export function nudgesFor(p: ProgressSummary): Nudge[] {
  const collectibles = collectiblesFor(p.profile);
  const close = MILESTONES.filter((m) => isFor(m.audience, p.profile)).map((m) => closeNudge(m, p, collectibles)).filter((n): n is Nudge => n !== null);
  return [...close, ...tips(p)];
}

/** A weighted-random pick that skips `avoid` (what she saw last), or null if there's nothing to say. */
export function pickNudge(options: Nudge[], avoid: string | null = null, rand: () => number = Math.random): Nudge | null {
  const pool = options.length > 1 ? options.filter((n) => n.id !== avoid) : options;
  const total = pool.reduce((sum, n) => sum + n.weight, 0);
  if (total <= 0) return null;
  let at = rand() * total;
  for (const n of pool) {
    at -= n.weight;
    if (at <= 0) return n;
  }
  return pool[pool.length - 1] ?? null;
}
