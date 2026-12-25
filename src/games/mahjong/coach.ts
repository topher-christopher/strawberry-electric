/**
 * The Guided Table's teacher (pure, no React): what to do right now and why,
 * when the other choice would be right, how your hand reads, and what the
 * other three players are showing you.
 *
 * You choose the hand to go for (v1.11, `goals.ts`); with one picked, every
 * piece of advice aims there, and `planCheck` speaks up when another hand has
 * pulled ahead. With "Fastest win", its picks are about speed first (fewest steps to Ready, then the most unseen
 * tiles that help). One-suit chasing and safety only break ties or get called
 * out as "if you'd rather…", and nothing here ever changes the table.
 */
import { concealedKongs, goalOf, SEAT_NAMES, seenKinds, unseen, type Claim, type MahjongState } from './engine';
import { fitGoal, goalDraws, goalMet, goalName, infoOf, rankForGoal, suggestHands, type GoalDiscard, type GoalId, type Suggestion } from './goals';
import {
  countsOf,
  improvingKinds,
  isComplete,
  isDragon,
  isHonor,
  isTerminal,
  patternsOf,
  kindName,
  kindOf,
  rankDiscards,
  rankOf,
  shanten,
  SUITED,
  suitName,
  suitOf,
  winningKinds,
  type DiscardOption,
  type Meld,
  type Suit,
} from './tiles';

/** A short lesson. `tiles` are kinds (0–37) drawn under the text. */
export interface Note {
  title: string;
  body: string;
  tiles?: number[];
}

export type Move =
  | { type: 'mahjong' }
  | { type: 'kong'; kind: number }
  | { type: 'discard'; kind: number }
  | { type: 'claim'; claim: Claim }
  | { type: 'pass' };

/** One thing you could do, and where it leaves you. */
export interface Choice {
  label: string;
  tiles: number[];
  result: string;
  best: boolean;
}

export interface Advice {
  move: Move;
  /** e.g. `Throw 9 Characters`, `Pass`. */
  headline: string;
  /** The one-paragraph reason. */
  why: string;
  tiles: number[];
  notes: Note[];
  /** "If things were different…" (when the other move would be right). */
  whatIf: Note[];
  choices: Choice[];
  /** Your hand sorted into sets, pairs and leftovers (after the advised move). */
  reading: Note[];
}

/* ------------------------------------------------------------------ */
/* Words                                                               */
/* ------------------------------------------------------------------ */

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;
export const distance = (s: number) => (s <= 0 ? 'Ready' : `${plural(s, 'step')} from Ready`);
const honorWord = (k: number) => (isDragon(k) ? 'Dragon' : 'Wind');
const names = (kinds: number[]) => {
  const n = kinds.map(kindName);
  return n.length < 2 ? (n[0] ?? '') : `${n.slice(0, -1).join(', ')} or ${n[n.length - 1]}`;
};
const chowKinds = (c: Extract<Claim, { kind: 'chow' }>, tile: number) => [c.with[0], tile, c.with[1]].sort((a, b) => a - b);

/* ------------------------------------------------------------------ */
/* Reading a hand                                                      */
/* ------------------------------------------------------------------ */

export interface HandGroups {
  sets: number[][];
  pair: number[] | null;
  /** Two tiles waiting for a third, only as many as you still need. */
  partials: number[][];
  /** Two-tile shapes beyond the four sets you need. */
  extra: number[][];
  loose: number[];
}

interface Split {
  sets: number[][];
  partials: number[][];
  pair: number[] | null;
}

/** Every way to split one block (a suit, or the honors), one example per shape count. */
function splitBlock(c: number[], offset: number, suited: boolean): Split[] {
  const best = new Map<string, Split>();
  const visited = new Set<string>();
  const sets: number[][] = [];
  const partials: number[][] = [];
  let pair: number[] | null = null;
  const rec = (from: number) => {
    let i = from;
    while (i < c.length && c[i] === 0) i++;
    const shape = `${sets.length},${partials.length},${pair ? 1 : 0}`;
    const state = `${i}|${c.join('')}|${shape}`;
    if (visited.has(state)) return;
    visited.add(state);
    if (i >= c.length) {
      if (!best.has(shape)) best.set(shape, { sets: sets.slice(), partials: partials.slice(), pair });
      return;
    }
    const take = (at: number[], into: number[][] | 'pair') => {
      if (at.some((j) => j >= c.length || c[j] < at.filter((x) => x === j).length)) return;
      at.forEach((j) => c[j]--);
      const group = at.map((j) => offset + j);
      if (into === 'pair') pair = group;
      else into.push(group);
      rec(i);
      if (into === 'pair') pair = null;
      else into.pop();
      at.forEach((j) => c[j]++);
    };
    if (!pair && c[i] >= 2) take([i, i], 'pair');
    if (c[i] >= 3) take([i, i, i], sets);
    if (suited) take([i, i + 1, i + 2], sets);
    if (c[i] >= 2) take([i, i], partials);
    if (suited) {
      take([i, i + 1], partials);
      take([i, i + 2], partials);
    }
    // Leave this one tile loose.
    c[i]--;
    rec(i);
    c[i]++;
  };
  rec(0);
  return [...best.values()];
}

/** Which tiles would turn a two-tile shape into a set. */
export function partialWaits(g: number[]): number[] {
  const [a, b] = g;
  if (a === b) return [a];
  if (b - a === 2) return [a + 1];
  const out: number[] = [];
  if (rankOf(a) >= 2) out.push(a - 1);
  if (rankOf(b) <= 8) out.push(b + 1);
  return out;
}

/** The split of your concealed tiles that's closest to winning. */
export function readHand(c: number[], melds: number): HandGroups {
  const need = 4 - melds;
  const blocks = [splitBlock(c.slice(0, 9), 0, true), splitBlock(c.slice(9, 18), 9, true), splitBlock(c.slice(18, 27), 18, true), splitBlock(c.slice(27, 34), 27, false)];
  let bestScore = -Infinity;
  let best: Split = { sets: [], partials: [], pair: null };
  const rec = (b: number, acc: Split) => {
    if (b === blocks.length) {
      if (acc.sets.length > need) return;
      const used = Math.min(acc.partials.length, need - acc.sets.length);
      const score = (2 * acc.sets.length + used + (acc.pair ? 1 : 0)) * 100 + acc.sets.length * 10 + acc.partials.reduce((n, g) => n + partialWaits(g).length, 0);
      if (score > bestScore) {
        bestScore = score;
        best = acc;
      }
      return;
    }
    for (const s of blocks[b]) {
      if (acc.pair && s.pair) continue;
      rec(b + 1, { sets: [...acc.sets, ...s.sets], partials: [...acc.partials, ...s.partials], pair: acc.pair ?? s.pair });
    }
  };
  rec(0, best);
  const ordered = best.partials.slice().sort((a, b) => partialWaits(b).length - partialWaits(a).length);
  const room = Math.max(0, need - best.sets.length);
  const left = c.slice();
  for (const g of [...best.sets, ...ordered, ...(best.pair ? [best.pair] : [])]) for (const k of g) left[k]--;
  return {
    sets: best.sets,
    pair: best.pair,
    partials: ordered.slice(0, room),
    extra: ordered.slice(room),
    loose: left.flatMap((n, k) => new Array<number>(Math.max(0, n)).fill(k)),
  };
}

function partialNote(g: number[], seen: number[]): Note {
  const waits = partialWaits(g);
  const left = waits.reduce((n, k) => n + Math.max(0, 4 - seen[k]), 0);
  const shape = g[0] === g[1] ? 'A second pair' : g[1] - g[0] === 2 ? 'Gap run' : waits.length === 2 ? 'Open run (either end works)' : 'Edge run (only one end works)';
  const gets = g[0] === g[1] ? `one more ${kindName(g[0])} makes a Pong` : `needs ${names(waits)}`;
  return { title: shape, body: `${gets[0].toUpperCase()}${gets.slice(1)} · ${left} still unseen.`, tiles: g };
}

/** The hand, laid out as lessons: what's done, what's nearly done, what's spare. */
function readingNotes(c: number[], melds: number, seen: number[]): Note[] {
  const g = readHand(c.slice(), melds);
  const out: Note[] = [];
  const done = melds + g.sets.length;
  if (g.sets.length) out.push({ title: `Finished sets (${done} of 4)`, body: melds ? `Plus ${plural(melds, 'set')} you've already called.` : 'These are done. Keep them.', tiles: g.sets.flat() });
  if (g.pair) out.push({ title: 'Your pair', body: 'Every winning hand needs exactly one. This one is covered.', tiles: g.pair });
  else out.push({ title: 'No pair yet', body: 'You still need one pair (two identical tiles) to finish.' });
  for (const p of g.partials) out.push(partialNote(p, seen));
  if (g.extra.length) out.push({ title: 'Extra shapes', body: 'You only need 4 sets, so these are more than enough. One of them can go.', tiles: g.extra.flat() });
  if (g.loose.length) out.push({ title: 'Loose tiles', body: 'Not part of anything yet. These are usually what you throw.', tiles: g.loose });
  return out;
}

/* ------------------------------------------------------------------ */
/* Reading the table                                                   */
/* ------------------------------------------------------------------ */

export type Danger = 'quiet' | 'watch' | 'danger';

export interface PlayerRead {
  seat: number;
  name: string;
  position: string;
  level: Danger;
  verdict: string;
  facts: Note[];
  /** The suit their called sets point to. */
  collecting: Suit | null;
}

const POSITIONS = ['you', 'on your right', 'across', 'on your left'];
const SUITS: Suit[] = ['dots', 'bamboo', 'characters'];

export function readPlayer(s: MahjongState, seat: number): PlayerRead {
  const p = s.players[seat];
  const name = SEAT_NAMES[seat];
  const meldSuits = p.melds.map((m) => suitOf(kindOf(m.tiles[0]))).filter((x) => x !== 'winds' && x !== 'dragons');
  const collecting = meldSuits.length >= 2 && meldSuits.every((x) => x === meldSuits[0]) ? meldSuits[0] : null;
  const late = s.wall.length < 30;
  const level: Danger = p.melds.length >= 3 || (p.melds.length === 2 && late) ? 'danger' : p.melds.length === 2 || collecting || late ? 'watch' : 'quiet';

  const facts: Note[] = [];
  for (const m of p.melds) {
    const k = kindOf(m.tiles[0]);
    const word = m.kind === 'chow' ? 'Chow' : m.kind === 'pong' ? 'Pong' : 'Kong';
    const extra = m.kind !== 'chow' && isDragon(k) ? ' A Dragon set: their score goes up if they win.' : '';
    facts.push({ title: `Called a ${word}`, body: `${p.melds.length === 1 ? 'One' : 'This'} set is finished and face up.${extra}`, tiles: m.tiles.map(kindOf) });
  }
  if (collecting) facts.push({ title: `Looks like they're collecting ${suitName(collecting)}`, body: `Their sets are all ${suitName(collecting)}. Throwing them more ${suitName(collecting)} is risky.` });
  if (p.discards.length >= 6) {
    const thrown = SUITS.map((suit) => p.discards.filter((id) => suitOf(kindOf(id)) === suit).length);
    SUITS.forEach((suit, i) => {
      if (!thrown[i] && !collecting) facts.push({ title: `Hasn't thrown any ${suitName(suit)}`, body: `They may be holding on to ${suitName(suit)}. Not proof, just a clue.` });
    });
    const top = Math.max(...thrown);
    if (top >= 4) {
      const suit = SUITS[thrown.indexOf(top)];
      facts.push({ title: `Throwing lots of ${suitName(suit)}`, body: `They've let ${top} go, so ${suitName(suit)} is probably safer against them.` });
    }
  }
  if (!facts.length) facts.push({ title: 'Nothing to read yet', body: 'No called sets and only a few throws. Just play your own hand.' });

  const verdict =
    level === 'danger'
      ? 'Probably very close to winning. Think about safety.'
      : level === 'watch'
        ? collecting
          ? `Building ${suitName(collecting)}. Keep an eye out.`
          : late
            ? 'Late in the hand: anyone could be Ready.'
            : 'Two sets done. Getting closer.'
        : 'Not a worry yet.';
  return { seat, name, position: POSITIONS[seat], level, verdict, facts, collecting };
}

/** Players worth playing safe against. */
const threats = (s: MahjongState) => [1, 2, 3].map((seat) => readPlayer(s, seat)).filter((r) => r.level !== 'quiet');

/** Of these players, the ones who already threw this kind (so they probably don't need it). */
const threwIt = (s: MahjongState, kind: number, who: PlayerRead[]) => who.filter((r) => s.players[r.seat].discards.some((id) => kindOf(id) === kind)).map((r) => r.name);

export interface TableReport {
  /** The single most important thing to know, or null. */
  headline: string | null;
  wall: Note;
  /** Things that just happened, explained. */
  news: Note[];
  players: PlayerRead[];
}

export function tableReport(s: MahjongState): TableReport {
  const players = [3, 2, 1].map((seat) => readPlayer(s, seat));
  const left = s.wall.length;
  const turns = Math.ceil(left / 4);
  const wall: Note = {
    title: `${left} tiles left · about ${plural(turns, 'turn')} each`,
    body:
      left > 60
        ? 'Early. Build your own hand: throw loners, keep shapes that can grow.'
        : left > 24
          ? 'Middle of the hand. Start noticing who has called sets and what they never throw.'
          : 'Late. If you’re far from Ready, switch to blocking: throw tiles others already threw. If you’re Ready when the wall runs out, you still score 120.',
  };
  const news: Note[] = [];
  for (const e of s.events) {
    const who = SEAT_NAMES[e.seat];
    const k = e.tile !== undefined ? kindOf(e.tile) : -1;
    if (e.what === 'pong' || e.what === 'kong') {
      news.push({
        title: e.seat === 0 ? `You called a ${e.what === 'pong' ? 'Pong' : 'Kong'}` : `${who} ${e.what === 'pong' ? 'ponged' : 'konged'} ${kindName(k)}`,
        body:
          e.what === 'kong'
            ? `All four ${kindName(k)} are now used, so nobody else can get one. A Kong counts as one set, plus a bonus draw.`
            : `Three ${kindName(k)} are face up, so only one is left. ${e.seat === 0 ? '' : 'They skipped ahead: the turn jumps to them.'}`.trim(),
        tiles: [k],
      });
    } else if (e.what === 'chow' && e.seat !== 0) {
      news.push({ title: `${who} chowed ${kindName(k)}`, body: `They finished a run in ${suitName(suitOf(k))} using the tile thrown just before their turn.`, tiles: [k] });
    } else if (e.what === 'flower') {
      news.push({
        title: e.seat === 0 ? 'You drew a Flower' : `${who} drew a Flower`,
        body: e.seat === 0 ? 'Flowers are free bonuses. It’s set aside, you get a replacement tile, and it adds +½ to your score if you win.' : 'A bonus tile: set aside and replaced. It only raises their score.',
      });
    }
  }
  const danger = players.find((p) => p.level === 'danger');
  const chaser = players.find((p) => p.collecting);
  const headline = danger
    ? `${danger.name} (${danger.position}) has ${s.players[danger.seat].melds.length} sets done and may be close to winning.`
    : chaser
      ? `${chaser.name} looks to be collecting ${suitName(chaser.collecting!)}. Careful throwing it.`
      : left <= 24
        ? `Only ${left} tiles left. Start playing it safe.`
        : null;
  return { headline, wall, news, players };
}

/* ------------------------------------------------------------------ */
/* Bonus hands                                                         */
/* ------------------------------------------------------------------ */

export interface FlushChase {
  suit: Suit;
  count: number;
  total: number;
  /** Kinds in your hand that would have to go. */
  off: number[];
}

/** Are most of your tiles one suit (plus Winds and Dragons)? */
export function flushChase(s: MahjongState): FlushChase | null {
  const p = s.players[0];
  const all = [...p.hand, ...p.melds.flatMap((m) => m.tiles.slice(0, 3))].map(kindOf);
  const honors = all.filter(isHonor).length;
  const bySuit = SUITS.map((suit) => all.filter((k) => suitOf(k) === suit).length);
  const top = Math.max(...bySuit);
  const suit = SUITS[bySuit.indexOf(top)];
  if (p.melds.some((m) => !isHonor(kindOf(m.tiles[0])) && suitOf(kindOf(m.tiles[0])) !== suit)) return null;
  if (top < 7 || (top + honors) / all.length < 0.65) return null;
  return { suit, count: top + honors, total: all.length, off: p.hand.map(kindOf).filter((k) => !isHonor(k) && suitOf(k) !== suit) };
}

/** Each bonus pattern: can you still get it, and is it worth trying now? */
export function bonusGoals(s: MahjongState): Note[] {
  const p = s.players[0];
  const c = countsOf(p.hand);
  const called = p.melds.filter((m) => m.from !== undefined);
  const out: Note[] = [];

  const chase = flushChase(s);
  out.push(
    chase
      ? {
          title: `Half Flush ×2.5 · worth chasing`,
          body: `${chase.count} of your ${chase.total} tiles are ${suitName(chase.suit)}, Winds or Dragons. Win with only those and you get it (Full Flush ×4 if there are no Winds or Dragons at all).${chase.off.length ? ' These would need to go:' : ''}`,
          tiles: chase.off,
        }
      : { title: 'Half / Full Flush · not now', body: 'Means winning with one suit only. Your tiles are spread out, so don’t force it. Look again if 9 or more share a suit.' },
  );

  const pairs = c.filter((n) => n >= 2).length + p.melds.filter((m) => m.kind !== 'chow').length;
  out.push(
    p.melds.some((m) => m.kind === 'chow')
      ? { title: 'All Pongs ×2.5 · gone', body: 'You have a Chow, so this one is off the table this hand.' }
      : pairs >= 4
        ? { title: 'All Pongs ×2.5 · worth chasing', body: `You already have ${pairs} pairs or triples. Win with four Pongs and a pair: no runs at all. Pong when you can, and don't chow.` }
        : { title: 'All Pongs ×2.5 · not now', body: `Means four sets of three identical tiles. You have ${plural(pairs, 'pair')}; think about it at 4 or more.` },
  );

  out.push(
    p.melds.some((m) => m.kind !== 'chow')
      ? { title: 'All Chows ×1.5 · gone', body: 'You have a Pong or Kong, so this one is off this hand.' }
      : { title: 'All Chows ×1.5 · still open', body: 'Finish with four runs and any pair. It often just happens: chow freely, skip pongs.' },
  );

  out.push(
    called.length
      ? { title: 'Concealed Hand +½ · gone', body: 'It only counts if you never called another player’s tile to make a set.' }
      : { title: 'Concealed Hand +½ · still yours', body: 'Win without calling any Chow, Pong or Kong. Winning tiles from others still count.' },
  );

  const dragons = [31, 32, 33].filter((k) => c[k] >= 2);
  if (dragons.length) out.push({ title: 'Dragon Pong +½ · within reach', body: 'Three of one Dragon is an instant bonus, even by calling it. You hold these:', tiles: dragons.flatMap((k) => [k, k]) });
  return out;
}

/* ------------------------------------------------------------------ */
/* Your turn                                                           */
/* ------------------------------------------------------------------ */

const near = (c: number[], k: number) => k < SUITED && [-2, -1, 1, 2].some((d) => k + d >= 0 && k + d < SUITED && suitOf(k + d) === suitOf(k) && c[k + d] > 0);

/** Why this particular tile is the weak one (`c` = the 14-tile hand). */
export function discardRole(c: number[], k: number): string {
  if (c[k] === 1 && isHonor(k)) return `It's a lone ${honorWord(k)}. Winds and Dragons never make runs, so it only helps if you draw two more exactly like it.`;
  if (c[k] === 1 && !near(c, k)) return `It's stranded: you hold no ${suitName(suitOf(k))} within two numbers of it, so nothing in your hand works with it yet.`;
  if (c[k] === 2) return c.filter((n) => n >= 2).length >= 2 ? 'It splits a pair, but you only need one pair and you have another.' : 'It splits your only pair, but what’s left gives you more ways to finish.';
  if (c[k] >= 3) return 'You hold three or more, and one of them does more harm than good here.';
  if (isTerminal(k)) return `It's a ${rankOf(k)}, an end tile. It can only ever join one run (${rankOf(k) === 1 ? '1-2-3' : '7-8-9'}), so it's the weakest link.`;
  return 'It has neighbours, but they don’t need it: your other tiles already cover those sets.';
}

function discardResult(o: DiscardOption): string {
  if (o.shanten === 0) return o.ukeire ? `You'll be Ready: ${names(o.waits)} wins (${o.ukeire} still unseen).` : `You'll be Ready on ${names(o.waits)}, though none are left unseen.`;
  return `You'll be ${distance(o.shanten)}, with ${o.ukeire} unseen tiles that move you closer.`;
}

const tied = (a: DiscardOption, b: DiscardOption) => a.shanten === b.shanten && a.ukeire === b.ukeire;

/** Among equally fast discards: keep a flush alive, then prefer the safer tile. */
function pickAmongTies(s: MahjongState, ranked: DiscardOption[]): DiscardOption {
  const chase = flushChase(s);
  const who = threats(s);
  const value = (o: DiscardOption) => (chase?.off.includes(o.kind) ? 10 : 0) + threwIt(s, o.kind, who).length;
  return ranked.filter((o) => tied(o, ranked[0])).reduce((best, o) => (value(o) > value(best) ? o : best));
}

const without = (hand: readonly number[], kinds: number[]) => {
  const rest = hand.slice();
  for (const k of kinds) {
    const i = rest.findIndex((id) => kindOf(id) === k);
    if (i >= 0) rest.splice(i, 1);
  }
  return rest;
};

function turnAdvice(s: MahjongState): Advice {
  const p = s.players[0];
  const melds = p.melds.length;
  const c = countsOf(p.hand);
  const seen = seenKinds(s, 0);

  if (isComplete(c.slice(), melds)) {
    return {
      move: { type: 'mahjong' },
      headline: 'Tap MAHJONG!',
      why: 'Your tiles make 4 sets and a pair: you’ve won. You drew it yourself, which adds +½.',
      tiles: [],
      notes: [{ title: 'Never throw a winning hand away', body: 'A sure win beats hoping for a bigger one. Declare it.' }],
      whatIf: [],
      choices: [],
      reading: readingNotes(c, melds, seen),
    };
  }

  const ranked = rankDiscards(p.hand, melds, seen, true);
  const pick = pickAmongTies(s, ranked);

  for (const k of concealedKongs(s)) {
    const rest = countsOf(without(p.hand, [k, k, k, k]));
    if (shanten(rest.slice(), melds + 1) <= ranked[0].shanten) {
      return {
        move: { type: 'kong', kind: k },
        headline: `Declare a Kong of ${kindName(k)}`,
        why: 'You hold all four. Showing them finishes a set, gives you a free extra draw, and doesn’t slow you down.',
        tiles: [k, k, k, k],
        notes: [{ title: 'What is a Kong?', body: 'Four identical tiles. It counts as one set, and you draw a replacement so you aren’t short.' }],
        whatIf: [{ title: 'When to keep them hidden', body: `If one of the four is part of a run you need (say ${kindName(k)} plus its neighbours), breaking it into a Pong and a spare tile is better than a Kong.` }],
        choices: [],
        reading: readingNotes(rest, melds + 1, seen),
      };
    }
  }

  const after = countsOf(p.hand);
  after[pick.kind]--;
  const seenAfter = seen.slice();
  const helpful = improvingKinds(after.slice(), melds, seenAfter);
  const who = threats(s);
  const chase = flushChase(s);
  const same = ranked.filter((o) => tied(o, pick) && o.kind !== pick.kind).map((o) => o.kind);

  const notes: Note[] = [
    { title: 'Why this tile', body: discardRole(c, pick.kind), tiles: [pick.kind] },
    pick.shanten === 0
      ? { title: 'You’ll be Ready!', body: `“Ready” means one tile from winning. ${pick.waits.map((k) => `${kindName(k)}: ${Math.max(0, 4 - seen[k])} unseen`).join(' · ')}.`, tiles: pick.waits }
      : {
          title: `What you're hoping to draw (${pick.ukeire} tiles)`,
          body: `You'll be ${distance(pick.shanten)}. Any of these brings you one step closer:`,
          tiles: helpful.map((h) => h.kind),
        },
  ];
  if (same.length) notes.push({ title: 'Just as good', body: 'Throwing one of these leaves you equally fast, so it’s your call:', tiles: same });
  if (who.length) {
    const safe = threwIt(s, pick.kind, who);
    notes.push(
      safe.length
        ? { title: 'Safety check: looks OK', body: `${safe.join(' and ')} already threw ${kindName(pick.kind)}, so they're unlikely to want it.` }
        : { title: 'Safety check', body: `${who.map((r) => r.name).join(' and ')} ${who.length === 1 ? 'is' : 'are'} worth watching and ${who.length === 1 ? 'hasn’t' : 'haven’t'} thrown ${kindName(pick.kind)}. Some risk, but it's your fastest throw.` },
    );
  }

  const whatIf: Note[] = [];
  const safeTiles = [...new Set(p.hand.map(kindOf))].filter((k) => who.length && threwIt(s, k, who).length);
  whatIf.push(
    safeTiles.length
      ? { title: 'If you wanted to play safe instead', body: 'When someone looks close and you don’t, throw a tile they already threw, even if it slows you down. You have:', tiles: safeTiles }
      : { title: 'Later: if an opponent gets dangerous', body: 'Once someone has 3 sets showing, it can be smarter to throw a tile they already threw than your “best” one. Their throws are the little rows under their name.' },
  );
  if (chase && chase.off.length && !chase.off.includes(pick.kind)) {
    whatIf.push({ title: `If you're going for a ${suitName(chase.suit)} flush`, body: `Throw one of these instead. It may be slower, but the win pays ×2.5 or more:`, tiles: [...new Set(chase.off)] });
  }
  if (pick.kind >= 31 && c[pick.kind] === 1) whatIf.push({ title: 'If you had two of this Dragon', body: 'You’d keep them: a third one makes a bonus Pong. A single Dragon is much less likely to get there.' });
  else if (isHonor(pick.kind)) whatIf.push({ title: 'If you had two of these', body: 'You’d keep them as your pair or wait for a Pong. Pairs are valuable; singles aren’t.' });

  return {
    move: { type: 'discard', kind: pick.kind },
    headline: `Throw ${kindName(pick.kind)}`,
    why: `${discardRole(c, pick.kind)} ${discardResult(pick)}`,
    tiles: [pick.kind],
    notes,
    whatIf,
    choices: ranked.map((o) => ({
      label: kindName(o.kind),
      tiles: [o.kind],
      result: o.shanten === 0 ? `Ready · ${o.ukeire} winning tiles` : `${distance(o.shanten)} · ${o.ukeire} helpful`,
      best: tied(o, pick),
    })),
    reading: readingNotes(after, melds, seen),
  };
}

/* ------------------------------------------------------------------ */
/* Someone threw a tile you can use                                    */
/* ------------------------------------------------------------------ */

interface Call {
  claim: Exclude<Claim, { kind: 'mahjong' }>;
  label: string;
  tiles: number[];
  shanten: number;
  ukeire: number;
  /** What you'd throw right after (not for a Kong). */
  then: number | null;
  rest: number[];
}

const WHAT_IS: Record<'chow' | 'pong' | 'kong', Note> = {
  chow: { title: 'What is a Chow?', body: 'A run of three in one suit, like 3-4-5. You can only take it from the player on your left (the one right before you). It goes face up.' },
  pong: { title: 'What is a Pong?', body: 'Three identical tiles. You can take the third from anybody. It goes face up and the turn jumps to you.' },
  kong: { title: 'What is a Kong?', body: 'All four identical tiles. It counts as one set, and you draw a replacement tile.' },
};

function claimAdvice(s: MahjongState): Advice {
  const p = s.players[0];
  const melds = p.melds.length;
  const c = countsOf(p.hand);
  const seen = seenKinds(s, 0);
  const tile = kindOf(s.lastDiscard!.tile);
  const from = SEAT_NAMES[s.lastDiscard!.from];

  if (s.claims.some((x) => x.kind === 'mahjong')) {
    return {
      move: { type: 'claim', claim: { kind: 'mahjong' } },
      headline: 'MAHJONG! Take it',
      why: `${from} threw ${kindName(tile)}, and it completes your 4 sets and a pair. You win.`,
      tiles: [tile],
      notes: [{ title: 'Winning on someone’s throw', body: 'Any player’s discard can finish your hand, even one that would only be a Chow. Take it.' }],
      whatIf: [{ title: 'Would you ever pass a win?', body: 'Not at this table: there’s no minimum score, and if you pass, another player can win on the same tile. Some house rules require a minimum, which is the only reason experienced players hold out.' }],
      choices: [],
      reading: readingNotes(countsOf([...p.hand, s.lastDiscard!.tile]), melds, seen),
    };
  }

  const s0 = shanten(c.slice(), melds);
  const u0 = improvingKinds(c.slice(), melds, seen).reduce((n, x) => n + x.left, 0);

  const calls: Call[] = s.claims.flatMap((claim): Call[] => {
    if (claim.kind === 'mahjong') return [];
    const used = claim.kind === 'chow' ? [...claim.with] : claim.kind === 'pong' ? [tile, tile] : [tile, tile, tile];
    const rest = without(p.hand, used);
    const tiles = claim.kind === 'chow' ? chowKinds(claim, tile) : [...used, tile];
    const label = claim.kind === 'chow' ? `Chow ${tiles.map((k) => rankOf(k)).join('-')}` : claim.kind === 'pong' ? 'Pong' : 'Kong';
    if (claim.kind === 'kong') {
      const rc = countsOf(rest);
      const ukeire = improvingKinds(rc.slice(), melds + 1, seen).reduce((n, x) => n + x.left, 0);
      return [{ claim, label, tiles, shanten: shanten(rc, melds + 1), ukeire, then: null, rest }];
    }
    const best = rankDiscards(rest, melds + 1, seen)[0];
    return [{ claim, label, tiles, shanten: best.shanten, ukeire: best.ukeire, then: best.kind, rest: without(rest, [best.kind]) }];
  });

  const chase = flushChase(s);
  const breaksFlush = !isHonor(tile) && chase !== null && suitOf(tile) !== chase.suit;
  const dragonBonus = (x: Call) => isDragon(tile) && x.claim.kind !== 'chow' && x.shanten <= s0;
  const widens = (x: Call) => s0 === 0 && x.shanten === 0 && x.ukeire > u0;
  const worthIt = (x: Call) => {
    if (breaksFlush && x.shanten > 0) return false;
    return x.shanten < s0 || dragonBonus(x) || widens(x);
  };
  const take = calls.filter(worthIt).sort((a, b) => a.shanten - b.shanten || b.ukeire - a.ukeire)[0] ?? null;

  const resultOf = (x: Call) => {
    const move = x.shanten < s0 ? `${distance(s0)} → ${distance(x.shanten)}` : x.shanten === s0 ? `still ${distance(s0)}` : `falls back to ${distance(x.shanten)}`;
    return `${move}${x.then !== null ? `, then throw ${kindName(x.then)}` : ''}`;
  };
  const choices: Choice[] = [
    ...calls.map((x) => ({ label: x.label, tiles: x.tiles, result: resultOf(x), best: x === take })),
    { label: 'Pass', tiles: [], result: `stay ${distance(s0)} with ${u0} helpful tiles, hand stays as it is`, best: !take },
  ];

  const hidden = !p.melds.some((m) => m.from !== undefined);
  const costs: string[] = [];
  if (hidden) costs.push('you lose the Concealed +½');
  if (calls.some((x) => x.claim.kind === 'chow') && !calls.some((x) => x.claim.kind !== 'chow')) costs.push('All Pongs is no longer possible');
  costs.push('everyone sees those tiles and can guess what you’re collecting', 'you have fewer hidden tiles to reshape');

  const kinds = [...new Set(calls.map((x) => x.claim.kind))];
  const basics = kinds.map((k) => WHAT_IS[k]);
  const cost: Note = { title: 'What calling costs', body: `${costs.join('; ')}.`.replace(/^./, (m) => m.toUpperCase()) };

  if (take) {
    const word = take.label.split(' ')[0];
    const gain =
      take.shanten < s0
        ? take.shanten === 0
          ? `It makes you Ready: one more tile wins${take.then !== null ? ` once you throw ${kindName(take.then)}` : ''}.`
          : `It moves you from ${distance(s0)} to ${distance(take.shanten)}. Without it you’d have to draw the right tile yourself (${u0} unseen tiles help).`
        : dragonBonus(take)
          ? 'Three of one Dragon adds +½ to your score, and it doesn’t set you back.'
          : `You stay Ready but with more winning tiles (${u0} → ${take.ukeire}).`;
    const whatIf: Note[] = [];
    if (take.claim.kind === 'chow') {
      whatIf.push(
        { title: 'Pass if you were collecting pairs', body: 'With 4 or more pairs you’d be aiming for All Pongs (×2.5). One Chow kills it for the whole hand.' },
        { title: 'Pass if you were collecting one suit', body: `If most of your tiles were a different suit than ${suitName(suitOf(tile))}, this Chow would lock in the wrong color and lose a ×2.5 Flush.` },
        { title: 'Pass if it didn’t get you closer', body: 'If you already had that run finished, taking the tile just shuffles pieces around while showing your hand.' },
      );
    } else {
      const onlyPair = c.filter((n) => n >= 2).length === 1;
      whatIf.push(
        onlyPair
          ? { title: 'Heads up: this is your only pair', body: 'You’ll need to make a new one later. It’s still worth it here because a finished set is a bigger step. If it didn’t get you closer, you’d pass and keep the pair.' }
          : { title: 'Pass if it was your only pair', body: 'Ponging your one pair leaves you hunting for a new one, often no closer than before. You have another, so you’re fine here.' },
        { title: 'Pass if those tiles were busy', body: `If your pair also helps a run (like 3-3-4-5), keeping it gives you more ways to finish than a locked-in Pong.` },
        { title: 'Pass if you were going for All Chows', body: 'Any Pong rules out All Chows (×1.5).' },
      );
    }
    if (hidden && take.shanten > 1) whatIf.push({ title: 'A patient player might pass', body: 'You’re still a way off. Staying hidden keeps your options and the Concealed +½. The coach calls it because speed usually wins more hands.' });
    const others = calls.filter((x) => x !== take);
    if (others.length) whatIf.unshift({ title: `Why not ${others.map((x) => x.label).join(' or ')}?`, body: others.map((x) => `${x.label}: ${resultOf(x)}.`).join(' ') });
    return {
      move: { type: 'claim', claim: take.claim },
      headline: `Take the ${word}`,
      why: `${from} threw ${kindName(tile)}. ${gain}`,
      tiles: take.tiles,
      notes: [...basics, { title: `Why ${word} is best here`, body: gain, tiles: take.tiles }, cost],
      whatIf,
      choices,
      reading: readingNotes(countsOf(take.rest), melds + 1, seen),
    };
  }

  const offered = calls.map((x) => x.label).join(' or ');
  const why = s0 === 0 && calls.every((x) => x.shanten > 0 || x.ukeire <= u0)
    ? `You're already Ready, waiting on ${names(winningKinds(c.slice(), melds))}. Calling this would ${calls.every((x) => x.shanten > 0) ? 'break that up' : 'not give you any more ways to win'}.`
    : breaksFlush
    ? `You're collecting ${suitName(chase!.suit)}. Locking in ${suitName(suitOf(tile))} would throw away a ×2.5 Flush.`
    : calls.every((x) => x.shanten > s0)
      ? `Calling it would break up something you need and put you further from Ready.`
      : `Calling it wouldn't get you any closer (you're ${distance(s0)} either way), and it would show your tiles for nothing.`;
  const whatIf: Note[] = [
    { title: 'You would call if it moved you closer', body: 'The same offer is great when it fills a gap you actually have, taking you a step nearer to Ready.' },
    isDragon(tile)
      ? { title: 'You would call a Dragon Pong…', body: '…when it doesn’t set you back. Here it would.' }
      : { title: 'You would Pong a Dragon', body: 'Three of one Dragon is a free +½ bonus, worth taking even when it isn’t a step forward.' },
    { title: 'You would call late in the hand', body: 'If calling makes you Ready with the wall nearly empty, take it: being Ready scores 120 even without a win.' },
  ];
  return {
    move: { type: 'pass' },
    headline: 'Pass',
    why: `${from} threw ${kindName(tile)} and you could ${offered}, but don't. ${why}`,
    tiles: [tile],
    notes: [...basics, { title: 'Why passing is best here', body: why }, cost],
    whatIf,
    choices,
    reading: readingNotes(c, melds, seen),
  };
}

/**
 * Whether a move is what the coach advised (v1.10 Coach match). Any throw the
 * coach rates as just as good counts as a match.
 */
export function followsCoach(advice: Advice, move: Move): boolean {
  const want = advice.move;
  switch (move.type) {
    case 'discard':
      return want.type === 'discard' && (want.kind === move.kind || advice.choices.some((c) => c.best && c.tiles[0] === move.kind));
    case 'kong':
      return want.type === 'kong' && want.kind === move.kind;
    case 'pass':
      return want.type === 'pass';
    case 'mahjong':
      return want.type === 'mahjong' || (want.type === 'claim' && want.claim.kind === 'mahjong');
    case 'claim': {
      if (want.type !== 'claim' || want.claim.kind !== move.claim.kind) return false;
      if (want.claim.kind !== 'chow' || move.claim.kind !== 'chow') return true;
      return want.claim.with[0] === move.claim.with[0] && want.claim.with[1] === move.claim.with[1];
    }
  }
}

/* ------------------------------------------------------------------ */
/* Going for the hand you picked                                       */
/* ------------------------------------------------------------------ */

/** Your concealed tiles for judging a plan: 13 (or a full 14 on your turn). */
export function suggestions(s: MahjongState): { fastest: Suggestion | null; hands: Suggestion[] } {
  const p = s.players[0];
  return suggestHands(p.hand, p.melds, unseen(s), s.quest ?? s.goal);
}

export interface PlanCheck {
  /** `gone`: can't happen any more. `better`: another hand is clearly closer. */
  kind: 'gone' | 'better';
  text: string;
  /** What to switch to. */
  to: Suggestion;
}

/** Is the plan still a good one? Null when it is (or there isn't one). */
export function planCheck(s: MahjongState, now = suggestions(s)): PlanCheck | null {
  const goal = s.goal;
  if (s.mode !== 'coach' || !goal || !now.fastest || s.phase === 'over') return null;
  const mine = goal === 'any' ? now.fastest : now.hands.find((h) => h.goal === goal);
  const best = now.hands.find((h) => h.goal !== goal && h.fit === 'great');
  if (!mine) return { kind: 'gone', text: `${goalName(goal)} can't happen any more.`, to: best ?? now.fastest };
  // A hand that pays more and is just as close is always worth a look.
  const upgrade = now.hands.find((h) => h.goal !== goal && h.times > mine.times && h.steps <= mine.steps);
  if (upgrade) return { kind: 'better', text: `${upgrade.name} is ${upgrade.steps < mine.steps ? 'closer' : 'just as close'} and pays more (×${upgrade.times}).`, to: upgrade };
  if (goal !== 'any' && mine.steps - now.fastest.steps >= 3) return { kind: 'better', text: `${goalName(goal)} is ${plural(mine.steps - now.fastest.steps, 'step')} slower than simply winning.`, to: best && best.steps < mine.steps ? best : now.fastest };
  return null;
}

const planDistance = (steps: number, name: string) => (steps <= 0 ? `Ready for ${name}` : `${plural(steps, 'step')} from Ready for ${name}`);

/** Why a tile isn't needed for the plan. */
function offPlan(goal: GoalId, c: number[], k: number, inTarget: boolean): string {
  const family = infoOf(goal)?.family;
  const name = goalName(goal);
  if (!inTarget) {
    if ((family === 'half-flush' || family === 'full-flush') && (isHonor(k) ? family === 'full-flush' : suitName(suitOf(k)) !== name.split(' in ')[1])) return `It's the wrong suit for ${name}, so it can never be part of it.`;
    if (family === 'all-pongs' && c[k] === 1) return `All Pongs is built from pairs and triples, and this is a single.`;
    if (family === 'all-chows' && isHonor(k)) return `Winds and Dragons never make runs, so they don't help All Chows.`;
    return `${name} doesn't need it.`;
  }
  return `Of the tiles ${name} could use, this one is the hardest to finish.`;
}

function goalTurn(s: MahjongState, goal: GoalId): Advice | null {
  const p = s.players[0];
  const melds = p.melds.length;
  const c = countsOf(p.hand);
  // A finished hand is a win, whatever the plan was: the usual advice says so.
  if (isComplete(c.slice(), melds)) {
    const won = turnAdvice(s);
    if (goalMet(goal, patternsOf(p.hand, p.melds, 0, true))) return { ...won, why: `You landed it: ${goalName(goal)}. ${won.why}` };
    return s.quest ? { ...won, why: `This isn't ${goalName(goal)}, but it wins. A Hand Quest only counts with the hand it asks for, so taking it scores the points and leaves the quest for next time.` } : won;
  }
  const left = unseen(s);
  const ranked = rankForGoal(p.hand, p.melds, goal, left);
  if (!ranked) return null;
  const name = goalName(goal);
  const seen = seenKinds(s, 0);

  for (const k of concealedKongs(s)) {
    const rest = countsOf(without(p.hand, [k, k, k, k]));
    const kong: Meld = { kind: 'kong', tiles: [k * 4, k * 4 + 1, k * 4 + 2, k * 4 + 3] };
    const fit = fitGoal(rest, [...p.melds, kong], goal, left);
    if (fit && fit.steps <= ranked[0].steps) {
      return {
        move: { type: 'kong', kind: k },
        headline: `Declare a Kong of ${kindName(k)}`,
        why: `You hold all four, and they fit ${name}. It finishes a set and gives you a free extra draw.`,
        tiles: [k, k, k, k],
        notes: [{ title: 'What is a Kong?', body: 'Four identical tiles. It counts as one set, and you draw a replacement so you aren’t short.' }],
        whatIf: [],
        choices: [],
        reading: readingNotes(rest, melds + 1, seen),
      };
    }
  }

  const same = (o: GoalDiscard) => o.steps === ranked[0].steps && o.helpful === ranked[0].helpful;
  const who = threats(s);
  const pick = ranked.filter(same).reduce((best, o) => (threwIt(s, o.kind, who).length > threwIt(s, best.kind, who).length ? o : best));
  const after = c.slice();
  after[pick.kind]--;
  const fit = fitGoal(after, p.melds, goal, left);
  const fast = rankDiscards(p.hand, melds, seen)[0];
  const notes: Note[] = [
    { title: 'Why this tile', body: offPlan(goal, c, pick.kind, fit ? fit.target.includes(pick.kind) : false), tiles: [pick.kind] },
    { title: `What you're building: ${name}`, body: infoOf(goal)!.what + (fit ? ` You still need ${fit.missing.length === 1 ? 'this' : 'these'} (or something similar):` : ''), tiles: fit?.missing },
    {
      title: `What you're hoping to draw (${pick.helpful} tiles)`,
      body: pick.helpful ? 'Any of these brings the plan one step closer:' : 'Nothing left to draw helps directly. Watch the plan: a switch may be smarter.',
      tiles: pick.draws,
    },
  ];
  if (who.length) {
    const safe = threwIt(s, pick.kind, who);
    notes.push({ title: safe.length ? 'Safety check: looks OK' : 'Safety check', body: safe.length ? `${safe.join(' and ')} already threw ${kindName(pick.kind)}.` : `${who.map((r) => r.name).join(' and ')} ${who.length === 1 ? 'is' : 'are'} worth watching, and nobody dangerous has thrown ${kindName(pick.kind)} yet.` });
  }
  const whatIf: Note[] = [];
  if (fast.kind !== pick.kind) whatIf.push({ title: 'If you only wanted the fastest win', body: `Throw ${kindName(fast.kind)}: you'd be ${distance(fast.shanten)} for any hand at all.`, tiles: [fast.kind] });
  const check = planCheck(s);
  if (check) whatIf.unshift({ title: 'Is the plan still right?', body: `${check.text} You can switch to ${check.to.name} any time from the plan bar.` });
  return {
    move: { type: 'discard', kind: pick.kind },
    headline: `Throw ${kindName(pick.kind)}`,
    why: `${notes[0].body} You'll be ${planDistance(pick.steps, name)}, with ${plural(pick.helpful, 'unseen tile')} that ${pick.helpful === 1 ? 'helps' : 'help'}.`,
    tiles: [pick.kind],
    notes,
    whatIf,
    choices: ranked.map((o) => ({
      label: kindName(o.kind),
      tiles: [o.kind],
      result: `${planDistance(o.steps, name)}${o.steps === ranked[0].steps ? ` · ${o.helpful} helpful` : ''}`,
      best: same(o),
    })),
    reading: readingNotes(after, melds, seen),
  };
}

function goalClaim(s: MahjongState, goal: GoalId): Advice | null {
  const base = claimAdvice(s);
  // A win is a win. (On a Hand Quest too: the points still count.)
  if (s.claims.some((x) => x.kind === 'mahjong')) return base;
  const p = s.players[0];
  const c = countsOf(p.hand);
  const left = unseen(s);
  const now = fitGoal(c, p.melds, goal, left);
  if (!now) return null;
  const name = goalName(goal);
  const tileId = s.lastDiscard!.tile;
  const tile = kindOf(tileId);
  const from = SEAT_NAMES[s.lastDiscard!.from];
  const seen = seenKinds(s, 0);

  const calls = s.claims.flatMap((claim) => {
    if (claim.kind === 'mahjong') return [];
    const used = claim.kind === 'chow' ? [...claim.with] : claim.kind === 'pong' ? [tile, tile] : [tile, tile, tile];
    const kinds = claim.kind === 'chow' ? chowKinds(claim, tile) : [...used, tile];
    const meld: Meld = { kind: claim.kind, tiles: kinds.map((k) => k * 4), from: s.lastDiscard!.from };
    const rest = without(p.hand, used);
    const label = claim.kind === 'chow' ? `Chow ${kinds.map(rankOf).join('-')}` : claim.kind === 'pong' ? 'Pong' : 'Kong';
    const best = claim.kind === 'kong' ? null : rankForGoal(rest, [...p.melds, meld], goal, left)?.[0];
    const steps = claim.kind === 'kong' ? fitGoal(countsOf(rest), [...p.melds, meld], goal, left)?.steps : best?.steps;
    return [{ claim, label, tiles: kinds, steps: steps ?? null, then: best?.kind ?? null, rest: best ? without(rest, [best.kind]) : rest }];
  });
  const take = calls.filter((x) => x.steps !== null && x.steps < now.steps).sort((a, b) => a.steps! - b.steps!)[0] ?? null;
  const result = (x: (typeof calls)[number]) => (x.steps === null ? `breaks ${name}` : `${planDistance(x.steps, name)}${x.then !== null ? `, then throw ${kindName(x.then)}` : ''}`);
  const u = goalDraws(c.slice(), p.melds, goal, left).reduce((n, d) => n + d.left, 0);
  const choices: Choice[] = [
    ...calls.map((x) => ({ label: x.label, tiles: x.tiles, result: result(x), best: x === take })),
    { label: 'Pass', tiles: [], result: `stay ${planDistance(now.steps, name)}`, best: !take },
  ];
  const basics = [...new Set(calls.map((x) => x.claim.kind))].map((k) => WHAT_IS[k]);
  const speed = base.move.type !== (take ? 'claim' : 'pass') ? [{ title: 'If you only wanted the fastest win', body: `${base.headline}. ${base.why}` }] : [];
  if (take) {
    const word = take.label.split(' ')[0];
    const gain = `It fits ${name} and takes you from ${plural(now.steps, 'step')} to ${take.steps! <= 0 ? 'Ready' : plural(take.steps!, 'step')}.`;
    return {
      move: { type: 'claim', claim: take.claim },
      headline: `Take the ${word}`,
      why: `${from} threw ${kindName(tile)}. ${gain}`,
      tiles: take.tiles,
      notes: [...basics, { title: `Why ${word} is right for ${name}`, body: gain, tiles: take.tiles }],
      whatIf: speed,
      choices,
      reading: readingNotes(countsOf(take.rest), p.melds.length + 1, seen),
    };
  }
  const why = calls.every((x) => x.steps === null)
    ? `Calling it would end ${name}: that set doesn't belong in it.`
    : `It wouldn't bring ${name} any closer. You're ${planDistance(now.steps, name)}, and ${plural(u, 'unseen tile')} can still help.`;
  return {
    move: { type: 'pass' },
    headline: 'Pass',
    why: `${from} threw ${kindName(tile)} and you could ${calls.map((x) => x.label).join(' or ')}. ${why}`,
    tiles: [tile],
    notes: [...basics, { title: 'Why passing is right for the plan', body: why }],
    whatIf: speed.length ? speed : [{ title: 'You would call if it fit the plan', body: `A set that belongs in ${name} and brings you a step closer is always worth taking.` }],
    choices,
    reading: readingNotes(c, p.melds.length, seen),
  };
}

/** What to do right now, or null when it isn't your move. */
export function advise(s: MahjongState): Advice | null {
  if (s.mode === 'drills') return null;
  const goal = goalOf(s);
  if (s.phase === 'claim' && s.lastDiscard) return (goal !== 'any' && goalClaim(s, goal)) || claimAdvice(s);
  if (s.phase === 'discard' && s.turn === 0) return (goal !== 'any' && goalTurn(s, goal)) || turnAdvice(s);
  return null;
}

/** The lesson of a finished hand. */
export function recap(s: MahjongState): Note | null {
  if (s.phase !== 'over' || s.winner === null) return null;
  if (s.winner === -1) return { title: 'Nobody finished', body: 'The wall ran out. If you were Ready you still score 120, so getting Ready is worth it even late.' };
  const tile = s.lastDiscard && !s.selfDrawn ? kindOf(s.lastDiscard.tile) : null;
  if (s.winner === 0) {
    const plan = s.quest ?? s.goal;
    if (plan && plan !== 'any' && goalMet(plan, s.patterns)) return { title: `You called it: ${goalName(plan)}`, body: `That was the plan, and you landed it. It pays ×${infoOf(plan)!.times} on its own${s.patterns.length > 1 ? `, plus ${s.patterns.length - 1} more bonus${s.patterns.length > 2 ? 'es' : ''}` : ''}.` };
    if (s.quest) return { title: 'A win, but not the quest', body: `The quest was ${goalName(s.quest)}. The points still count; try another quest for that hand.` };
    const got = s.patterns.map((x) => x.name);
    return { title: 'Why your score is what it is', body: got.length ? `600 for winning, plus half again for each bonus point: ${got.join(', ')}.` : '600 for winning. No bonus pattern this time, which is completely normal while learning.' };
  }
  const who = SEAT_NAMES[s.winner];
  if (tile === null) return { title: `${who} drew their own winning tile`, body: 'Nothing you could have thrown differently there. Look at their hand above to see the 4 sets and pair.' };
  if (s.lastDiscard!.from !== 0) return { title: `${who} won on ${SEAT_NAMES[s.lastDiscard!.from]}’s ${kindName(tile)}`, body: 'Look at their hand above and find the 4 sets and the pair.', tiles: [tile] };
  return { title: `${who} won on your ${kindName(tile)}`, body: 'It happens to everyone. Next time, when someone has several sets showing, prefer a tile they’ve already thrown away. No points are taken from you here.', tiles: [tile] };
}

/* ------------------------------------------------------------------ */
/* The handbook                                                        */
/* ------------------------------------------------------------------ */

const run = (from: number, n: number) => Array.from({ length: n }, (_, i) => from + i);

export const TILE_GUIDE: Note[] = [
  { title: 'Are these real Mahjong tiles?', body: 'Yes. These are the suits on a real Chinese set, so learning them here carries over to a real table. What matters in play is telling faces apart and knowing the number, so art can vary from set to set.' },
  { title: 'Dots (1–9)', body: 'Count the circles.', tiles: run(0, 9) },
  { title: 'Bamboo (1–9)', body: 'Count the sticks. The one exception: 1 Bamboo is traditionally drawn as a bird.', tiles: run(9, 9) },
  { title: 'Characters (1–9)', body: 'The red symbol 萬 (“ten thousand”) is on all of them. The top symbol is the number: 一 1 · 二 2 · 三 3 · 四 4 · 五 5 · 六 6 · 七 7 · 八 8 · 九 9. The little corner number helps until you know them.', tiles: run(18, 9) },
  { title: 'Winds (no numbers)', body: '東 East · 南 South · 西 West · 北 North. They can only make Pairs, Pongs and Kongs, never runs.', tiles: run(27, 4) },
  { title: 'Dragons (no numbers)', body: 'Red, Green (發) and White (a blue frame). On a real set the Red Dragon shows 中; here it wears the Strawberry Electric stamp. Three of one Dragon is a bonus.', tiles: run(31, 3) },
  { title: 'Flowers', body: 'Bonus tiles. They’re set aside automatically and replaced. Each one adds +½ to a winning score.', tiles: run(34, 4) },
  { title: 'Good to know', body: 'This is simplified Chinese-style Mahjong. American Mahjong uses the same suits but has Jokers and a card of hands that the National Mah Jongg League replaces every spring. The suggested hands here aren’t from that card, so they never go out of date.' },
];

export const BASICS: Note[] = [
  { title: '1. The goal', body: 'Make 4 sets and 1 pair (14 tiles). That’s it.', tiles: [0, 1, 2, 12, 13, 14, 20, 20, 20, 27, 27, 27, 31, 31] },
  { title: '2. A set is a run or a triple', body: 'A run (Chow) is three in a row in the same suit. A triple (Pong) is three identical tiles. 8-9-1 is not a run, and suits can’t mix.', tiles: [3, 4, 5, 15, 15, 15] },
  { title: '3. A turn', body: 'Draw one, throw one. The game draws for you, so your only job is choosing what to let go.' },
  { title: '4. Calling a tile', body: 'When someone throws a tile you can use, you may take it. Pong or Kong: from anyone. Chow: only from the player on your left. Mahjong: from anyone. Or Pass: it’s always allowed.' },
  { title: '5. Should I call it?', body: 'Call when it gets you a step closer. Pass when it doesn’t, when it breaks a shape you need, or when it would spoil a bonus hand you’re building. Calling shows your tiles.' },
  { title: '6. Ready', body: 'One tile from winning. The green tracker shows which tiles win and how many are still unseen. Ready when the wall runs out still scores 120.' },
  { title: '7. What to throw first', body: 'Lone Winds and Dragons, then stranded tiles, then lone 1s and 9s. Keep middle numbers (3–7): they connect in the most ways.', tiles: [28, 33, 0, 26] },
  { title: '8. Good shapes, weak shapes', body: 'An open run like 4-5 takes a 3 or a 6 (up to 8 tiles). A gap like 4-6 or an edge like 1-2 takes just one number (up to 4 tiles).', tiles: [12, 13, 21, 23, 0, 1] },
  { title: '9. Watching the others', body: 'Their called sets show what they’re collecting. Their thrown tiles show what they don’t want. A tile they threw is usually safer to throw at them. With 3 sets showing, assume they’re close.' },
  { title: '10. Counting tiles', body: 'There are only four of each. If three 5 Dots are already showing, waiting on 5 Dots is a long shot.' },
  { title: '11. Bonus hands', body: 'All Chows ×1.5 · All Pongs ×2.5 · Half Flush (one suit + Winds/Dragons) ×2.5 · Full Straight (1 to 9 in one suit) ×2 · Full Flush (one suit) ×4 · +½ each for Self-Drawn, Concealed, a Dragon Pong and every Flower. Bonuses add up. A plain hand still wins.' },
  { title: 'Words', body: 'Wall: the face-down draw pile. Discard: a thrown tile. Meld: a set shown face up. Suit: Dots, Bamboo or Characters. Honors: Winds and Dragons. Step: one useful tile you still need before you’re Ready.' },
];
