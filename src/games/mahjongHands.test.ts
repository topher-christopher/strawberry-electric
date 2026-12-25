/** Pocket Mahjong v1.11: suggested hands, going for one, East Round and Hand Quest. */
import { describe, expect, it } from 'vitest';
import { Rng } from '@/utils/seededRandom';
import { mahjongEngine, canNextHand, claim as mjClaim, declareSelfDrawn as mjSelfDrawn, declareKong as mjKong, discard as mjDiscard, firstSeat, matchPlace, MATCH_HANDS, MATCH_START, nextHand, QUEST_STEPS, pass as mjPass, setGoal, type MahjongState } from './mahjong/engine';
import { advise, planCheck, suggestions } from './mahjong/coach';
import { ALL_GOALS, fitGoal, goalMet, rankForGoal, suggestHands, type GoalId } from './mahjong/goals';
import { countsOf as mjCounts, isComplete as mjComplete, kindOf as mjKind, patternsOf, shanten as mjShanten } from './mahjong/tiles';

/** Follow the coach until the hand (or round) is over. */
function playOut(start: MahjongState, goal?: GoalId): MahjongState {
  let s = start;
  if (goal) s = setGoal(s, goal)!;
  for (let guard = 0; mahjongEngine.status(s) === 'playing'; guard++) {
    expect(guard).toBeLessThan(500);
    if (s.phase === 'over') {
      s = nextHand(s)!;
      continue;
    }
    const a = advise(s)!;
    const m = a.move;
    const next = m.type === 'pass' ? mjPass(s) : m.type === 'claim' ? mjClaim(s, m.claim) : m.type === 'mahjong' ? mjSelfDrawn(s) : m.type === 'kong' ? mjKong(s, m.kind) : mjDiscard(s, s.players[0].hand.find((id) => mjKind(id) === m.kind)!);
    expect(next, a.headline).toBeTruthy();
    s = next!;
  }
  return s;
}

describe('Going for a hand (v1.11)', () => {
  it('the coach gives legal advice toward any plan, and lands it more often than chance', () => {
    let landed = 0;
    let plain = 0;
    const N = 36;
    for (let seed = 1; seed <= N; seed++) {
      const deal = mahjongEngine.create(new Rng(seed), { mode: 'coach', level: 'relaxed' });
      const plan = suggestions(deal).hands[0];
      const s = playOut(deal, plan.goal);
      if (s.winner === 0 && goalMet(plan.goal, s.patterns)) landed++;
      const free = playOut(deal);
      if (free.winner === 0 && goalMet(plan.goal, free.patterns)) plain++;
    }
    expect(landed).toBeGreaterThan(plain);
  });

  it('says so when the plan is dead, and never when nothing was picked', () => {
    const s = mahjongEngine.create(new Rng(4), { mode: 'coach', level: 'relaxed' });
    expect(planCheck(s)).toBeNull();
    const picked = setGoal(s, 'all-pongs')!;
    const me = { ...picked.players[0], hand: picked.players[0].hand.slice(0, 11), melds: [{ kind: 'chow' as const, tiles: [0, 4, 8], from: 3 }] };
    expect(planCheck({ ...picked, players: [me, ...picked.players.slice(1)] })?.kind).toBe('gone');
    expect(setGoal({ ...s, mode: 'free' }, 'all-pongs')).toBeNull();
  });
});

describe('East Round and Hand Quest (v1.11)', () => {
  it('an East Round is four hands, points always add up, and the first throw moves around', () => {
    for (const level of ['relaxed', 'steady', 'sharp'] as const) {
      for (let seed = 1; seed <= 3; seed++) {
        const s = playOut(mahjongEngine.create(new Rng(seed), { mode: 'match', level }));
        expect(s.match!.log).toHaveLength(MATCH_HANDS);
        expect(s.match!.points.reduce((a, b) => a + b, 0)).toBe(MATCH_START * 4);
        for (const h of s.match!.log) expect(h.delta.reduce((a, b) => a + b, 0)).toBe(0);
        expect(canNextHand(s)).toBe(false);
        expect(mahjongEngine.status(s)).toBe(matchPlace(s.match!) === 1 ? 'won' : 'lost');
        const f = mahjongEngine.finalize(s, { seconds: 1, moves: 1, options: { mode: 'match', level }, cleared: true });
        expect(f.headline).toMatchObject({ label: 'Points', value: Math.max(0, s.match!.points[0]) });
      }
    }
    expect([0, 1, 2, 3].map(firstSeat)).toEqual([0, 1, 2, 3]);
  });

  it('a Hand Quest starts a few steps from its hand and only counts with it', () => {
    let won = 0;
    for (let seed = 1; seed <= 24; seed++) {
      const deal = mahjongEngine.create(new Rng(seed), { mode: 'quest', level: 'relaxed' });
      expect(deal.quest).toBeDefined();
      expect(fitGoal(mjCounts(deal.players[0].hand), [], deal.quest!)!.steps).toBeLessThanOrEqual(QUEST_STEPS);
      expect([...deal.wall, ...deal.players.flatMap((p) => [...p.hand, ...p.flowers, ...p.discards])].sort((a, b) => a - b)).toEqual(Array.from({ length: 140 }, (_, i) => i));
      const s = playOut(deal);
      const status = mahjongEngine.status(s);
      expect(status).toBe(s.winner === 0 && goalMet(s.quest!, s.patterns) ? 'won' : 'lost');
      if (status === 'won') won++;
    }
    expect(won).toBeGreaterThan(3);
  });
});

describe('Suggested hands (v1.11)', () => {
  const ids = (kinds: number[]) => {
    const n: Record<number, number> = {};
    return kinds.map((k) => k * 4 + (n[k] = (n[k] ?? -1) + 1));
  };
  const full = new Array<number>(34).fill(4);

  it('counts steps for "any hand" exactly like shanten', () => {
    const r = new Rng(77);
    for (let i = 0; i < 400; i++) {
      const melds = i % 3;
      const hand = r.shuffle(Array.from({ length: 136 }, (_, k) => k)).slice(0, 13 - 3 * melds + (i % 2));
      const c = mjCounts(hand);
      const called = Array.from({ length: melds }, () => ({ kind: 'chow' as const, tiles: [0, 4, 8], from: 3 }));
      expect(fitGoal(c, called, 'any')!.steps).toBe(mjShanten(c.slice(), melds));
    }
  });

  it('a finished target really is that hand', () => {
    const r = new Rng(5);
    for (let i = 0; i < 60; i++) {
      const c = mjCounts(r.shuffle(Array.from({ length: 136 }, (_, k) => k)).slice(0, 13));
      for (const goal of ALL_GOALS) {
        const fit = fitGoal(c, [], goal)!;
        expect(fit.target).toHaveLength(14);
        expect(mjComplete(mjCounts(ids(fit.target)), 0)).toBe(true);
        expect(goalMet(goal, patternsOf(ids(fit.target), [], 0, false)), goal).toBe(true);
        expect(fit.steps).toBeGreaterThanOrEqual(mjShanten(c.slice(), 0));
      }
    }
  });

  it('knows a Full Straight, and rules hands out when a set or a dead tile breaks them', () => {
    const straight = ids([0, 1, 2, 3, 4, 5, 6, 7, 8, 13, 13, 13, 20, 20]);
    expect(patternsOf(straight, [], 0, false).map((p) => p.id)).toContain('straight');
    const c = mjCounts(straight.slice(0, 13));
    const chow = [{ kind: 'chow' as const, tiles: [9 * 4, 10 * 4, 11 * 4], from: 3 }];
    const short = mjCounts(straight.slice(0, 10));
    expect(fitGoal(short, chow, 'all-pongs')).toBeNull();
    expect(fitGoal(short, chow, 'half-flush:0')).toBeNull();
    expect(fitGoal(short, chow, 'half-flush:1')).not.toBeNull();
    // All four 9 Dots gone and none in hand: no straight in Dots.
    const left = full.slice();
    left[8] = 0;
    c[8] = 0;
    expect(fitGoal(c, [], 'straight:0', left)).toBeNull();
  });

  it('suggests Pongs for a hand of pairs and a Flush for a hand of one suit', () => {
    const pairs = ids([1, 1, 5, 5, 12, 12, 16, 16, 22, 22, 28, 28, 31]);
    expect(suggestHands(pairs, [], full).hands[0].goal).toBe('all-pongs');
    const bamboo = ids([9, 9, 10, 11, 12, 13, 15, 16, 17, 17, 28, 31, 2]);
    const top = suggestHands(bamboo, [], full).hands.slice(0, 2).map((h) => h.goal);
    expect(top.some((g) => g === 'half-flush:1' || g === 'full-flush:1' || g === 'straight:1')).toBe(true);
  });

  it('throws what the chosen hand has no use for', () => {
    const hand = ids([9, 9, 10, 11, 12, 13, 15, 16, 17, 17, 28, 28, 31, 2]);
    expect(rankForGoal(hand, [], 'half-flush:1', full)![0].kind).toBe(2);
    expect([28, 31, 2]).toContain(rankForGoal(hand, [], 'full-flush:1', full)![0].kind);
    expect(rankForGoal(hand, [], 'full-flush:1' as GoalId, full)![0].steps).toBeGreaterThanOrEqual(1);
  });
});
