import { useEffect, useState } from 'react';
import { MiniGameShell } from '@/components/MiniGameShell';
import { ArtSlot } from '@/components/ArtSlot';
import { toast } from '@/components/ui/Toast';
import { artManifest } from '@/config/artManifest';
import { useGameSession } from '@/games/useGameSession';
import { findHint, isComplete, smartPour } from '@/games/shared/sortCore';
import { useElementSize } from '@/hooks/useElementSize';
import { feedback } from '@/utils/feedback';
import { cx } from '@/utils/format';
import { INKS, INK_NAMES, POUR_ALL, symbolEngine } from './engine';

const symbols = artManifest.games['symbol-sort'].symbols;

/** Built-in stamp glyphs (white on ink), one per symbol slot. */
export function StampGlyph({ kind }: { kind: number }) {
  const paths = [
    <path key="0" d="M20 6l4 9 10 1-7.5 6.5L29 33l-9-5.5L11 33l2.5-10.5L6 16l10-1z" />,
    <path key="1" d="M26 7a13 13 0 1 0 8 23A11 11 0 0 1 26 7z" />,
    <path key="2" d="M8 31C8 16 18 8 33 8c0 15-8 25-23 25l14-14" strokeWidth="2.5" stroke="currentColor" fill="none" strokeLinecap="round" />,
    <g key="3">
      <circle cx="20" cy="20" r="7" />
      {Array.from({ length: 8 }, (_, i) => (
        <rect key={i} x="19" y="4" width="2.6" height="7" rx="1.3" transform={`rotate(${i * 45} 20.3 20)`} />
      ))}
    </g>,
    <g key="4">
      <path d="M4 20c5-8 10-11 16-11s11 3 16 11c-5 8-10 11-16 11S9 28 4 20z" fill="none" stroke="currentColor" strokeWidth="2.6" />
      <circle cx="20" cy="20" r="5" />
    </g>,
    <path key="5" d="M4 16c4-5 8-5 12 0s8 5 12 0 6-4 8-2M4 26c4-5 8-5 12 0s8 5 12 0 6-4 8-2" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />,
  ];
  return (
    <svg viewBox="0 0 40 40" className="h-full w-full" fill="currentColor">
      {paths[kind]}
    </svg>
  );
}

function Token({ kind, size }: { kind: number; size: number }) {
  return (
    <div
      className="relative rounded-full shadow-[inset_0_-3px_0_rgba(0,0,0,0.25),0_2px_3px_rgba(0,0,0,0.35)]"
      style={{ width: size, height: size, background: INKS[kind] }}
      aria-label={INK_NAMES[kind]}
    >
      <div className="absolute inset-[16%] text-[#f6efe0]">
        <ArtSlot art={symbols[kind]} fallback={<StampGlyph kind={kind} />} badge={false} fit="contain" className="h-full w-full" />
      </div>
      <span className="pointer-events-none absolute inset-[6%] rounded-full border border-dashed border-white/35" />
    </div>
  );
}

export default function SymbolSort() {
  const session = useGameSession(symbolEngine);
  const { state } = session;
  const [boardRef, board] = useElementSize<HTMLDivElement>();
  const [shake, setShake] = useState<Record<number, number>>({});
  const [hint, setHint] = useState<{ from: number; to: number } | null>(null);
  const [flying, setFlying] = useState<number | null>(null);

  useEffect(() => setHint(null), [state]);

  const n = state.tubes.length;
  const perRow = n <= 6 ? n : Math.ceil(n / 2);
  const rows = Math.ceil(n / perRow);
  const tubeW = Math.max(42, Math.min(70, Math.floor((board.width - 24 - (perRow - 1) * 12) / perRow), Math.floor((board.height - 60) / rows / 3.4)));
  const token = Math.round(tubeW * 0.78);

  const tap = (i: number) => {
    if (session.result) return;
    const res = smartPour(state, i, POUR_ALL);
    if (!res) {
      feedback('invalid');
      setShake((s) => ({ ...s, [i]: (s[i] ?? 0) + 1 }));
      return;
    }
    setFlying(res.to);
    window.setTimeout(() => setFlying(null), 260);
    feedback(isComplete(res.next.tubes[res.to], state.capacity) ? 'clear' : 'move');
    session.apply(res.next);
  };

  const onHint = () => {
    const h = findHint(state, POUR_ALL);
    if (h) {
      setHint(h);
      feedback('tap');
    } else toast('No moves left — try Undo', { icon: 'bulb' });
  };

  const rowsOfTubes = Array.from({ length: rows }, (_, r) => state.tubes.map((t, i) => ({ t, i })).slice(r * perRow, (r + 1) * perRow));

  return (
    <MiniGameShell session={session} onHint={onHint}>
      <div ref={boardRef} className="flex h-full flex-col items-center justify-center gap-7 px-3 pb-6 pt-3">
        {board.width > 0 &&
          rowsOfTubes.map((row, r) => (
            <div key={r} className="relative flex items-end justify-center gap-3">
              {/* Workbench ledge */}
              <div className="absolute -bottom-3 -left-3 -right-3 h-4 rounded-md bg-[#8a6a43] shadow-[0_4px_0_#5f4629]" />
              {row.map(({ t, i }) => {
                const complete = isComplete(t, state.capacity);
                const hinted = hint?.from === i || hint?.to === i;
                return (
                  <button
                    key={i}
                    type="button"
                    onClick={() => tap(i)}
                    aria-label={t.length ? `Tube: ${t.map((k) => INK_NAMES[k]).reverse().join(', ')} (top first)` : 'Empty tube'}
                    className="relative"
                  >
                    <div
                      key={shake[i] ?? 0}
                      className={cx(
                        'relative flex flex-col-reverse items-center gap-[3px] rounded-b-full rounded-t-lg border-[2.5px] border-white/80 bg-white/30 px-[3px] pb-[5px] pt-3 shadow-[inset_0_0_8px_rgba(255,255,255,0.6)] backdrop-blur-[1px]',
                        (shake[i] ?? 0) > 0 && 'animate-shake',
                        hinted && 'animate-hint',
                        complete && 'border-game-accent',
                      )}
                      style={{ width: tubeW, height: token * 4 + 3 * 3 + 22 }}
                    >
                      {t.map((kind, j) => (
                        <div key={j} className={cx(j === t.length - 1 && flying === i && 'animate-pop-in')}>
                          <Token kind={kind} size={token} />
                        </div>
                      ))}
                      <span className="pointer-events-none absolute bottom-3 left-[14%] top-3 w-[12%] rounded-full bg-white/40" />
                    </div>
                    {complete && <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-sm bg-game-accent px-1 font-mono text-[9px] font-bold uppercase text-white animate-pop-in">inked</span>}
                  </button>
                );
              })}
            </div>
          ))}
        <p className="mt-2 text-center font-mono text-[11px] text-game-muted">Tap a tube — the top stamp hops to its best match.</p>
      </div>
    </MiniGameShell>
  );
}
