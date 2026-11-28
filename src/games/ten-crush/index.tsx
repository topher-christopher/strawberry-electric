import { useEffect, useRef, useState } from 'react';
import { MiniGameShell } from '@/components/MiniGameShell';
import { ArtSlot } from '@/components/ArtSlot';
import { toast } from '@/components/ui/Toast';
import { artManifest } from '@/config/artManifest';
import { useGameSession } from '@/games/useGameSession';
import { useElementSize } from '@/hooks/useElementSize';
import { feedback } from '@/utils/feedback';
import { cx } from '@/utils/format';
import { WIDTH, addRows, findAnyPair, liveCount, pairCells, partnersOf, tenEngine } from './engine';

const clearDoodle = artManifest.games['ten-crush'].clearDoodle;
const AUTO_KEY = 'strawberry-electric:ten-crush:auto-pair';

function ClearDoodleFallback() {
  return (
    <svg viewBox="0 0 240 180" className="h-full w-full">
      <rect width="240" height="180" fill="#fbfaf5" />
      <rect x="14" y="14" width="212" height="152" fill="none" stroke="#1a1a1a" strokeWidth="2" />
      <text x="120" y="48" textAnchor="middle" fontFamily="Georgia, serif" fontSize="13" letterSpacing="4" fill="#1a1a1a">
        THE COUCH GAZETTE
      </text>
      <line x1="26" x2="214" y1="58" y2="58" stroke="#1a1a1a" strokeWidth="1.5" />
      <text x="120" y="96" textAnchor="middle" fontFamily="Georgia, serif" fontWeight="700" fontSize="30" fill="#1a1a1a">
        EXTRA! EXTRA!
      </text>
      <text x="120" y="122" textAnchor="middle" fontFamily="Georgia, serif" fontStyle="italic" fontSize="16" fill="#b33a3a">
        Page Cleared, Readers Rejoice
      </text>
      {[136, 144, 152].map((y) => (
        <line key={y} x1="30" x2="210" y1={y} y2={y} stroke="#1a1a1a" strokeOpacity="0.25" strokeWidth="2" />
      ))}
      <circle cx="200" cy="40" r="16" fill="none" stroke="#b33a3a" strokeWidth="2.5" />
      <path d="M192 40l6 6 10-12" fill="none" stroke="#b33a3a" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

function readAuto(): boolean {
  try {
    return localStorage.getItem(AUTO_KEY) !== '0';
  } catch {
    return true;
  }
}

export default function TenCrush() {
  const session = useGameSession(tenEngine);
  const { state } = session;
  const [boardRef, board] = useElementSize<HTMLDivElement>();
  const scrollRef = useRef<HTMLDivElement>(null);
  const [selected, setSelected] = useState<number | null>(null);
  const [shake, setShake] = useState<{ i: number; n: number } | null>(null);
  const [hint, setHint] = useState<[number, number] | null>(null);
  const [auto, setAuto] = useState(readAuto);
  const prevLen = useRef(state.cells.length);

  useEffect(() => {
    setHint(null);
    setSelected(null);
  }, [state]);

  // After "+ Rows", glide down so the new digits are in view.
  useEffect(() => {
    if (state.cells.length > prevLen.current) scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
    prevLen.current = state.cells.length;
  }, [state.cells.length]);

  const cell = Math.floor(Math.max(30, Math.min(46, (board.width - 20) / WIDTH)));
  const partners = selected !== null ? partnersOf(state.cells, selected) : [];
  const anyPair = findAnyPair(state.cells);
  const needRows = !anyPair && state.addsLeft > 0 && !session.result;

  const doPair = (a: number, b: number) => {
    const next = pairCells(state, a, b);
    if (!next) return;
    const rowsGone = next.rowsCleared - state.rowsCleared;
    feedback(rowsGone > 0 ? 'clear' : 'pop');
    if (rowsGone > 0) toast(rowsGone > 1 ? `${rowsGone} rows cleared!` : 'Row cleared! +50', { icon: 'sparkle' });
    session.apply(next);
  };

  const tap = (i: number) => {
    if (session.result || state.cells[i].gone) return;
    if (selected === i) {
      setSelected(null);
      return;
    }
    if (selected !== null && partners.includes(i)) {
      doPair(selected, i);
      return;
    }
    const mine = partnersOf(state.cells, i);
    if (mine.length === 0) {
      feedback('invalid');
      setShake({ i, n: (shake?.n ?? 0) + 1 });
      setSelected(null);
      return;
    }
    if (auto && mine.length === 1) {
      doPair(i, mine[0]);
      return;
    }
    feedback('select');
    setSelected(i);
  };

  const add = () => {
    const next = addRows(state);
    if (!next) return;
    feedback('deal');
    session.apply(next);
  };

  const onHint = () => {
    if (anyPair) {
      setHint(anyPair);
      session.noteHint();
      feedback('tap');
    } else if (state.addsLeft > 0) toast('No pairs — tap + Rows', { icon: 'bulb' });
  };

  const toggleAuto = () => {
    const v = !auto;
    setAuto(v);
    try {
      localStorage.setItem(AUTO_KEY, v ? '1' : '0');
    } catch {
      /* ignore */
    }
  };

  const rows = Math.ceil(state.cells.length / WIDTH);

  return (
    <MiniGameShell
      session={session}
      onHint={onHint}
      suppressStuck
      victoryArt={session.result?.cleared ? <ArtSlot art={clearDoodle} fallback={<ClearDoodleFallback />} /> : undefined}
      actions={[{ id: 'rows', label: '+ Rows', icon: 'plus', onClick: add, disabled: state.addsLeft === 0 || Boolean(session.result), badge: state.addsLeft, active: needRows }]}
      topSlot={
        <div className="flex items-center justify-between gap-2 border-b-2 border-double border-game-ink/70 pb-1.5 font-news">
          <span className="text-[11px] uppercase tracking-[0.25em] text-game-muted">
            {liveCount(state)} digits · {state.rowsCleared} rows
          </span>
          <button type="button" onClick={toggleAuto} className={cx('rounded-full px-2.5 py-1 text-[11px] font-bold ring-1', auto ? 'bg-game-ink text-game-surface ring-game-ink' : 'ring-game-line text-game-muted')} aria-pressed={auto}>
            Auto-pair {auto ? 'on' : 'off'}
          </button>
        </div>
      }
    >
      <div ref={boardRef} className="h-full w-full">
        <div ref={scrollRef} className="h-full overflow-y-auto overscroll-contain px-2.5 pb-24 pt-3">
          {board.width > 0 && (
            <div className="mx-auto grid bg-game-surface shadow-[0_6px_16px_-10px_rgba(0,0,0,0.5)] ring-1 ring-game-ink/80" style={{ width: cell * WIDTH, gridTemplateColumns: `repeat(${WIDTH}, ${cell}px)` }}>
              {Array.from({ length: rows * WIDTH }, (_, i) => {
                const c = state.cells[i];
                if (!c) return <div key={i} className="border-b border-r border-game-line" style={{ height: cell }} />;
                const isSel = selected === i;
                const isPartner = partners.includes(i);
                const isHint = hint?.includes(i);
                const isShake = shake?.i === i;
                return (
                  <button
                    key={i}
                    type="button"
                    disabled={c.gone}
                    onClick={() => tap(i)}
                    aria-label={c.gone ? `crossed out ${c.d}` : `${c.d}${isPartner ? ', can pair' : ''}`}
                    className={cx('relative grid place-items-center border-b border-r border-game-line font-news font-bold transition-colors', !c.gone && 'active:bg-black/5', isPartner && 'bg-[#b33a3a]/10')}
                    style={{ height: cell, fontSize: cell * 0.55 }}
                  >
                    <span key={isShake ? `s${shake?.n}` : 'n'} className={cx(c.gone ? 'text-game-ink/20' : 'text-game-ink', isShake && 'animate-shake')}>
                      {c.d}
                    </span>
                    {c.gone && <span className="pointer-events-none absolute left-[22%] right-[22%] top-1/2 h-[2px] -rotate-[28deg] rounded bg-game-accent2/45" />}
                    {isSel && <span className="pointer-events-none absolute inset-[10%] rounded-full border-2 border-game-accent2 animate-pop-in" />}
                    {isPartner && <span className="pointer-events-none absolute bottom-[14%] left-1/2 h-1 w-1 -translate-x-1/2 rounded-full bg-game-accent2" />}
                    {isHint && <span className="pointer-events-none absolute inset-[10%] rounded-full border-2 border-dashed border-game-accent2 animate-pulse-soft" />}
                  </button>
                );
              })}
            </div>
          )}
          {needRows && <p className="mt-3 text-center font-news text-sm italic text-game-accent2 animate-fade-up">No pairs left — tap “+ Rows” below.</p>}
        </div>
      </div>
    </MiniGameShell>
  );
}
