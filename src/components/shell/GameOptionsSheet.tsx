/**
 * Game Options — the bottom-right OPTIONS sheet in every game: difficulty /
 * mode toggles, New Deal, today's Daily Tape (with its mode), Restart, and
 * shareable seed codes (`03-WMT7`, or a bare 4-character code for this game).
 */
import { useEffect, useState } from 'react';
import { Sheet } from '@/components/ui/Sheet';
import { Segmented } from '@/components/ui/Controls';
import { Icon } from '@/components/ui/Icon';
import { channelRange, gameForChannel, type GameMeta } from '@/config/gamesRegistry';
import { CIRCUIT_NAME, CIRCUIT_TAPES, circuitFromSeed, formatCircuitCode } from '@/config/circuits';
import type { GameEngine, GameOptions } from '@/games/types';
import type { CircuitRef } from '@/games/launch';
import type { NewGameParams } from '@/games/useGameSession';
import { decodeOptions } from '@/games/shareCode';
import { launchGame } from '@/app/router';
import { useArcadeStore } from '@/store/useArcadeStore';
import { dailySeedCode, dayKey } from '@/utils/seededRandom';
import { dailyModeFor, isDailyTape } from '@/utils/daily';
import { parseShareCode } from '@/utils/shareCode';
import { copyText } from '@/utils/clipboard';
import { cx } from '@/utils/format';

interface Props<O extends GameOptions> {
  open: boolean;
  onClose: () => void;
  meta: GameMeta;
  engine: GameEngine<unknown, O>;
  options: O;
  shareCode: string;
  daily: boolean;
  /** Set while this board is a Triple Feature tape: options are locked so everyone plays the same board. */
  circuit?: CircuitRef | null;
  canForfeit?: boolean;
  onForfeit?: () => void;
  onCircuitSheet?: () => void;
  onStart: (params: NewGameParams<O>) => void;
}

export function GameOptionsSheet<O extends GameOptions>({ open, onClose, meta, engine, options, shareCode, daily, circuit, canForfeit, onForfeit, onCircuitSheet, onStart }: Props<O>) {
  const [draft, setDraft] = useState<O>(options);
  const [code, setCode] = useState('');
  const [codeError, setCodeError] = useState<string | null>(null);
  const dailyDone = useArcadeStore((s) => (s.dailyCleared[dayKey()] ?? []).includes(engine.id));
  const todayMode = dailyModeFor(engine.id);
  const onLineup = isDailyTape(engine.id);

  useEffect(() => {
    if (open) {
      setDraft(options);
      setCode('');
      setCodeError(null);
    }
  }, [open, options]);

  const start = (params: NewGameParams<O>) => {
    onStart({ ...params, options: draft });
    onClose();
  };

  const submitCode = () => {
    const parsed = parseShareCode(code);
    if (!parsed) {
      setCodeError('Codes look like 03-WMT7 or WMT7 (no 0, O, 1, I or L in the last four).');
      return;
    }
    if (parsed.channel === null || parsed.channel === meta.channel) {
      if (parsed.channel !== null && decodeOptions(engine, parsed.opts) === null) {
        setCodeError(`That code's options don't fit ${meta.title}.`);
        return;
      }
      // Bare 4-character code: deal it with the options picked above (v1.0 behavior).
      start(parsed.channel === null ? { seedCode: parsed.seed } : { seedCode: parsed.seed, shareOpts: parsed.opts });
      return;
    }
    const other = gameForChannel(parsed.channel);
    if (!other) {
      setCodeError(`No tape on channel ${String(parsed.channel).padStart(2, '0')} — channels run ${channelRange()}.`);
      return;
    }
    onClose();
    launchGame(other.id, { kind: 'new', seedCode: parsed.seed, shareOpts: parsed.opts }, true);
  };

  if (circuit) {
    const leg = circuitFromSeed(circuit.seed).legs[circuit.leg];
    return (
      <Sheet open={open} onClose={onClose} tone="game" title="Game Options">
        <div className="space-y-3 pb-2">
          <div className="rounded-2xl bg-game-bg p-3 ring-1 ring-game-line">
            <div className="text-xs font-bold uppercase tracking-wider text-game-muted">
              🎬 {CIRCUIT_NAME} · tape {circuit.leg + 1} of {CIRCUIT_TAPES}
            </div>
            <div className="mt-0.5 text-base font-bold">
              {meta.title} · {leg?.mode.label}
            </div>
            <p className="mt-1 text-[12px] leading-snug text-game-muted">
              Everyone playing <span className="font-mono font-bold tracking-wider text-game-ink">{formatCircuitCode(circuit.seed)}</span> gets this exact board, so the options stay locked. Your first finish is the score that counts.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                onStart({ restart: true });
                onClose();
              }}
              className="flex min-h-[56px] flex-col items-center justify-center rounded-2xl bg-game-bg font-bold ring-1 ring-game-line active:translate-y-px"
            >
              <span className="flex items-center gap-1.5 text-sm">
                <Icon name="refresh" size={16} /> Restart
              </span>
              <span className="text-[11px] font-semibold text-game-muted">Same board</span>
            </button>
            <button
              type="button"
              disabled={!canForfeit}
              onClick={() => {
                onForfeit?.();
                onClose();
              }}
              className="flex min-h-[56px] flex-col items-center justify-center rounded-2xl bg-game-bg px-2 font-bold ring-1 ring-game-line active:translate-y-px disabled:opacity-40"
            >
              <span className="flex items-center gap-1.5 text-sm">
                <Icon name="check" size={16} /> End this tape
              </span>
              <span className="text-center text-[11px] font-semibold leading-tight text-game-muted">Stuck? Score it as it is</span>
            </button>
          </div>
          <button type="button" onClick={onCircuitSheet} className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-game-accent font-bold text-game-onAccent shadow-key active:translate-y-px">
            🎬 {CIRCUIT_NAME} scorecard
          </button>
        </div>
      </Sheet>
    );
  }

  return (
    <Sheet open={open} onClose={onClose} tone="game" title="Game Options">
      <div className="space-y-4 pb-2">
        {engine.optionDefs?.map((def) => (
          <div key={def.key}>
            <div className="mb-1.5 text-xs font-bold uppercase tracking-wider text-game-muted">{def.label}</div>
            <Segmented value={draft[def.key]} options={def.choices} onChange={(v) => setDraft((d) => ({ ...d, [def.key]: v }))} className="bg-game-bg" />
          </div>
        ))}

        <div className="grid grid-cols-2 gap-2">
          <button type="button" onClick={() => start({})} className="col-span-2 flex h-14 items-center justify-center gap-2 rounded-2xl bg-game-accent text-base font-bold text-game-onAccent shadow-key active:translate-y-px">
            <Icon name="shuffle" /> New Deal
          </button>
          <button
            type="button"
            disabled={!onLineup}
            onClick={() => start({ daily: true })}
            className="flex min-h-[56px] flex-col items-center justify-center rounded-2xl bg-game-bg px-2 py-1.5 font-bold ring-1 ring-game-line active:translate-y-px disabled:opacity-45"
          >
            <span className="flex items-center gap-1.5 text-sm">
              <Icon name="calendar" size={16} /> Daily Tape
            </span>
            <span className="text-center text-[11px] font-semibold leading-tight text-game-muted">
              {!onLineup ? 'Not on today’s lineup' : dailyDone ? `Won today ✓ · ${todayMode.label}` : `Mode: ${todayMode.label}`}
            </span>
          </button>
          <button
            type="button"
            onClick={() => {
              onStart({ restart: true });
              onClose();
            }}
            className="flex min-h-[56px] flex-col items-center justify-center rounded-2xl bg-game-bg font-bold ring-1 ring-game-line active:translate-y-px"
          >
            <span className="flex items-center gap-1.5 text-sm">
              <Icon name="refresh" size={16} /> Restart
            </span>
            <span className="text-[11px] font-semibold text-game-muted">Same deal</span>
          </button>
        </div>

        <div className="rounded-2xl bg-game-bg p-3 ring-1 ring-game-line">
          <div className="mb-2 flex items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-game-muted">Seed code</span>
            <button type="button" onClick={() => copyText(shareCode, `Seed ${shareCode} copied`)} className="flex min-h-[36px] items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-bold active:bg-black/10" aria-label={`Copy this deal's seed code ${shareCode}`}>
              This deal: <span className="font-mono text-sm tracking-widest">{shareCode}</span>
              {daily && <span className="rounded bg-game-accent px-1 text-[9px] text-game-onAccent">DAILY {dailySeedCode()}</span>}
              <Icon name="copy" size={14} />
            </button>
          </div>
          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              submitCode();
            }}
          >
            <input
              value={code}
              onChange={(e) => {
                setCode(e.target.value.toUpperCase().slice(0, 12));
                setCodeError(null);
              }}
              maxLength={12}
              autoCapitalize="characters"
              autoComplete="off"
              autoCorrect="off"
              spellCheck={false}
              inputMode="text"
              placeholder={`${String(meta.channel).padStart(2, '0')}-ABCD`}
              aria-label="Enter a seed code"
              className={cx(
                'h-12 min-w-0 flex-1 rounded-xl bg-game-surface px-3 text-center font-mono text-xl tracking-[0.2em] text-game-ink outline-none ring-1 placeholder:text-game-muted/50 focus:ring-2',
                codeError ? 'ring-red-500' : 'ring-game-line focus:ring-game-accent',
              )}
            />
            <button type="submit" className="h-12 rounded-xl bg-game-ink px-4 text-sm font-bold text-game-surface active:translate-y-px">
              Deal it
            </button>
          </form>
          <p className={cx('mt-1.5 text-[11px] leading-snug', codeError ? 'text-red-500' : 'text-game-muted')}>
            {codeError ?? 'Share the code above — the same code deals the identical board on any device. A different channel (e.g. 08-K9P2) switches tapes.'}
          </p>
        </div>
      </div>
    </Sheet>
  );
}
