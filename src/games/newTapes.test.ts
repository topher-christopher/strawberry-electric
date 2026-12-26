/** v1.12: Berry Chords, Paper Moon, Strawberry Fade, Triple Berry, and the awards they took over. */
import { describe, expect, it } from 'vitest';
import { Rng, dayKey } from '@/utils/seededRandom';
import { PLAYABLE_IDS, SHELVED_IDS, type GameId } from '@/config/gameIds';
import { GAME_MODES } from '@/config/gameModes';
import { MILESTONES, milestoneDone } from '@/config/milestones';
import { isOwned } from '@/config/decorCatalog';
import { dailyLineup } from '@/utils/daily';
import type { ProgressSummary } from '@/config/progress';
import { arcade, selectProgress } from '@/store/useArcadeStore';
import { HARMONIES, lineChord, lineNote, renderNote } from '@/utils/piano';
import { KINDS, MOVES, SIZE, bestPath, clearedBy, connect, dotsEngine, enclosed, extendPath, hasMove, isLoop, type DotsState } from './dots/engine';
import { CELLS, COLS, ROWS, edgeLeft, fold, paperEngine, foldHint, neighborsOf, oneColor, patchAt, solveFolds } from './paper-moon/engine';
import { LIBRARY } from './paper-moon/library';
import { closestPair, homeColor, fadeEngine, fadeHint, isHome, labToRgb, swapTiles, swapsNeeded } from './strawberry-fade/engine';
import { DIRS, WIN_CARD, boardScore, bonusCards, canMove, cardPoints, highestCard, joins, slide, swipe, tripleEngine, type Card, type TripleState } from './triple-berry/engine';

const LEVELS = ['easy', 'medium', 'hard'] as const;

describe('Berry Chords', () => {
  /** A board from a picture: one digit per dot. */
  const board = (rows: string): DotsState => {
    const s = dotsEngine.create(new Rng(1), { goal: '15' });
    return { ...s, cells: [...rows.replace(/\s/g, '')].map((k, id) => ({ id, kind: Number(k) })) };
  };
  const plain = board('012301 123012 230123 301230 012301 123012');

  it('deals a 6×6 board of four kinds with 30 moves, the same for the same seed', () => {
    const a = dotsEngine.create(new Rng(9), { goal: '25' });
    expect(a).toEqual(dotsEngine.create(new Rng(9), { goal: '25' }));
    expect(a.cells).toHaveLength(SIZE * SIZE);
    expect(a).toMatchObject({ movesLeft: MOVES, goal: 25, got: [0, 0, 0, 0] });
    expect(Math.max(...a.cells.map((d) => d.kind))).toBeLessThan(KINDS);
  });

  it('only joins touching dots of one kind, and steps back', () => {
    const s = board('001111 221111 222222 333333 000000 111111');
    expect(extendPath(s.cells, [0], 1)).toEqual([0, 1]);
    expect(extendPath(s.cells, [0, 1], 2)).toEqual([0, 1]);
    expect(extendPath(s.cells, [2], 9)).toEqual([2]); // diagonal
    expect(extendPath(s.cells, [2, 3, 4], 3)).toEqual([2, 3]);
    expect(connect(s, [0])).toBeNull();
    expect(connect(s, [0, 7])).toBeNull();
  });

  it('clears a line, drops the rest and refills from the top', () => {
    const s = board('012301 123012 230123 301230 012301 000012');
    const res = connect(s, [30, 31, 32])!;
    expect(res.cleared).toEqual([30, 31, 32]);
    expect(res.next).toMatchObject({ movesLeft: MOVES - 1, got: [3, 0, 0, 0], score: 30 });
    // Everything in the first column moved down by one.
    expect(res.next.cells[30].id).toBe(24);
    expect(res.next.cells[0].id).toBeGreaterThanOrEqual(36);
    expect(new Set(res.next.cells.map((d) => d.id)).size).toBe(36);
  });

  it('a loop clears every dot of its kind, and none of that kind drop back in', () => {
    const s = board('001230 001231 231231 123123 231230 123120');
    const path = [0, 1, 7, 6, 0];
    expect(isLoop(path)).toBe(true);
    const zeros = s.cells.filter((d) => d.kind === 0).length;
    const res = connect(s, path)!;
    expect(res.loop).toBe(true);
    expect(res.cleared).toHaveLength(zeros);
    expect(res.next.loops).toBe(1);
    expect(res.next.cells.filter((d) => d.id >= 36).every((d) => d.kind !== 0)).toBe(true);
  });

  it('dots fenced in by a loop burst with their neighbors', () => {
    const s = board('111222 121222 111333 222333 333222 222333');
    const ring = [0, 1, 2, 8, 14, 13, 12, 6, 0];
    expect(enclosed(ring)).toEqual([7]);
    expect(clearedBy(s.cells, ring)).toEqual([0, 1, 2, 6, 7, 8, 12, 13, 14]);
    expect(connect(s, ring)!.next.got).toEqual([0, 8, 1, 0]);
  });

  it('never leaves a board with nothing to connect, and always ends', () => {
    expect(hasMove(plain.cells)).toBe(false);
    for (let seed = 0; seed < 40; seed++) {
      let s = dotsEngine.create(new Rng(seed), { goal: '35' });
      while (dotsEngine.status(s) === 'playing') {
        const path = bestPath(s);
        expect(path.length).toBeGreaterThan(1);
        s = connect(s, path)!.next;
        expect(hasMove(s.cells)).toBe(true);
      }
      expect(s.movesLeft).toBeGreaterThanOrEqual(0);
    }
  });
});

describe('Berry Chords piano', () => {
  it('a longer line climbs, and only ever plays the five notes that never clash', () => {
    HARMONIES.forEach((_, h) => {
      const notes = Array.from({ length: 30 }, (_v, n) => lineNote(h, n));
      notes.forEach((m) => expect([0, 2, 4, 7, 9]).toContain(m % 12));
      for (let n = 1; n < 8; n++) expect(notes[n]).toBeGreaterThan(notes[n - 1]);
      expect(Math.max(...notes)).toBeLessThanOrEqual(88);
    });
  });

  it('two dots get no chord; longer lines and loops get fuller ones, all in one key', () => {
    HARMONIES.forEach((_, h) => {
      expect(lineChord(h, 2, false)).toEqual([]);
      expect(lineChord(h, 3, false)).toHaveLength(3);
      expect(lineChord(h, 5, false)).toHaveLength(5);
      expect(lineChord(h, 4, true).length).toBeGreaterThan(lineChord(h, 9, false).length);
      lineChord(h, 9, true).forEach((m) => expect([0, 2, 4, 5, 7, 9, 11]).toContain(m % 12));
    });
  });

  it('every note is in tune, clean and fades to nothing', () => {
    for (const midi of [41, 60, 88]) {
      const data = renderNote(midi, 16000);
      let peak = 0;
      for (const v of data) peak = Math.max(peak, Math.abs(v));
      expect(peak).toBeGreaterThan(0.2);
      expect(peak).toBeLessThanOrEqual(1);
      expect(Math.abs(data[0])).toBeLessThan(0.01);
      expect(Math.abs(data[data.length - 1])).toBeLessThan(0.01);
      // The pitch it is written at is far louder than a semitone away.
      const power = (f: number) => {
        let re = 0;
        let im = 0;
        for (let i = 0; i < 8000; i++) {
          re += data[i] * Math.cos((2 * Math.PI * f * i) / 16000);
          im += data[i] * Math.sin((2 * Math.PI * f * i) / 16000);
        }
        return Math.hypot(re, im);
      };
      const f0 = 440 * 2 ** ((midi - 69) / 12);
      expect(power(f0)).toBeGreaterThan(4 * power(f0 * 2 ** (1 / 12)));
    }
  });
});

describe('Paper Moon', () => {
  it('neighbors agree with each other, across edges only', () => {
    for (let i = 0; i < CELLS; i++) {
      expect(neighborsOf(i).length).toBeLessThanOrEqual(3);
      for (const j of neighborsOf(i)) {
        expect(neighborsOf(j)).toContain(i);
        expect(edgeLeft(i % COLS, Math.floor(i / COLS))).toBe(!edgeLeft(j % COLS, Math.floor(j / COLS)));
      }
    }
    expect(CELLS).toBe(COLS * ROWS);
  });

  it('a fold recolors the whole patch and nothing else', () => {
    const s = paperEngine.create(new Rng(4), { difficulty: 'medium' });
    const patch = new Set(patchAt(s.cells, 0).map((p) => p.cell));
    const color = (s.cells[0] + 1) % s.colors;
    const next = fold(s, 0, color)!;
    next.cells.forEach((c, i) => expect(c).toBe(patch.has(i) ? color : s.cells[i]));
    expect(fold(s, 0, s.cells[0])).toBeNull();
    expect(fold(s, 0, s.colors)).toBeNull();
  });

  it.each(LEVELS)('every %s design is unique and solves in exactly its par', (level) => {
    const list = LIBRARY[level];
    expect(list.length).toBeGreaterThanOrEqual(40);
    expect(new Set(list).size).toBe(list.length);
    for (const sheet of list) {
      const cells = [...sheet.slice(1)].map(Number);
      expect(cells).toHaveLength(CELLS);
      const sol = solveFolds(cells, 200_000)!;
      expect(sol.proven).toBe(true);
      expect(sol.moves).toHaveLength(Number(sheet[0]));
      // Playing the solution really does leave one color.
      let s = { ...paperEngine.create(new Rng(1), { difficulty: level }), cells, colors: Math.max(...cells) + 1 };
      for (const m of sol.moves) s = fold(s, m.cell, m.color)!;
      expect(oneColor(s.cells)).toBe(true);
    }
  });

  it('following hints finishes a design in par', () => {
    for (const difficulty of LEVELS) {
      let s = paperEngine.create(new Rng(12), { difficulty });
      for (let n = 0; n < 12 && !oneColor(s.cells); n++) {
        const h = foldHint(s)!;
        s = fold(s, h.cell, h.color)!;
      }
      expect(paperEngine.status(s)).toBe('won');
      expect(s.folds).toBe(s.par);
      expect(paperEngine.finalize(s, { seconds: 20, moves: s.folds, options: { difficulty }, cleared: true }).flags).toContain('par');
    }
  });
});

describe('Strawberry Fade', () => {
  it.each(LEVELS)('%s boards are told apart by eye, pinned at the corners or edges, and solvable', (difficulty) => {
    for (let seed = 1; seed <= 25; seed++) {
      const s = fadeEngine.create(new Rng(seed), { difficulty });
      const { w, h } = s;
      expect(closestPair(s)).toBeGreaterThan(0.018);
      expect(new Set(Array.from({ length: w * h }, (_, i) => labToRgb(homeColor(s, i)).join())).size).toBe(w * h);
      expect([...s.order].sort((a, b) => a - b)).toEqual(Array.from({ length: w * h }, (_, i) => i));
      s.fixed.forEach((f, i) => f && expect(s.order[i]).toBe(i));
      expect(s.best).toBeGreaterThan(5);
      expect(isHome(s)).toBe(false);
      // Lighter on the left, deeper on the right.
      for (let y = 0; y < h; y++) expect(homeColor(s, y * w)[0]).toBeGreaterThan(homeColor(s, y * w + w - 1)[0]);
    }
  });

  it('hints solve the board in the fewest swaps', () => {
    let s = fadeEngine.create(new Rng(3), { difficulty: 'hard' });
    const { best } = s;
    let swaps = 0;
    while (!isHome(s)) {
      const h = fadeHint(s)!;
      s = swapTiles(s, h.from, h.to)!;
      swaps++;
    }
    expect(swaps).toBe(best);
    expect(fadeEngine.status(s)).toBe('won');
    expect(fadeHint(s)).toBeNull();
  });

  it('pinned tiles never move', () => {
    const s = fadeEngine.create(new Rng(3), { difficulty: 'easy' });
    const pin = s.fixed.indexOf(true);
    const loose = s.fixed.indexOf(false);
    expect(swapTiles(s, pin, loose)).toBeNull();
    expect(swapTiles(s, loose, loose)).toBeNull();
    expect(swapTiles(s, loose, -1)).toBeNull();
    expect(swapsNeeded([1, 0, 2, 4, 5, 3])).toBe(3);
  });
});

describe('Triple Berry', () => {
  const cellsOf = (rows: number[][]): (Card | null)[] => rows.flat().map((v, id) => (v ? { id, v } : null));
  const values = (cells: (Card | null)[]) => Array.from({ length: 4 }, (_, r) => cells.slice(r * 4, r * 4 + 4).map((c) => c?.v ?? 0));

  it('1 and 2 join, twins join from 3 up, nothing else does', () => {
    expect([joins(1, 2), joins(2, 1), joins(3, 3), joins(48, 48)]).toEqual([true, true, true, true]);
    expect([joins(1, 1), joins(2, 2), joins(3, 6), joins(1, 3), joins(0, 3)]).toEqual([false, false, false, false, false]);
  });

  it('a swipe moves cards one space, not all the way', () => {
    const s = slide(cellsOf([[0, 0, 0, 3], [1, 2, 3, 3], [3, 3, 6, 6], [1, 1, 2, 0]]), 'left')!;
    expect(values(s.cells)).toEqual([[0, 0, 3, 0], [3, 3, 3, 0], [6, 6, 6, 0], [1, 3, 0, 0]]);
    expect(s.lines).toEqual([0, 1, 2, 3]);
    expect(slide(cellsOf([[1, 1, 3, 6], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]), 'left')).toBeNull();
  });

  it('starts with nine cards out of the first deck of twelve, and deals whole decks', () => {
    let s: TripleState = tripleEngine.create(new Rng(5), {});
    expect(s.cells.filter(Boolean)).toHaveLength(9);
    const deck = [...s.cells.flatMap((c) => (c ? [c.v] : [])), s.next, ...s.deck].sort();
    expect(deck).toEqual([1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3]);
    // The next twelve cards are exactly one more deck (no 48 yet, so no bonus cards).
    const seen: number[] = [];
    for (let n = 0; n < 15 && highestCard(s) < 48; n++) {
      const dir = DIRS.find((d) => slide(s.cells, d))!;
      const promised = s.next;
      const res = swipe(s, dir)!;
      expect(res.dealt.card.v).toBe(promised);
      seen.push(promised);
      s = res.next;
    }
    expect(seen.slice(3, 15).sort()).toEqual([1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3]);
  });

  it('new cards come in on the far side of a line that moved', () => {
    for (let seed = 0; seed < 60; seed++) {
      let s = tripleEngine.create(new Rng(seed), {});
      for (let n = 0; n < 20 && canMove(s); n++) {
        const dir = DIRS.filter((d) => slide(s.cells, d))[seed % 2 ? 0 : DIRS.filter((d) => slide(s.cells, d)).length - 1];
        const res = swipe(s, dir)!;
        const [r, c] = [Math.floor(res.dealt.at / 4), res.dealt.at % 4];
        expect(dir === 'left' ? c : dir === 'right' ? 3 - c : dir === 'up' ? r : 3 - r).toBe(3);
        expect(res.slide.lines).toContain(dir === 'left' || dir === 'right' ? r : c);
        s = res.next;
      }
    }
  });

  it('bonus cards wait for a 48 and stay under an eighth of the best card', () => {
    expect(bonusCards(24)).toEqual([]);
    expect(bonusCards(48)).toEqual([6]);
    expect(bonusCards(384)).toEqual([6, 12, 24, 48]);
    const base = tripleEngine.create(new Rng(2), {});
    let bonus = 0;
    const N = 4000;
    for (let i = 0; i < N; i++) {
      const s: TripleState = { ...base, seed: i * 7919, cells: cellsOf([[0, 0, 0, 192], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]) };
      const { next } = swipe(s, 'left')!;
      if (next.bonus) {
        bonus++;
        expect([6, 12, 24]).toContain(next.next);
      }
    }
    expect(bonus / N).toBeGreaterThan(0.035);
    expect(bonus / N).toBeLessThan(0.062);
  });

  it('scores like the original and ends when nothing can move', () => {
    expect([1, 2, 3, 6, 12, 192, 384, 6144].map(cardPoints)).toEqual([0, 0, 3, 9, 27, 2187, 6561, 531441]);
    const full = (top: number) => ({ ...tripleEngine.create(new Rng(1), {}), cells: cellsOf([[top, 1, 3, 1], [1, 3, 1, 3], [3, 1, 3, 1], [1, 3, 1, 3]]) });
    expect(tripleEngine.status(full(WIN_CARD))).toBe('won');
    expect(tripleEngine.status(full(96))).toBe('lost');
    expect(boardScore(full(WIN_CARD))).toBe(2187 + 7 * 3);
  });
});

describe('The v1.12 swap: awards move, nothing earned is lost', () => {
  const NEW: GameId[] = ['dots', 'paper-moon', 'strawberry-fade', 'triple-berry'];
  const GONE: GameId[] = ['next-train', 'butter-melt', 'pop-them-2'];
  const blank = (): ProgressSummary => {
    arcade().resetAllStats();
    return selectProgress(arcade(), new Date(2026, 6, 1));
  };
  const withGame = (p: ProgressSummary, id: GameId, patch: Partial<ProgressSummary['games'][GameId]>): ProgressSummary => ({ ...p, games: { ...p.games, [id]: { ...p.games[id], ...patch } } });
  /** [what somebody had done in v1.11, the decor it had earned]. */
  const EARNED: [GameId, Partial<ProgressSummary['games'][GameId]>, string][] = [
    ['next-train', { plays: 250 }, 'poster-nyc-brooklyn'],
    ['next-train', { warmupBeats: 100 }, 'poster-lisbon-nata'],
    ['next-train', { wins: 10 }, 'icon-bus'],
    ['next-train', { modeWins: { 'rush-easy': 40, 'rush-medium': 35 } }, 'poster-bcn-guell'],
    ['next-train', { modeWins: { 'rush-hard': 60 } }, 'poster-astoria-fishermen'],
    ['butter-melt', { plays: 250 }, 'poster-tillamook'],
    ['butter-melt', { modeTargetRuns: { easy: 40, medium: 40, hard: 40 } }, 'poster-tillamook-scoop'],
    ['butter-melt', { warmupBeats: 100 }, 'topper-tillamook'],
    ['butter-melt', { wins: 10 }, 'icon-butter'],
    ['butter-melt', { feats: { parSolve: 40 } }, 'wp-cheddar'],
    ['butter-melt', { modeWins: { hard: 50 } }, 'hang-cheese-neon'],
    ['butter-melt', { feats: { noFall: 100 } }, 'poster-astoria-sealions'],
    ['pop-them-2', { plays: 250 }, 'poster-djo'],
    ['pop-them-2', { modeTargetRuns: { classic: 40, waves: 40 } }, 'poster-hippo-campus'],
    ['pop-them-2', { warmupBeats: 100 }, 'hang-plant-shelf'],
    ['pop-them-2', { feats: { megaPop: 150 } }, 'hang-shot-glasses'],
    ['pop-them-2', { feats: { boosterParty: 100 } }, 'poster-arcy-drive'],
    ['pop-them-2', { modeWins: { waves: 75 } }, 'poster-flipturn'],
  ];

  it.each(EARNED)('%s %j still owns %s', (id, patch, decor) => {
    const p = blank();
    expect(isOwned(decor as never, p)).toBe(false);
    expect(isOwned(decor as never, withGame(p, id, patch))).toBe(true);
    const m = MILESTONES.find((x) => (x.rewards as string[]).includes(decor))!;
    expect(NEW).toContain(m.game);
  });

  it('half-done awards carry on where they were, and say why', () => {
    const p = withGame(withGame(blank(), 'butter-melt', { plays: 200 }), 'paper-moon', { plays: 49 });
    const fan = MILESTONES.find((m) => m.id === 'paper-moon-fan')!;
    expect(fan.value(p)).toBe(249);
    expect(milestoneDone(fan, p)).toBe(false);
    expect(fan.detail?.(p)).toContain('Butter Melt');
    expect(milestoneDone(fan, withGame(p, 'paper-moon', { plays: 50 }))).toBe(true);
    // Somebody new sees nothing about old tapes.
    expect(fan.detail?.(blank())).toBe('');
  });

  it('the new tapes can earn everything by themselves', () => {
    let p = blank();
    for (const id of NEW) {
      const modes = GAME_MODES[id].map((m) => m.key);
      const each = (n: number) => Object.fromEntries(modes.map((k) => [k, n]));
      p = withGame(p, id, { plays: 250, wins: 150, warmupBeats: 100, targetRuns: 150, modeWins: each(60), modeTargetRuns: each(40), feats: { parSolve: 40, loopShow: 100, bigCard: 50 } });
    }
    for (const [, , decor] of EARNED) expect(isOwned(decor as never, p), decor).toBe(true);
    expect(MILESTONES.filter((m) => m.game && NEW.includes(m.game) && !milestoneDone(m, p)).map((m) => m.id)).toEqual([]);
  });

  it('the old tapes are off the shelf and the Dailies; the new ones are on', () => {
    for (const id of GONE) expect(SHELVED_IDS).toContain(id);
    for (const id of NEW) expect(PLAYABLE_IDS).toContain(id);
    const seen = new Set<GameId>();
    for (let d = 0; d < 60; d++) dailyLineup(dayKey(new Date(2027, 0, 1 + d))).forEach((id) => seen.add(id));
    for (const id of GONE) expect(seen).not.toContain(id);
    for (const id of NEW) expect(seen).toContain(id);
    expect(MILESTONES.filter((m) => m.game && GONE.includes(m.game))).toEqual([]);
  });
});
