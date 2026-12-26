/**
 * The media console top: a front-loading Strawberry Electric VCR deck.
 *
 *  ┌ brand · 4-HEAD HI-FI ───────────────┬───────────────────┐
 *  │ [ tape slot ················ ] [⏏] │ [SEED][SURF][OFF] │
 *  │ [ CH 03 ▶   ·   ● HI-FI         ]   │                   │
 *  └─────────────────────────────────────┴───────────────────┘
 *
 * The slot element is exposed through `slotRef` so the room can fly tapes in
 * and eject them out of it. SEED opens the seed launcher, SURF channel-surfs to
 * a random tape, OFF ejects and drops the CRT into Zen Mode.
 */
import type { Ref } from 'react';
import type { GameId } from '@/config/gameIds';
import { getGame, channelLabel } from '@/config/gamesRegistry';
import { Icon } from '@/components/ui/Icon';
import { feedback } from '@/utils/feedback';
import { cx } from '@/utils/format';

interface Props {
  /** Tape currently in the deck. */
  loadedId: GameId | null;
  /** Tape flying into the slot right now. */
  loadingId: GameId | null;
  zen: boolean;
  slotRef: Ref<HTMLDivElement>;
  onEject: () => void;
  onSeed: () => void;
  onSurf: () => void;
  onOff: () => void;
}

const KEYS = [
  { id: 'seed', label: 'SEED', sub: 'enter code', cap: '#2dd4bf', capDark: '#0f766e' },
  { id: 'surf', label: 'SURF', sub: 'random', cap: '#facc15', capDark: '#a16207' },
  { id: 'off', label: 'OFF', sub: 'zen mode', cap: '#fb4d6d', capDark: '#9f1239' },
] as const;

export function TvConsole({ loadedId, loadingId, zen, slotRef, onEject, onSeed, onSurf, onOff }: Props) {
  const loaded = loadedId ? getGame(loadedId) : null;
  const handlers = { seed: onSeed, surf: onSurf, off: onOff };

  return (
    <div className="relative z-10 px-3 pb-2 pt-1.5">
      <div
        className="relative flex items-stretch gap-2 rounded-[12px] px-2.5 pb-2 pt-1.5"
        style={{
          background: 'linear-gradient(180deg, #3d3946 0%, #26232d 48%, #1a181f 100%)',
          boxShadow: 'inset 0 1px 0 rgb(255 255 255 / 0.16), inset 0 -2px 0 rgb(0 0 0 / 0.5), 0 8px 14px -6px rgb(0 0 0 / 0.7)',
        }}
        aria-label="Strawberry Electric VCR"
      >
        {/* ── Transport: slot, eject, display ───────────────── */}
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <div className="flex items-baseline justify-between gap-1 whitespace-nowrap font-display text-[8px] uppercase leading-none tracking-wider text-white/40">
            <span className="truncate">
              <span className="text-[#ff4f8b]/80">Strawberry</span> <span className="text-[#5fe4ff]/70">⚡VCR</span>
            </span>
            <span className="font-crt text-[10px] tracking-[0.12em] text-white/35">4-HEAD</span>
          </div>
          <div className="flex items-center gap-1.5">
            {/* Tape slot */}
            <div
              ref={slotRef}
              className="relative h-[24px] min-w-0 flex-1 overflow-hidden rounded-[4px] bg-black shadow-[inset_0_2px_4px_rgba(0,0,0,0.9),0_1px_0_rgba(255,255,255,0.12)]"
              aria-label={loaded ? `${loaded.title} is loaded` : 'Tape slot (empty)'}
            >
              {/* A sliver of the loaded tape behind the flap */}
              {loaded && (
                <div className="absolute inset-x-[6%] bottom-0 h-[7px] rounded-t-[2px] bg-[#151318]" style={{ boxShadow: `inset 0 2px 0 ${loaded.theme.accent}` }}>
                  <div className="absolute inset-x-[18%] top-[2px] h-[2px] rounded-full opacity-80" style={{ background: loaded.theme.bg }} />
                </div>
              )}
              {/* Spring flap */}
              <div
                className={cx('absolute inset-x-[3%] top-[3px] rounded-[2px] transition-[height] duration-200', loadingId ? 'h-[4px]' : loaded ? 'h-[12px]' : 'h-[15px]')}
                style={{ background: 'linear-gradient(180deg, #34303b 0%, #24212a 100%)', boxShadow: '0 1px 0 rgb(0 0 0 / 0.8), inset 0 1px 0 rgb(255 255 255 / 0.08)' }}
              />
              <span
                className={cx('absolute right-1 top-1/2 h-1.5 w-1.5 -translate-y-1/2 rounded-full', loaded ? 'bg-[#5dff8a] shadow-[0_0_6px_#5dff8a]' : 'bg-[#1d3a26]')}
                title={loaded ? 'Tape loaded' : 'No tape'}
              />
            </div>
            <button
              type="button"
              onClick={() => {
                feedback('tap');
                onEject();
              }}
              disabled={!loadedId && !loadingId}
              className="grid h-[26px] w-[34px] shrink-0 place-items-center rounded-[5px] text-white/85 shadow-key transition active:translate-y-px active:shadow-none disabled:opacity-40"
              style={{ background: 'linear-gradient(180deg, #57525f 0%, #3b3742 100%)' }}
              aria-label="Eject tape"
            >
              <Icon name="eject" size={15} />
            </button>
          </div>
          {/* Fluorescent display */}
          <div className="flex h-[19px] items-center justify-between gap-2 rounded-[4px] bg-[#071009] px-2 font-crt text-[15px] leading-none shadow-[inset_0_1px_3px_rgba(0,0,0,0.9)]">
            {loaded ? (
              <span className="flex min-w-0 items-center gap-1.5 text-[#5dff8a] [text-shadow:0_0_6px_rgb(93_255_138/0.7)]">
                <span className="shrink-0">CH {channelLabel(loaded.channel)}</span>
                <span className="animate-pulse-soft">▶</span>
                <span className="truncate text-[13px] text-[#5dff8a]/75">{loaded.shortTitle.toUpperCase()}</span>
              </span>
            ) : loadingId ? (
              <span className="text-[#5dff8a] [text-shadow:0_0_6px_rgb(93_255_138/0.7)]">LOADING…</span>
            ) : zen ? (
              <span className="text-[#c69cff] [text-shadow:0_0_6px_rgb(198_156_255/0.7)]">ZEN · SCREENSAVER</span>
            ) : (
              <span className="vcr-blink text-[#ffb547] [text-shadow:0_0_6px_rgb(255_181_71/0.7)]">12:00</span>
            )}
            <span className={cx('shrink-0 rounded-[2px] px-1 text-[11px] leading-[13px] tracking-wider', loaded ? 'bg-[#5dff8a] text-[#062010] shadow-[0_0_8px_#5dff8a]' : 'text-[#2c5a39] ring-1 ring-[#1d3a26]')}>
              HI-FI
            </span>
          </div>
        </div>

        <div className="w-px self-stretch bg-black/50 shadow-[1px_0_0_rgba(255,255,255,0.08)]" aria-hidden="true" />

        {/* ── Hardware keys: SEED · SURF · OFF ────────────────── */}
        <div className="flex shrink-0 items-stretch gap-1" role="group" aria-label="Console buttons">
          {KEYS.map((k) => (
            <button
              key={k.id}
              type="button"
              onClick={() => {
                feedback('tap');
                handlers[k.id]();
              }}
              className="group flex min-h-[54px] w-[50px] flex-col items-center justify-center gap-1 rounded-lg active:bg-white/5"
              aria-label={k.id === 'seed' ? 'Seed launcher' : k.id === 'surf' ? 'Channel surf to a random tape' : 'Off — eject and Zen Mode'}
            >
              <span
                className="block h-[18px] w-[38px] rounded-[5px] transition-transform group-active:translate-y-[2px]"
                style={{
                  background: `linear-gradient(180deg, ${k.cap} 0%, ${k.cap} 55%, ${k.capDark} 100%)`,
                  boxShadow: `0 3px 0 ${k.capDark}, 0 4px 6px rgb(0 0 0 / 0.5), inset 0 1px 0 rgb(255 255 255 / 0.55)`,
                }}
              />
              <span className="font-crt text-[14px] leading-none tracking-wider text-white/90">{k.label}</span>
              <span className="font-crt text-[10px] uppercase leading-none text-white/40">{k.sub}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
