import { useEffect, useMemo, useState } from 'react';
import { MiniGameShell } from '@/components/MiniGameShell';
import { ArtSlot } from '@/components/ArtSlot';
import { Segmented } from '@/components/ui/Controls';
import { Icon } from '@/components/ui/Icon';
import { toast } from '@/components/ui/Toast';
import { artManifest } from '@/config/artManifest';
import { useGameSession } from '@/games/useGameSession';
import { useElementSize } from '@/hooks/useElementSize';
import { feedback } from '@/utils/feedback';
import { cx } from '@/utils/format';
import { boxIndex, conflicts, digitCount, eraseCell, geometry, hintCell, setValue, sudokuEngine, toggleNote, type SudokuMode, type SudokuState } from './engine';

const art = artManifest.games.sudoku;
const PREF_KEY = 'strawberry-electric:sudoku:prefs';

interface Prefs {
  /** Check: clashing numbers turn red (both sizes). */
  conflicts: boolean;
}

const DEFAULT_PREFS: Prefs = { conflicts: true };

function readPrefs(): Prefs {
  try {
    const saved = JSON.parse(localStorage.getItem(PREF_KEY) ?? '{}') as Partial<Prefs>;
    return { conflicts: typeof saved.conflicts === 'boolean' ? saved.conflicts : DEFAULT_PREFS.conflicts };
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

/** The square a hint just filled or fixed: ringed until the next change to the board. */
interface Hinted {
  index: number;
  from: number;
  to: number;
  /** The board the hint produced (any other board clears the ring). */
  state: SudokuState;
}

export default function PocketSudoku() {
  const session = useGameSession(sudokuEngine);
  const { state } = session;
  const n = state.n;
  const [boardRef, board] = useElementSize<HTMLDivElement>();
  const [selected, setSelected] = useState<number | null>(null);
  const [notesMode, setNotesMode] = useState(false);
  const [prefs, setPrefs] = useState<Prefs>(readPrefs);
  const [shake, setShake] = useState<{ i: number; n: number } | null>(null);
  const [hinted, setHinted] = useState<Hinted | null>(null);

  useEffect(() => {
    setSelected(null);
    setNotesMode(false);
    setHinted(null);
  }, [session.dealKey]);

  // The ring stays until the board changes some other way (a move, Undo, a new deal).
  useEffect(() => {
    if (hinted && hinted.state !== state) setHinted(null);
  }, [state, hinted]);

  const updatePrefs = (patch: Partial<Prefs>) => {
    const next = { ...prefs, ...patch };
    setPrefs(next);
    try {
      localStorage.setItem(PREF_KEY, JSON.stringify(next));
    } catch {
      /* ignore */
    }
  };

  const geo = geometry(n);
  const clash = useMemo(() => (prefs.conflicts ? conflicts(state) : new Set<number>()), [state, prefs.conflicts]);
  const G = Math.floor(Math.max(200, Math.min(board.width - 20, board.height - 64 - 24)));
  const cell = G / n;
  const selValue = selected !== null ? state.values[selected] : 0;
  const rowCol = (i: number) => `row ${Math.floor(i / n) + 1}, column ${(i % n) + 1}`;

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
    feedback('tap');
    setSelected(i === selected ? null : i);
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
    if (commit(next, selected)) feedback(digitCount(next!, d) === n && next!.values[selected] === d ? 'clear' : 'move');
  };

  const erase = () => {
    if (selected === null) return;
    commit(eraseCell(state, selected), selected);
  };

  const onHint = () => {
    const res = hintCell(state, selected);
    if (!res) return;
    setSelected(res.index);
    setHinted({ index: res.index, from: res.from, to: res.to, state: res.next });
    feedback('select');
    toast(res.from ? `Hint fixed ${rowCol(res.index)}: ${res.from} → ${res.to}` : `Hint: ${res.to} goes in ${rowCol(res.index)}`, { icon: 'bulb' });
    session.noteHint();
    session.apply(res.next);
  };

  const switchMode = (mode: SudokuMode) => {
    if (mode === state.mode) return;
    session.newGame({ options: { mode }, resumeIfSaved: true });
  };

  const sameUnit = (i: number) => selected !== null && (Math.floor(i / n) === Math.floor(selected / n) || i % n === selected % n || boxIndex(geo, i) === boxIndex(geo, selected));
  // Pencil marks: 3×3 for 1–9, 3×2 for 1–6.
  const noteRows = n === 9 ? 3 : 2;

  return (
    <MiniGameShell
      session={session}
      onHint={onHint}
      actions={[
        { id: 'notes', label: notesMode ? 'Notes on' : 'Notes', icon: 'pencil', onClick: () => setNotesMode((m) => !m), active: notesMode },
        { id: 'erase', label: 'Erase', icon: 'eraser', onClick: erase, disabled: selected === null },
      ]}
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
                style={{ left: 10, top: 10, width: G, height: G, gridTemplateColumns: `repeat(${n}, 1fr)` }}
                role="grid"
                aria-label={`${n} by ${n} sudoku`}
              >
                {state.values.map((v, i) => {
                  const r = Math.floor(i / n);
                  const c = i % n;
                  const given = state.givens[i];
                  const isSel = selected === i;
                  const isClash = clash.has(i) && !given;
                  const isHint = hinted?.index === i;
                  const same = selValue !== 0 && v === selValue;
                  const borderR = c < n - 1 && (c + 1) % geo.bc === 0;
                  const borderB = r < n - 1 && (r + 1) % geo.br === 0;
                  const isShake = shake?.i === i;
                  return (
                    <button
                      key={i}
                      type="button"
                      role="gridcell"
                      onClick={() => tapCell(i)}
                      aria-label={`Row ${r + 1}, column ${c + 1}: ${v || 'empty'}${given ? ' (given)' : ''}${isHint ? ' (from a hint)' : ''}`}
                      aria-selected={isSel}
                      className={cx(
                        'relative grid place-items-center border-game-line font-serif leading-none transition-colors',
                        c < n - 1 && 'border-r',
                        r < n - 1 && 'border-b',
                        borderR && '!border-r-2 !border-r-game-ink/70',
                        borderB && '!border-b-2 !border-b-game-ink/70',
                        isHint && 'z-10',
                        isHint ? 'bg-game-accent2/20' : isSel ? 'bg-game-accent/25' : same ? 'bg-game-accent/15' : sameUnit(i) ? 'bg-game-accent/[0.06]' : '',
                      )}
                      style={{ fontSize: cell * (n === 9 ? 0.58 : 0.55) }}
                    >
                      {isHint && <span key={`hint-${hinted.index}`} className="sudoku-hint-ring pointer-events-none absolute inset-[3px] rounded-md" />}
                      <span
                        key={isShake ? `s${shake?.n}` : isHint ? 'hint' : 'n'}
                        className={cx(
                          isShake && 'animate-shake',
                          isHint && 'sudoku-hint-digit',
                          given ? 'text-game-ink' : isHint ? 'font-bold not-italic text-game-accent2' : isClash ? 'text-game-accent2' : 'text-game-accent',
                          !given && !isHint && 'italic',
                        )}
                      >
                        {v || null}
                      </span>
                      {isHint && (
                        <span className="pointer-events-none absolute left-[6%] top-[5%] text-game-accent2" aria-hidden="true">
                          <Icon name="bulb" size={Math.max(9, Math.round(cell * 0.22))} strokeWidth={2.6} />
                        </span>
                      )}
                      {isHint && hinted.from > 0 && (
                        <span className="pointer-events-none absolute bottom-[4%] right-[7%] font-sans font-bold text-game-muted line-through" style={{ fontSize: Math.max(9, cell * 0.2) }} aria-hidden="true">
                          {hinted.from}
                        </span>
                      )}
                      {!v && state.notes[i] !== 0 && (
                        <span className="absolute inset-[6%] grid text-game-muted" style={{ fontSize: cell * (n === 9 ? 0.24 : 0.22), gridTemplateColumns: 'repeat(3, 1fr)', gridTemplateRows: `repeat(${noteRows}, 1fr)` }}>
                          {Array.from({ length: n }, (_, k) => (
                            <span key={k} className={cx('grid place-items-center leading-none', selValue === k + 1 && 'font-bold text-game-accent')}>
                              {state.notes[i] & (1 << (k + 1)) ? k + 1 : ''}
                            </span>
                          ))}
                        </span>
                      )}
                      {isClash && <span className="absolute inset-[8%] rounded-md ring-1 ring-game-accent2/60" />}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid w-full gap-1" style={{ maxWidth: G + 20, gridTemplateColumns: `repeat(${n}, 1fr)` }}>
              {Array.from({ length: n }, (_, k) => {
                const d = k + 1;
                const done = digitCount(state, d) >= n;
                return (
                  <button
                    key={d}
                    type="button"
                    onClick={() => enter(d)}
                    disabled={done && !notesMode}
                    className={cx(
                      'flex h-14 flex-col items-center justify-center rounded-xl font-serif leading-none shadow-[0_2px_0_rgb(var(--g-line))] ring-1 ring-game-line transition active:translate-y-px',
                      n === 9 ? 'text-2xl' : 'text-[28px]',
                      notesMode ? 'bg-game-bg italic text-game-muted' : 'bg-game-surface text-game-ink',
                      done && !notesMode && 'opacity-30',
                      selValue === d && 'ring-2 ring-game-accent',
                    )}
                    aria-label={`${notesMode ? 'Note' : 'Enter'} ${d}`}
                  >
                    {d}
                    <span className="mt-0.5 font-sans text-[9px] font-bold text-game-muted">{Math.max(0, n - digitCount(state, d))}</span>
                  </button>
                );
              })}
            </div>
          </>
        )}
      </div>
    </MiniGameShell>
  );
}
