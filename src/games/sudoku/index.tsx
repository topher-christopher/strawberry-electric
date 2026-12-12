import { useEffect, useMemo, useState } from 'react';
import { MiniGameShell } from '@/components/MiniGameShell';
import { ArtSlot } from '@/components/ArtSlot';
import { Segmented } from '@/components/ui/Controls';
import { toast } from '@/components/ui/Toast';
import { artManifest } from '@/config/artManifest';
import { useGameSession } from '@/games/useGameSession';
import { Doodle } from '@/games/shared/Doodles';
import { useElementSize } from '@/hooks/useElementSize';
import { feedback } from '@/utils/feedback';
import { cx } from '@/utils/format';
import { boxIndex, cellOptions, conflicts, cycleCell, digitCount, eraseCell, geometry, hintCell, setValue, sudokuEngine, toggleNote, type SudokuMode, type SudokuState } from './engine';

const art = artManifest.games.sudoku;
/** Which built-in doodle stands in for digits 1–6 in Chill mode. */
const DOODLE_FOR_DIGIT = [0, 1, 3, 4, 5, 6];
const PREF_KEY = 'strawberry-electric:sudoku:prefs';

interface Prefs {
  doodles: boolean;
  conflicts: boolean;
  /** Chill Assist: taps offer the digits that fit first (the pre-v1.7 behavior). Never on a Daily or Triple Feature. */
  assist: boolean;
}

const DEFAULT_PREFS: Prefs = { doodles: false, conflicts: true, assist: false };

function readPrefs(): Prefs {
  try {
    return { ...DEFAULT_PREFS, ...(JSON.parse(localStorage.getItem(PREF_KEY) ?? '{}') as Partial<Prefs>) };
  } catch {
    return DEFAULT_PREFS;
  }
}

function FrameFallback() {
  return (
    <svg viewBox="0 0 200 200" className="h-full w-full" preserveAspectRatio="none">
      <rect x="2" y="2" width="196" height="196" rx="8" strokeWidth="2" style={{ fill: 'rgb(var(--g-surface))', stroke: 'rgb(var(--g-line))' }} />
      {Array.from({ length: 9 }, (_, i) => (
        <circle key={i} cx={20 + i * 20} cy="7" r="2.6" strokeWidth="1" style={{ fill: 'rgb(var(--g-bg))', stroke: 'rgb(var(--g-muted))' }} />
      ))}
      <path d="M176 182c6-6 10-2 14-8" strokeWidth="1.6" fill="none" strokeLinecap="round" style={{ stroke: 'rgb(var(--g-accent-2))' }} />
      <path d="M10 186l8-8M14 190l8-8" strokeWidth="1.2" strokeLinecap="round" opacity="0.6" style={{ stroke: 'rgb(var(--g-accent))' }} />
    </svg>
  );
}

function DigitGlyph({ d, doodles, size }: { d: number; doodles: boolean; size: number }) {
  if (!doodles) return <>{d}</>;
  return (
    <span className="block" style={{ width: size, height: size }}>
      <ArtSlot art={art.doodles[d - 1]} fallback={<Doodle kind={DOODLE_FOR_DIGIT[d - 1]} />} badge={false} fit="contain" className="h-full w-full" />
    </span>
  );
}

export default function PocketSudoku() {
  const session = useGameSession(sudokuEngine);
  const { state } = session;
  const classic = state.mode === '9x9';
  const [boardRef, board] = useElementSize<HTMLDivElement>();
  const [selected, setSelected] = useState<number | null>(null);
  const [notesMode, setNotesMode] = useState(false);
  const [prefs, setPrefs] = useState<Prefs>(readPrefs);
  const [shake, setShake] = useState<{ i: number; n: number } | null>(null);
  const [flash, setFlash] = useState<number | null>(null);

  useEffect(() => {
    setSelected(null);
    setNotesMode(false);
  }, [session.dealKey]);

  const updatePrefs = (patch: Partial<Prefs>) => {
    const next = { ...prefs, ...patch };
    setPrefs(next);
    try {
      localStorage.setItem(PREF_KEY, JSON.stringify(next));
    } catch {
      /* ignore */
    }
  };

  const geo = geometry(state.n);
  // Daily Tapes and Triple Features are the same puzzle for everyone, so Assist sits those out.
  const assistLocked = session.daily || Boolean(session.circuit);
  const assist = prefs.assist && !assistLocked;
  const clash = useMemo(() => (prefs.conflicts || !classic ? conflicts(state) : new Set<number>()), [state, prefs.conflicts, classic]);
  const padH = classic ? 64 : 34;
  const G = Math.floor(Math.max(200, Math.min(board.width - 20, board.height - padH - 24)));
  const cell = G / state.n;
  const selValue = selected !== null ? state.values[selected] : 0;

  const commit = (next: SudokuState | null, i: number) => {
    if (!next) {
      feedback('invalid');
      setShake({ i, n: (shake?.n ?? 0) + 1 });
      return false;
    }
    session.apply(next);
    return true;
  };

  const tapCell = (i: number) => {
    if (session.result) return;
    if (classic) {
      feedback('tap');
      setSelected(i === selected ? null : i);
      return;
    }
    // Chill 6×6: each tap steps 1 → 6 → blank (Assist: digits that fit first).
    if (state.givens[i]) {
      setSelected(i === selected ? null : i);
      return;
    }
    setSelected(i);
    if (commit(cycleCell(state, i, assist), i)) feedback('select');
  };

  const enter = (d: number) => {
    if (selected === null || session.result) {
      toast('Pick a square first', { icon: 'info' });
      return;
    }
    if (state.givens[selected]) {
      feedback('invalid');
      return;
    }
    if (notesMode) {
      if (commit(toggleNote(state, selected, d), selected)) feedback('tap');
      return;
    }
    const next = state.values[selected] === d ? eraseCell(state, selected) : setValue(state, selected, d);
    if (commit(next, selected)) feedback(digitCount(next!, d) === state.n && next!.values[selected] === d ? 'clear' : 'move');
  };

  const erase = () => {
    if (selected === null) return;
    commit(eraseCell(state, selected), selected);
  };

  const onHint = () => {
    const res = hintCell(state, selected);
    if (!res) return;
    setSelected(res.index);
    setFlash(res.index);
    window.setTimeout(() => setFlash(null), 900);
    feedback('select');
    session.noteHint();
    session.apply(res.next);
  };

  const switchMode = (mode: SudokuMode) => {
    if (mode === state.mode) return;
    session.newGame({ options: { mode }, resumeIfSaved: true });
  };

  const sameUnit = (i: number) => selected !== null && (Math.floor(i / state.n) === Math.floor(selected / state.n) || i % state.n === selected % state.n || boxIndex(geo, i) === boxIndex(geo, selected));

  return (
    <MiniGameShell
      session={session}
      onHint={onHint}
      actions={
        classic
          ? [
              { id: 'notes', label: notesMode ? 'Notes on' : 'Notes', icon: 'pencil', onClick: () => setNotesMode((m) => !m), active: notesMode },
              { id: 'erase', label: 'Erase', icon: 'eraser', onClick: erase, disabled: selected === null },
            ]
          : [
              { id: 'doodles', label: prefs.doodles ? 'Patterns' : '1–6', icon: 'sparkle', onClick: () => updatePrefs({ doodles: !prefs.doodles }), active: prefs.doodles },
              {
                id: 'assist',
                label: assistLocked ? 'Assist off' : prefs.assist ? 'Assist on' : 'Assist',
                icon: 'bulb',
                onClick: () => {
                  if (assistLocked) {
                    toast('Assist sits out Daily Tapes and Triple Features', { icon: 'info' });
                    return;
                  }
                  updatePrefs({ assist: !prefs.assist });
                  toast(prefs.assist ? 'Assist off: taps go 1 → 6' : 'Assist on: digits that fit come first', { icon: 'info' });
                },
                active: assist,
              },
            ]
      }
      topSlot={
        <div className="flex items-center gap-2">
          <Segmented<SudokuMode>
            size="sm"
            value={state.mode}
            onChange={switchMode}
            className="flex-1 bg-game-line/40"
            options={[
              { value: '6x6', label: 'Chill 6×6' },
              { value: '9x9', label: 'Classic 9×9' },
            ]}
          />
          {classic && (
            <button
              type="button"
              onClick={() => updatePrefs({ conflicts: !prefs.conflicts })}
              aria-pressed={prefs.conflicts}
              className={cx('h-[42px] rounded-xl px-2.5 text-[11px] font-bold leading-tight ring-1', prefs.conflicts ? 'bg-game-accent2/15 text-game-accent2 ring-game-accent2/50' : 'text-game-muted ring-game-line')}
            >
              Check
              <br />
              {prefs.conflicts ? 'on' : 'off'}
            </button>
          )}
        </div>
      }
    >
      <div ref={boardRef} className="flex h-full flex-col items-center justify-center gap-3 px-2.5 pb-2">
        {board.width > 0 && (
          <>
            <div className="relative" style={{ width: G + 20, height: G + 20 }}>
              <div className="absolute inset-0">
                <ArtSlot art={art.boardFrame} fallback={<FrameFallback />} fill badgePosition="tr" />
              </div>
              <div
                className="absolute grid overflow-hidden rounded-md bg-game-surface/90 ring-2 ring-game-ink"
                style={{ left: 10, top: 10, width: G, height: G, gridTemplateColumns: `repeat(${state.n}, 1fr)` }}
                role="grid"
                aria-label={`${state.n} by ${state.n} sudoku`}
              >
                {state.values.map((v, i) => {
                  const r = Math.floor(i / state.n);
                  const c = i % state.n;
                  const given = state.givens[i];
                  const isSel = selected === i;
                  const isClash = clash.has(i) && !given;
                  const same = classic && selValue !== 0 && v === selValue;
                  const deadEnd = !classic && assist && !v && cellOptions(state, i).length === 0;
                  const borderR = c < state.n - 1 && (c + 1) % geo.bc === 0;
                  const borderB = r < state.n - 1 && (r + 1) % geo.br === 0;
                  const isShake = shake?.i === i;
                  return (
                    <button
                      key={i}
                      type="button"
                      role="gridcell"
                      onClick={() => tapCell(i)}
                      aria-label={`Row ${r + 1}, column ${c + 1}: ${v || 'empty'}${given ? ' (given)' : ''}`}
                      aria-selected={isSel}
                      className={cx(
                        'relative grid place-items-center border-game-line font-serif leading-none transition-colors',
                        c < state.n - 1 && 'border-r',
                        r < state.n - 1 && 'border-b',
                        borderR && '!border-r-2 !border-r-game-ink/70',
                        borderB && '!border-b-2 !border-b-game-ink/70',
                        isSel ? 'bg-game-accent/25' : same ? 'bg-game-accent/15' : classic && sameUnit(i) ? 'bg-game-accent/[0.06]' : '',
                        flash === i && 'animate-pop-in',
                      )}
                      style={{ fontSize: cell * (classic ? 0.58 : 0.55) }}
                    >
                      <span key={isShake ? `s${shake?.n}` : 'n'} className={cx(isShake && 'animate-shake', given ? 'text-game-ink' : isClash ? 'text-game-accent2' : 'text-game-accent', !given && 'italic')}>
                        {v ? <DigitGlyph d={v} doodles={!classic && prefs.doodles} size={cell * 0.62} /> : null}
                      </span>
                      {!v && classic && state.notes[i] !== 0 && (
                        <span className="absolute inset-[6%] grid grid-cols-3 grid-rows-3 text-game-muted" style={{ fontSize: cell * 0.24 }}>
                          {Array.from({ length: 9 }, (_, k) => (
                            <span key={k} className={cx('grid place-items-center leading-none', selValue === k + 1 && 'font-bold text-game-accent')}>
                              {state.notes[i] & (1 << (k + 1)) ? k + 1 : ''}
                            </span>
                          ))}
                        </span>
                      )}
                      {deadEnd && <span className="absolute right-[12%] top-[12%] h-1.5 w-1.5 rounded-full bg-game-accent2" title="No number fits here — change a neighbor" />}
                      {isClash && <span className="absolute inset-[8%] rounded-md ring-1 ring-game-accent2/60" />}
                    </button>
                  );
                })}
              </div>
            </div>

            {classic ? (
              <div className="grid w-full grid-cols-9 gap-1" style={{ maxWidth: G + 20 }}>
                {Array.from({ length: 9 }, (_, k) => {
                  const d = k + 1;
                  const done = digitCount(state, d) >= 9;
                  return (
                    <button
                      key={d}
                      type="button"
                      onClick={() => enter(d)}
                      disabled={done && !notesMode}
                      className={cx(
                        'flex h-14 flex-col items-center justify-center rounded-xl font-serif text-2xl leading-none shadow-[0_2px_0_rgb(var(--g-line))] ring-1 ring-game-line transition active:translate-y-px',
                        notesMode ? 'bg-game-bg italic text-game-muted' : 'bg-game-surface text-game-ink',
                        done && !notesMode && 'opacity-30',
                        selValue === d && 'ring-2 ring-game-accent',
                      )}
                      aria-label={`${notesMode ? 'Note' : 'Enter'} ${d}`}
                    >
                      {d}
                      <span className="mt-0.5 font-sans text-[9px] font-bold text-game-muted">{Math.max(0, 9 - digitCount(state, d))}</span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <p className="px-4 text-center font-serif text-sm italic text-game-muted">
                {assist
                  ? `Assist: tap a square for the ${prefs.doodles ? 'doodles' : 'numbers'} that fit first, then the rest, then blank`
                  : `Tap a square to step 1 → 6 → blank · it stays until you tap again`}
              </p>
            )}
          </>
        )}
      </div>
    </MiniGameShell>
  );
}
