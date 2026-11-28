/**
 * The TV stand top: the Strawberry Electric can collection (tap for fizz) and
 * the 3-button retro remote (RESUME · NEW SEED · HIGH SCORES).
 */
import { useState } from 'react';
import { artManifest } from '@/config/artManifest';
import { CANS, isUnlocked, ruleLabel, ruleProgress, type ProgressSummary } from '@/config/decorCatalog';
import { ArtSlot } from '@/components/ArtSlot';
import { CanArt } from '@/components/fallbacks/RoomArt';
import { toast } from '@/components/ui/Toast';
import { feedback } from '@/utils/feedback';
import { cx } from '@/utils/format';

interface Props {
  progress: ProgressSummary;
  unlockAll: boolean;
  canResume: boolean;
  resumeLabel: string;
  onResume: () => void;
  onNewSeed: () => void;
  onHighScores: () => void;
}

export function TvConsole({ progress, unlockAll, canResume, resumeLabel, onResume, onNewSeed, onHighScores }: Props) {
  return (
    <div className="relative z-10 flex items-end justify-between gap-3 px-4 pb-1.5 pt-1">
      <CanRow progress={progress} unlockAll={unlockAll} />
      <RetroRemote canResume={canResume} resumeLabel={resumeLabel} onResume={onResume} onNewSeed={onNewSeed} onHighScores={onHighScores} />
    </div>
  );
}

function CanRow({ progress, unlockAll }: { progress: ProgressSummary; unlockAll: boolean }) {
  const [fizzing, setFizzing] = useState<Record<string, number>>({});

  return (
    <div className="flex items-end gap-1.5" aria-label="Strawberry Electric can collection">
      {CANS.map((can, i) => {
        const unlocked = isUnlocked(can.rule, progress, unlockAll);
        const p = ruleProgress(can.rule, progress);
        return (
          <button
            key={can.id}
            type="button"
            className={cx('relative w-[22px] origin-bottom transition-transform sm:w-[26px]', unlocked ? 'active:scale-110' : 'opacity-90')}
            style={{ transform: `rotate(${[-4, 2, -1, 5][i]}deg)` }}
            aria-label={unlocked ? `${can.name} — ${can.flavor}` : `Locked can: ${ruleLabel(can.rule)}`}
            onClick={() => {
              if (!unlocked) {
                feedback('invalid');
                toast(`🔒 ${ruleLabel(can.rule)} (${p.current}/${p.target})`, { icon: 'lock' });
                return;
              }
              feedback('pop');
              setFizzing((f) => ({ ...f, [can.id]: (f[can.id] ?? 0) + 1 }));
              toast(`${can.name} · ${can.flavor}`, { icon: 'sparkle' });
            }}
          >
            {unlocked ? (
              <ArtSlot art={artManifest.room.cans[can.id]} fallback={<CanArt id={can.id} />} fit="contain" badge={i === 0} badgePosition="tl" />
            ) : (
              <div style={{ aspectRatio: '1 / 2' }}>
                <CanArt id={can.id} locked />
              </div>
            )}
            {fizzing[can.id] ? <Fizz key={fizzing[can.id]} /> : null}
            <span className="absolute -bottom-1 left-1/2 h-1 w-[120%] -translate-x-1/2 rounded-full bg-black/30 blur-[1px]" />
          </button>
        );
      })}
    </div>
  );
}

function Fizz() {
  return (
    <span className="pointer-events-none absolute inset-0">
      {[-8, -3, 2, 7, 0, 5].map((dx, i) => (
        <span key={i} className="fizz-bubble" style={{ left: `${40 + dx * 2}%`, animationDelay: `${i * 70}ms`, ['--dx' as string]: `${dx}px` }} />
      ))}
    </span>
  );
}

function RetroRemote({ canResume, resumeLabel, onResume, onNewSeed, onHighScores }: { canResume: boolean; resumeLabel: string; onResume: () => void; onNewSeed: () => void; onHighScores: () => void }) {
  const buttons = [
    { label: 'Resume', sub: resumeLabel, color: '#3ddc84', onClick: onResume, disabled: !canResume },
    { label: 'New seed', sub: 'shuffle', color: '#ffd166', onClick: onNewSeed, disabled: false },
    { label: 'Hi-scores', sub: 'records', color: '#ff4f8b', onClick: onHighScores, disabled: false },
  ];
  return (
    <div
      className="relative flex items-center gap-1.5 rounded-[18px] py-1.5 pl-3 pr-1.5 shadow-[0_6px_12px_-4px_rgba(0,0,0,0.6),inset_0_1px_0_rgba(255,255,255,0.12)]"
      style={{ background: 'linear-gradient(180deg, #2f2c36 0%, #1b1920 100%)' }}
      aria-label="TV remote"
    >
      <span className="absolute left-1 top-1/2 h-4 w-1.5 -translate-y-1/2 rounded-full bg-[#4a1020] shadow-[0_0_4px_#ff3d6e88]" aria-hidden="true" />
      {buttons.map((b) => (
        <button
          key={b.label}
          type="button"
          disabled={b.disabled}
          onClick={() => {
            feedback('tap');
            b.onClick();
          }}
          className="group flex min-h-[46px] w-[58px] flex-col items-center justify-center gap-0.5 rounded-xl disabled:opacity-40"
        >
          <span
            className="block h-[18px] w-[34px] rounded-full shadow-key transition-transform group-active:translate-y-px group-active:shadow-none"
            style={{ background: `radial-gradient(circle at 40% 30%, #ffffffaa 0%, ${b.color} 45%, ${b.color} 100%)` }}
          />
          <span className="font-crt text-[12px] uppercase leading-none tracking-wide text-white/85">{b.label}</span>
          <span className="max-w-[56px] truncate font-crt text-[10px] uppercase leading-none text-white/45">{b.sub}</span>
        </button>
      ))}
    </div>
  );
}
