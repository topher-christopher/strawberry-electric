/**
 * Triple Feature scorecard (from the SEED key, the ticket strip over the VCR,
 * or the last tape's recap). Three random tapes, one mode each, one shared
 * code: both players type `TF-XXXX`, play the same three boards, then compare
 * totals here. Whoever won taps it in, and the head-to-head tally is kept on
 * this device only (nothing online, so it works in airplane mode).
 */
import { useEffect, useState } from 'react';
import { getGame, channelLabel } from '@/config/gamesRegistry';
import { CIRCUIT_NAME, CIRCUIT_TAPES, circuitFromSeed, newCircuitSeed, parseCircuitCode } from '@/config/circuits';
import type { GameId } from '@/config/gameIds';
import { Sheet } from '@/components/ui/Sheet';
import { Icon } from '@/components/ui/Icon';
import { GameMotif } from '@/components/fallbacks/GameMotif';
import { useArcadeStore, circuitTotal, type CircuitOutcome, type CircuitRecord } from '@/store/useArcadeStore';
import { copyText } from '@/utils/clipboard';
import { feedback } from '@/utils/feedback';
import { cx, formatNumber, formatTime } from '@/utils/format';
import { useReceiptShare } from '@/hooks/useReceiptShare';
import type { ReceiptSpec } from '@/utils/receiptImage';
import { ReceiptCard, ReceiptRule, shareText, useSigned } from './ReceiptCard';

interface Props {
  open: boolean;
  onClose: () => void;
  /** Load a tape into the VCR and start that Triple Feature tape. */
  onPlayLeg: (id: GameId, seed: string, leg: number) => void;
}

const OUTCOME_LABEL: Record<CircuitOutcome, string> = { win: 'You won', loss: 'They won', tie: 'Tie' };

export function CircuitSheet({ open, onClose, onPlayLeg }: Props) {
  const circuit = useArcadeStore((s) => s.circuit);
  const record = useArcadeStore((s) => s.circuitRecord);
  const who = useSigned();
  const startCircuit = useArcadeStore((s) => s.startCircuit);
  const settleCircuit = useArcadeStore((s) => s.settleCircuit);
  const quitCircuit = useArcadeStore((s) => s.quitCircuit);
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [confirmQuit, setConfirmQuit] = useState(false);
  const [settled, setSettled] = useState<{ outcome: CircuitOutcome | null; total: number } | null>(null);
  /** Closing a finished, unsettled Triple Feature asks who won first. */
  const [askOutcome, setAskOutcome] = useState(false);

  useEffect(() => {
    if (open) {
      setCode('');
      setError(null);
      setConfirmQuit(false);
      setSettled(null);
      setAskOutcome(false);
    }
  }, [open]);

  const start = (seed: string) => {
    feedback('select');
    startCircuit(seed);
    setSettled(null);
    setCode('');
    setError(null);
  };

  const submit = () => {
    const seed = parseCircuitCode(code);
    if (!seed) {
      setError('Triple Feature codes look like TF-K9P2 (no 0, O, 1, I or L in the last four).');
      return;
    }
    start(seed);
  };

  const card = circuit ? circuitFromSeed(circuit.seed) : null;
  const done = circuit ? circuit.results.filter(Boolean).length : 0;
  const finished = Boolean(circuit && done === CIRCUIT_TAPES);
  const next = circuit ? circuit.results.findIndex((r) => !r) : -1;
  const total = circuit ? circuitTotal(circuit) : 0;

  const settle = (outcome: CircuitOutcome | null) => {
    feedback(outcome === 'win' ? 'win' : 'select');
    setSettled({ outcome, total });
    setAskOutcome(false);
    settleCircuit(outcome);
  };

  const unsettled = finished && !settled;
  const guardedClose = () => {
    if (askOutcome) return; // only the buttons (or "Still comparing") put the question away
    if (unsettled) {
      feedback('invalid');
      setAskOutcome(true);
      return;
    }
    onClose();
  };

  const resultSpec: ReceiptSpec = {
    title: 'TRIPLE FEATURE',
    date: card?.code ?? '',
    who,
    lines: [
      ...(card?.legs ?? []).map((leg, i) => {
        const r = circuit?.results[i];
        return { kind: 'item' as const, lead: `${i + 1}.`, title: getGame(leg.id).title.toUpperCase(), subs: [leg.mode.label.toUpperCase()], right: r ? formatNumber(r.score) : '—', dim: !r };
      }),
      { kind: 'rule' },
      { kind: 'pair', left: 'TOTAL', right: formatNumber(total), size: 25 },
      { kind: 'text', text: 'SAME CODE = SAME 3 BOARDS. BEAT IT!', size: 15 },
    ],
  };
  const resultText = card ? `🍓⚡ ${who.name} · ${CIRCUIT_NAME} ${card.code}: ${formatNumber(total)}\n${card.legs.map((l, i) => `${i + 1}. ${getGame(l.id).title} — ${formatNumber(circuit?.results[i]?.score ?? 0)}`).join('\n')}` : '';
  const { share: shareResult } = useReceiptShare(resultSpec, open && finished, `triple-feature-${card?.code ?? 'TF'}.png`, resultText);

  const shareLine = card ? `🍓⚡ Strawberry Electric ${CIRCUIT_NAME} — ${card.code}\n${card.legs.map((l, i) => `${i + 1}. ${getGame(l.id).title} (${l.mode.label})`).join('\n')}\nSame code = same three boards. Beat my total!` : '';

  return (
    <Sheet
      open={open}
      onClose={guardedClose}
      tall={Boolean(card)}
      title={
        <span className="flex items-center gap-2 font-display text-base tracking-wide">
          <span aria-hidden="true">🎬</span> {CIRCUIT_NAME}
        </span>
      }
      footer={
        unsettled ? (
          <div className="mb-1">
            <p className="mb-1.5 text-center text-sm font-bold">Compare totals. Who won?</p>
            <OutcomeButtons onPick={settle} />
          </div>
        ) : undefined
      }
    >
      {askOutcome && unsettled && (
        <div className="fixed inset-0 z-10 flex items-center justify-center bg-black/60 p-5 backdrop-blur-[2px] animate-fade-up" role="alertdialog" aria-modal="true" aria-label="Who won this Triple Feature?">
          <div className="w-full max-w-[360px] rounded-3xl bg-room-panel p-4 text-center shadow-2xl ring-1 ring-room-line/60 animate-pop-in">
            <div className="text-4xl leading-none" aria-hidden="true">🎬</div>
            <div className="mt-1 font-display text-lg">Before you go: who won?</div>
            <div className="text-sm text-room-muted">
              Your total: <span className="font-bold text-room-ink">{formatNumber(total)}</span>
            </div>
            <div className="mt-3">
              <OutcomeButtons onPick={settle} />
            </div>
            <button
              type="button"
              onClick={() => {
                setAskOutcome(false);
                onClose();
              }}
              className="mt-2 w-full py-2 text-xs font-semibold text-room-muted underline"
            >
              Still comparing: ask me next time
            </button>
          </div>
        </div>
      )}
      {settled ? (
        <Settled record={record} settled={settled} onAgain={() => start(newCircuitSeed())} onClose={onClose} />
      ) : !circuit || !card ? (
        <>
          <p className="text-sm leading-snug text-room-muted">
            Three random tapes, three random modes (never an endless one), one code. You both play the exact same three boards, then compare totals. Like a cup instead of a single race.
          </p>
          <button
            type="button"
            onClick={() => start(newCircuitSeed())}
            className="mt-3 flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-room-accent text-base font-bold text-white shadow-key active:translate-y-px"
          >
            <Icon name="shuffle" /> Start a new {CIRCUIT_NAME}
          </button>
          <form
            className="mt-4"
            onSubmit={(e) => {
              e.preventDefault();
              submit();
            }}
          >
            <label htmlFor="circuit-input" className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-room-muted">
              Got a code from someone?
            </label>
            <div className="flex gap-2">
              <input
                id="circuit-input"
                value={code}
                onChange={(e) => {
                  setCode(e.target.value.toUpperCase().slice(0, 8));
                  setError(null);
                }}
                maxLength={8}
                autoCapitalize="characters"
                autoComplete="off"
                autoCorrect="off"
                spellCheck={false}
                placeholder="TF-K9P2"
                className={cx(
                  'h-14 min-w-0 flex-1 rounded-2xl bg-black/25 px-3 text-center font-crt text-[28px] tracking-[0.18em] text-room-ink outline-none ring-1 placeholder:text-room-muted/40 focus:ring-2',
                  error ? 'ring-red-500' : 'ring-room-line focus:ring-room-accent',
                )}
              />
              <button type="submit" className="flex h-14 items-center gap-1.5 rounded-2xl bg-room-ink px-4 font-bold text-room-panel shadow-key active:translate-y-px">
                <Icon name="play" size={14} /> Load
              </button>
            </div>
            {error && <p className="mt-1.5 text-xs text-red-400">{error}</p>}
          </form>
          <RecordCard record={record} />
        </>
      ) : (
        <>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => copyText(card.code, `${card.code} copied: send it over!`)}
              className="flex min-w-0 flex-1 items-center justify-between gap-3 rounded-2xl bg-black/25 px-4 py-3 text-left ring-1 ring-room-line/60 active:translate-y-px"
              aria-label={`Copy the Triple Feature code ${card.code}`}
            >
              <span>
                <span className="block text-[10px] font-bold uppercase tracking-wider text-room-muted">Share this code</span>
                <span className="block font-crt text-[36px] leading-none tracking-[0.16em]">{card.code}</span>
              </span>
              <span className="flex items-center gap-1 text-xs font-bold text-room-accent">
                <Icon name="copy" size={16} /> Copy
              </span>
            </button>
            {done === 0 && (
              <button
                type="button"
                onClick={() => start(newCircuitSeed())}
                className="flex w-[72px] shrink-0 flex-col items-center justify-center gap-1 rounded-2xl bg-room-accent/15 text-[11px] font-bold leading-tight text-room-accent ring-1 ring-room-accent/50 active:translate-y-px"
                aria-label="Deal three different tapes (a new code)"
              >
                <Icon name="shuffle" size={20} />
                New lineup
              </button>
            )}
          </div>
          <p className="mt-1.5 text-[11px] leading-snug text-room-muted">
            Same code on any device = the same three tapes, modes and boards. Your first finish on each tape is the one that counts.
            {done === 0 && ' Not feeling these three? Tap New lineup until you like it, then share that code.'}
          </p>

          <ol className="mt-3 space-y-2">
            {card.legs.map((leg, i) => {
              const g = getGame(leg.id);
              const r = circuit.results[i];
              const up = !r && i === next;
              return (
                <li key={leg.id} className={cx('flex items-center gap-2.5 rounded-2xl p-2.5 ring-1', up ? 'bg-room-accent/10 ring-room-accent/60' : 'bg-room-ink/5 ring-room-line/60')}>
                  <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl" style={{ background: g.theme.bg }}>
                    <GameMotif id={leg.id} size={32} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[15px] font-bold leading-tight">
                      <span className="mr-1 font-crt text-room-muted">{i + 1}.</span>
                      {g.title}
                    </div>
                    <div className="truncate text-xs text-room-muted">
                      CH {channelLabel(g.channel)} · {leg.mode.label}
                      {r && ` · ${formatTime(r.seconds)}${r.hints === 0 && r.undos === 0 ? ' · pure ✓' : ''}`}
                    </div>
                  </div>
                  {r ? (
                    <span className="shrink-0 text-right">
                      <span className="block font-crt text-[24px] leading-none tabular-nums">{formatNumber(r.score)}</span>
                      <span className="text-[10px] font-bold uppercase tracking-wide text-room-muted">{r.cleared ? 'won ✓' : 'scored'}</span>
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onPlayLeg(leg.id, circuit.seed, i)}
                      className={cx('flex h-10 shrink-0 items-center gap-1 rounded-xl px-3 text-xs font-bold shadow-key active:translate-y-px', up ? 'bg-room-accent text-white' : 'bg-room-ink text-room-panel')}
                    >
                      <Icon name="play" size={12} /> Play
                    </button>
                  )}
                </li>
              );
            })}
          </ol>

          {finished ? (
            <div className="mt-4">
              <ReceiptCard title="TRIPLE FEATURE" date={card.code} who={who}>
                {card.legs.map((leg, i) => (
                  <div key={leg.id} className="flex justify-between text-[16px] leading-tight">
                    <span className="truncate pr-2">{getGame(leg.id).shortTitle.toUpperCase()}</span>
                    <span className="tabular-nums">{formatNumber(circuit.results[i]?.score ?? 0)}</span>
                  </div>
                ))}
                <ReceiptRule />
                <div className="flex items-baseline justify-between text-[22px] leading-none">
                  <span>TOTAL</span>
                  <span className="tabular-nums">{formatNumber(total)}</span>
                </div>
              </ReceiptCard>
              <button type="button" onClick={shareResult} className="mt-3 flex h-11 w-full items-center justify-center gap-1.5 rounded-xl bg-room-ink/10 text-sm font-bold active:translate-y-px">
                <Icon name="share" size={16} /> Send my total (picture)
              </button>
            </div>
          ) : (
            <>
              <div className="mt-3 flex items-center justify-between rounded-2xl bg-room-ink/5 px-4 py-2.5 ring-1 ring-room-line/60">
                <span className="text-xs font-bold uppercase tracking-wider text-room-muted">
                  Running total · {done}/{CIRCUIT_TAPES}
                </span>
                <span className="font-crt text-[26px] leading-none tabular-nums">{formatNumber(total)}</span>
              </div>
              {next >= 0 && (
                <button
                  type="button"
                  onClick={() => onPlayLeg(card.legs[next].id, circuit.seed, next)}
                  className="mt-3 flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-room-accent text-base font-bold text-white shadow-key active:translate-y-px"
                >
                  <Icon name="play" /> Play tape {next + 1}: {getGame(card.legs[next].id).shortTitle}
                </button>
              )}
              <div className="mt-2 flex gap-2">
                <button type="button" onClick={() => shareText(shareLine)} className="flex h-11 flex-1 items-center justify-center gap-1.5 rounded-xl bg-room-ink/10 text-sm font-bold active:translate-y-px">
                  <Icon name="share" size={16} /> Send the lineup
                </button>
                {confirmQuit ? (
                  <button
                    type="button"
                    onClick={() => {
                      feedback('tap');
                      quitCircuit();
                    }}
                    className="h-11 flex-1 rounded-xl bg-red-500/90 text-sm font-bold text-white active:translate-y-px"
                  >
                    Yes, quit it
                  </button>
                ) : (
                  <button type="button" onClick={() => setConfirmQuit(true)} className="h-11 flex-1 rounded-xl bg-room-ink/10 text-sm font-bold text-room-muted active:translate-y-px">
                    Quit this one
                  </button>
                )}
              </div>
            </>
          )}
          <RecordCard record={record} />
        </>
      )}
    </Sheet>
  );
}

function OutcomeButtons({ onPick }: { onPick: (outcome: CircuitOutcome | null) => void }) {
  return (
    <>
      <div className="grid grid-cols-3 gap-2">
        <button type="button" onClick={() => onPick('win')} className="flex h-14 flex-col items-center justify-center rounded-2xl bg-room-accent font-bold text-white shadow-key active:translate-y-px">
          <span className="text-lg leading-none">🏆</span>
          <span className="text-xs">I won</span>
        </button>
        <button type="button" onClick={() => onPick('tie')} className="flex h-14 flex-col items-center justify-center rounded-2xl bg-room-ink/10 font-bold ring-1 ring-room-line active:translate-y-px">
          <span className="text-lg leading-none">🤝</span>
          <span className="text-xs">Tie</span>
        </button>
        <button type="button" onClick={() => onPick('loss')} className="flex h-14 flex-col items-center justify-center rounded-2xl bg-room-ink/10 font-bold ring-1 ring-room-line active:translate-y-px">
          <span className="text-lg leading-none">🥈</span>
          <span className="text-xs">They won</span>
        </button>
      </div>
      <button type="button" onClick={() => onPick(null)} className="mt-1 w-full py-1.5 text-xs font-semibold text-room-muted underline">
        Played solo? Just file it away
      </button>
    </>
  );
}

function Settled({ record, settled, onAgain, onClose }: { record: CircuitRecord; settled: { outcome: CircuitOutcome | null; total: number }; onAgain: () => void; onClose: () => void }) {
  return (
    <div className="pb-2 text-center">
      <div className="text-5xl leading-none">{settled.outcome === 'win' ? '🏆' : settled.outcome === 'tie' ? '🤝' : settled.outcome === 'loss' ? '🍿' : '🎞️'}</div>
      <div className="mt-2 font-display text-xl">{settled.outcome ? OUTCOME_LABEL[settled.outcome] : 'Filed away'}</div>
      <div className="text-sm text-room-muted">Total {formatNumber(settled.total)}</div>
      <RecordCard record={record} />
      <div className="mt-3 grid grid-cols-2 gap-2">
        <button type="button" onClick={onClose} className="h-12 rounded-2xl bg-room-ink/10 font-bold active:translate-y-px">
          Done
        </button>
        <button type="button" onClick={onAgain} className="flex h-12 items-center justify-center gap-1.5 rounded-2xl bg-room-accent font-bold text-white shadow-key active:translate-y-px">
          <Icon name="shuffle" size={16} /> Another one
        </button>
      </div>
    </div>
  );
}

function RecordCard({ record }: { record: CircuitRecord }) {
  if (record.played === 0) return null;
  return (
    <div className="mt-4 rounded-2xl bg-room-ink/5 p-3 ring-1 ring-room-line/60">
      <div className="text-[10px] font-bold uppercase tracking-wider text-room-muted">Head to head</div>
      <div className="mt-1 grid grid-cols-3 text-center">
        <div>
          <div className="font-crt text-[30px] leading-none text-room-accent">{record.wins}</div>
          <div className="text-[10px] font-bold uppercase text-room-muted">Your wins</div>
        </div>
        <div>
          <div className="font-crt text-[30px] leading-none">{record.ties}</div>
          <div className="text-[10px] font-bold uppercase text-room-muted">Ties</div>
        </div>
        <div>
          <div className="font-crt text-[30px] leading-none">{record.losses}</div>
          <div className="text-[10px] font-bold uppercase text-room-muted">Their wins</div>
        </div>
      </div>
      <div className="mt-1.5 text-center text-[11px] text-room-muted">
        {record.played} played · best total {formatNumber(record.bestTotal)}
      </div>
    </div>
  );
}
