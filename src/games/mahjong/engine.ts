/**
 * Pocket Mahjong (CH 18) — a solo, zero-timer, 4-player draw-and-discard
 * Mahjong trainer. You sit with three relaxed AI players; your turn is one tap
 * (the draw is automatic, you pick the discard). When someone discards a tile
 * you can use, play pauses with Chow / Pong / Kong / Mahjong! / Pass.
 *
 * "No-math" goal: any 4 sets (chows, pongs, kongs) + 1 pair wins. Classic
 * patterns (All Chows, All Pongs, Half / Full Flush, Dragon Pongs, a concealed
 * or self-drawn hand, Flowers) multiply the score so it's clear what's worth
 * chasing.
 *
 * Modes: Guided Table (default: pick a hand to go for, the coach helps every
 * turn), Strategy Drills (8 "what would you discard?" hands), Hand Quest (one
 * special hand to land, from a head-start deal), Free Play (one hand, no
 * helpers) and East Round (four hands for points; first place wins). Free Play
 * and East Round let you pick how sharp the other three are.
 *
 * Pure and deterministic: the wall is shuffled at the deal and the AI only
 * uses the state (its occasional "relaxed" choices come from a hash), so a
 * seed code deals the same table everywhere and Undo works.
 */
import type { GameEngine } from '@/games/types';
import type { RunHeadline } from '@/store/useArcadeStore';
import { Rng } from '@/utils/seededRandom';
import { ALL_GOALS, fitGoal, goalMet, goalName, isGoalId, type GoalId } from './goals';
import {
  countsOf,
  FLOWER_IDS,
  isComplete,
  isFlower,
  isHonor,
  KINDS,
  kindOf,
  multiplierOf,
  patternsOf,
  rankDiscards,
  rankOf,
  shanten,
  SUITED,
  TILE_COUNT,
  winningKinds,
  type Meld,
  type Pattern,
} from './tiles';

export type MahjongMode = 'coach' | 'free' | 'drills' | 'match' | 'quest';
/** How the other three play: Relaxed slips now and then, Sharp doesn't and plays defense. */
export type TableLevel = 'relaxed' | 'steady' | 'sharp';
export type MahjongOptions = { mode: MahjongMode; level: TableLevel };

/** One finished hand of an East Round. */
export interface MatchHand {
  /** -1: the wall ran out. */
  winner: number;
  selfDrawn: boolean;
  /** Who threw the winning tile (null: self-drawn or a draw). */
  from: number | null;
  /** Points each seat gained or lost. */
  delta: number[];
  patterns: string[];
}

export interface MatchState {
  /** 0-based hand being played. */
  hand: number;
  points: number[];
  log: MatchHand[];
  /** Shuffles for the hands still to come (fixed at the deal, so a seed is a whole round). */
  seeds: number[];
}

export interface Player {
  hand: number[];
  melds: Meld[];
  discards: number[];
  flowers: number[];
}

export type Claim = { kind: 'mahjong' } | { kind: 'pong' } | { kind: 'kong' } | { kind: 'chow'; with: [number, number] };

/** Something that happened at the table (the view animates and narrates these). */
export interface TableEvent {
  seat: number;
  what: 'draw' | 'discard' | 'chow' | 'pong' | 'kong' | 'flower' | 'mahjong' | 'self-drawn';
  tile?: number;
}

export interface Drill {
  hand: number[];
  /** Every discard, best first. */
  options: { kind: number; shanten: number; ukeire: number; waits: number[] }[];
  best: number;
}

export interface MahjongState {
  mode: MahjongMode;
  wall: number[];
  players: Player[];
  /** Whose turn it is to discard (or whose discard is up for claims). */
  turn: number;
  phase: 'discard' | 'claim' | 'over';
  lastDiscard: { tile: number; from: number } | null;
  /** What you can do with the last discard (phase 'claim'). */
  claims: Claim[];
  /** The tile you just drew (highlighted in your rack). */
  drawn: number | null;
  winner: number | null;
  selfDrawn: boolean;
  /** Events since your last action (the view animates them). */
  events: TableEvent[];
  turns: number;
  /** Your turns this hand (fewest-turns record). */
  myTurns: number;
  patterns: Pattern[];
  drills: Drill[];
  drillIndex: number;
  /** Your pick for each drill answered so far (a kind). */
  drillPicks: number[];
  /**
   * Guided Table (v1.10): your choices the coach had advice for, and how many
   * matched it. Kept by the view (the coach lives in `coach.ts`); older saves
   * simply don't have it yet.
   */
  coach?: { asked: number; matched: number };
  /** The hand you're going for (Guided Table); undefined until you pick one. */
  goal?: GoalId;
  /** Hand Quest: the hand to land. */
  quest?: GoalId;
  /** Missing on older saves and helper modes: relaxed. */
  level?: TableLevel;
  match?: MatchState;
}

// The other three are SpongeBob's friends Chip, Napkin and Penny (right, across, left).
export const SEAT_NAMES = ['You', 'Chip', 'Napkin', 'Penny'];
export const DRILLS = 8;
/** Drills you need right to count the set as a win. */
export const DRILL_PASS = 6;
/** Hands in an East Round, and what everybody starts with. */
export const MATCH_HANDS = 4;
export const MATCH_START = 2000;
/** East Round: what one share of a plain win is worth. */
const SHARE = 100;

const AI: Record<TableLevel, { slip: number; pong: number; chow: number; defends: boolean }> = {
  relaxed: { slip: 0.22, pong: 0.55, chow: 0.3, defends: false },
  steady: { slip: 0.08, pong: 0.8, chow: 0.6, defends: false },
  sharp: { slip: 0, pong: 1, chow: 0.9, defends: true },
};
const aiOf = (s: MahjongState) => AI[s.level ?? 'relaxed'];

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

/** A small stable hash for the AI's "relaxed" choices. */
function roll(state: MahjongState, seat: number, salt: number): number {
  let h = (state.turns * 2654435761 + seat * 40503 + salt * 97 + state.wall.length * 131) >>> 0;
  h ^= h >>> 15;
  h = Math.imul(h, 2246822519) >>> 0;
  h ^= h >>> 13;
  return (h >>> 0) / 4294967296;
}

/** Tiles every player can see: discards, called melds, flowers. (`seat`'s own hand is added for that seat.) */
export function seenKinds(state: MahjongState, seat: number): number[] {
  const seen = new Array<number>(KINDS).fill(0);
  const add = (id: number) => {
    if (!isFlower(id)) seen[kindOf(id)]++;
  };
  state.players.forEach((p, i) => {
    p.discards.forEach(add);
    p.melds.forEach((m) => m.tiles.forEach(add));
    if (i === seat) p.hand.forEach(add);
  });
  return seen;
}

const clonePlayers = (ps: Player[]) => ps.map((p) => ({ hand: p.hand.slice(), melds: p.melds.map((m) => ({ ...m, tiles: m.tiles.slice() })), discards: p.discards.slice(), flowers: p.flowers.slice() }));

/** Draw for a seat from the front (or a replacement from the back); flowers are set aside and replaced. */
function drawFor(s: MahjongState, seat: number, replacement = false): number | null {
  let fromBack = replacement;
  for (;;) {
    if (!s.wall.length) return null;
    const tile = fromBack ? s.wall.pop()! : s.wall.shift()!;
    if (isFlower(tile)) {
      s.players[seat].flowers.push(tile);
      s.events.push({ seat, what: 'flower', tile });
      fromBack = true;
      continue;
    }
    s.players[seat].hand.push(tile);
    return tile;
  }
}

export function meldCount(p: Player): number {
  return p.melds.length;
}

/** What `seat` could do with a discard from `from`. */
export function claimsFor(s: MahjongState, seat: number, tile: number, from: number): Claim[] {
  const p = s.players[seat];
  const k = kindOf(tile);
  const c = countsOf(p.hand);
  const out: Claim[] = [];
  c[k]++;
  if (isComplete(c, p.melds.length)) out.push({ kind: 'mahjong' });
  c[k]--;
  if (c[k] >= 3) out.push({ kind: 'kong' });
  if (c[k] >= 2) out.push({ kind: 'pong' });
  // Chow only from the player right before you.
  if ((from + 1) % 4 === seat && k < SUITED) {
    const r = rankOf(k);
    const runs: [number, number][] = [];
    if (r >= 3 && c[k - 2] && c[k - 1]) runs.push([k - 2, k - 1]);
    if (r >= 2 && r <= 8 && c[k - 1] && c[k + 1]) runs.push([k - 1, k + 1]);
    if (r <= 7 && c[k + 1] && c[k + 2]) runs.push([k + 1, k + 2]);
    for (const w of runs) out.push({ kind: 'chow', with: w });
  }
  return out;
}

/** Take tiles of these kinds out of a hand (first copies found). */
function takeKinds(hand: number[], kinds: number[]): number[] {
  const taken: number[] = [];
  for (const k of kinds) {
    const i = hand.findIndex((id) => kindOf(id) === k && !taken.includes(id));
    if (i >= 0) taken.push(hand.splice(i, 1)[0]);
  }
  return taken;
}

/* ------------------------------------------------------------------ */
/* The table                                                           */
/* ------------------------------------------------------------------ */

function endHand(s: MahjongState, winner: number | null, selfDrawn: boolean) {
  s.phase = 'over';
  s.winner = winner;
  s.selfDrawn = selfDrawn;
  s.claims = [];
  if (winner !== null && winner >= 0) {
    s.events.push({ seat: winner, what: selfDrawn ? 'self-drawn' : 'mahjong' });
    const p = s.players[winner];
    s.patterns = patternsOf(p.hand, p.melds, p.flowers.length, selfDrawn);
  }
  if (s.match) s.match = settle(s, s.match);
}

/**
 * East Round scoring: a win on somebody's throw costs that player two shares
 * and the others one each; drawing it yourself costs everybody two. A share is
 * 100 times the hand's multiplier.
 */
function settle(s: MahjongState, m: MatchState): MatchState {
  const winner = s.winner ?? -1;
  const from = winner >= 0 && !s.selfDrawn ? (s.lastDiscard?.from ?? null) : null;
  const delta = [0, 0, 0, 0];
  if (winner >= 0) {
    const share = Math.round(SHARE * multiplierOf(s.patterns));
    for (let seat = 0; seat < 4; seat++) {
      if (seat === winner) continue;
      const pay = share * (s.selfDrawn || seat === from ? 2 : 1);
      delta[seat] -= pay;
      delta[winner] += pay;
    }
  }
  return {
    ...m,
    points: m.points.map((p, i) => p + delta[i]),
    log: [...m.log, { winner, selfDrawn: s.selfDrawn, from, delta, patterns: winner >= 0 ? s.patterns.map((p) => p.name) : [] }],
  };
}

/** Your place in an East Round, 1–4 (you win ties). */
export const matchPlace = (m: MatchState) => 1 + m.points.filter((p, i) => i !== 0 && p > m.points[0]).length;
/** Which seat throws first in a given hand of an East Round: it moves one seat each hand. */
export const firstSeat = (hand: number) => hand % 4;

/** A seat has a fresh 14 (drawn or called): it wins, or it discards. AI only. */
function aiTurn(s: MahjongState, seat: number) {
  const p = s.players[seat];
  if (isComplete(countsOf(p.hand), p.melds.length)) {
    endHand(s, seat, true);
    return;
  }
  const ai = aiOf(s);
  const ranked = rankDiscards(p.hand, p.melds.length, seenKinds(s, seat));
  // Relaxed players sometimes keep a tile they shouldn't.
  let pick = ranked.length > 1 && roll(s, seat, 1) < ai.slip ? ranked[1] : ranked[0];
  if (ai.defends && ranked[0].shanten >= 2) {
    // Sharp players who are far off throw what a dangerous neighbour already threw.
    const danger = s.players.filter((o, i) => i !== seat && (o.melds.length >= 3 || (o.melds.length >= 2 && s.wall.length < 30)));
    const safe = danger.length ? ranked.find((o) => o.shanten <= ranked[0].shanten + 1 && danger.every((d) => d.discards.some((id) => kindOf(id) === o.kind))) : undefined;
    if (safe) pick = safe;
  }
  const i = p.hand.findIndex((id) => kindOf(id) === pick.kind);
  discardFrom(s, seat, p.hand[i]);
}

function discardFrom(s: MahjongState, seat: number, tile: number) {
  const p = s.players[seat];
  p.hand.splice(p.hand.indexOf(tile), 1);
  p.discards.push(tile);
  s.lastDiscard = { tile, from: seat };
  s.events.push({ seat, what: 'discard', tile });
  if (seat === 0) s.drawn = null;
  resolveDiscard(s, true);
}

/** Who takes the last discard: you get asked first (unless an AI can win on it). */
function resolveDiscard(s: MahjongState, askYou: boolean) {
  const { tile, from } = s.lastDiscard!;
  const order = [1, 2, 3].map((d) => (from + d) % 4);
  // Anyone who can win on it does (an AI's Mahjong beats your Pong).
  // (Once you've passed, the AIs may win on it.)
  const youWin = askYou && from !== 0 && claimsFor(s, 0, tile, from).some((c) => c.kind === 'mahjong');
  for (const seat of order) {
    if (seat === 0) continue;
    if (claimsFor(s, seat, tile, from).some((c) => c.kind === 'mahjong') && !youWin) {
      s.players[seat].hand.push(tile);
      s.players[from].discards.pop();
      endHand(s, seat, false);
      return;
    }
  }
  if (askYou && from !== 0) {
    const mine = claimsFor(s, 0, tile, from);
    if (mine.length) {
      s.phase = 'claim';
      s.turn = from;
      s.claims = mine;
      return;
    }
  }
  // Relaxed AI calls: pongs and kongs sometimes, chows now and then.
  for (const seat of order) {
    if (seat === 0) continue;
    const opts = claimsFor(s, seat, tile, from);
    const p = s.players[seat];
    const before = shanten(countsOf(p.hand), p.melds.length);
    const kong = opts.find((c) => c.kind === 'kong');
    const pong = opts.find((c) => c.kind === 'pong');
    const k = kindOf(tile);
    if ((kong || pong) && (isHonor(k) || roll(s, seat, 2) < aiOf(s).pong)) {
      const c = countsOf(p.hand);
      c[k] -= 2;
      if (shanten(c, p.melds.length + 1) <= before) {
        callMeld(s, seat, kong ? { kind: 'kong' } : { kind: 'pong' });
        return;
      }
    }
    const chow = opts.find((c): c is Extract<Claim, { kind: 'chow' }> => c.kind === 'chow');
    if (chow && roll(s, seat, 3) < aiOf(s).chow) {
      const c = countsOf(p.hand);
      c[chow.with[0]]--, c[chow.with[1]]--;
      if (shanten(c, p.melds.length + 1) < before) {
        callMeld(s, seat, chow);
        return;
      }
    }
  }
  nextDraw(s, (from + 1) % 4);
}

/** A seat calls the last discard into a meld, then it's their turn. */
function callMeld(s: MahjongState, seat: number, claim: Exclude<Claim, { kind: 'mahjong' }>) {
  const { tile, from } = s.lastDiscard!;
  const p = s.players[seat];
  const k = kindOf(tile);
  s.players[from].discards.pop();
  const own = claim.kind === 'chow' ? takeKinds(p.hand, claim.with) : takeKinds(p.hand, claim.kind === 'kong' ? [k, k, k] : [k, k]);
  const tiles = [...own, tile].sort((a, b) => kindOf(a) - kindOf(b));
  p.melds.push({ kind: claim.kind, tiles, from });
  s.events.push({ seat, what: claim.kind, tile });
  s.lastDiscard = null;
  s.claims = [];
  s.turn = seat;
  s.phase = 'discard';
  if (claim.kind === 'kong') {
    const replacement = drawFor(s, seat, true);
    if (replacement === null) {
      endHand(s, -1, false);
      return;
    }
    if (seat === 0) s.drawn = replacement;
  }
  if (seat !== 0) aiTurn(s, seat);
}

/** The next seat draws and plays (AI) or waits for you. */
function nextDraw(s: MahjongState, seat: number) {
  s.turns++;
  s.turn = seat;
  s.phase = 'discard';
  s.lastDiscard = null;
  s.claims = [];
  const tile = drawFor(s, seat);
  if (tile === null) {
    endHand(s, -1, false);
    return;
  }
  s.events.push({ seat, what: 'draw' });
  if (seat === 0) {
    s.drawn = tile;
    s.myTurns++;
    return;
  }
  aiTurn(s, seat);
}

function begin(state: MahjongState): MahjongState {
  return { ...state, wall: state.wall.slice(), players: clonePlayers(state.players), events: [], claims: state.claims.slice() };
}

/** Go for this hand (Guided Table). You can change your mind any time. */
export function setGoal(state: MahjongState, goal: GoalId): MahjongState | null {
  if (state.mode !== 'coach' || state.phase === 'over' || !isGoalId(goal)) return null;
  return { ...state, goal };
}

/** The hand the coach is helping toward. */
export const goalOf = (s: MahjongState): GoalId => s.quest ?? s.goal ?? 'any';

/** Unseen copies of each kind, from your seat. */
export const unseen = (s: MahjongState): number[] => seenKinds(s, 0).map((n) => Math.max(0, 4 - n));

/** East Round: the hand is settled and there's another to play. */
export const canNextHand = (s: MahjongState) => Boolean(s.match && s.phase === 'over' && s.match.hand + 1 < MATCH_HANDS);

/** Deal the next hand of an East Round. */
export function nextHand(state: MahjongState): MahjongState | null {
  if (!canNextHand(state) || !state.match) return null;
  const hand = state.match.hand + 1;
  return dealTable({ ...state, match: { ...state.match, hand } }, new Rng(state.match.seeds[hand - 1]), firstSeat(hand));
}

/* ------------------------------------------------------------------ */
/* Your moves                                                          */
/* ------------------------------------------------------------------ */

/** Discard a tile from your hand (your turn). */
export function discard(state: MahjongState, tile: number): MahjongState | null {
  if (state.mode === 'drills' || state.phase !== 'discard' || state.turn !== 0 || !state.players[0].hand.includes(tile)) return null;
  const s = begin(state);
  discardFrom(s, 0, tile);
  return s;
}

/** Your hand is complete on your own draw: declare it. */
export function declareSelfDrawn(state: MahjongState): MahjongState | null {
  const p = state.players[0];
  if (state.phase !== 'discard' || state.turn !== 0 || !isComplete(countsOf(p.hand), p.melds.length)) return null;
  const s = begin(state);
  endHand(s, 0, true);
  return s;
}

/** Kongs you could declare from your own hand right now (four of a kind). */
export function concealedKongs(state: MahjongState): number[] {
  if (state.phase !== 'discard' || state.turn !== 0) return [];
  const c = countsOf(state.players[0].hand);
  return c.flatMap((n, k) => (n === 4 ? [k] : []));
}

export function declareKong(state: MahjongState, kind: number): MahjongState | null {
  if (!concealedKongs(state).includes(kind)) return null;
  const s = begin(state);
  const p = s.players[0];
  const tiles = takeKinds(p.hand, [kind, kind, kind, kind]);
  p.melds.push({ kind: 'kong', tiles });
  s.events.push({ seat: 0, what: 'kong', tile: tiles[0] });
  const tile = drawFor(s, 0, true);
  if (tile === null) endHand(s, -1, false);
  else s.drawn = tile;
  return s;
}

/** Take the last discard (phase 'claim'). */
export function claim(state: MahjongState, c: Claim): MahjongState | null {
  if (state.phase !== 'claim' || !state.lastDiscard) return null;
  const ok = state.claims.some((x) => x.kind === c.kind && (c.kind !== 'chow' || (x.kind === 'chow' && x.with[0] === c.with[0] && x.with[1] === c.with[1])));
  if (!ok) return null;
  const s = begin(state);
  if (c.kind === 'mahjong') {
    s.players[0].hand.push(s.lastDiscard!.tile);
    s.players[s.lastDiscard!.from].discards.pop();
    endHand(s, 0, false);
    return s;
  }
  callMeld(s, 0, c);
  return s;
}

/** Let the discard go by. */
export function pass(state: MahjongState): MahjongState | null {
  if (state.phase !== 'claim') return null;
  const s = begin(state);
  s.claims = [];
  resolveDiscard(s, false);
  return s;
}

/* ------------------------------------------------------------------ */
/* Coaching                                                            */
/* ------------------------------------------------------------------ */

/** Ready tracker: the tiles that would win your hand and how many are still out there. */
export function readyTiles(state: MahjongState): { kind: number; left: number }[] {
  const p = state.players[0];
  const hand = state.phase === 'discard' && state.turn === 0 ? null : p.hand;
  if (!hand) return [];
  const c = countsOf(hand);
  if (shanten(c, p.melds.length) !== 0) return [];
  const seen = seenKinds(state, 0);
  return winningKinds(c, p.melds.length).map((kind) => ({ kind, left: Math.max(0, 4 - seen[kind]) }));
}

/** What each discard would leave you (for the coach glows and the hint). */
export function myDiscards(state: MahjongState) {
  const p = state.players[0];
  return rankDiscards(p.hand, p.melds.length, seenKinds(state, 0));
}

/** Tiles in your hand that work with others (pairs, runs, near-runs). The rest are loners. */
export function connected(hand: readonly number[]): Set<number> {
  const c = countsOf(hand);
  const out = new Set<number>();
  for (const id of hand) {
    const k = kindOf(id);
    const near = c[k] >= 2 || (k < SUITED && [-2, -1, 1, 2].some((d) => {
      const j = k + d;
      return j >= 0 && j < SUITED && Math.floor(j / 9) === Math.floor(k / 9) && c[j] > 0;
    }));
    if (near) out.add(id);
  }
  return out;
}

/* ------------------------------------------------------------------ */
/* Strategy drills                                                     */
/* ------------------------------------------------------------------ */

/** A complete hand (4 sets + pair) as kinds, built at random. */
function randomComplete(rng: Rng): number[] | null {
  const used = new Array<number>(KINDS).fill(0);
  const out: number[] = [];
  const add = (ks: number[]) => {
    if (ks.some((k) => used[k] + ks.filter((x) => x === k).length > 4)) return false;
    ks.forEach((k) => used[k]++);
    out.push(...ks);
    return true;
  };
  // Drills stay in two suits (plus a few honors) so the shapes interlock.
  const suits = rng.shuffle([0, 1, 2]).slice(0, 2);
  for (let set = 0; set < 4; set++) {
    let placed = false;
    for (let t = 0; t < 30 && !placed; t++) {
      const suit = rng.pick(suits);
      if (rng.bool(0.62)) {
        const r = rng.int(0, 6);
        placed = add([suit * 9 + r, suit * 9 + r + 1, suit * 9 + r + 2]);
      } else {
        const k = rng.bool(0.15) ? rng.int(27, 33) : suit * 9 + rng.int(0, 8);
        placed = add([k, k, k]);
      }
    }
    if (!placed) return null;
  }
  for (let t = 0; t < 30; t++) {
    const k = rng.pick(suits) * 9 + rng.int(0, 8);
    if (add([k, k])) return out;
  }
  return null;
}

/** Ids for a list of kinds (a different copy for repeats). */
function idsFor(kinds: number[]): number[] {
  const n = new Array<number>(KINDS).fill(0);
  return kinds.map((k) => k * 4 + n[k]++);
}

/**
 * One drill: a ready-ish 14-tile hand with exactly one best discard (the one
 * that keeps it ready with the most winning tiles, or closest with the most
 * helpful tiles), and a real alternative that's worse.
 */
export function makeDrill(rng: Rng): Drill | null {
  const done = randomComplete(rng);
  if (!done) return null;
  const kinds = done.slice();
  // Take one tile out (the hand is now waiting), then add a tile that tangles with the rest.
  kinds.splice(rng.int(0, kinds.length - 1), 1);
  const anchor = rng.pick(kinds.filter((k) => k < SUITED));
  const offs = [-2, -1, 1, 2].map((d) => anchor + d).filter((k) => k >= 0 && k < SUITED && Math.floor(k / 9) === Math.floor(anchor / 9));
  const extra = rng.pick(offs.length ? offs : [anchor]);
  const counts = new Array<number>(KINDS).fill(0);
  kinds.forEach((k) => counts[k]++);
  if (counts[extra] >= 4) return null;
  kinds.push(extra);
  const hand = idsFor(kinds.sort((a, b) => a - b));
  // The added tile can land right back where one came from: an already-winning hand is no drill.
  if (isComplete(countsOf(hand), 0)) return null;
  const options = rankDiscards(hand, 0, countsOf(hand), true);
  const [best, second] = options;
  if (!best || !second) return null;
  // Exactly one best, and the runner-up has to be a real (but worse) choice.
  if (best.shanten === second.shanten && best.ukeire === second.ukeire) return null;
  if (second.shanten > best.shanten + 1) return null;
  if (best.shanten > 1) return null;
  return { hand, options, best: best.kind };
}

function makeDrills(rng: Rng): Drill[] {
  const out: Drill[] = [];
  for (let tries = 0; out.length < DRILLS && tries < 400; tries++) {
    const d = makeDrill(rng);
    if (d && !out.some((x) => x.hand.join() === d.hand.join())) out.push(d);
  }
  return out;
}

/** Answer the current drill with a tile from its hand. */
export function answerDrill(state: MahjongState, tile: number): MahjongState | null {
  if (state.mode !== 'drills' || state.drillPicks.length > state.drillIndex) return null;
  const drill = state.drills[state.drillIndex];
  if (!drill?.hand.includes(tile)) return null;
  return { ...state, drillPicks: [...state.drillPicks, kindOf(tile)] };
}

/** On to the next drill (after reading the answer). */
export function nextDrill(state: MahjongState): MahjongState | null {
  if (state.mode !== 'drills' || state.drillPicks.length <= state.drillIndex) return null;
  const drillIndex = state.drillIndex + 1;
  return { ...state, drillIndex, phase: drillIndex >= state.drills.length ? 'over' : state.phase };
}

/** Is a drill pick as good as the best one (same shanten and helpful tiles)? */
export function drillCorrect(drill: Drill, kind: number): boolean {
  const best = drill.options[0];
  const pick = drill.options.find((o) => o.kind === kind);
  return Boolean(pick && pick.shanten === best.shanten && pick.ukeire === best.ukeire);
}

export const drillScore = (s: MahjongState) => s.drillPicks.reduce((n, k, i) => n + (s.drills[i] && drillCorrect(s.drills[i], k) ? 1 : 0), 0);

/* ------------------------------------------------------------------ */
/* Dealing                                                             */
/* ------------------------------------------------------------------ */

const freshPlayers = (): Player[] => Array.from({ length: 4 }, () => ({ hand: [], melds: [], discards: [], flowers: [] }));

/** Shuffle, deal 13 each, and play up to your first decision. */
function dealTable(base: MahjongState, rng: Rng, first = 0): MahjongState {
  const s: MahjongState = {
    ...base,
    wall: rng.shuffle(Array.from({ length: TILE_COUNT }, (_, i) => i)),
    players: freshPlayers(),
    turn: first,
    phase: 'discard',
    lastDiscard: null,
    claims: [],
    drawn: null,
    winner: null,
    selfDrawn: false,
    events: [],
    patterns: [],
  };
  for (let round = 0; round < 13; round++) for (let seat = 0; seat < 4; seat++) drawFor(s, seat);
  s.events = [];
  // Whoever is first draws their 14th. When that's you, it's your move.
  nextDraw(s, first);
  if (first === 0) s.events = s.events.filter((e) => e.what === 'flower');
  return s;
}

/** Steps away a Hand Quest starts (at most). */
export const QUEST_STEPS = 3;

/** Hand Quest: pick a hand, then trade tiles with the wall until your deal leans toward it. */
function dealQuest(base: MahjongState, rng: Rng): MahjongState {
  const quest = rng.pick(ALL_GOALS);
  const s = dealTable({ ...base, quest }, rng);
  const hand = s.players[0].hand;
  for (let i = 0; i < 10; i++) {
    const fit = fitGoal(countsOf(hand), [], quest);
    if (!fit || fit.steps <= QUEST_STEPS) break;
    const want = countsOf(fit.target.map((k) => k * 4));
    const spare = rng.shuffle(hand.filter((id) => want[kindOf(id)]-- <= 0));
    const swap = rng.shuffle(fit.missing).map((k) => s.wall.findIndex((id) => !isFlower(id) && kindOf(id) === k)).find((at) => at >= 0);
    if (swap === undefined || !spare.length) break;
    const out = hand.indexOf(spare[0]);
    if (s.drawn === hand[out]) s.drawn = s.wall[swap];
    [hand[out], s.wall[swap]] = [s.wall[swap], hand[out]];
  }
  return s;
}

/* ------------------------------------------------------------------ */
/* Engine                                                              */
/* ------------------------------------------------------------------ */

const WIN_BASE = 600;
const READY_POINTS = 120;
const DRILL_POINTS = 150;
/** Hand Quest: landing the hand it asked for. */
export const QUEST_BONUS = 400;
/** East Round: what each place adds to your final score. */
export const PLACE_BONUS = [1000, 500, 200, 0];

export function handScore(s: MahjongState): number {
  if (s.mode === 'drills') return drillScore(s) * DRILL_POINTS;
  if (s.match) return Math.max(0, s.match.points[0]);
  if (s.winner === 0) return Math.round(WIN_BASE * multiplierOf(s.patterns));
  return 0;
}

export const mahjongEngine: GameEngine<MahjongState, MahjongOptions> = {
  id: 'mahjong',
  saveVersion: 1,
  defaultOptions: { mode: 'coach', level: 'relaxed' },
  optionDefs: [
    {
      key: 'mode',
      label: 'Table',
      choices: [
        { value: 'coach', label: 'Guided Table (Coach)' },
        { value: 'drills', label: 'Strategy Drills' },
        { value: 'free', label: 'Open Table (Free Play)' },
        { value: 'match', label: 'East Round (4 hands)' },
        { value: 'quest', label: 'Hand Quest' },
      ],
    },
    {
      key: 'level',
      label: 'Opponents (Free Play and East Round)',
      choices: [
        { value: 'relaxed', label: 'Relaxed' },
        { value: 'steady', label: 'Steady' },
        { value: 'sharp', label: 'Sharp' },
      ],
    },
  ],
  variantOf: (o) => o.mode,
  create(rng, { mode, level }) {
    const base: MahjongState = {
      mode,
      wall: [],
      players: freshPlayers(),
      turn: 0,
      phase: 'discard',
      lastDiscard: null,
      claims: [],
      drawn: null,
      winner: null,
      selfDrawn: false,
      events: [],
      turns: 0,
      myTurns: 0,
      patterns: [],
      drills: [],
      drillIndex: 0,
      drillPicks: [],
    };
    if (mode === 'drills') return { ...base, drills: makeDrills(rng) };
    if (mode === 'quest') return dealQuest(base, rng);
    if (mode === 'free') return dealTable({ ...base, level }, rng);
    if (mode === 'match') {
      const seeds = Array.from({ length: MATCH_HANDS - 1 }, () => rng.int(1, 2 ** 30));
      return dealTable({ ...base, level, match: { hand: 0, points: [0, 0, 0, 0].map(() => MATCH_START), log: [], seeds } }, rng);
    }
    return dealTable(base, rng);
  },
  status(s) {
    if (s.mode === 'drills') return s.drillIndex >= s.drills.length ? (drillScore(s) >= DRILL_PASS ? 'won' : 'lost') : 'playing';
    if (s.phase !== 'over' || canNextHand(s)) return 'playing';
    if (s.match) return matchPlace(s.match) === 1 ? 'won' : 'lost';
    if (s.quest) return s.winner === 0 && goalMet(s.quest, s.patterns) ? 'won' : 'lost';
    return s.winner === 0 ? 'won' : 'lost';
  },
  score: handScore,
  finalize(s, { cleared }) {
    if (s.mode === 'drills') {
      const right = drillScore(s);
      return {
        score: right * DRILL_POINTS + (right === s.drills.length ? 400 : 0),
        metrics: [{ key: 'best-drills', label: 'Most Drills Right (of 8)', value: right, better: 'higher', format: 'int' }],
        flags: right === s.drills.length ? ['drill-ace'] : [],
        headline: { label: 'Drills right', value: right, of: s.drills.length, format: 'int' },
      };
    }
    if (s.match) {
      const place = matchPlace(s.match);
      const mine = s.match.log.filter((h) => h.winner === 0);
      const points = Math.max(0, s.match.points[0]);
      const done = s.match.log.length >= MATCH_HANDS;
      const names: Record<string, string> = { 'All Chows': 'all-chows', 'All Pongs': 'all-pongs', 'Full Straight': 'straight', 'Half Flush': 'half-flush', 'All Honors': 'half-flush', 'Full Flush': 'full-flush', 'Dragon Pong': 'dragon-pong' };
      return {
        // Points kept over 1,000, plus the place you finished in.
        score: done ? Math.max(0, points - 1000) + PLACE_BONUS[place - 1] : Math.round(Math.max(0, points - MATCH_START) / 2),
        metrics: done ? [{ key: 'best-round', label: 'Best East Round (points)', value: points, better: 'higher', format: 'int' }] : [],
        flags: [...new Set(mine.flatMap((h) => h.patterns.map((n) => names[n]).filter(Boolean)))],
        headline: { label: 'Points', value: points, format: 'int', detail: done ? `${['1st', '2nd', '3rd', '4th'][place - 1]} place` : 'stopped early' },
      };
    }
    const me = s.players[0];
    const ready = shanten(countsOf(me.hand), me.melds.length) === 0;
    if (s.quest) {
      const won = s.winner === 0;
      const base = won ? Math.round(WIN_BASE * multiplierOf(s.patterns)) : ready ? READY_POINTS : 0;
      return {
        score: base + (cleared ? QUEST_BONUS : 0),
        metrics: cleared ? [{ key: 'quest-turns', label: 'Fastest Hand Quest (your turns)', value: s.myTurns, better: 'lower', format: 'int' }] : [],
        flags: cleared ? s.patterns.map((p) => p.id) : [],
        headline: { label: 'Your turns', value: s.myTurns, format: 'int', detail: cleared ? goalName(s.quest) : won ? 'won with another hand' : handOutcome(s, false, ready) },
      };
    }
    const score = cleared ? handScore(s) : ready ? READY_POINTS : 0;
    return {
      headline: tableHeadline(s, cleared, ready),
      score,
      metrics: cleared
        ? [
            { key: 'best-hand', label: 'Best Winning Hand', value: score, better: 'higher', format: 'int' },
            { key: 'fewest-turns', label: 'Fastest Mahjong (your turns)', value: s.myTurns, better: 'lower', format: 'int' },
          ]
        : [],
      flags: cleared ? s.patterns.filter((p) => p.id !== 'flowers' && p.id !== 'self-drawn' && p.id !== 'concealed').map((p) => p.id) : [],
    };
  },
};

/** How the hand ended, in a few words (Daily hub and receipt). */
export function handOutcome(s: MahjongState, cleared: boolean, ready: boolean): string {
  if (cleared) return `won in ${s.myTurns} turns`;
  if (s.winner !== null && s.winner > 0) return `${SEAT_NAMES[s.winner]} won`;
  return ready ? 'ready, no win' : 'wall ran out';
}

/** Guided Table: how often you matched the coach. Open Table: your turns. */
function tableHeadline(s: MahjongState, cleared: boolean, ready: boolean): RunHeadline {
  const detail = handOutcome(s, cleared, ready);
  const asked = s.coach?.asked ?? 0;
  if (s.mode === 'coach' && asked > 0) return { label: 'Coach match', value: Math.round(((s.coach?.matched ?? 0) / asked) * 100), format: 'pct', detail };
  return { label: 'Your turns', value: s.myTurns, format: 'int', detail };
}

export { FLOWER_IDS };
