import { useEffect, useState } from 'react';
import { Sheet } from '@/components/ui/Sheet';
import { Segmented } from '@/components/ui/Controls';
import { Icon } from '@/components/ui/Icon';
import { toast } from '@/components/ui/Toast';
import type { GameEngine, GameOptions } from '@/games/types';
import type { NewGameParams } from '@/games/useGameSession';
import { useArcadeStore } from '@/store/useArcadeStore';
import { dailySeedCode, dayKey, normalizeSeedCode, SEED_LENGTH } from '@/utils/seededRandom';
import { cx } from '@/utils/format';

interface Props<O extends GameOptions> {
  open: boolean;
  onClose: () => void;
  engine: GameEngine<unknown, O>;
  options: O;
  seedCode: string;
  daily: boolean;
  onStart: (params: NewGameParams<O>) => void;
}

export async function copyText(text: string, okMessage = 'Copied'): Promise<void> {
  try {
    await navigator.clipboard.writeText(text);
    toast(okMessage, { icon: 'copy' });
  } catch {
    toast(text, { icon: 'copy' });
  }
}

export function NewGameSheet<O extends GameOptions>({ open, onClose, engine, options, seedCode, daily, onStart }: Props<O>) {
  const [draft, setDraft] = useState<O>(options);
  const [code, setCode] = useState('');
  const [codeError, setCodeError] = useState(false);
  const dailyDone = useArcadeStore((s) => (s.dailyCleared[dayKey()] ?? []).includes(engine.id));

  useEffect(() => {
    if (open) {
      setDraft(options);
      setCode('');
      setCodeError(false);
    }
  }, [open, options]);

  const start = (params: NewGameParams<O>) => {
    onStart({ ...params, options: draft });
    onClose();
  };

  const submitCode = () => {
    const normalized = normalizeSeedCode(code);
    if (!normalized) {
      setCodeError(true);
      return;
    }
    start({ seedCode: normalized });
  };

  return (
    <Sheet open={open} onClose={onClose} tone="game" title="New deal">
      <div className="space-y-4 pb-2">
        {engine.optionDefs?.map((def) => (
          <div key={def.key}>
            <div className="mb-1.5 text-xs font-bold uppercase tracking-wider text-game-muted">{def.label}</div>
            <Segmented
              value={draft[def.key]}
              options={def.choices}
              onChange={(v) => setDraft((d) => ({ ...d, [def.key]: v }))}
              className="bg-game-bg"
            />
          </div>
        ))}

        <div className="grid grid-cols-2 gap-2">
          <button type="button" onClick={() => start({})} className="col-span-2 flex h-14 items-center justify-center gap-2 rounded-2xl bg-game-accent text-base font-bold text-game-onAccent shadow-key active:translate-y-px">
            <Icon name="shuffle" /> Shuffle a new deal
          </button>
          <button
            type="button"
            onClick={() => start({ daily: true })}
            className="flex h-14 flex-col items-center justify-center rounded-2xl bg-game-bg font-bold ring-1 ring-game-line active:translate-y-px"
          >
            <span className="flex items-center gap-1.5 text-sm">
              <Icon name="calendar" size={16} /> Daily Tape
            </span>
            <span className="text-[11px] font-semibold text-game-muted">{dailyDone ? 'Cleared today ✓' : `Today · ${dailySeedCode()}`}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              onStart({ restart: true });
              onClose();
            }}
            className="flex h-14 flex-col items-center justify-center rounded-2xl bg-game-bg font-bold ring-1 ring-game-line active:translate-y-px"
          >
            <span className="flex items-center gap-1.5 text-sm">
              <Icon name="refresh" size={16} /> Restart
            </span>
            <span className="text-[11px] font-semibold text-game-muted">Same deal</span>
          </button>
        </div>

        <div className="rounded-2xl bg-game-bg p-3 ring-1 ring-game-line">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-game-muted">Seed code</span>
            <button type="button" onClick={() => copyText(seedCode, `Seed ${seedCode} copied`)} className="flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-bold hover:bg-black/5">
              This deal: <span className="font-mono tracking-widest">{seedCode}</span>
              {daily && <span className="rounded bg-game-accent px-1 text-[9px] text-game-onAccent">DAILY</span>}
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
                setCode(e.target.value.toUpperCase().slice(0, SEED_LENGTH + 1));
                setCodeError(false);
              }}
              maxLength={SEED_LENGTH + 1}
              autoCapitalize="characters"
              autoComplete="off"
              autoCorrect="off"
              spellCheck={false}
              inputMode="text"
              placeholder="ABCD"
              aria-label="Enter a 4-character seed code"
              className={cx(
                'h-12 min-w-0 flex-1 rounded-xl bg-game-surface px-3 text-center font-mono text-xl tracking-[0.4em] text-game-ink outline-none ring-1 placeholder:text-game-muted/50 focus:ring-2',
                codeError ? 'ring-red-500' : 'ring-game-line focus:ring-game-accent',
              )}
            />
            <button type="submit" className="h-12 rounded-xl bg-game-ink px-4 text-sm font-bold text-game-surface active:translate-y-px">
              Deal it
            </button>
          </form>
          <p className={cx('mt-1.5 text-[11px] leading-snug', codeError ? 'text-red-600' : 'text-game-muted')}>
            {codeError ? 'Codes are 4 letters/numbers (no 0, O, 1, I or L).' : 'Type the same code on another phone to play the identical board.'}
          </p>
        </div>
      </div>
    </Sheet>
  );
}
