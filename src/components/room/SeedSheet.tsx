/**
 * Universal Smart Seed Launcher (console SEED key). Type a channel-prefixed
 * code like `03-WMT7` and the room loads that tape into the VCR and launches
 * straight into that exact board. Also shows the loaded tape's own shareable
 * code with one-tap copy.
 */
import { useEffect, useMemo, useState } from 'react';
import { GAMES, gameForChannel, getGame, channelLabel } from '@/config/gamesRegistry';
import type { GameId } from '@/config/gameIds';
import { Sheet } from '@/components/ui/Sheet';
import { Icon } from '@/components/ui/Icon';
import { GameMotif } from '@/components/fallbacks/GameMotif';
import { latestSave } from '@/store/saves';
import { useArcadeStore } from '@/store/useArcadeStore';
import { formatShareCode, parseShareCode } from '@/utils/shareCode';
import { copyText } from '@/utils/clipboard';
import { cx } from '@/utils/format';

interface Props {
  open: boolean;
  onClose: () => void;
  selectedId: GameId | null;
  onLaunch: (id: GameId, seed: string, opts: string) => void;
}

export function SeedSheet({ open, onClose, selectedId, onLaunch }: Props) {
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const recentRuns = useArcadeStore((s) => (selectedId ? s.stats[selectedId].recentRuns : null));

  useEffect(() => {
    if (open) {
      setCode('');
      setError(null);
    }
  }, [open]);

  const selected = selectedId ? getGame(selectedId) : null;
  const currentCode = useMemo(() => {
    if (!open || !selectedId || !selected) return null;
    const save = latestSave(selectedId);
    if (save) return { code: save.shareCode ?? formatShareCode(selected.channel, save.seedCode), from: 'Board in progress' };
    const run = recentRuns?.[0];
    if (run) return { code: run.shareCode ?? formatShareCode(selected.channel, run.seedCode), from: 'Last run' };
    return null;
  }, [open, selectedId, selected, recentRuns]);

  const parsed = parseShareCode(code);
  const target = parsed ? (parsed.channel !== null ? gameForChannel(parsed.channel) : selected) : null;

  const submit = () => {
    if (!parsed) {
      setError('Codes look like 03-WMT7: a channel (03–11), a dash, then 4 letters/numbers.');
      return;
    }
    if (!target) {
      setError(parsed.channel === null ? 'Add the channel number in front, e.g. 04-' + parsed.seed : `No tape on channel ${channelLabel(parsed.channel!)} — channels run 03 to 11.`);
      return;
    }
    onClose();
    onLaunch(target.id, parsed.seed, parsed.channel === null ? '' : parsed.opts);
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={
        <span className="flex items-center gap-2 font-display text-base tracking-wide">
          <span className="grid h-6 w-6 place-items-center rounded-md bg-[#2dd4bf] text-[#063b35]">
            <Icon name="dice" size={15} strokeWidth={2.4} />
          </span>
          Seed Launcher
        </span>
      }
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-room-muted" htmlFor="seed-input">
          Enter a seed code
        </label>
        <div className="flex gap-2">
          <input
            id="seed-input"
            value={code}
            onChange={(e) => {
              setCode(e.target.value.toUpperCase().slice(0, 12));
              setError(null);
            }}
            maxLength={12}
            autoCapitalize="characters"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            placeholder="03-WMT7"
            className={cx(
              'h-14 min-w-0 flex-1 rounded-2xl bg-black/25 px-3 text-center font-crt text-[30px] tracking-[0.18em] text-room-ink outline-none ring-1 placeholder:text-room-muted/40 focus:ring-2',
              error ? 'ring-red-500' : 'ring-room-line focus:ring-[#2dd4bf]',
            )}
          />
          <button type="submit" className="flex h-14 items-center gap-1.5 rounded-2xl bg-[#2dd4bf] px-4 font-bold text-[#063b35] shadow-key active:translate-y-px">
            <Icon name="play" size={14} /> Load
          </button>
        </div>
        <div className="mt-2 min-h-[40px]">
          {error ? (
            <p className="text-xs leading-snug text-red-400">{error}</p>
          ) : target && parsed ? (
            <div className="flex items-center gap-2 rounded-xl bg-room-ink/5 px-2 py-1.5 ring-1 ring-room-line/60 animate-fade-up">
              <span className="grid h-8 w-8 place-items-center rounded-lg" style={{ background: target.theme.bg }}>
                <GameMotif id={target.id} size={24} />
              </span>
              <span className="min-w-0 flex-1 text-xs leading-tight">
                <span className="block font-bold">
                  CH {channelLabel(target.channel)} · {target.title}
                </span>
                <span className="text-room-muted">
                  Seed {parsed.seed}
                  {parsed.opts ? ` · options ${parsed.opts}` : parsed.channel === null ? ' · on the loaded tape' : ''}
                </span>
              </span>
            </div>
          ) : (
            <p className="text-xs leading-snug text-room-muted">The two digits pick the tape (its VHS channel). The same code deals the identical board on any device.</p>
          )}
        </div>
      </form>

      <div className="mt-3 rounded-2xl bg-room-ink/5 p-3 ring-1 ring-room-line/60">
        <div className="mb-1 text-xs font-bold uppercase tracking-wider text-room-muted">Loaded tape&apos;s code</div>
        {selected ? (
          currentCode ? (
            <button
              type="button"
              onClick={() => copyText(currentCode.code, `${currentCode.code} copied`)}
              className="flex min-h-[48px] w-full items-center justify-between gap-2 rounded-xl bg-black/20 px-3 active:translate-y-px"
              aria-label={`Copy ${selected.title} seed code ${currentCode.code}`}
            >
              <span className="text-left">
                <span className="block font-crt text-[26px] leading-none tracking-[0.14em]">{currentCode.code}</span>
                <span className="text-[11px] text-room-muted">
                  {selected.title} · {currentCode.from}
                </span>
              </span>
              <span className="flex items-center gap-1 text-xs font-bold text-[#2dd4bf]">
                <Icon name="copy" size={16} /> Copy
              </span>
            </button>
          ) : (
            <p className="text-xs text-room-muted">Play {selected.shortTitle} once and its shareable code shows up here.</p>
          )
        ) : (
          <p className="text-xs text-room-muted">No tape in the VCR — pick one from the shelf to see its code.</p>
        )}
      </div>

      <div className="mt-3 pb-2">
        <div className="mb-1.5 text-xs font-bold uppercase tracking-wider text-room-muted">Channel guide</div>
        <div className="grid grid-cols-3 gap-1.5">
          {GAMES.map((g) => (
            <button
              key={g.id}
              type="button"
              onClick={() => {
                const rest = parseShareCode(code)?.seed ?? '';
                setCode(`${channelLabel(g.channel)}-${rest}`);
                setError(null);
                (document.getElementById('seed-input') as HTMLInputElement | null)?.focus();
              }}
              className={cx('flex min-h-[40px] items-center gap-1.5 rounded-xl px-2 text-left ring-1 active:translate-y-px', target?.id === g.id ? 'bg-[#2dd4bf]/15 ring-[#2dd4bf]/70' : 'bg-room-ink/5 ring-room-line/60')}
            >
              <span className="font-crt text-[17px] leading-none text-[#2dd4bf]">{channelLabel(g.channel)}</span>
              <span className="truncate text-[11px] font-semibold leading-tight">{g.shortTitle}</span>
            </button>
          ))}
        </div>
      </div>
    </Sheet>
  );
}
