import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import { MiniGameShell } from '@/components/MiniGameShell';
import { StrawberryEmblem } from '@/components/fallbacks/Emblem';
import { shareText } from '@/components/room/ReceiptCard';
import { Icon } from '@/components/ui/Icon';
import { profileName } from '@/config/profiles';
import { useGameLaunch } from '@/games/launch';
import { useGameSession } from '@/games/useGameSession';
import { useElementSize } from '@/hooks/useElementSize';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { useArcadeStore } from '@/store/useArcadeStore';
import { isDailyTape } from '@/utils/daily';
import { feedback } from '@/utils/feedback';
import { cx } from '@/utils/format';
import { dailySeedCode, dayKey } from '@/utils/seededRandom';
import { BOLT_SECONDS, LETTERS, TRIES, boltLive, customWord, guess, isWord, keyMarks, lastClue, markGuess, revealLetter, skipBolt, solved, startBolt, tickBolt, wordEngine, wordStreak, type Mark, type WordState } from './engine';

const ROWS = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'];
const MARK_BG = ['#8d7f84', '#b97a00', '#1f8a4c'];
const MARK_NAME = ['not in the word', 'in the word, wrong place', 'right place'];
const MARK_EMOJI = ['⬜', '🟨', '🟩'];
const FLIP_STEP = 170;
const FLIP_ALL = FLIP_STEP * (LETTERS - 1) + 500;
const PRAISE = ['Unreal!', 'Electric!', 'Berry nice!', 'Lovely!', 'Got it!', 'Phew!'];

function Tile({ letter, mark, size, flip, ghost, active, hop, dark }: { letter?: string; mark?: Mark; size: number; flip?: number; ghost?: string; active?: boolean; hop?: number; dark?: boolean }) {
  const shown = mark !== undefined;
  const style: CSSProperties = {
    width: size,
    height: size,
    fontSize: size * 0.56,
    borderRadius: size * 0.16,
    background: shown ? MARK_BG[mark] : dark ? '#ffffff14' : 'rgb(var(--g-surface))',
    color: shown || dark ? '#fff' : 'rgb(var(--g-ink))',
    borderColor: shown ? 'transparent' : letter || active ? (dark ? '#ffe14d' : 'rgb(var(--g-muted))') : dark ? '#ffffff33' : 'rgb(var(--g-line))',
    ...(flip !== undefined ? { animationDelay: `${flip}ms`, ['--from' as string]: dark ? '#3d1a68' : 'rgb(var(--g-surface))', ['--from-ink' as string]: dark ? '#fff' : 'rgb(var(--g-ink))', ['--from-line' as string]: dark ? '#ffe14d' : 'rgb(var(--g-muted))' } : {}),
  };
  return (
    <span style={hop !== undefined ? { animation: `word-hop 0.5s ease-in-out ${hop}ms` } : undefined} aria-label={letter ? `${letter}${shown ? `, ${MARK_NAME[mark]}` : ''}` : 'empty'} role="img">
      <span className={cx('grid place-items-center border-[2.5px] font-bold uppercase leading-none', flip !== undefined && 'word-flip')} style={style}>
        {letter ?? (ghost ? <span className="opacity-40">{ghost}</span> : null)}
      </span>
    </span>
  );
}

/** Jagged bolts down both sides of the sky. */
function Bolts() {
  return (
    <svg viewBox="0 0 200 300" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true">
      {['M40 0 L62 60 L34 84 L58 150 L22 190 L44 300', 'M160 0 L140 48 L172 90 L138 140 L170 210 L150 300', 'M98 0 L112 40 L88 62 L104 100'].map((d, i) => (
        <g key={i} fill="none" strokeLinejoin="round">
          <path d={d} pathLength={1} className="bolt-draw" stroke="#ff5c9a" strokeWidth={7} opacity={0.5} style={{ animationDelay: `${i * 0.45}s` }} vectorEffect="non-scaling-stroke" />
          <path d={d} pathLength={1} className="bolt-draw" stroke="#fff6b8" strokeWidth={3} style={{ animationDelay: `${i * 0.45}s` }} vectorEffect="non-scaling-stroke" />
        </g>
      ))}
    </svg>
  );
}

export default function Wordberry() {
  const session = useGameSession(wordEngine);
  const { state } = session;
  const { intent } = useGameLaunch();
  const reduced = useReducedMotion();
  const words = useArcadeStore((s) => s.words);
  const recordWordDay = useArcadeStore((s) => s.recordWordDay);
  const profile = useArcadeStore((s) => s.profile);
  const [area, box] = useElementSize<HTMLDivElement>();
  const [draft, setDraft] = useState('');
  const [note, setNote] = useState<{ text: string; n: number } | null>(null);
  const [shake, setShake] = useState(0);
  /** The row that is turning over right now (index), and until when input waits. */
  const [flipRow, setFlipRow] = useState<number | null>(null);
  const today = dayKey(new Date());
  const isToday = session.seedCode === dailySeedCode();

  // The first game of the day is the Word of the Day (as the Daily Tape when Wordberry is on today's lineup).
  useEffect(() => {
    if (intent.kind === 'new' && (intent.daily || intent.seedCode || intent.circuit)) return;
    if (session.moves > 0 || state.shown.length > 0 || session.daily || session.circuit || today in useArcadeStore.getState().words) return;
    session.newGame(isDailyTape('wordberry') ? { daily: true } : { seedCode: dailySeedCode() });
    // Only when the tape is first put in.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    setDraft('');
    setNote(null);
    setFlipRow(null);
  }, [session.dealKey]);

  const done = solved(state) || state.guesses.length >= TRIES;
  useEffect(() => {
    if (done && isToday) recordWordDay(today, solved(state) ? state.guesses.length : 0);
  }, [done, isToday, recordWordDay, state, today]);

  const live = boltLive(state);
  const bolt = state.bolt;
  const racing = live && bolt?.phase === 'on';
  // Let the last row finish turning over before the sky opens.
  const [offer, setOffer] = useState(live);
  useEffect(() => {
    if (!live) {
      setOffer(false);
      return undefined;
    }
    const t = window.setTimeout(() => setOffer(true), flipRow !== null && !reduced ? FLIP_ALL + 700 : 0);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [live]);

  // The lightning clock: one tick a second, stopped by Pause or leaving the app.
  const latest = useRef<{ state: WordState; apply: typeof session.apply }>({ state, apply: session.apply });
  latest.current = { state, apply: session.apply };
  useEffect(() => {
    if (!racing || session.paused) return undefined;
    const t = window.setInterval(() => {
      if (document.visibilityState !== 'visible') return;
      latest.current.apply(tickBolt(latest.current.state), { countMove: false, snapshot: false });
    }, 1000);
    return () => window.clearInterval(t);
  }, [racing, session.paused]);

  const say = (text: string) => setNote((n) => ({ text, n: (n?.n ?? 0) + 1 }));
  const nope = (text: string) => {
    say(text);
    setShake((n) => n + 1);
    feedback('invalid');
  };

  // In the Lightning Round the first letter is already there.
  const lead = racing ? bolt!.answer[0] : '';
  const typed = lead + draft;
  const canType = !session.result && !session.paused && (racing || (!done && !live));

  const press = useCallback(
    (key: string) => {
      if (!canType) return;
      if (key === 'DEL') {
        setDraft((d) => d.slice(0, -1));
        feedback('tap');
        return;
      }
      if (key !== 'ENTER') {
        setDraft((d) => (d.length + lead.length < LETTERS ? d + key : d));
        setNote(null);
        feedback('tap');
        return;
      }
      if (typed.length < LETTERS) return nope('Five letters, please.');
      if (!isWord(typed)) return nope(`${typed} isn’t in my word list. No guess used.`);
      const next = guess(state, typed);
      if (!next) return nope(`You already tried ${typed}.`);
      setDraft('');
      setNote(null);
      if (racing) {
        setFlipRow(next.bolt!.guesses.length - 1);
        feedback(next.bolt!.phase === 'won' ? 'unlock' : 'move');
      } else {
        setFlipRow(next.guesses.length - 1);
        feedback(solved(next) ? 'unlock' : 'move');
        if (solved(next)) window.setTimeout(() => say(PRAISE[next.guesses.length - 1]), reduced ? 0 : FLIP_ALL);
      }
      // No Undo here: a guess tells you something you can't un-know.
      session.apply(next, { snapshot: false });
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [canType, typed, lead, state, racing, reduced, session.apply],
  );

  // A real keyboard works too (iPad).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || document.querySelector('[role="dialog"]')) return;
      if (e.key === 'Enter') {
        e.preventDefault();
        press('ENTER');
      } else if (e.key === 'Backspace') press('DEL');
      else if (/^[a-z]$/i.test(e.key)) press(e.key.toUpperCase());
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [press]);

  const onHint = () => {
    if (done || live) return;
    const res = revealLetter(state);
    if (!res) {
      say(state.shown.length ? 'That’s all the letters I can give away.' : 'You already have every letter in place!');
      return;
    }
    session.noteHint();
    session.apply(res.next, { countMove: false, snapshot: false });
    say(`Letter ${res.at + 1} is ${state.answer[res.at]}.`);
    feedback('tap');
  };

  const guesses = racing ? bolt!.guesses : state.guesses;
  const answer = racing ? bolt!.answer : state.answer;
  // Keys only change color once the row has turned over.
  const [settled, setSettled] = useState(guesses.length);
  useEffect(() => {
    if (guesses.length <= settled || reduced) {
      setSettled(guesses.length);
      return undefined;
    }
    const t = window.setTimeout(() => setSettled(guesses.length), racing ? 420 : FLIP_ALL);
    return () => window.clearTimeout(t);
  }, [guesses.length, racing, reduced, settled]);
  const marks = keyMarks(answer, guesses.slice(0, settled));

  const clue = !racing && settled >= state.guesses.length ? lastClue(state) : null;
  const size = Math.floor(Math.min(66, (box.width - 24 - 4 * 6) / LETTERS, (box.height - 5 * 6 - 8) / TRIES));
  const streak = wordStreak(words, today);
  const ours = customWord(state.answer);

  const rowsShown = racing
    ? // The last few bonus guesses, with the row being typed always in view.
      [...guesses.map((g, i) => ({ g, i })).slice(-(TRIES - 1)), { g: null, i: guesses.length }]
    : Array.from({ length: TRIES }, (_, i) => ({ g: state.guesses[i] ?? null, i }));

  const grid = (
    <div className="flex flex-col gap-1.5" aria-label={racing ? 'Bonus word' : 'Your guesses'}>
      {rowsShown.map(({ g, i }) => {
        const current = !g && i === guesses.length && !done;
        const typing = racing ? !g : current;
        const m = g ? markGuess(answer, g) : null;
        const flipping = !reduced && g && flipRow === i;
        const step = racing ? 50 : FLIP_STEP;
        const winner = !racing && g === state.answer && !reduced;
        return (
          <div key={typing ? `t${shake}` : i} className={cx('flex gap-1.5', typing && shake > 0 && note && 'animate-shake')}>
            {Array.from({ length: LETTERS }, (_, k) => (
              <Tile
                key={`${k}-${g ?? ''}`}
                size={size}
                dark={racing}
                letter={g ? g[k] : typing ? typed[k] : undefined}
                mark={m ? m[k] : undefined}
                flip={flipping ? k * step : undefined}
                hop={winner && flipping ? FLIP_ALL + k * 90 : undefined}
                ghost={typing && !racing && state.shown.includes(k) ? state.answer[k] : undefined}
                active={typing && k === typed.length}
              />
            ))}
          </div>
        );
      })}
    </div>
  );

  const art = (
    <div className="flex flex-col items-center gap-2 bg-game-surface px-3 py-3">
      <div className="text-[13px] font-semibold text-game-muted">{solved(state) ? `Solved in ${state.guesses.length}` : 'The word was'}</div>
      <div className="flex gap-1">
        {[...state.answer].map((l, k) => (
          <span key={k} className="grid h-9 w-9 place-items-center rounded-lg text-lg font-bold text-white" style={{ background: MARK_BG[solved(state) ? 2 : 0] }}>
            {l}
          </span>
        ))}
      </div>
      {ours?.after && <p className="text-center text-[14px] leading-snug text-game-ink">{ours.after}</p>}
      {solved(state) && bolt && (bolt.phase === 'won' || bolt.phase === 'lost') && (
        <p className="text-center text-[13px] font-semibold text-game-ink">{bolt.phase === 'won' ? `⚡ Bonus word ${bolt.answer} with ${bolt.left}s left!` : `⚡ The bonus word was ${bolt.answer}.`}</p>
      )}
      {isToday && streak > 1 && <p className="text-[13px] font-semibold text-game-accent">{streak} days in a row</p>}
      <button
        type="button"
        onClick={() => {
          const who = profileName(profile);
          const lines = state.guesses.map((g) => markGuess(state.answer, g).map((x) => MARK_EMOJI[x]).join(''));
          void shareText([`Wordberry${who ? ` · ${who}` : ''}`, `${isToday ? `Word of the Day ${today.slice(5).replace('-', '/')}` : session.shareCode} · ${solved(state) ? state.guesses.length : 'X'}/${TRIES}${bolt?.phase === 'won' ? ' ⚡' : ''}`, ...lines].join('\n'));
        }}
        className="flex h-10 items-center gap-1.5 rounded-full bg-game-accent px-4 text-[14px] font-bold text-game-onAccent active:translate-y-px"
      >
        <Icon name="share" size={16} /> Share my squares
      </button>
    </div>
  );

  return (
    <MiniGameShell
      session={session}
      noUndo
      onHint={racing || live ? undefined : onHint}
      movesChip={racing ? { label: 'Seconds', value: bolt!.left, highlight: bolt!.left <= 10 } : { label: 'Try', value: `${Math.min(TRIES, state.guesses.length + (done ? 0 : 1))}/${TRIES}` }}
      victoryArt={session.result ? art : undefined}
      victoryDelay={reduced ? 0 : bolt?.phase === 'won' && solved(state) ? 1300 : bolt?.phase === 'skipped' || bolt?.phase === 'lost' ? 500 : FLIP_ALL + 900}
    >
      <div className={cx('relative flex h-full flex-col transition-colors duration-500', racing && 'bolt-sky')}>
        <div className={cx('flex min-h-[40px] items-center justify-center gap-2 px-3 pt-2 text-center text-[14px] font-semibold', racing ? 'text-white' : 'text-game-ink')}>
          {racing ? (
            <span className="flex w-full max-w-[360px] items-center gap-2">
              <StrawberryEmblem size={26} />
              <span className="h-3 flex-1 overflow-hidden rounded-full bg-white/20" role="timer" aria-label={`${bolt!.left} seconds left`}>
                <span className="block h-full rounded-full bg-[#ffe14d] transition-[width] duration-1000 ease-linear" style={{ width: `${(bolt!.left / BOLT_SECONDS) * 100}%` }} />
              </span>
              <span className="w-8 text-right tabular-nums">{bolt!.left}s</span>
            </span>
          ) : isToday ? (
            <span>
              Word of the Day{streak > 0 && <span className="text-game-accent"> · {streak}-day streak</span>}
            </span>
          ) : (
            <span className="text-game-muted">Mystery word</span>
          )}
        </div>
        <div ref={area} className="flex min-h-0 flex-1 items-center justify-center">
          {box.width > 0 && grid}
        </div>
        {/* Messages and the last-guess clue: a fixed slot, so nothing jumps. */}
        <div className="flex min-h-[58px] items-center justify-center px-4 py-1" role="status">
          {note ? (
            <span key={note.n} className={cx('rounded-full px-4 py-1.5 text-center text-[14px] font-semibold animate-pop-in', racing ? 'bg-white text-[#2b0d52]' : 'bg-game-ink text-game-surface')}>{note.text}</span>
          ) : clue ? (
            <span className="flex max-w-[380px] items-start gap-2 rounded-2xl bg-game-surface px-3 py-2 text-[14px] font-semibold leading-snug text-game-ink ring-2 ring-game-accent animate-pop-in">
              <Icon name="bulb" size={18} className="mt-0.5 shrink-0 text-game-accent" />
              <span>
                <span className="text-game-accent">Last guess! </span>
                {clue}
              </span>
            </span>
          ) : null}
        </div>
        <div className="mx-auto flex w-full max-w-[520px] flex-col gap-1.5 px-1.5 pb-2" aria-label="Keyboard">
          {ROWS.map((row, r) => (
            <div key={row} className="flex justify-center gap-[5px]">
              {r === 2 && <Key wide label="Enter" onPress={() => press('ENTER')} racing={racing} strong={typed.length === LETTERS} />}
              {[...row].map((l) => (
                <Key key={l} label={l} mark={marks[l]} onPress={() => press(l)} racing={racing} />
              ))}
              {r === 2 && <Key wide label="⌫" name="Delete" onPress={() => press('DEL')} racing={racing} />}
            </div>
          ))}
        </div>

        {live && bolt!.phase === 'ready' && offer && (
          <div className="bolt-sky absolute inset-0 z-30 flex flex-col items-center justify-center overflow-hidden px-6 text-center text-white animate-fade-in">
            {!reduced && <Bolts />}
            <span className="bolt-emblem relative">
              <StrawberryEmblem size={132} />
            </span>
            <span className="relative mt-3 font-display text-[17px] uppercase tracking-wide text-[#ffe14d]">Strawberry Electric</span>
            <span className="relative font-display text-[32px] uppercase leading-[1.05]">Lightning Round</span>
            <p className="relative mt-3 max-w-[300px] text-[16px] leading-snug">
              Solved in {state.guesses.length}! One bonus word, {BOLT_SECONDS} seconds. The first letter is on us.
            </p>
            <button type="button" onClick={() => { feedback('unlock'); setDraft(''); setNote(null); setFlipRow(null); setSettled(0); session.apply(startBolt(state), { countMove: false, snapshot: false }); }} className="relative mt-6 h-14 w-full max-w-[280px] rounded-2xl bg-[#ffe14d] text-xl font-bold text-[#2b0d52] shadow-lift active:translate-y-px">
              Go!
            </button>
            <button type="button" onClick={() => session.apply(skipBolt(state), { countMove: false, snapshot: false })} className="relative mt-2 h-12 px-6 text-[15px] font-semibold text-white/85">
              Not this time
            </button>
          </div>
        )}
      </div>
    </MiniGameShell>
  );
}

function Key({ label, name, mark, wide, onPress, racing, strong }: { label: string; name?: string; mark?: Mark; wide?: boolean; onPress: () => void; racing?: boolean; strong?: boolean }) {
  const on = mark !== undefined;
  return (
    <button
      type="button"
      onClick={onPress}
      aria-label={`${name ?? label}${on ? `, ${MARK_NAME[mark]}` : ''}`}
      className={cx('grid h-[52px] min-w-0 place-items-center rounded-lg font-bold transition-colors duration-200 active:scale-95', wide ? 'flex-[1.55] text-[14px]' : 'flex-1 text-[19px]', !on && (racing ? 'bg-white/20 text-white' : strong ? 'bg-game-accent text-game-onAccent' : 'bg-game-surface text-game-ink ring-1 ring-game-line'), mark === 0 && 'opacity-60')}
      style={on ? { background: MARK_BG[mark], color: '#fff' } : racing && strong ? { background: '#ffe14d', color: '#2b0d52' } : undefined}
    >
      {label}
    </button>
  );
}
