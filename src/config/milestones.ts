/**
 * Milestones (the 🏆 sheet) — the single source of truth for what unlocks what.
 *
 * Every decoration and every room spot is a reward of exactly one milestone.
 * Like all unlocks they are *derived* from lifetime stats, never stored, so the
 * counters keep climbing after a milestone is done (which is also how extra
 * poster copies are earned).
 *
 * Pacing (v1.5): a first 10–15 minute session opens one spot and one poster
 * (the hook); after that everything is a grind, sized for a heavy player of
 * roughly 30 games a day:
 *   first week     tune-in, the first few day-count goals, the middle spots
 *   first month    300 games, 14–35 days, the first per-tape fans/tricks
 *   2–3 months     1,000 wins, 90 days, most masters and warm-up beats
 *   4–6+ months    5,000 games, 600 Daily Tapes, 1,200 no-hint wins
 * Holiday packs are the exception: short, time-limited and kept easy on purpose.
 * Adding a decoration later? Hang it on a counter she has not reached yet.
 */
import { BIG_POP, BIG_SHIFT, CHAIN_STREAK, LOOP_SHOW, QUICK_WIN_SECONDS, type FeatId } from './feats';
import { GAME_IDS, PLAYABLE_IDS, type GameId } from './gameIds';
import { GAME_MODES, WARMUP_RUNS } from './gameModes';
import { getGame } from './gamesRegistry';
import { BINGE_GAMES, REGULAR_PLAYS, type ProgressSummary, type SeasonProgress } from './progress';
import { isFor, type Audience, type ProfileId } from './profiles';
import { SEASONS, seasonDay, seasonState, type SeasonId } from './seasons';
import type { DecorId, DecorSlot } from './decorCatalog';
import { DAILY_TAPES, dailyLineup } from '@/utils/daily';

export type MilestoneGroup = 'upgrade' | 'couch' | 'wins' | 'streak' | 'daily' | 'skill' | 'holiday' | 'personal' | 'game';

export const GROUP_TITLES: Record<MilestoneGroup, string> = {
  upgrade: 'Room spots',
  couch: 'Couch time',
  wins: 'Winning',
  streak: 'Day streaks',
  daily: 'Daily Tapes',
  skill: 'Skill',
  holiday: 'Holidays',
  personal: 'Made for you',
  game: 'Game by game',
};

export interface Milestone {
  id: string;
  name: string;
  desc: string;
  emoji: string;
  group: MilestoneGroup;
  target: number;
  /** What the numbers count, e.g. `games` → "3/10 games". */
  unit: string;
  /** Lifetime counter — never capped, so it keeps counting after completion. */
  value: (p: ProgressSummary) => number;
  /** Extra progress needed for each further poster copy (defaults to `target`). */
  repeat?: number;
  /** The most the counter can ever reach, when it has a ceiling. */
  cap?: number;
  /** For goals over a set ("on 9 different tapes"): how many full times it's been done. */
  times?: (p: ProgressSummary) => number;
  /** The counter is a record (a streak, a spread of modes), not a count of repeats. */
  best?: boolean;
  /** Limited holiday pack: only counts play inside the season. */
  season?: SeasonId;
  /** Only these people have it (Chris, the admin, always does). No list = everyone. */
  audience?: Audience;
  rewards: DecorId[];
  /** Extra line under the progress bar while unfinished. */
  detail?: (p: ProgressSummary) => string;
  /**
   * For goals spread over a set (tapes, modes, today's Dailies): what's still missing,
   * so the sheet can say exactly what's left. `verb` finishes the sentence
   * "… to unlock": e.g. `Win on` + `Sudoku`.
   */
  needs?: { verb: string; missing: (p: ProgressSummary) => string[] };
  /** Room spots this milestone opens (room upgrades only). */
  slots?: DecorSlot[];
  game?: GameId;
}

const n = (v: number) => v.toLocaleString('en-US');
const atLeast = (list: number[], min: number) => list.reduce((c, v) => c + (v >= min ? 1 : 0), 0);

const tapeName = (id: GameId) => getGame(id).shortTitle;
/** Tapes (by display name) that haven't reached `min` on this counter yet, most-played first. */
const tapesLacking = (pick: (g: ProgressSummary['games'][GameId]) => number, min = 1) => (p: ProgressSummary) =>
  PLAYABLE_IDS.filter((id) => pick(p.games[id]) < min)
    .sort((a, b) => p.games[b].plays - p.games[a].plays)
    .map(tapeName);
/** Tapes on today's Daily lineup whose Daily Tape isn't finished yet. */
const dailiesLeft = (p: ProgressSummary) => dailyLineup(p.today).filter((id) => !p.dailyToday.includes(id)).map(tapeName);

type Draft = Omit<Milestone, 'rewards' | 'group'> & { rewards?: DecorId[] };
const group = (g: MilestoneGroup, list: Draft[]): Milestone[] => list.map((m) => ({ ...m, rewards: m.rewards ?? [], group: g }));

/** `[id, name, emoji, target, description, ...rewards]` — the common "count N of something" milestone. */
type Row = [id: string, name: string, emoji: string, target: number, desc: string, ...rewards: DecorId[]];
const counted = (value: (p: ProgressSummary) => number, unit: string, rows: Row[], extra: Partial<Draft> = {}): Draft[] =>
  rows.map(([id, name, emoji, target, desc, ...rewards]) => ({ id, name, emoji, target, desc, rewards, value, unit, ...extra }));

const plays = (p: ProgressSummary) => p.totalPlays;
const hasVase = (p: ProgressSummary) => p.presents.includes('vase');
const wins = (p: ProgressSummary) => p.totalWins;
const days = (p: ProgressSummary) => p.daysPlayed;
const streak = (p: ProgressSummary) => p.bestDayStreak;
const dailies = (p: ProgressSummary) => p.dailyPlayed;
const sweeps = (p: ProgressSummary) => p.sweeps;
const records = (p: ProgressSummary) => p.newHighScores;
const solo = (p: ProgressSummary) => p.hintFreeWins;
const pure = (p: ProgressSummary) => p.pureWins;
const bestDay = (p: ProgressSummary) => `Best day so far: ${n(Math.max(0, ...p.dailyTotals))}`;
const bestTape = (p: ProgressSummary) => `Best tape so far: ${n(Math.max(0, ...p.dailyBests))}`;
const bigDays = (min: number) => (p: ProgressSummary) => atLeast(p.dailyTotals, min);
/**
 * Goals over the whole collection ask for any nine tapes (it was "all 9" when
 * there were nine). New tapes therefore never take back something already
 * earned, and the extra tapes simply give more ways to get there.
 */
const SET = 9;
/** Tapes there are (the most a set goal's counter can reach). */
const TAPES = GAME_IDS.length;
/** Mode Hopper stays at the 27 modes it asked for in v1.5 (it counts modes won on any tape). */
const MODE_SET = 27;
/** The ninth-best tape decides how many full rounds of a set goal are complete. */
const everyTape = (pick: (g: ProgressSummary['games'][GameId]) => number) => (p: ProgressSummary) =>
  GAME_IDS.map((id) => pick(p.games[id])).sort((a, b) => b - a)[SET - 1] ?? 0;

/* ------------------------------------------------------------------ */
/* Room spots, roughly in the order they open                          */
/* ------------------------------------------------------------------ */

function upgrade(id: string, name: string, slot: DecorSlot, target: number, unit: 'games' | 'days'): Draft {
  return {
    id,
    name,
    emoji: '🔧',
    target,
    unit,
    value: unit === 'games' ? plays : days,
    desc: unit === 'games' ? `Play ${n(target)} game${target === 1 ? '' : 's'}` : `Play on ${n(target)} different days`,
    slots: [slot],
  };
}

const UPGRADES = group('upgrade', [
  upgrade('slot-poster-left', 'Front Left Poster', 'posterLeft', 1, 'games'),
  upgrade('slot-topper-1', 'TV Top Left', 'topper', 15, 'games'),
  upgrade('slot-poster-right', 'Front Right Poster', 'posterRight', 10, 'days'),
  upgrade('slot-wallpaper', 'Wallpaper', 'wallpaper', 150, 'games'),
  upgrade('slot-hanger', 'Wall Hanger', 'hanger', 400, 'games'),
  upgrade('slot-string', 'Wall String', 'wallString', 30, 'days'),
  upgrade('slot-topper-2', 'TV Top Right', 'topper2', 800, 'games'),
  upgrade('slot-poster-back-left', 'Back Left Poster', 'posterLeft2', 75, 'days'),
  upgrade('slot-poster-back-right', 'Back Right Poster', 'posterRight2', 2000, 'games'),
]);

/* ------------------------------------------------------------------ */
/* All-games milestones                                                */
/* ------------------------------------------------------------------ */

const COUCH = group('couch', [
  ...counted(plays, 'games', [['pressed-play', 'Pressed Play', '📼', 2, 'Play 2 games', 'poster-right-1']], { repeat: 500 }),
  ...counted((p) => p.gamesPlayed, 'tapes', [['snack-break', 'Snack Break', '🥤', SET, `Try ${SET} different tapes`, 'alani-pink-slush']], { cap: TAPES, times: everyTape((g) => g.plays), needs: { verb: 'Try', missing: tapesLacking((g) => g.plays) } }),
  ...counted(plays, 'games', [['tune-in', 'Tune In', '📻', 15, 'Play 15 games', 'topper-1']]),
  ...counted(days, 'days', [['home-sweet-home', 'Home Sweet Home', '🏠', 14, 'Play on 14 different days', 'wp-lavender']]),
  ...counted((p) => p.doubleDays, 'days', [['double-feature', 'Double Feature', '🎞️', 30, 'Play 2 different tapes in one day, on 30 days', 'poster-baby-goats']]),
  ...counted(days, 'days', [['first-snow', 'First Snow', '❄️', 21, 'Play on 21 different days', 'snowflakes']]),
  ...counted(plays, 'games', [['clocked-in', 'Clocked In', '🕰️', 500, 'Play 500 games', 'hang-clock']]),
  ...counted(days, 'days', [['memory-lane', 'Memory Lane', '🖼️', 40, 'Play on 40 different days', 'photos']]),
  ...counted(days, 'days', [['book-club', 'Book Club', '📚', 60, 'Play on 60 different days', 'poster-slaughterhouse']]),
  ...counted((p) => p.weekendDays, 'weekend days', [['weekend-rental', 'Weekend Rental', '🏖️', 36, 'Play on 36 Saturdays or Sundays', 'topper-haystack']]),
  ...counted((p) => p.bingeDays, 'days', [['binge-watcher', 'Binge Watcher', '🍿', 25, `Play ${BINGE_GAMES} games in one day, on 25 days`, 'wp-wood']]),
  ...counted((p) => p.regularTapes, 'tapes', [['channel-surfer', 'Channel Surfer', '📺', SET, `Play ${SET} different tapes ${REGULAR_PLAYS} times each`, 'hang-disco']], {
    cap: TAPES,
    times: everyTape((g) => Math.floor(g.plays / REGULAR_PLAYS)),
    needs: { verb: 'Keep playing', missing: (p) => PLAYABLE_IDS.filter((id) => p.games[id].plays < REGULAR_PLAYS).map((id) => `${tapeName(id)} (${p.games[id].plays}/${REGULAR_PLAYS})`) },
  }),
  ...counted((p) => p.latePlays, 'late games', [['night-owl', 'Past Your Bedtime', '🦉', 10, 'Play 10 games between midnight and 4am', 'icon-moon']]),
  ...counted(days, 'days', [['lift-off', 'Lift Off', '🚀', 10, 'Play on 10 different days', 'icon-rocket']]),
  ...counted((p) => p.latePlays, 'late games', [['late-show', 'The Late Show', '🌙', 100, 'Play 100 games between midnight and 4am', 'poster-twilight']]),
  ...counted((p) => p.latePlays, 'late games', [['midnight-snack', 'Midnight Snack', '🍔', 250, 'Play 250 games between midnight and 4am', 'poster-sb-patrick']]),
  ...counted(days, 'days', [['flower-power', 'Flower Power', '🌺', 75, 'Play on 75 different days', 'wp-flowers']]),
  // v1.8 living decor: the orchid is the first plant; the vase opens the Flower Shop.
  ...counted(days, 'days', [['green-thumb', 'Green Thumb', '🪴', 24, 'Play on 24 different days (your first plant: an orchid)', 'topper-orchid']]),
  // v1.12: everybody gets the vase as a present (650 wins, the old goal, still counts for anyone who got there).
  ...counted((p) => (hasVase(p) || p.totalWins >= 650 ? 1 : 0), 'presents', [['fresh-cut', 'Fresh Cut', '💐', 1, 'Open the present in your mail (a vase, and flowers to earn for it)', 'topper-vase']], { cap: 1 }),
  ...counted(days, 'days', [['stick-season', 'Stick Season', '🍂', 150, 'Play on 150 different days', 'poster-noah-kahn']]),
  ...counted(days, 'days', [['rainbow-road', 'Rainbow Road', '🌈', 180, 'Play on 180 different days', 'poster-mario-kart']]),
  ...counted(plays, 'games', [['flower-cup', 'Flower Cup', '🌼', 3000, 'Play 3,000 games', 'topper-waluigi']]),
  ...counted(plays, 'games', [
    ['couch-legend', 'Couch Legend', '🛋️', 2000, 'Play 2,000 games', 'poster-jurassic-amber'],
    ['syndication', 'In Syndication', '📡', 4000, 'Play 4,000 games'],
    ['grand-rewind', 'The Grand Rewind', '⏪', 8000, 'Play 8,000 games', 'hang-berry-neon'],
  ]),
]);

const WINS = group('wins', [
  ...counted(wins, 'wins', [
    ['opening-night', 'Opening Night', '🎟️', 1, 'Win your first game', 'icon-popcorn'],
    ['roll-credits', 'Roll Credits', '🎬', 150, 'Win 150 games', 'poster-bcn-sagrada'],
    ['page-turner', 'Page Turner', '📖', 300, 'Win 300 games', 'topper-slaughterhouse'],
    ['shutterbug', 'Shutterbug', '📷', 500, 'Win 500 games', 'topper-camera'],
    ['say-cheese', 'Say Cheese', '📸', 800, 'Win 800 games', 'topper-polaroid'],
    ['blockbuster', 'Blockbuster', '🏆', 1500, 'Win 1,500 games', 'poster-487'],
  ]),
  ...counted((p) => p.bestWinStreak, 'in a row', [['on-fire', 'On Fire', '🏀', 50, 'Win 50 in a row on one tape', 'hang-hoop']], { best: true }),
  ...counted((p) => p.quickWins, 'fast wins', [['gotta-go-fast', 'Gotta Go Fast', '💨', 250, `Win 250 games in under ${QUICK_WIN_SECONDS / 60} minutes each`, 'poster-sonic']]),
  ...counted((p) => p.noUndoWins, 'wins', [['no-rewinds', 'No Rewinds', '⏮️', 300, 'Win 300 games without touching Undo', 'waluigi']]),
  ...counted((p) => p.gamesWon, 'tapes', [['warp-zone', 'Warp Zone', '🍄', SET, `Win on ${SET} different tapes`, 'wp-mario']], { cap: TAPES, times: everyTape((g) => g.wins), needs: { verb: 'Win on', missing: tapesLacking((g) => g.wins) } }),
  ...counted(wins, 'wins', [['mushroom-cup', 'Mushroom Cup', '🍄', 1000, 'Win 1,000 games', 'topper-shy-guy']]),
  ...counted(wins, 'wins', [['tiki-time', 'Tiki Time', '🎍', 400, 'Win 400 games', 'wp-bamboo']]),
  ...counted(wins, 'wins', [['hall-of-fame', 'Hall of Fame', '🌟', 5000, 'Win 5,000 games']]),
]);

const STREAKS = group(
  'streak',
  counted(streak, 'days in a row', [
    ['streak-3', 'Hot Streak', '🔥', 7, 'Play 7 days in a row', 'topper-2'],
    ['streak-5', 'Movie Marathon', '🎥', 14, 'Play 14 days in a row', 'topper-beanies'],
    ['streak-7', 'Three Weeks on the Couch', '🗓️', 21, 'Play 21 days in a row', 'poster-lisbon-tram'],
    ['streak-14', 'Six-Week Rental', '🌲', 45, 'Play 45 days in a row', 'wp-twilight'],
    ['streak-30', 'Three-Month Membership', '🎸', 90, 'Play 90 days in a row', 'poster-red-rocks'],
    ['streak-45', 'Encore', '🏜️', 120, 'Play 120 days in a row', 'wp-red-rocks'],
    ['streak-100', 'Never Miss an Episode', '🌌', 250, 'Play 250 days in a row'],
  ], { best: true }),
);

const DAILY = group('daily', [
  ...counted(dailies, 'Daily Tapes', [
    ['morning-paper', 'Morning Paper', '📰', 100, 'Finish 100 Daily Tapes', 'alani-witches-brew'],
    ['daily-ritual', 'Daily Ritual', '☀️', 200, 'Finish 200 Daily Tapes', 'poster-mario-party'],
    ['daily-devotee', 'Daily Devotee', '⭐', 400, 'Finish 400 Daily Tapes', 'poster-bb-employee'],
    ['tape-archivist', 'Tape Archivist', '🗽', 900, 'Finish 900 Daily Tapes', 'poster-chrysler', 'topper-chrysler'],
    ['daily-1000', 'The Daily Two Thousand', '💎', 2000, 'Finish 2,000 Daily Tapes'],
  ]),
  ...counted(dailies, 'Daily Tapes', [['star-cup', 'Star Cup', '⭐', 600, 'Finish 600 Daily Tapes', 'topper-mario-kart']]),
  ...counted(sweeps, '9/9 days', [
    ['full-receipt', 'Full Receipt', '🧾', 1, `Finish all ${DAILY_TAPES} Daily Tapes in one day`, 'icon-rainbow'],
    ['perfect-day', 'Perfect Day', '🌈', 5, `Finish all ${DAILY_TAPES} Daily Tapes on 5 days`, 'alani-shaved-ice'],
    ['paws-up', 'Paws Up', '🐾', 15, `Finish all ${DAILY_TAPES} Daily Tapes on 15 days`, 'poster-chapman'],
    ['perfect-season', 'Perfect Season', '🪨', 45, `Finish all ${DAILY_TAPES} Daily Tapes on 45 days`, 'poster-haystack'],
    ['high-tide', 'High Tide', '🌊', 90, `Finish all ${DAILY_TAPES} Daily Tapes on 90 days`, 'wp-cannon-beach'],
    ['perfect-century', 'Perfect Double Century', '💯', 200, `Finish all ${DAILY_TAPES} Daily Tapes on 200 days`],
  ], {
    needs: { verb: "Finish today's Daily Tape on", missing: dailiesLeft },
    detail: (p) => {
      const left = dailiesLeft(p);
      return left.length ? `Today: ${DAILY_TAPES - left.length}/${DAILY_TAPES} done · still need ${left.join(' · ')}` : `Today's ${DAILY_TAPES} are all done!`;
    },
  }),
  ...counted(bigDays(15000), 'big days', [['prime-time', 'Prime Time', '🎵', 10, 'Score 15,000 combined in a day of Daily Tapes, on 10 days', 'hang-record']], { detail: bestDay }),
  ...counted(bigDays(15000), 'big days', [['ratings-hit', 'Ratings Hit', '🗳️', 50, 'Score 15,000 combined on 50 different days', 'poster-vetter', 'hang-vetter']], { detail: bestDay }),
  ...counted((p) => atLeast(p.dailyBests, 5000), 'days', [['showstopper', 'Showstopper', '🎭', 50, 'Score 5,000 on a single Daily Tape, on 50 days', 'poster-bb-spitoon']], { detail: bestTape }),
  ...counted(bigDays(25000), 'big days', [['season-finale', 'Season Finale', '🎆', 10, 'Score 25,000 combined in a day of Daily Tapes, on 10 days']], { detail: bestDay }),
]);

const SKILL = group('skill', [
  ...counted(records, 'records', [
    ['record-breaker', 'Record Breaker', '⭐', 75, 'Beat your own high score 75 times', 'topper-dinos'],
    ['chart-topper', 'Chart Topper', '📊', 250, 'Beat your own high score 250 times', 'poster-mario-bros'],
    ['unbeatable', 'Unbeatable', '👑', 600, 'Beat your own high score 600 times'],
  ]),
  ...counted(records, 'records', [['special-cup', 'Special Cup', '🏁', 400, 'Beat your own high score 400 times', 'topper-banana']]),
  ...counted(solo, 'no-hint wins', [
    ['figured-it-out', 'Figured It Out', '🧠', 1, 'Win without a single hint'],
    ['no-peeking', 'No Peeking', '🙈', 300, 'Win 300 games with no hints', 'poster-waluigi'],
    ['purple-reign', 'Purple Reign', '🟣', 800, 'Win 800 games with no hints', 'hang-wahh-neon'],
    ['master-of-wah', 'Master of WAH', '😈', 1500, 'Win 1,500 games with no hints', 'wp-waluigi'],
  ]),
  ...counted((p) => p.hintFreeGames, 'tapes', [['big-brain', 'Big Brain', '🎓', SET, `Win with no hints on ${SET} different tapes`, 'topper-gamecube']], { cap: TAPES, times: everyTape((g) => g.noHintWins), needs: { verb: 'Win with no hints on', missing: tapesLacking((g) => g.noHintWins) } }),
  ...counted(solo, 'no-hint wins', [['galaxy-brain', 'Galaxy Brain', '🦖', 3000, 'Win 3,000 games with no hints', 'poster-jurassic-park']]),
  // Pure wins: no hints AND no Undo. Harder than no-hint wins, so the goals sit lower.
  ...counted(pure, 'pure wins', [
    ['clean-sheet', 'Clean Sheet', '🧼', 1, 'Win with no hints and no Undo'],
    ['spotless', 'Spotless', '✨', 100, 'Win 100 games with no hints and no Undo'],
    ['immaculate', 'Immaculate', '🤍', 400, 'Win 400 games with no hints and no Undo', 'icon-crown'],
    ['untouchable', 'Untouchable', '🕊️', 1000, 'Win 1,000 games with no hints and no Undo'],
  ]),
  ...counted((p) => p.pureGames, 'tapes', [['squeaky-clean', 'Squeaky Clean', '🫧', SET, `Win with no hints and no Undo on ${SET} different tapes`]], { cap: TAPES, times: everyTape((g) => g.feats.pureWin ?? 0), needs: { verb: 'Win with no hints and no Undo on', missing: tapesLacking((g) => g.feats.pureWin ?? 0) } }),
  ...counted((p) => p.modesWon, 'modes', [['variety-show', 'Variety Show', '🪩', 10, 'Win 10 different game modes', 'icon-disco']], { best: true }),
  ...counted((p) => p.modesWon, 'modes', [['mode-hopper', 'Mode Hopper', '🔀', MODE_SET, `Win ${MODE_SET} different game modes`, 'wp-sage']], { best: true }),
  ...counted((p) => p.glowGames, 'tapes', [['glow-up', 'Glow Up', '📈', SET, `Beat your warm-up average by 25% on ${SET} different tapes`, 'poster-bb-weenie']], { cap: TAPES, best: true }),
]);

/** Holiday packs: separate goals, each counted only inside its own season. */
const seasonal = (season: SeasonId, pick: (s: SeasonProgress) => number, unit: string, row: Row, extra: Partial<Draft> = {}) =>
  counted((p) => pick(p.seasons[season]), unit, [row], { season, ...extra });
const xmas = (pick: (s: SeasonProgress) => number, unit: string, row: Row, extra?: Partial<Draft>) => seasonal('xmas-2026', pick, unit, row, extra);
const newYear = (pick: (s: SeasonProgress) => number, unit: string, row: Row, extra?: Partial<Draft>) => seasonal('newyear-2027', pick, unit, row, extra);

/*
 * Holiday decor ids end in the pack's two-digit year (`-26`) and names carry it (`Snow Globe '26`),
 * so next year's Christmas can add its own. A later pack (e.g. a Fourth of July with "Bad Day to Be a
 * Hot Dog" designs, held back until closer to the date) is sketched in `seasons.ts`.
 */
const HOLIDAY = group('holiday', [
  // v1.11: the Christmas goals are quick on purpose, so somebody who starts on Christmas Day can still
  // finish the pack. Goals only ever got lower, so nothing anyone had earned was taken back.
  // The countdown is the first piece: she should have it for the whole run-up.
  ...xmas((s) => s.plays, 'games', ['counting-down', 'Counting Down', '🗓️', 1, 'Play a game this season', 'hang-xmas-countdown-26']),
  ...xmas((s) => s.days, 'days', ['deck-the-walls', 'Deck the Walls', '🎄', 1, 'Play a game this season', 'poster-christmas'], { repeat: 10 }),
  ...xmas((s) => s.dailyStarts, 'Daily Tapes', ['frosty-friend', 'Frosty Friend', '⛄', 1, 'Play a Daily Tape this season', 'icon-snowman']),
  ...xmas((s) => s.dailies, 'Daily Tapes', ['little-tree', 'A Little Love', '🌲', 3, 'Finish 3 Daily Tapes this season', 'topper-xmas-tree']),
  ...xmas((s) => s.wins, 'wins', ['stockings-hung', 'Hung with Care', '🧦', 3, 'Win 3 games this season', 'stockings']),
  ...xmas((s) => s.wins, 'wins', ['snow-day', 'Snow Day', '☃️', 5, 'Win 5 games this season', 'topper-snowglobe-26']),
  ...xmas((s) => s.wins, 'wins', ['wrapped-up', 'Wrapped Up', '🎁', 10, 'Win 10 games this season', 'wp-candy-cane']),
  ...xmas((s) => s.days, 'days', ['all-is-bright', 'All Is Bright', '💡', 2, 'Welcome back! Play on 2 days this season', 'holiday']),
  // The pack's centerpiece: one full 9/9 Daily day. 150 wins (the old goal) still counts, so it's never taken back.
  // A wide topper: it also needs the TV Top Right spot (800 games) before it can be put up.
  ...xmas((s) => Math.max(s.sweeps, Math.floor(s.wins / 150)), '9/9 days', ['winter-village', 'Winter Village', '🏘️', 1, `Finish all ${DAILY_TAPES} Daily Tapes in one day this season (or win 150 games)`, 'topper-snowglobe-village-26']),
  ...newYear((s) => s.plays, 'games', ['ring-it-in', 'Ring It In', '🎉', 1, 'Play a game this season', 'poster-newyear'], { repeat: 25 }),
  ...newYear((s) => s.dailyStarts, 'Daily Tapes', ['first-toast', 'First Toast', '🥂', 1, 'Play a Daily Tape this season', 'topper-newyear']),
  ...newYear((s) => s.dailyWins, 'Daily Tapes', ['midnight-sparks', 'Midnight Sparks', '🎆', 1, 'Win a Daily Tape this season', 'wp-newyear']),
  ...newYear((s) => s.days, 'days', ['party-hat', 'Party Hat', '🥳', 2, 'Play on 2 days this season', 'icon-party']),
  ...newYear((s) => s.plays, 'games', ['resolution', 'Big Resolution', '✨', 25, 'Play 25 games this season', 'hang-newyear']),
]);

/**
 * Decor made for particular people. Every goal counts play since `GIFTS_FROM`, so it starts at zero for
 * someone with thousands of games and for someone brand new. To add more: put the item in the catalog and
 * a row here with the right audience (Chris gets everything without being listed).
 */
const TESLA_FANS: Audience = ['paula', 'kristee'];
const LYNN: Audience = ['lynn'];
const gift = (audience: Audience, pick: (s: SeasonProgress) => number, unit: string, row: Row) => counted((p) => pick(p.gifts), unit, [row], { audience, ...(row[5]?.startsWith('poster-') ? { repeat: unit === 'days' ? 30 : 100 } : {}) });

const PERSONAL = group('personal', [
  ...gift(TESLA_FANS, (s) => s.plays, 'games', ['tesla-keys', 'Keys in Hand', '🔑', 1, 'Play a game', 'poster-tesla-coast']),
  ...gift(TESLA_FANS, (s) => s.plays, 'games', ['tesla-first-drive', 'First Drive', '🚗', 10, 'Play 10 games', 'icon-roadster']),
  ...gift(TESLA_FANS, (s) => s.wins, 'wins', ['tesla-ludicrous', 'Ludicrous Mode', '🏎️', 15, 'Win 15 games', 'topper-tesla']),
  ...gift(TESLA_FANS, (s) => s.days, 'days', ['tesla-overnight', 'Overnight Charge', '🔌', 2, 'Play on 2 different days', 'poster-tesla-charge']),
  ...gift(TESLA_FANS, (s) => s.wins, 'wins', ['tesla-bulletproof', 'Bulletproof', '🛻', 40, 'Win 40 games', 'topper-cybertruck', 'icon-cybertruck']),
  ...gift(TESLA_FANS, (s) => s.days, 'days', ['tesla-wedge', 'Sharp Edges', '📐', 5, 'Play on 5 different days', 'poster-tesla-cybertruck']),
  ...gift(TESLA_FANS, (s) => s.dailies, 'Daily Tapes', ['tesla-plugged-in', 'Plugged In', '⚡', 20, 'Finish 20 Daily Tapes', 'topper-supercharger']),
  ...gift(TESLA_FANS, (s) => s.plays, 'games', ['tesla-neon', 'Neon Garage', '🚨', 150, 'Play 150 games', 'hang-tesla-neon']),
  ...gift(TESLA_FANS, (s) => s.days, 'days', ['tesla-orbit', 'Low Orbit', '🛰️', 14, 'Play on 14 different days', 'poster-tesla-space']),
  ...gift(TESLA_FANS, (s) => s.wins, 'wins', ['tesla-night-drive', 'Night Drive', '🌃', 150, 'Win 150 games', 'wp-night-drive']),

  ...gift(LYNN, (s) => s.plays, 'games', ['good-dog', 'Good Dog', '🐶', 1, 'Play a game', 'poster-golden']),
  ...gift(LYNN, (s) => s.plays, 'games', ['crab-feast', 'Crab Feast', '🦀', 5, 'Play 5 games', 'poster-blue-crab']),
  ...gift(LYNN, (s) => s.plays, 'games', ['best-friend', 'Best Friend', '🦮', 10, 'Play 10 games', 'icon-golden']),
  ...gift(LYNN, (s) => s.plays, 'games', ['fetch', 'Fetch!', '🎾', 15, 'Play 15 games', 'topper-golden']),
  ...gift(LYNN, (s) => s.days, 'days', ['magnolia-state', 'The Magnolia State', '🌸', 2, 'Play on 2 different days', 'poster-mississippi']),
  ...gift(LYNN, (s) => s.wins, 'wins', ['hotty-toddy', 'Hotty Toddy', '🏈', 10, 'Win 10 games', 'poster-ole-miss']),
  ...gift(LYNN, (s) => s.wins, 'wins', ['bay-breeze', 'Bay Breeze', '🌊', 20, 'Win 20 games', 'topper-blue-crab']),
  ...gift(LYNN, (s) => s.dailies, 'Daily Tapes', ['old-bay', 'Old Bay', '🧂', 5, 'Finish 5 Daily Tapes', 'icon-crab']),
  ...gift(LYNN, (s) => s.days, 'days', ['beach-day', 'Beach Day', '🏖️', 5, 'Play on 5 different days', 'poster-golden-beach']),
  ...gift(LYNN, (s) => s.plays, 'games', ['dog-park', 'Dog Park Regular', '🐾', 100, 'Play 100 games', 'hang-paw-neon']),
  ...gift(LYNN, (s) => s.wins, 'wins', ['all-the-tennis-balls', 'All the Tennis Balls', '🥎', 60, 'Win 60 games', 'wp-paws']),
]);

/* ------------------------------------------------------------------ */
/* Per game: time played, its own tricks, every mode, the warm-up      */
/* ------------------------------------------------------------------ */

interface Trick {
  id: string;
  name: string;
  emoji: string;
  target: number;
  unit: string;
  desc: string;
  value: (p: ProgressSummary) => number;
  rewards?: DecorId[];
  detail?: (p: ProgressSummary) => string;
}

interface GameCopy {
  short: string;
  emoji: string;
  fan: string;
  master: string;
  best: string;
  fanReward?: DecorId[];
  masterReward?: DecorId[];
  bestReward?: DecorId[];
  /** This tape's own tricks. */
  tricks: Trick[];
  /** A shelved tape whose awards this one took over: its progress still counts. */
  carry?: GameId;
}

const feat = (id: GameId, f: FeatId) => (p: ProgressSummary) => p.games[id].feats[f] ?? 0;
const gameWins = (id: GameId) => (p: ProgressSummary) => p.games[id].wins;
const modeWins = (id: GameId, ...modes: string[]) => (p: ProgressSummary) => modes.reduce((sum, m) => sum + (p.games[id].modeWins[m] ?? 0), 0);

/**
 * An award that moved here from a shelved tape. What was done over there still counts, scaled to
 * the new goal (`was` = the old one), so nothing earned is ever taken back and half-done stays half-done.
 */
const moved = (from: GameId, target: number, own: (p: ProgressSummary) => number, was: number, old: (p: ProgressSummary) => number): Pick<Trick, 'target' | 'value' | 'detail'> => ({
  target,
  value: (p) => own(p) + Math.floor((old(p) * target) / was),
  detail: (p) => carryNote(from, old(p)),
});
const carryNote = (from: GameId, count: number) => (count > 0 ? `Your ${getGame(from).title} progress counts here` : '');

const GAME_COPY: Record<GameId, GameCopy> = {
  'spider-solitaire': {
    short: 'Spider',
    emoji: '🕷️',
    fan: 'Web Weaver',
    master: 'Eight-Legged Ace',
    best: 'Spinning Up',
    fanReward: ['poster-bcn-gothic'],
    bestReward: ['poster-bb-pineapple'],
    masterReward: ['topper-pizza'],
    tricks: [{ id: 'double-trouble', name: 'Double Trouble', emoji: '♠️', target: 25, unit: 'wins', desc: 'Win 25 two-suit games', value: modeWins('spider-solitaire', '2'), rewards: ['poster-waluigi-time'] }],
  },
  'drink-sort': {
    short: 'Cafe Fizz',
    emoji: '🥤',
    fan: 'Barista',
    master: 'Head Mixologist',
    best: 'Extra Shot',
    fanReward: ['poster-alani'],
    masterReward: ['topper-monk-cup'],
    bestReward: ['poster-monk-roast'],
    tricks: [{ id: 'perfect-pour', name: 'Perfect Pour', emoji: '🍓', target: 75, unit: 'wins', desc: 'Serve 75 full six-drink orders', value: modeWins('drink-sort', 'hard'), rewards: ['wp-strawberry'] },
      { id: 'the-usual', name: 'The Usual', emoji: '🥤', target: 10, unit: 'wins', desc: 'Win 10 games of Cafe Fizz', value: gameWins('drink-sort'), rewards: ['icon-soda'] }],
  },
  'zen-tile-match': {
    short: 'Zen Tiles',
    emoji: '🍵',
    fan: 'Tea Time',
    master: 'Zen Master',
    best: 'Inner Peace',
    fanReward: ['poster-monk-sleepy'],
    masterReward: ['poster-bb-goofy'],
    bestReward: ['poster-sb-jellyfish'],
    tricks: [{ id: 'still-water', name: 'Still Water', emoji: '🪷', target: 75, unit: 'wins', desc: 'Win 75 Zen Tiles games without Undo', value: feat('zen-tile-match', 'noUndoWin'), rewards: ['poster-porto-bridges'] }],
  },
  tripeaks: {
    short: 'TriPeaks',
    emoji: '⛰️',
    fan: 'Hill Walker',
    master: 'Summit',
    best: 'Higher Ground',
    fanReward: ['poster-porto-douro'],
    masterReward: ['poster-svq-alcazar'],
    bestReward: ['poster-sb-frycook'],
    tricks: [{ id: 'chain-reaction', name: 'Chain Reaction', emoji: '⛓️', target: 75, unit: 'games', desc: `Chain ${CHAIN_STREAK}+ cards in 75 games`, value: feat('tripeaks', 'chain'), rewards: ['poster-new-moon'] }],
  },
  // v1.6: the two least-played tapes keep their trophies, but their decor moved to the new tapes below.
  'arrow-tap-away': {
    short: 'Arrows',
    emoji: '🏹',
    fan: 'Straight Arrow',
    master: 'Sharpshooter',
    best: 'Bullseye',
    tricks: [],
  },
  'bento-blocks': {
    short: 'Bento',
    emoji: '🍱',
    fan: 'Lunch Rush',
    master: 'Bento Chef',
    best: 'Second Helping',
    tricks: [],
  },
  'pop-them': {
    short: 'Pop Them!',
    emoji: '💥',
    fan: 'Pop Star',
    master: 'Stamp Collector',
    best: 'Bigger Pop',
    fanReward: ['poster-dk-jamboree'],
    masterReward: ['poster-nyc-lindustrie'],
    bestReward: ['poster-sb-balloon'],
    tricks: [{ id: 'barrel-blast', name: 'Barrel Blast', emoji: '🛢️', target: 100, unit: 'games', desc: `Pop ${BIG_POP}+ at once in 100 games`, value: feat('pop-them', 'bigPop'), rewards: ['poster-svq-flamenco'] }],
  },
  'ten-crush': {
    short: 'Ten Crush',
    emoji: '🔟',
    fan: 'Number Cruncher',
    master: 'Perfect Ten Page',
    best: 'Sharper Pencil',
    fanReward: ['poster-sardines'],
    masterReward: ['topper-sardines'],
    bestReward: ['poster-mt-bachelor'],
    tricks: [{ id: 'front-page', name: 'Front Page News', emoji: '🗞️', target: 150, unit: 'wins', desc: 'Clear the whole page 150 times', value: gameWins('ten-crush'), rewards: ['poster-svq-betis'] }],
  },
  sudoku: {
    short: 'Sudoku',
    emoji: '✏️',
    fan: 'Cracking Toast',
    master: 'Grid Genius',
    best: 'Smarter Every Day',
    fanReward: ['poster-wallace-gromit'],
    masterReward: ['poster-svq-cathedral'],
    bestReward: ['poster-sb-imagination'],
    tricks: [{ id: 'pen-not-pencil', name: 'Pen, Not Pencil', emoji: '🖊️', target: 60, unit: 'puzzles', desc: 'Solve 60 9×9 puzzles without one wrong number', value: feat('sudoku', 'cleanSolve'), rewards: ['poster-breaking-dawn'] }],
  },
  'tape-return': {
    short: 'Tape Return',
    emoji: '📼',
    fan: 'Video Store Regular',
    master: 'Rental Royalty',
    best: 'Fast Forward',
    fanReward: ['poster-eclipse'],
    tricks: [
      { id: 'be-kind-rewind', name: 'Be Kind, Rewind', emoji: '⏪', target: 40, unit: 'puzzles', desc: 'Free the Strawberry Electric tape in par (the fewest possible moves) 40 times', value: feat('tape-return', 'parSolve'), rewards: ['poster-sb-flowers'] },
      { id: 'overnight-return', name: 'Overnight Return', emoji: '🌙', target: 50, unit: 'wins', desc: 'Clear 50 Hard Tape Returns', value: modeWins('tape-return', 'hard') },
    ],
  },
  // v1.12: off the shelf. Their awards (and the progress toward them) moved to the four tapes at the bottom.
  'next-train': { short: 'Next Train', emoji: '🚇', fan: 'Daily Commuter', master: 'Train Operator', best: 'Mind the Gap', tricks: [] },
  'butter-melt': { short: 'Butter Melt', emoji: '🧈', fan: 'Butter Up', master: 'Head Chef', best: 'Melt in Your Mouth', tricks: [] },
  'pop-them-2': { short: 'Pop Them! 2', emoji: '✨', fan: 'Sticker Collector', master: 'Holo Hoarder', best: 'Shiny Upgrade', tricks: [] },
  'track-operator': {
    short: 'Track Operator',
    emoji: '🚦',
    fan: 'Signal Box Regular',
    master: 'Chief Dispatcher',
    best: 'On Schedule',
    fanReward: ['poster-luray'],
    masterReward: ['hang-krusty-window'],
    bestReward: ['poster-dingo'],
    tricks: [
      // Moved over from Next Train's Flow mode (same id, so it keeps counting).
      { id: 'peak-service', name: 'Peak Service', emoji: '🚇', target: 25, unit: 'shifts', desc: `Deliver ${BIG_SHIFT}+ trains in one Endless shift, 25 times`, value: feat('track-operator', 'bigShift') },
      { id: 'no-wrong-turns', name: 'No Wrong Turns', emoji: '🛤️', target: 60, unit: 'shifts', desc: 'Win 60 Short or Full shifts without a single wrong platform', value: feat('track-operator', 'perfectShift'), rewards: ['poster-xray-ankle'] },
      { id: 'double-shift', name: 'Double Shift', emoji: '🕐', target: 50, unit: 'wins', desc: 'Win 50 Full shifts (40 trains)', value: modeWins('track-operator', 'full'), rewards: ['poster-xray-elbow'] },
    ],
  },
  mahjong: {
    short: 'Pocket Mahjong',
    emoji: '🀄',
    fan: 'Tea House Regular',
    master: 'Grand Master of the Table',
    best: 'Reading the Tiles',
    tricks: [
      { id: 'panda-express', name: 'Bamboo Snack', emoji: '🐼', target: 10, unit: 'wins', desc: 'Win 10 hands or matches of Pocket Mahjong', value: gameWins('mahjong'), rewards: ['icon-panda'] },
      { id: 'pattern-collector', name: 'Pattern Collector', emoji: '🎴', target: 50, unit: 'hands', desc: 'Win 50 hands with a named pattern (All Chows, All Pongs, a Flush or a Dragon Pong)', value: feat('mahjong', 'mjPattern') },
      { id: 'teachers-pet', name: "Teacher's Pet", emoji: '🍎', target: 30, unit: 'sets', desc: 'Get all 8 Strategy Drills right, 30 times', value: feat('mahjong', 'drillAce') },
      { id: 'open-table', name: 'Open Table', emoji: '🀅', target: 75, unit: 'wins', desc: 'Win 75 hands at the Open Table (no coaching)', value: modeWins('mahjong', 'free') },
    ],
  },
  wordberry: {
    short: 'Wordberry',
    emoji: '🔤',
    fan: 'Word Nerd',
    master: 'Berry Well Spoken',
    best: 'Personal Best Seller',
    tricks: [
      { id: 'wordsmith', name: 'Wordsmith', emoji: '✏️', target: 5, unit: 'words', desc: 'Solve 5 words in Wordberry', value: gameWins('wordberry'), rewards: ['icon-letters'] },
      { id: 'lightning-round', name: 'Lightning Round', emoji: '⚡', target: 3, unit: 'words', desc: 'Solve 3 bonus words in the Lightning Round (it opens when you solve in 3 tries or fewer)', value: feat('wordberry', 'boltWord'), rewards: ['icon-storm'] },
    ],
  },
  'tape-jam': {
    short: 'Tape Jam',
    emoji: '🌙',
    fan: 'Night Owl',
    master: 'Store Manager',
    best: 'Rewound & Ready',
    fanReward: ['poster-zenon'],
    masterReward: ['hang-stitch-jan-4'],
    bestReward: ['topper-pete'],
    tricks: [
      { id: 'perfect-return', name: 'Perfect Return', emoji: '📼', target: 60, unit: 'boards', desc: 'Return every tape in par (the fewest possible moves) 60 times', value: feat('tape-jam', 'parSolve'), rewards: ['poster-christmas-carol'] },
      { id: 'overnight-crunch', name: 'Overnight Crunch', emoji: '🌃', target: 75, unit: 'wins', desc: 'Clear 75 Hard Tape Jams', value: modeWins('tape-jam', 'hard'), rewards: ['hang-stitch-so-it-goes'] },
    ],
  },
  // v1.12 tapes. Each one took over a shelved tape's awards (`carry` / `moved`): the decor is the same, the goals are new.
  dots: {
    short: 'Berry Chords',
    emoji: '🎹',
    fan: 'Piano Lessons',
    master: 'Concert Pianist',
    best: 'Practice Makes Perfect',
    carry: 'pop-them-2',
    fanReward: ['poster-djo'],
    masterReward: ['poster-hippo-campus'],
    bestReward: ['hang-plant-shelf'],
    tricks: [
      { id: 'in-the-loop', name: 'In the Loop', emoji: '➰', unit: 'games', desc: `Close ${LOOP_SHOW}+ loops in one game of Berry Chords, 100 times`, ...moved('pop-them-2', 100, feat('dots', 'loopShow'), 150, feat('pop-them-2', 'megaPop')), rewards: ['hang-shot-glasses'] },
    ],
  },
  'paper-moon': {
    short: 'Paper Moon',
    emoji: '🗻',
    fan: 'Paper Trail',
    master: 'Origami Master',
    best: 'Sharper Creases',
    carry: 'butter-melt',
    fanReward: ['poster-tillamook'],
    masterReward: ['poster-tillamook-scoop'],
    bestReward: ['topper-tillamook'],
    tricks: [
      { id: 'first-folds', name: 'First Folds', emoji: '📄', unit: 'wins', desc: 'Finish 10 Paper Moon designs', ...moved('butter-melt', 10, gameWins('paper-moon'), 10, gameWins('butter-melt')), rewards: ['icon-butter'] },
      { id: 'crisp-edges', name: 'Crisp Edges', emoji: '📐', unit: 'designs', desc: 'Finish 40 Paper Moon designs in the fewest possible folds', ...moved('butter-melt', 40, feat('paper-moon', 'parSolve'), 40, feat('butter-melt', 'parSolve')), rewards: ['wp-cheddar'] },
      { id: 'thousand-cranes', name: 'A Thousand Cranes', emoji: '🕊️', unit: 'wins', desc: 'Finish 50 Hard Paper Moon designs', ...moved('butter-melt', 50, modeWins('paper-moon', 'hard'), 50, modeWins('butter-melt', 'hard')), rewards: ['hang-cheese-neon'] },
    ],
  },
  'strawberry-fade': {
    short: 'Strawberry Fade',
    emoji: '🎨',
    fan: 'Paint Chip Collector',
    master: 'Full Spectrum',
    best: 'Eye for Color',
    carry: 'next-train',
    fanReward: ['poster-nyc-brooklyn'],
    bestReward: ['poster-lisbon-nata'],
    tricks: [
      { id: 'color-theory', name: 'Color Theory', emoji: '🖍️', unit: 'wins', desc: 'Finish 10 boards of Strawberry Fade', ...moved('next-train', 10, gameWins('strawberry-fade'), 10, gameWins('next-train')), rewards: ['icon-bus'] },
      { id: 'smooth-blend', name: 'Smooth Blend', emoji: '🌅', unit: 'wins', desc: 'Finish 75 boards of Strawberry Fade', ...moved('next-train', 75, gameWins('strawberry-fade'), 75, modeWins('next-train', 'rush-easy', 'rush-medium', 'rush-hard')), rewards: ['poster-bcn-guell'] },
      { id: 'true-colors', name: 'True Colors', emoji: '🌈', unit: 'wins', desc: 'Finish 60 Large boards of Strawberry Fade', ...moved('next-train', 60, modeWins('strawberry-fade', 'hard'), 60, modeWins('next-train', 'rush-hard')), rewards: ['poster-astoria-fishermen'] },
    ],
  },
  'triple-berry': {
    short: 'Triple Berry',
    emoji: '🫐',
    fan: 'Third Time Lucky',
    master: 'Rule of Three',
    best: 'Adding Up',
    tricks: [
      { id: 'twins', name: 'Twins!', emoji: '👯', unit: 'wins', desc: 'Make a 192 tile in 75 games of Triple Berry', ...moved('pop-them-2', 75, gameWins('triple-berry'), 75, modeWins('pop-them-2', 'waves')), rewards: ['poster-flipturn'] },
      { id: 'big-number', name: 'Big Number', emoji: '🔢', unit: 'games', desc: 'Make a 384 tile in 50 games of Triple Berry', ...moved('pop-them-2', 50, feat('triple-berry', 'bigCard'), 100, feat('pop-them-2', 'boosterParty')), rewards: ['poster-arcy-drive'] },
      { id: 'one-more-swipe', name: 'One More Swipe', emoji: '👆', unit: 'games', desc: 'Play 100 games of Triple Berry', ...moved('butter-melt', 100, (p) => p.games['triple-berry'].plays, 100, feat('butter-melt', 'noFall')), rewards: ['poster-astoria-sealions'] },
    ],
  },
};

const FAN_PLAYS = 250;
const BEATS_NEEDED = 100;
/** Single-mode tapes ask for the target score this many times. */
const SINGLE_MODE_RUNS = 150;
/** Multi-mode tapes ask for the target score this many times in *each* mode. */
const RUNS_PER_MODE = 40;

/** Runs at the target score, capped per mode so they can't count past the set. */
const masterCount = (id: GameId, p: ProgressSummary) => GAME_MODES[id].filter((m) => !m.extra).reduce((sum, m) => sum + Math.min(p.games[id].modeTargetRuns[m.key] ?? 0, RUNS_PER_MODE), 0);

// Shelved tapes have no per-tape trophies: Arrows' never carried decor, and the v1.12 ones moved to the new tapes.
const PER_GAME: Milestone[] = PLAYABLE_IDS.flatMap((id) => {
  const c = GAME_COPY[id];
  // Modes added later (`extra`) aren't required for the master, so they never take back a trophy.
  const modes = GAME_MODES[id].filter((m) => !m.extra);
  const single = modes.length === 1;
  /** Progress carried over from the shelved tape this one replaced (nothing for the rest). */
  const old = (pick: (g: ProgressSummary['games'][GameId]) => number) => (p: ProgressSummary) => (c.carry ? pick(p.games[c.carry]) : 0);
  const note = (count: (p: ProgressSummary) => number) => (c.carry ? { detail: (p: ProgressSummary) => carryNote(c.carry!, count(p)) } : {});
  const oldPlays = old((g) => g.plays);
  const oldBeats = old((g) => g.warmupBeats);
  // Every tape that took over a master trophy has several modes, like the one it came from.
  const oldMaster = (p: ProgressSummary) => (c.carry ? Math.floor((masterCount(c.carry, p) * modes.length) / GAME_MODES[c.carry].filter((m) => !m.extra).length) : 0);
  return group('game', [
    { id: `${id}-fan`, game: id, name: c.fan, desc: `Play ${FAN_PLAYS} games of ${c.short}`, emoji: c.emoji, target: FAN_PLAYS, unit: 'games', value: (p) => p.games[id].plays + oldPlays(p), ...note(oldPlays), rewards: c.fanReward },
    ...c.tricks.map((t) => ({ ...t, game: id })),
    {
      id: `${id}-master`,
      game: id,
      name: c.master,
      desc: single
        ? `Score ${n(modes[0].target)} in ${c.short}, ${SINGLE_MODE_RUNS} times`
        : `Hit the score ${RUNS_PER_MODE} times in every ${c.short} mode: ${modes.map((m) => `${m.label} ${n(m.target)}`).join(' · ')}`,
      emoji: '🎯',
      rewards: c.masterReward,
      // Multi-mode tapes add up each mode's runs (capped per mode), so they can't count past the set.
      cap: single ? undefined : modes.length * RUNS_PER_MODE,
      times: single
        ? (p: ProgressSummary) => Math.floor(p.games[id].targetRuns / SINGLE_MODE_RUNS)
        : (p: ProgressSummary) => Math.max(Math.min(...modes.map((m) => Math.floor((p.games[id].modeTargetRuns[m.key] ?? 0) / RUNS_PER_MODE))), Math.floor(oldMaster(p) / (modes.length * RUNS_PER_MODE))),
      target: single ? SINGLE_MODE_RUNS : modes.length * RUNS_PER_MODE,
      unit: 'times',
      value: single
        ? (p) => p.games[id].targetRuns
        : (p) => Math.min(modes.length * RUNS_PER_MODE, masterCount(id, p) + oldMaster(p)),
      needs: single
        ? undefined
        : {
            verb: `Hit the target score in ${c.short} on`,
            missing: (p) => modes.filter((m) => (p.games[id].modeTargetRuns[m.key] ?? 0) < RUNS_PER_MODE).map((m) => `${m.label} (${p.games[id].modeTargetRuns[m.key] ?? 0}/${RUNS_PER_MODE})`),
          },
    },
    {
      id: `${id}-best`,
      game: id,
      name: c.best,
      desc: `Beat your ${c.short} warm-up average ${BEATS_NEEDED} times (the average of your first ${WARMUP_RUNS} finished games in a mode)`,
      emoji: '📈',
      rewards: c.bestReward,
      target: BEATS_NEEDED,
      unit: 'times',
      value: (p) => p.games[id].warmupBeats + oldBeats(p),
      detail: (p) => {
        if (oldBeats(p) > 0) return carryNote(c.carry!, oldBeats(p));
        const runs = p.games[id].warmupRuns;
        return runs < WARMUP_RUNS ? `Warming up: ${runs}/${WARMUP_RUNS} finished games` : 'Warm-up set — go beat it';
      },
    },
  ]);
});

/** A goal over a set says exactly which members are still missing (or which could still count). */
const withNeedsDetail = (m: Milestone): Milestone => {
  const needs = m.needs;
  if (!needs || m.detail) return m;
  return {
    ...m,
    detail: (p) => {
      const missing = needs.missing(p);
      const left = m.target - m.value(p);
      if (!missing.length || left <= 0) return '';
      return missing.length <= left ? `Still need: ${missing.join(' · ')}` : `Still need ${left} more · any of ${missing.join(' · ')}`;
    },
  };
};

export const MILESTONES: Milestone[] = [...UPGRADES, ...COUCH, ...WINS, ...STREAKS, ...DAILY, ...SKILL, ...HOLIDAY, ...PERSONAL, ...PER_GAME].map(withNeedsDetail);

/** The milestones that count as trophies (room spots are tallied separately). */
export const TROPHIES: Milestone[] = MILESTONES.filter((m) => m.group !== 'upgrade');
/** The trophies this person has (leaves out decor made for somebody else). */
export const trophiesFor = (who: ProfileId | null | undefined): Milestone[] => TROPHIES.filter((m) => isFor(m.audience, who));
export const SPOT_UPGRADES: Milestone[] = MILESTONES.filter((m) => m.group === 'upgrade');

export function milestoneDone(m: Milestone, p: ProgressSummary): boolean {
  return isFor(m.audience, p.profile) && m.value(p) >= m.target;
}

/** A holiday milestone whose pack hasn't opened yet: returns e.g. `Opens Jan 1`. */
export function seasonOpens(m: Milestone, p: ProgressSummary): string | null {
  return m.season !== undefined && seasonState(m.season, p.today) === 'upcoming' ? `Opens ${seasonDay(SEASONS[m.season].start)}` : null;
}

/** A holiday milestone that can no longer be earned. */
export function seasonMissed(m: Milestone, p: ProgressSummary): boolean {
  return m.season !== undefined && !milestoneDone(m, p) && seasonState(m.season, p.today) === 'over';
}

/** How many times this has been earned (extra copies for posters). */
export function timesEarned(m: Milestone, p: ProgressSummary): number {
  const v = m.value(p);
  return v < m.target ? 0 : 1 + Math.floor((v - m.target) / (m.repeat ?? m.target));
}

/**
 * The running tally under a finished milestone. It never stops counting:
 * `Times completed: 40` is how often the thing itself has been done.
 */
export function tallyText(m: Milestone, p: ProgressSummary): string {
  if (m.best) return `Best so far: ${n(m.value(p))} ${m.unit}`;
  return `Times completed: ${n((m.times ?? m.value)(p))}`;
}

/** `3/10 games`, capped at the target. */
export function progressText(m: Milestone, p: ProgressSummary): string {
  return `${n(Math.min(m.value(p), m.target))}/${n(m.target)} ${m.unit}`;
}
