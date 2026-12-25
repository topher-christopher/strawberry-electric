/**
 * Pocket Mahjong's front door (v1.11): every way to play on one screen, shown
 * when the tape loads and from the Menu button. A table you left mid-hand says
 * Continue.
 */
import { useState } from 'react';
import { useArcadeStore } from '@/store/useArcadeStore';
import { readSave, slotKey } from '@/store/saves';
import { Icon, type IconName } from '@/components/ui/Icon';
import { cx } from '@/utils/format';
import { mahjongEngine, type MahjongMode, type TableLevel } from './engine';
import { MahjongTile } from './TileFace';

interface Entry {
  mode: MahjongMode;
  title: string;
  line: string;
  /** A tile face for the card (a kind). */
  tile: number;
  unit: [string, string];
}

const LEARN: Entry[] = [
  { mode: 'coach', title: 'Play with the Coach', line: 'Pick a hand to go for. The coach helps you get there, every turn.', tile: 31, unit: ['win', 'wins'] },
  { mode: 'drills', title: 'Strategy Drills', line: '8 quick hands: what would you throw?', tile: 11, unit: ['pass', 'passes'] },
  { mode: 'quest', title: 'Hand Quest', line: 'One special hand to land, from a head start.', tile: 34, unit: ['landed', 'landed'] },
];
const PLAY: Entry[] = [
  { mode: 'free', title: 'Free Play', line: 'One hand, no coaching.', tile: 27, unit: ['win', 'wins'] },
  { mode: 'match', title: 'East Round', line: 'Four hands for points. First place wins.', tile: 32, unit: ['round won', 'rounds won'] },
];
const LEVELS: { value: TableLevel; label: string; line: string }[] = [
  { value: 'relaxed', label: 'Relaxed', line: 'They slip now and then.' },
  { value: 'steady', label: 'Steady', line: 'Few mistakes, and they call more.' },
  { value: 'sharp', label: 'Sharp', line: 'No mistakes, and they play defense.' },
];

export function MahjongMenu({ current, level, canClose, onPlay, onClose, onLearn }: { current: MahjongMode | null; level: TableLevel; canClose: boolean; onPlay: (mode: MahjongMode, level: TableLevel) => void; onClose: () => void; onLearn: () => void }) {
  const [pick, setPick] = useState<TableLevel>(level);
  const modes = useArcadeStore((s) => s.stats.mahjong.modes);
  const card = (e: Entry, big = false) => {
    const wins = modes[e.mode]?.wins ?? 0;
    const waiting = current === e.mode || Boolean(readSave(slotKey('mahjong', mahjongEngine.variantOf!({ mode: e.mode, level: pick }))));
    return (
      <button
        key={e.mode}
        type="button"
        onClick={() => onPlay(e.mode, pick)}
        className={cx('flex w-full items-center gap-3 rounded-2xl p-3 text-left shadow-key ring-1 active:translate-y-px', big ? 'bg-game-accent text-game-onAccent ring-game-accent' : 'bg-game-surface ring-game-line')}
      >
        <MahjongTile id={e.tile >= 34 ? 136 + (e.tile - 34) : e.tile * 4} w={big ? 42 : 34} />
        <span className="min-w-0 flex-1">
          <span className={cx('block font-serif leading-tight', big ? 'text-[21px]' : 'text-[18px]')}>{e.title}</span>
          <span className={cx('mt-0.5 block text-[13px] leading-snug', big ? 'opacity-90' : 'text-game-muted')}>{e.line}</span>
          {(waiting || wins > 0) && (
            <span className="mt-1 flex flex-wrap items-center gap-1.5 text-[12px] font-bold">
              {waiting && <span className={cx('rounded-full px-2 py-0.5', big ? 'bg-game-onAccent text-game-accent' : 'bg-game-accent text-game-onAccent')}>Continue</span>}
              {wins > 0 && <span className="opacity-80">{`${wins} ${wins === 1 ? e.unit[0] : e.unit[1]}`}</span>}
            </span>
          )}
        </span>
        <Icon name={'play' as IconName} size={18} className="shrink-0 opacity-70" />
      </button>
    );
  };
  return (
    <div className="absolute inset-0 z-20 overflow-y-auto overscroll-contain bg-game-bg px-3 pb-4 pt-3 animate-fade-in" role="dialog" aria-label="Pocket Mahjong menu">
      <div className="mx-auto flex min-h-full w-full max-w-[560px] flex-col justify-center gap-2.5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-serif text-[22px] leading-tight">What would you like to play?</h2>
          {canClose && (
            <button type="button" onClick={onClose} className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-game-surface ring-1 ring-game-line" aria-label="Back to the table">
              <Icon name="close" size={18} />
            </button>
          )}
        </div>
        {LEARN.map((e) => card(e, e.mode === 'coach'))}
        <section className="space-y-2 rounded-2xl bg-game-surface/60 p-2.5 ring-1 ring-game-line">
          <h3 className="px-1 text-[13px] font-bold">Already know how to play?</h3>
          {PLAY.map((e) => card(e))}
          <div className="grid grid-cols-3 gap-1.5" role="radiogroup" aria-label="Opponents">
            {LEVELS.map((l) => (
              <button key={l.value} type="button" role="radio" aria-checked={pick === l.value} onClick={() => setPick(l.value)} className={cx('h-11 rounded-xl text-[14px] font-bold ring-1', pick === l.value ? 'bg-game-accent text-game-onAccent ring-game-accent' : 'bg-game-bg ring-game-line')}>
                {l.label}
              </button>
            ))}
          </div>
          <p className="px-1 text-[12px] text-game-muted">Opponents: {LEVELS.find((l) => l.value === pick)!.line} A table you left keeps the ones it had.</p>
        </section>
        <button type="button" onClick={onLearn} className="flex h-12 items-center justify-center gap-1.5 rounded-2xl text-[14px] font-bold text-game-accent ring-1 ring-game-line active:translate-y-px">
          <Icon name="info" size={18} /> Tiles, rules and hands
        </button>
      </div>
    </div>
  );
}
