import { useEffect, useRef, useState } from 'react';
import { MiniGameShell } from '@/components/MiniGameShell';
import { ArtSlot } from '@/components/ArtSlot';
import { toast } from '@/components/ui/Toast';
import { artManifest } from '@/config/artManifest';
import { useGameSession } from '@/games/useGameSession';
import { useElementSize } from '@/hooks/useElementSize';
import { feedback } from '@/utils/feedback';
import { cx } from '@/utils/format';
import { WIDTH, addRows, countPairs, digitsMatch, findAnyPair, linkOf, liveCount, missed, pairCells, pairPoints, tenEngine, type Link } from './engine';

const clearDoodle = artManifest.games['ten-crush'].clearDoodle;
/** How long the connecting line shows before the pair is crossed out. */
const LINK_MS = 520;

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

/** The line a pair connects along (a wrap leaves on the right and comes back in on the left). */
function LinkLine({ a, b, link, cell, rows, faint }: { a: number; b: number; link: Link; cell: number; rows: number; faint?: boolean }) {
  const at = (i: number) => ({ x: ((i % WIDTH) + 0.5) * cell, y: (Math.floor(i / WIDTH) + 0.5) * cell });
  const from = at(Math.min(a, b));
  const to = at(Math.max(a, b));
  const W = WIDTH * cell;
  const parts: string[] = [];
  if (link.kind === 'wrap') {
    parts.push(`M${from.x} ${from.y} H${W}`);
    for (let y = from.y + cell; y < to.y - 1; y += cell) parts.push(`M0 ${y} H${W}`);
    parts.push(`M0 ${to.y} H${to.x}`);
  } else parts.push(`M${from.x} ${from.y} L${to.x} ${to.y}`);
  return (
    <svg className="pointer-events-none absolute left-0 top-0 z-10 overflow-visible" width={W} height={rows * cell} aria-hidden="true">
      <path d={parts.join(' ')} fill="none" stroke="rgb(var(--g-accent-2))" strokeWidth={faint ? 3 : 5} strokeLinecap="round" strokeDasharray={faint ? '2 9' : undefined} opacity={faint ? 0.8 : 0.85} className={faint ? undefined : 'ten-link'} pathLength={faint ? undefined : 1} />
      {link.kind === 'wrap' && (
        <g fill="rgb(var(--g-accent-2))">
          <path d={`M${W + 1} ${from.y - 6} l8 6 l-8 6 z`} />
          <path d={`M-9 ${to.y - 6} l8 6 l-8 6 z`} />
        </g>
      )}
    </svg>
  );
}

function describe(link: Link, points: number): string {
  const gaps = link.path.length;
  const over = gaps ? ` across ${gaps} gap${gaps === 1 ? '' : 's'}` : '';
  return `${link.kind === 'wrap' ? `Wrapped around the row end${over}` : link.kind === 'row' ? `Side by side${over}` : link.kind === 'column' ? `Up and down${over}` : `Diagonal${over}`} · +${points}`;
}

export default function TenCrush() {
  const session = useGameSession(tenEngine);
  const { state } = session;
  const [boardRef, board] = useElementSize<HTMLDivElement>();
  const scrollRef = useRef<HTMLDivElement>(null);
  const [selected, setSelected] = useState<number | null>(null);
  const [linked, setLinked] = useState<{ a: number; b: number; link: Link } | null>(null);
  const [blocked, setBlocked] = useState<{ cells: number[]; n: number } | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [hint, setHint] = useState<[number, number] | null>(null);
  const pending = useRef<{ timer: number; commit: () => void } | null>(null);
  /** The cell to keep selected through the next board change. */
  const keep = useRef<number | null>(null);
  const prevLen = useRef(state.cells.length);

  useEffect(() => {
    if (pending.current) window.clearTimeout(pending.current.timer);
    pending.current = null;
    setHint(null);
    setLinked(null);
    setSelected(keep.current);
    keep.current = null;
  }, [state]);
  useEffect(() => () => window.clearTimeout(pending.current?.timer), []);

  // After "+ Rows", glide down so the new digits are in view.
  useEffect(() => {
    if (state.cells.length > prevLen.current) scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
    prevLen.current = state.cells.length;
  }, [state.cells.length]);

  const cell = Math.floor(Math.max(30, Math.min(46, (board.width - 20) / WIDTH)));
  const pairs = countPairs(state.cells);
  const needRows = pairs === 0 && state.addsLeft > 0 && !session.result;
  const streak = state.streak ?? 0;

  /** Draw how the two connect, then cross them out. */
  const doPair = (a: number, b: number, link: Link) => {
    const next = pairCells(state, a, b);
    if (!next) return;
    const rowsGone = next.rowsCleared - state.rowsCleared;
    setSelected(null);
    setBlocked(null);
    setLinked({ a, b, link });
    setNote(describe(link, pairPoints(link.path.length, streak)));
    feedback(rowsGone > 0 ? 'clear' : 'pop');
    const commit = () => {
      pending.current = null;
      if (rowsGone > 0) toast(rowsGone > 1 ? `${rowsGone} rows cleared!` : 'Row cleared! +50', { icon: 'sparkle' });
      session.apply(next);
    };
    pending.current = { timer: window.setTimeout(commit, LINK_MS), commit };
  };

  const tap = (i: number) => {
    if (session.result || state.cells[i].gone) return;
    if (pending.current) {
      // Quick fingers: finish the last pair now and pick this one up (unless a row is about to close up).
      const { timer, commit } = pending.current;
      window.clearTimeout(timer);
      if (linked && i !== linked.a && i !== linked.b && pairCells(state, linked.a, linked.b)?.cells.length === state.cells.length) keep.current = i;
      commit();
      return;
    }
    setBlocked(null);
    if (selected === i) {
      setSelected(null);
      setNote(null);
      return;
    }
    const pick = () => {
      feedback('select');
      setSelected(i);
    };
    if (selected === null) {
      setNote(null);
      pick();
      return;
    }
    const [x, y] = [state.cells[selected].d, state.cells[i].d];
    if (!digitsMatch(x, y)) {
      // Not a pair of numbers at all: just move the pick.
      setNote(`${x} and ${y} don’t go together. ${x === 5 ? '5 needs another 5' : `${x} needs a ${x} or a ${10 - x}`}.`);
      pick();
      return;
    }
    const link = linkOf(state.cells, selected, i);
    if (link && !link.blockers.length) {
      doPair(selected, i, link);
      return;
    }
    feedback('invalid');
    setBlocked({ cells: link ? link.blockers : [i], n: (blocked?.n ?? 0) + 1 });
    setNote(link ? (link.blockers.length === 1 ? `The ${state.cells[link.blockers[0]].d} is in the way.` : `${link.blockers.length} numbers are in the way.`) : 'Those two aren’t on one line.');
    keep.current = selected;
    if (streak > 0) session.apply(missed(state), { countMove: false, snapshot: false });
    else keep.current = null;
  };

  const add = () => {
    const next = addRows(state);
    if (!next) return;
    feedback('deal');
    setNote(null);
    session.apply(next);
  };

  const onHint = () => {
    const any = findAnyPair(state.cells);
    if (any) {
      setHint(any);
      session.noteHint();
      feedback('tap');
    } else if (state.addsLeft > 0) toast('No pairs left. Tap + Rows', { icon: 'bulb' });
  };
  const hintLink = hint && linkOf(state.cells, hint[0], hint[1]);

  const rows = Math.ceil(state.cells.length / WIDTH);

  return (
    <MiniGameShell
      session={session}
      onHint={onHint}
      suppressStuck
      victoryArt={session.result?.cleared ? <ArtSlot art={clearDoodle} fallback={<ClearDoodleFallback />} /> : undefined}
      actions={[{ id: 'rows', label: '+ Rows', icon: 'plus', onClick: add, disabled: state.addsLeft === 0 || Boolean(session.result), badge: state.addsLeft, active: needRows }]}
      topSlot={
        <div className="border-b-2 border-double border-game-ink/70 pb-1.5 font-news">
          <div className="flex items-center justify-between gap-2 text-[14px] text-game-ink">
            <span>
              <b className="tabular-nums">{pairs}</b> pair{pairs === 1 ? '' : 's'} on the page
            </span>
            <span className={cx('tabular-nums', streak > 1 ? 'font-bold text-game-accent2' : 'text-game-muted')}>{streak > 1 ? `Clean streak ${streak}` : `${liveCount(state)} numbers left`}</span>
          </div>
          <div className="min-h-[1.4em] text-[13px] italic leading-snug text-game-muted" role="status">
            {note ?? (selected !== null ? `Now find a ${state.cells[selected].d}${state.cells[selected].d === 5 ? '' : ` or a ${10 - state.cells[selected].d}`} in a clear line.` : 'Same number, or two that make 10, with nothing between them.')}
          </div>
        </div>
      }
    >
      <div ref={boardRef} className="h-full w-full">
        <div ref={scrollRef} className="h-full overflow-y-auto overflow-x-hidden overscroll-contain px-2.5 pb-24 pt-3">
          {board.width > 0 && (
            <div className="relative mx-auto grid bg-game-surface shadow-[0_6px_16px_-10px_rgba(0,0,0,0.5)] ring-1 ring-game-ink/80" style={{ width: cell * WIDTH, gridTemplateColumns: `repeat(${WIDTH}, ${cell}px)` }}>
              {Array.from({ length: rows * WIDTH }, (_, i) => {
                const c = state.cells[i];
                if (!c) return <div key={i} className="border-b border-r border-game-line" style={{ height: cell }} />;
                const isSel = selected === i || linked?.a === i || linked?.b === i;
                const isHint = hint?.includes(i);
                const inWay = blocked?.cells.includes(i);
                // Crossed-out numbers fade to a dot, so a gap reads as open space you can reach across.
                return (
                  <button
                    key={i}
                    type="button"
                    disabled={c.gone}
                    onClick={() => tap(i)}
                    aria-label={c.gone ? 'gap' : `${c.d}${isSel ? ', picked' : ''}`}
                    className={cx('relative grid place-items-center border-b border-r border-game-line font-news font-bold transition-colors', !c.gone && 'active:bg-black/5', c.gone && 'bg-game-ink/[0.045]', inWay && 'bg-game-accent2/20')}
                    style={{ height: cell, fontSize: cell * 0.55 }}
                  >
                    {c.gone ? <span className="h-1 w-1 rounded-full bg-game-ink/20" /> : <span key={inWay ? `s${blocked?.n}` : 'n'} className={cx('text-game-ink', inWay && 'animate-shake')}>{c.d}</span>}
                    {isSel && <span className="pointer-events-none absolute inset-[8%] rounded-full border-[3px] border-game-accent2 animate-pop-in" />}
                    {isHint && <span className="pointer-events-none absolute inset-[8%] rounded-full border-[3px] border-dashed border-game-accent2 animate-pulse-soft" />}
                  </button>
                );
              })}
              {linked && <LinkLine a={linked.a} b={linked.b} link={linked.link} cell={cell} rows={rows} />}
              {hint && hintLink && <LinkLine a={hint[0]} b={hint[1]} link={hintLink} cell={cell} rows={rows} faint />}
            </div>
          )}
          {needRows && <p className="mt-3 text-center font-news text-sm italic text-game-accent2 animate-fade-up">No pairs left. Tap “+ Rows” below.</p>}
        </div>
      </div>
    </MiniGameShell>
  );
}
