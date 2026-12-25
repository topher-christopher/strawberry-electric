/** Pocket Mahjong: hand math, the table and the coach. */
import { describe, expect, it } from 'vitest';
import { Rng } from '@/utils/seededRandom';
import { mahjongEngine, claim as mjClaim, claimsFor as mjClaimsFor, declareSelfDrawn as mjSelfDrawn, declareKong as mjKong, discard as mjDiscard, drillCorrect, myDiscards as mjBest, pass as mjPass, type MahjongState } from './mahjong/engine';
import { advise, bonusGoals, partialWaits, readHand, recap, tableReport } from './mahjong/coach';
import { countsOf as mjCounts, isComplete as mjComplete, kindOf as mjKind, patternsOf, shanten as mjShanten, shantenSlow as mjShantenSlow } from './mahjong/tiles';

describe('Pocket Mahjong', () => {
  it('the fast shanten matches the plain search', () => {
    const r = new Rng(21);
    for (let i = 0; i < 600; i++) {
      const ids = r.shuffle(Array.from({ length: 136 }, (_, k) => k)).slice(0, i % 2 ? 14 : 13);
      const c = mjCounts(ids);
      expect(mjShanten(c.slice(), 0)).toBe(mjShantenSlow(c.slice(), 0));
    }
    // 123 456 789 dots, EEE, and a pair of 5 bamboo: complete.
    const kinds = [0, 1, 2, 3, 4, 5, 6, 7, 8, 27, 27, 27, 13, 13];
    expect(mjComplete(mjCounts(kinds.map((k, i) => k * 4 + (i % 2))), 0)).toBe(true);
  });

  it('deals 13 each (+1 for you), keeps all 140 tiles, and every hand finishes', () => {
    for (let seed = 1; seed <= 12; seed++) {
      let s: MahjongState = mahjongEngine.create(new Rng(seed), { mode: 'coach', level: 'relaxed' });
      const total = s.wall.length + s.players.reduce((n, p) => n + p.hand.length + p.flowers.length, 0);
      expect(total).toBe(140);
      expect(s.players[0].hand.length).toBe(14);
      expect(s.players.slice(1).every((p) => p.hand.length === 13)).toBe(true);
      for (let guard = 0; s.phase !== 'over'; guard++) {
        expect(guard).toBeLessThan(400);
        if (s.phase === 'claim') {
          const win = s.claims.find((c) => c.kind === 'mahjong');
          s = (win ? mjClaim(s, win) : mjPass(s))!;
          continue;
        }
        const me = s.players[0];
        if (mjComplete(mjCounts(me.hand), me.melds.length)) {
          s = mjSelfDrawn(s)!;
          continue;
        }
        const best = mjBest(s)[0];
        s = mjDiscard(s, me.hand.find((id) => mjKind(id) === best.kind)!)!;
      }
      expect(['won', 'lost']).toContain(mahjongEngine.status(s));
      // Same seed, same table.
      expect(mahjongEngine.create(new Rng(seed), { mode: 'coach', level: 'relaxed' })).toEqual(mahjongEngine.create(new Rng(seed), { mode: 'coach', level: 'relaxed' }));
    }
  });

  it('offers chow only from the player on your left, and pong/kong from anyone', () => {
    const s = mahjongEngine.create(new Rng(2), { mode: 'free', level: 'relaxed' });
    const hand = [0, 4, 8 + 4, 13 * 4, 13 * 4 + 1].concat([20 * 4, 21 * 4, 22 * 4, 23 * 4, 24 * 4, 30 * 4, 31 * 4, 32 * 4]);
    const table = { ...s, players: s.players.map((p, i) => (i === 0 ? { ...p, hand } : p)) };
    const fromLeft = mjClaimsFor(table, 0, 2 * 4 + 2, 3); // 3 dots from Penny (left): 1-2-3 run
    expect(fromLeft.some((c) => c.kind === 'chow')).toBe(true);
    expect(mjClaimsFor(table, 0, 2 * 4 + 2, 1).some((c) => c.kind === 'chow')).toBe(false);
    expect(mjClaimsFor(table, 0, 13 * 4 + 2, 2).map((c) => c.kind)).toContain('pong');
  });

  it('scores patterns: a full flush of pongs beats a plain hand', () => {
    const flush = [0, 0, 0, 2, 2, 2, 4, 4, 4, 6, 6, 6, 8, 8].map((k, i) => k * 4 + (i % 3));
    const names = patternsOf(flush, [], 0, true).map((p) => p.id);
    expect(names).toEqual(expect.arrayContaining(['all-pongs', 'full-flush', 'self-drawn', 'concealed']));
    const plain = [0, 1, 2, 12, 13, 14, 20, 21, 22, 27, 27, 27, 30, 30].map((k, i) => k * 4 + (i % 3));
    expect(patternsOf(plain, [{ kind: 'pong', tiles: [], from: 1 }], 0, false).map((p) => p.id)).toEqual([]);
  });

  it('drills have one best discard, and picking it counts as right', () => {
    const s = mahjongEngine.create(new Rng(9), { mode: 'drills', level: 'relaxed' });
    expect(s.drills.length).toBe(8);
    for (let seed = 1; seed <= 20; seed++) for (const d of mahjongEngine.create(new Rng(seed), { mode: 'drills', level: 'relaxed' }).drills) expect(mjComplete(mjCounts(d.hand), 0)).toBe(false);
    for (const d of s.drills) {
      expect(d.hand).toHaveLength(14);
      expect(drillCorrect(d, d.best)).toBe(true);
      const worse = d.options.find((o) => o.shanten !== d.options[0].shanten || o.ukeire !== d.options[0].ukeire)!;
      expect(drillCorrect(d, worse.kind)).toBe(false);
    }
  });
});

describe('Pocket Mahjong coach', () => {
  it('always advises a legal move, through whole hands', () => {
    for (let seed = 1; seed <= 25; seed++) {
      let s: MahjongState = mahjongEngine.create(new Rng(seed), { mode: 'coach', level: 'relaxed' });
      for (let guard = 0; s.phase !== 'over'; guard++) {
        expect(guard).toBeLessThan(400);
        const a = advise(s)!;
        expect(a.why.length).toBeGreaterThan(10);
        expect(tableReport(s).players).toHaveLength(3);
        expect(bonusGoals(s).length).toBeGreaterThanOrEqual(4);
        const move = a.move;
        if (move.type === 'pass') s = mjPass(s)!;
        else if (move.type === 'claim') s = mjClaim(s, move.claim)!;
        else if (move.type === 'mahjong') s = mjSelfDrawn(s)!;
        else if (move.type === 'kong') s = mjKong(s, move.kind)!;
        else {
          expect(a.choices.some((c) => c.best && c.tiles[0] === move.kind)).toBe(true);
          s = mjDiscard(s, s.players[0].hand.find((id) => mjKind(id) === move.kind)!)!;
        }
        expect(s).toBeTruthy();
      }
      expect(recap(s)).toBeTruthy();
      expect(advise(s)).toBeNull();
    }
  });

  it('reads a hand into sets, a pair and near-sets without losing a tile', () => {
    // 123 dots, 55 dots (pair), 45 bamboo, 79 characters, East, Red Dragon.
    const kinds = [0, 1, 2, 4, 4, 12, 13, 24, 26, 27, 31];
    const g = readHand(mjCounts(kinds.map((k, i) => k * 4 + (i % 2))), 1);
    expect(g.sets).toEqual([[0, 1, 2]]);
    expect(g.pair).toEqual([4, 4]);
    expect(g.partials).toHaveLength(2);
    expect([...g.sets, g.pair!, ...g.partials, ...g.extra].flat().concat(g.loose).sort((a, b) => a - b)).toEqual(kinds);
    expect(partialWaits([12, 13])).toEqual([11, 14]);
    expect(partialWaits([24, 26])).toEqual([25]);
    expect(partialWaits([0, 1])).toEqual([2]);
  });

  it('takes a call that gets closer, and passes one that doesn’t', () => {
    const s = mahjongEngine.create(new Rng(2), { mode: 'coach', level: 'relaxed' });
    const offer = (kinds: number[], tile: number) => {
      const hand = kinds.map((k, i) => k * 4 + (i % 3));
      const table: MahjongState = { ...s, phase: 'claim', turn: 3, lastDiscard: { tile: tile * 4 + 3, from: 3 }, players: s.players.map((p, i) => (i === 0 ? { ...p, hand, melds: [] } : p)) };
      return advise({ ...table, claims: mjClaimsFor(table, 0, tile * 4 + 3, 3) })!;
    };
    // A pair of 5 bamboo among loose tiles: ponging it is a real step.
    const take = offer([13, 13, 0, 1, 2, 4, 5, 20, 21, 27, 27, 31, 33], 13);
    expect(take.move.type).toBe('claim');
    expect(take.whatIf.length).toBeGreaterThan(0);
    // 3 dots on a finished 1-2-3 + 4-5-6: a chow only breaks things.
    const leave = offer([0, 1, 2, 3, 4, 5, 9, 10, 11, 18, 18, 27, 27], 2);
    expect(leave.move.type).toBe('pass');
    expect(leave.whatIf.length).toBeGreaterThan(0);
  });
});
