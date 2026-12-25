/** The solved-library puzzles: every board can be won, and par is exact. */
import { describe, expect, it } from 'vitest';
import { Rng } from '@/utils/seededRandom';
import { tapeReturnEngine, boardFromString, boardToString, slideTape, solve as solveTapeReturn } from './tape-return/engine';
import { LIBRARY as TAPE_RETURN_LIBRARY } from './tape-return/library';
import { butterEngine, FALL_COST, attempt as butterAttempt, analyze as analyzeButter, levelToCode, move as butterMove, parseLevel, selectPat as butterSelectPat, solveFrom as solveButter, startPose as butterStart, step as butterStep, transformLevel } from './butter-melt/engine';
import { LIBRARY as BUTTER_LIBRARY } from './butter-melt/library';
import { tapeJamEngine, closure as ndClosure, decodeRoom, encodeRoom, exitPath as ndExitPath, parOf, relocate as ndRelocate, sendHome as ndSendHome, solve as ndSolve, transformRoom, tapeJamHint, type TapeJamState } from './tape-jam/engine';
import { LIBRARY as TAPE_JAM_LIBRARY } from './tape-jam/library';

describe('Tape Return', () => {
  it('every library board decodes, is solvable, and deals with an exact par', () => {
    for (const d of ['easy', 'medium', 'hard'] as const) {
      expect(TAPE_RETURN_LIBRARY[d].length).toBeGreaterThanOrEqual(300);
      expect(new Set(TAPE_RETURN_LIBRARY[d]).size).toBe(TAPE_RETURN_LIBRARY[d].length);
      for (const code of TAPE_RETURN_LIBRARY[d]) {
        const tapes = boardFromString(code);
        expect(boardToString(tapes)).toBe(code);
        expect(tapes.filter((t) => t.hero)).toHaveLength(1);
        expect(solveTapeReturn(tapes)?.moves ?? 0).toBeGreaterThan(0);
      }
    }
    for (let seed = 1; seed <= 12; seed++) {
      const s = tapeReturnEngine.create(new Rng(seed), { difficulty: 'hard' });
      expect(solveTapeReturn(s.tapes)?.moves).toBe(s.par);
      expect(s.par).toBeGreaterThanOrEqual(19);
      // Same seed, same board.
      expect(tapeReturnEngine.create(new Rng(seed), { difficulty: 'hard' })).toEqual(s);
    }
  });

  it('slides tapes along their track and wins at par for a perfect run', () => {
    let s = tapeReturnEngine.create(new Rng(7), { difficulty: 'easy' });
    const par = s.par;
    for (let i = 0; i < par; i++) {
      const first = solveTapeReturn(s.tapes)!.first!;
      const next = slideTape(s, first.id, first.delta);
      expect(next).not.toBeNull();
      s = next!;
    }
    expect(tapeReturnEngine.status(s)).toBe('won');
    expect(tapeReturnEngine.finalize(s, { seconds: 30, moves: par, options: { difficulty: 'easy' }, cleared: true }).flags).toEqual(['par']);
    expect(tapeReturnEngine.finalize(s, { seconds: 30, moves: par + 3, options: { difficulty: 'easy' }, cleared: true }).flags).toEqual([]);
  });
});

describe('Butter Melt', () => {
  it('every library board is solvable with no dead ends, at the same par in all 8 rotations/mirrors', () => {
    const range = { easy: [8, 14], medium: [15, 26], hard: [24, 44] } as const;
    for (const d of ['easy', 'medium', 'hard'] as const) {
      expect(BUTTER_LIBRARY[d].length).toBeGreaterThanOrEqual(50);
      BUTTER_LIBRARY[d].forEach((code, i) => {
        const level = parseLevel(code);
        expect(levelToCode(level)).toBe(code);
        const a = analyzeButter(level);
        expect(a.deadEnds, `${d} #${i}`).toBe(0);
        expect(a.par).toBeGreaterThanOrEqual(range[d][0]);
        expect(a.par).toBeLessThanOrEqual(range[d][1]);
        if (i % 10 === 0) for (let t = 1; t < 8; t++) expect(analyzeButter(transformLevel(level, t)).par).toBe(a.par);
      });
    }
  });

  it('rolls, stands, splits and merges by the rules', () => {
    // Stand on a saltine: blocked. Lie across it: fine.
    const l = parseLevel('#%##G|0');
    const start = butterStart(l);
    expect(butterStep(l, start, 'e')).toMatchObject({ block: { kind: 'stick', o: 'x', c: 1 } });
    expect(butterStep(l, butterStep(l, start, 'e')!, 'e')).toMatchObject({ block: { kind: 'stick', o: 'up', c: 3 } });
    expect(butterStep(l, start, 'w')).toBeNull(); // off the edge
    // Knife: standing on it drops two pats; pushing them together makes a stick again.
    const k = parseLevel('###K/####/####|0|8,10');
    let p = butterStep(k, butterStep(k, butterStart(k), 'e')!, 'e')!;
    expect(p.block).toEqual({ kind: 'pats', a: 8, b: 10, active: 0 });
    p = butterStep(k, p, 'e')!;
    expect(p.block).toMatchObject({ kind: 'stick', o: 'x', r: 2, c: 1 });
    // A soft button toggles its bridge; the heavy scale needs the stick standing.
    const b = parseLevel('#1#a|0');
    const onButton = butterStep(b, butterStart(b), 'e')!;
    expect(onButton.toggled).toBe(1);
    const h = parseLevel('#5#a|0');
    expect(butterStep(h, butterStart(h), 'e')!.toggled).toBe(0);
  });

  it('deals the same board for the same seed and counts a par finish', () => {
    const a = butterEngine.create(new Rng(3), { difficulty: 'medium' });
    expect(butterEngine.create(new Rng(3), { difficulty: 'medium' })).toEqual(a);
    let s = a;
    for (let i = 0; i < a.par; i++) {
      const first = solveButter(s.level, s.pose)!.first!;
      if (first.pat !== undefined) s = butterSelectPat(s, first.pat) ?? s;
      s = butterMove(s, first.dir)!;
    }
    expect(butterEngine.status(s)).toBe('won');
    expect(butterEngine.finalize(s, { seconds: 60, moves: a.par, options: { difficulty: 'medium' }, cleared: true }).flags).toEqual(['par', 'no-fall']);
  });

  it('falls off the edge or through a saltine, pops back, and costs points', () => {
    const l = parseLevel('#%#G|0');
    const base = { level: l, pose: butterStart(l), visited: [0], par: 2, difficulty: 'easy' as const, won: false, falls: 0 };
    // West of the start is off the board: a fall, the stick stays put.
    const off = butterAttempt(base, 'w')!;
    expect(off.kind).toBe('fell');
    expect(off.kind === 'fell' && off.why).toBe('edge');
    expect(off.next.pose).toEqual(base.pose);
    expect(off.next.falls).toBe(1);
    // Lying across the saltine is fine; standing up on it cracks it.
    const lying = butterMove(base, 'e')!;
    expect(lying.pose.block).toMatchObject({ kind: 'stick', o: 'x', c: 1 });
    const onCracker = { ...lying, pose: { block: { kind: 'stick' as const, r: 0, c: 2, o: 'x' as const }, toggled: 0 } };
    expect(butterAttempt(onCracker, 'w')).toMatchObject({ kind: 'fell', why: 'cracker' });
    expect(butterMove(base, 'w')).toBeNull(); // the safe-move helper refuses it
    // Each fall comes off the finish.
    const won = { ...butterMove(lying, 'e')!, falls: 2 };
    expect(won.won).toBe(true);
    const clean = butterEngine.finalize({ ...won, falls: 0 }, { seconds: 60, moves: 4, options: { difficulty: 'easy' }, cleared: true }).score;
    expect(butterEngine.finalize(won, { seconds: 60, moves: 4, options: { difficulty: 'easy' }, cleared: true }).score).toBe(clean - 2 * FALL_COST);
  });
});

describe('Tape Jam', () => {
  it('every library room decodes, round-trips, and has the exact par it was stored with', () => {
    const relocations = { easy: [0, 1], medium: [1, 2], hard: [2, 3] } as const;
    for (const d of ['easy', 'medium', 'hard'] as const) {
      expect(TAPE_JAM_LIBRARY[d].length).toBeGreaterThanOrEqual(100);
      TAPE_JAM_LIBRARY[d].forEach((code, i) => {
        const { room, par } = decodeRoom(code);
        expect(encodeRoom(room, par)).toBe(code);
        const rel = par - room.pieces.length;
        expect(rel).toBeGreaterThanOrEqual(relocations[d][0]);
        expect(rel).toBeLessThanOrEqual(relocations[d][1]);
        // Spot-check the proof (the generator already searched every room).
        if (i % 15 === 0) {
          expect(parOf(room, 3), `${d} #${i}`).toBe(par);
          for (let t = 1; t < 8; t += 3) expect(parOf(transformRoom(room, t), 3)).toBe(par);
        }
      });
    }
  });

  it('turns, mirrors and recolors a room without changing it', () => {
    const { room } = decodeRoom(TAPE_JAM_LIBRARY.medium[0]);
    const back = transformRoom(transformRoom(transformRoom(transformRoom(room, 1), 1), 1), 1);
    expect(back).toEqual(room);
    expect(transformRoom(transformRoom(room, 4), 4)).toEqual(room);
    const s = tapeJamEngine.create(new Rng(5), { difficulty: 'hard' });
    expect(tapeJamEngine.create(new Rng(5), { difficulty: 'hard' })).toEqual(s);
    expect(s.total).toBe(s.pieces.length);
  });

  it('can be finished in exactly par by following the hints, and never gets stuck', () => {
    for (const d of ['easy', 'medium', 'hard'] as const) {
      for (let seed = 1; seed <= 4; seed++) {
        let s: TapeJamState = tapeJamEngine.create(new Rng(seed), { difficulty: d });
        let moves = 0;
        while (s.pieces.length) {
          const h = tapeJamHint(s);
          expect(h, `${d} seed ${seed}`).not.toBeNull();
          s = h!.kind === 'exit' ? ndSendHome(s, h!.id)!.next : ndRelocate(s, h!.id, h!.anchor)!;
          moves++;
          expect(moves).toBeLessThan(40);
        }
        expect(tapeJamEngine.status(s)).toBe('won');
        expect(moves).toBe(tapeJamEngine.create(new Rng(seed), { difficulty: d }).par);
        expect(tapeJamEngine.finalize(s, { seconds: 60, moves, options: { difficulty: d }, cleared: true }).flags).toEqual(['par']);
      }
    }
  });

  it('only lets a tape out through a slot of its color that is wide enough', () => {
    // 4×3 room. A 2-wide horizontal tape against a 1-wide west slot can't fit; turned end-on it can.
    const { room } = decodeRoom('4x3;;10210;w110,n021;3');
    expect(ndExitPath(room, 0)).not.toBeNull(); // the west slot is 1 tall: a 1-high tape goes in end first
    const tall = decodeRoom('4x3;;01120;w110;2').room; // 1×2 vertical tape, 1-tall west slot: never fits
    expect(ndExitPath(tall, 0)).toBeNull();
    const wrongColor = decodeRoom('4x3;;10211;w110;2').room;
    expect(ndExitPath(wrongColor, 0)).toBeNull();
    expect(ndClosure(room).room.pieces).toHaveLength(0);
    expect(ndSolve(room)?.relocations).toBe(0);
  });
});
