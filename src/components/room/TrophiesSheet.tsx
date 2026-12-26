/**
 * Trophies (tap the 🏆 pill). Three views behind the three counters:
 *  - Trophies: what's closest, then milestones by group and game by game, each
 *    with the decor it unlocks.
 *  - Decor: the whole collection with progress for what's still locked.
 *  - Spots: the nine room spots, in the order they tend to open.
 * Long-term records live in Stats & Records.
 */
import { FlowerShopCard } from './GardenCard';
import { useEffect, useState, type ReactNode } from 'react';
import { PLAYABLE_GAMES as GAMES } from '@/config/gamesRegistry';
import { collectiblesFor, isOwned, isSlotOpen, plantsShown, visibleDecor, type DecorKind, type ProgressSummary } from '@/config/decorCatalog';
import { GROUP_TITLES, SPOT_UPGRADES, milestoneDone, progressText, seasonMissed, seasonOpens, tallyText, timesEarned, trophiesFor, type Milestone, type MilestoneGroup } from '@/config/milestones';
import { SEASONS, SEASON_IDS, seasonDay, seasonDaysLeft, seasonDaysUntil, seasonState } from '@/config/seasons';
import { Sheet } from '@/components/ui/Sheet';
import { Icon } from '@/components/ui/Icon';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { GameMotif } from '@/components/fallbacks/GameMotif';
import { useArcadeStore } from '@/store/useArcadeStore';
import { cx } from '@/utils/format';
import { DecorCard, DecorThumb, decorStatus } from './DecorCard';

type View = 'trophies' | 'decor' | 'spots';

const DECOR_GROUPS: MilestoneGroup[] = ['couch', 'wins', 'streak', 'daily', 'skill'];
const KINDS: [DecorKind, string][] = [
  ['poster', 'Posters'],
  ['topper', 'TV toppers'],
  ['alani', 'Alani Nu cans'],
  ['hanger', 'Wall hangers'],
  ['wallpaper', 'Wallpapers'],
  ['string', 'Wall strings'],
  ['icon', 'Profile icons'],
];

export function TrophiesSheet({ open, onClose, progress }: { open: boolean; onClose: () => void; progress: ProgressSummary }) {
  const myDecor = useArcadeStore((s) => s.decor);
  const [view, setView] = useState<View>('trophies');
  const [openKey, setOpenKey] = useState<string | null>(null);
  const [openGame, setOpenGame] = useState<string | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  // Every visit starts on Trophies.
  useEffect(() => {
    if (open) setView('trophies');
  }, [open]);

  const TROPHIES = trophiesFor(progress.profile);
  const earned = TROPHIES.filter((m) => milestoneDone(m, progress)).length;
  const decor = collectiblesFor(progress.profile);
  const owned = decor.filter((d) => isOwned(d.id, progress)).length;
  const spotOpen = (m: Milestone) => (m.slots ?? []).every((slot) => isSlotOpen(slot, progress));
  const spots = SPOT_UPGRADES.filter(spotOpen).length;

  const rows = (list: Milestone[]) => (
    <ul className="space-y-1.5">
      {list.map((m) => (
        <Row key={m.id} m={m} progress={progress} names={m.rewards.map((r) => decor.find((d) => d.id === r)?.name ?? r)} />
      ))}
    </ul>
  );

  // The three unfinished trophies nearest the finish line.
  const nearest = TROPHIES.filter((m) => !milestoneDone(m, progress) && !seasonMissed(m, progress) && !seasonOpens(m, progress))
    .map((m) => ({ m, ratio: m.value(progress) / m.target }))
    .sort((a, b) => b.ratio - a.ratio || a.m.target - b.m.target)
    .slice(0, 3)
    .map((x) => x.m);

  const fold = (key: string, title: string, list: Milestone[], extra?: ReactNode) => {
    const expanded = openKey === key;
    return (
      <li key={key} className="rounded-2xl bg-room-ink/5 ring-1 ring-room-line/60">
        <button type="button" onClick={() => setOpenKey(expanded ? null : key)} aria-expanded={expanded} className="flex w-full items-center gap-2 px-3 py-2.5 text-left">
          <span className="min-w-0 flex-1 leading-tight">
            <span className="block truncate text-[14px] font-bold">{title}</span>
            {extra}
          </span>
          <Count done={list.filter((m) => milestoneDone(m, progress)).length} total={list.length} />
          <Chevron open={expanded} />
        </button>
        {expanded && <div className="px-2 pb-2 animate-fade-up">{rows(list)}</div>}
      </li>
    );
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      tall
      title={
        <span className="flex items-center gap-2 font-display text-base tracking-wide">
          <Icon name="trophy" className="text-[#ffd166]" /> Trophies
        </span>
      }
    >
      <div className="sticky top-0 z-10 -mx-1 grid grid-cols-3 gap-2 bg-room-panel px-1 pb-2" role="tablist" aria-label="Trophy views">
        <Tab label="Trophies" value={`${earned}/${TROPHIES.length}`} active={view === 'trophies'} onClick={() => setView('trophies')} />
        <Tab label="Decor" value={`${owned}/${decor.length}`} active={view === 'decor'} onClick={() => setView('decor')} />
        <Tab label="Room spots" value={`${spots}/${SPOT_UPGRADES.length}`} active={view === 'spots'} onClick={() => setView('spots')} />
      </div>

      {view === 'trophies' && (
        <div className="pb-3">
          {nearest.length > 0 && (
            <>
              <Heading>Almost there</Heading>
              {rows(nearest)}
            </>
          )}
          <Heading>Flower Shop · earn them again and again</Heading>
          <FlowerShopCard owned={isOwned('topper-vase', progress)} out={plantsShown(visibleDecor(myDecor, progress), progress).vase} />
          {TROPHIES.some((m) => m.group === 'personal') && (
            <>
              <Heading>{GROUP_TITLES.personal}</Heading>
              <ul className="space-y-1.5">
                {fold(
                  'personal',
                  'Decor picked just for you',
                  TROPHIES.filter((m) => m.group === 'personal'),
                  <span className="block truncate text-[11px] text-room-muted">Counts everything you play from Dec 25, 2026</span>,
                )}
              </ul>
            </>
          )}
          <Heading>All milestones</Heading>
          <ul className="space-y-1.5">
            {DECOR_GROUPS.map((g) => fold(g, GROUP_TITLES[g], TROPHIES.filter((m) => m.group === g)))}
          </ul>

          <Heading>{GROUP_TITLES.holiday}</Heading>
          <ul className="space-y-1.5">
            {SEASON_IDS.map((id) => {
              const s = SEASONS[id];
              const state = seasonState(id, progress.today);
              const left = seasonDaysLeft(id, progress.today);
              const until = seasonDaysUntil(id, progress.today);
              return fold(
                id,
                s.name,
                TROPHIES.filter((m) => m.season === id),
                <span className="block truncate text-[11px] text-room-muted">
                  {seasonDay(s.start)} – {seasonDay(s.end)} ·{' '}
                  <span className={state === 'live' ? 'font-bold text-emerald-500' : 'font-bold'}>
                    {state === 'live' ? (left === 0 ? 'ends today' : `${left} days left`) : state === 'over' ? 'season over' : `locked · opens in ${until} day${until === 1 ? '' : 's'}`}
                  </span>
                </span>,
              );
            })}
          </ul>

          <Heading>{GROUP_TITLES.game}</Heading>
          <ul className="space-y-1.5">
            {GAMES.map((game) => {
              const list = TROPHIES.filter((m) => m.game === game.id);
              const expanded = openGame === game.id;
              return (
                <li key={game.id} className="rounded-2xl bg-room-ink/5 ring-1 ring-room-line/60">
                  <button type="button" onClick={() => setOpenGame(expanded ? null : game.id)} aria-expanded={expanded} className="flex w-full items-center gap-2.5 p-2 text-left">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl" style={{ background: game.theme.bg }}>
                      <GameMotif id={game.id} size={30} />
                    </span>
                    <span className="min-w-0 flex-1 truncate text-[14px] font-bold">{game.title}</span>
                    <Count done={list.filter((m) => milestoneDone(m, progress)).length} total={list.length} />
                    <Chevron open={expanded} />
                  </button>
                  {expanded && <div className="px-2 pb-2 animate-fade-up">{rows(list)}</div>}
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {view === 'decor' && (
        <div className="pb-3">
          <p className="text-[11px] text-room-muted">Tap anything to see how it unlocks. Put decor up from the Decorate tab.</p>
          {KINDS.map(([kind, title]) => {
            const list = decor.filter((d) => d.kind === kind);
            const chosen = list.find((d) => d.id === picked);
            const m = chosen ? decorStatus(chosen.id, progress).milestone : undefined;
            return (
              <section key={kind}>
                <Heading>
                  {title} · {list.filter((d) => isOwned(d.id, progress)).length}/{list.length}
                </Heading>
                {chosen && m && (
                  <div className="mb-1.5 rounded-xl bg-[#ffd166]/10 px-3 py-2 text-[12px] leading-snug ring-1 ring-[#ffd166]/60 animate-fade-up">
                    <span className="font-bold">{chosen.name}</span> · {m.name}: {m.desc}
                    <span className="block font-bold tabular-nums text-room-muted">{seasonOpens(m, progress) ?? (milestoneDone(m, progress) ? tallyText(m, progress) : progressText(m, progress))}</span>
                  </div>
                )}
                <div className="grid grid-cols-4 gap-1.5">
                  {list.map((d) => (
                    <DecorCard
                      key={d.id}
                      name={d.name}
                      status={decorStatus(d.id, progress)}
                      thumb={<DecorThumb id={d.id} />}
                      focused={picked === d.id}
                      onClick={() => setPicked(picked === d.id ? null : d.id)}
                    />
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      )}

      {view === 'spots' && (
        <ol className="grid grid-cols-3 gap-1.5 pb-3 pt-1">
          {SPOT_UPGRADES.map((m) => {
            const isOpen = spotOpen(m);
            return (
              <li key={m.id} className={cx('flex flex-col rounded-xl p-2 ring-1', isOpen ? 'bg-[#ffd166]/10 ring-[#ffd166]/60' : 'bg-room-ink/5 ring-room-line/60')}>
                <span className={cx('grid h-5 w-5 place-items-center rounded-full', isOpen ? 'bg-[#ffd166] text-[#3b2a00]' : 'text-room-muted')}>
                  <Icon name={isOpen ? 'check' : 'lock'} size={isOpen ? 12 : 14} strokeWidth={isOpen ? 3.5 : 2} />
                </span>
                <span className="mt-1 text-[12px] font-bold leading-tight">{m.name}</span>
                <span className="mb-1 text-[10px] leading-snug text-room-muted">{m.desc}</span>
                {milestoneDone(m, progress) ? (
                  <span className="mt-auto text-[9px] font-bold leading-tight text-emerald-500">{tallyText(m, progress)}</span>
                ) : (
                  !isOpen && <ProgressBar small current={m.value(progress)} target={m.target} label={progressText(m, progress)} className="mt-auto" />
                )}
              </li>
            );
          })}
        </ol>
      )}
    </Sheet>
  );
}

function Tab({ label, value, active, onClick }: { label: string; value: string; active: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      onClick={onClick}
      className={cx('rounded-2xl px-2 py-2 text-center ring-1 transition active:scale-95', active ? 'bg-room-accent text-white ring-room-accent' : 'bg-room-ink/5 ring-room-line/60')}
    >
      <span className={cx('block text-[10px] font-bold uppercase tracking-wider', active ? 'text-white/85' : 'text-room-muted')}>{label}</span>
      <span className="block font-crt text-[24px] leading-none tabular-nums">{value}</span>
    </button>
  );
}

function Heading({ children }: { children: ReactNode }) {
  return <h3 className="mb-2 mt-3 text-xs font-bold uppercase tracking-[0.2em] text-room-muted">{children}</h3>;
}

function Count({ done, total }: { done: number; total: number }) {
  return (
    <span className="shrink-0 font-crt text-[18px] leading-none tabular-nums">
      {done}/{total}
    </span>
  );
}

function Chevron({ open }: { open: boolean }) {
  return <Icon name="back" size={16} className={cx('shrink-0 transition-transform', open ? 'rotate-90' : '-rotate-90')} />;
}

function Row({ m, progress, names }: { m: Milestone; progress: ProgressSummary; names: string[] }) {
  const done = milestoneDone(m, progress);
  const missed = seasonMissed(m, progress);
  const opens = done ? null : seasonOpens(m, progress);
  const value = m.value(progress);
  const poster = m.rewards.find((r) => r.startsWith('poster-'));
  // Posters can be earned again for extra copies: show the next one's progress.
  const next = done && poster ? decorStatus(poster, progress) : null;
  const copies = poster ? Math.min(4, timesEarned(m, progress)) : 0;
  return (
    <li className={cx('flex gap-2.5 rounded-2xl p-2 ring-1', done ? 'bg-[#ffd166]/10 ring-[#ffd166]/60' : 'bg-room-ink/5 ring-room-line/60', missed && 'opacity-55')}>
      {m.rewards.length <= 1 &&
        (m.rewards.length === 1 ? (
          <Reward id={m.rewards[0]} locked={!isOwned(m.rewards[0], progress)} />
        ) : (
          <span className={cx('grid h-[46px] w-[46px] shrink-0 place-items-center rounded-lg text-[24px]', done ? 'bg-[#ffd166]/25' : 'bg-room-ink/10 grayscale')} aria-hidden="true">
            {m.emoji}
          </span>
        ))}
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <span className="text-[13px] font-bold leading-tight">{m.name}</span>
          {done && (
            <span className="flex shrink-0 items-center gap-1 text-[#ffd166]">
              {copies > 1 && <span className="font-crt text-[15px] leading-none">×{copies} posters</span>}
              <Icon name="check" size={15} strokeWidth={3} />
            </span>
          )}
        </div>
        <div className="text-[11px] leading-snug text-room-muted">{m.desc}</div>
        {names.length > 0 && <div className="text-[11px] font-semibold leading-snug">Unlocks: {names.join(' · ')}</div>}
        {m.rewards.length > 1 && (
          <div className="mt-1 flex gap-1.5">
            {m.rewards.map((r) => (
              <Reward key={r} id={r} locked={!isOwned(r, progress)} />
            ))}
          </div>
        )}
        {done ? (
          <>
            <div className="mt-0.5 text-[10px] font-bold tabular-nums text-emerald-500">{tallyText(m, progress)}</div>
            {next?.bar && <ProgressBar small current={next.bar.current} target={next.bar.target} label={`Copy ${next.copyBadge?.split('/')[1]} · ${next.bar.label}`} className="mt-0.5" />}
          </>
        ) : missed || opens ? (
          <div className="mt-0.5 text-[10px] font-bold text-room-muted">{opens ?? 'Season over'}</div>
        ) : (
          <div className="mt-1">
            <ProgressBar current={value} target={m.target} label={progressText(m, progress)} />
            {m.detail && m.detail(progress) && <div className={cx('mt-0.5 leading-snug', m.needs ? 'text-[11px] font-bold text-[#ffd166]' : 'text-[10px] text-room-muted')}>{m.detail(progress)}</div>}
          </div>
        )}
      </div>
    </li>
  );
}

function Reward({ id, locked }: { id: Milestone['rewards'][number]; locked: boolean }) {
  return (
    <span className="relative flex h-[46px] w-[46px] shrink-0 items-center justify-center overflow-hidden rounded-lg bg-black/20 p-0.5">
      <span className={cx('flex h-full max-w-full justify-center overflow-hidden', locked && 'opacity-45 grayscale')}>
        <DecorThumb id={id} />
      </span>
      {locked && (
        <span className="absolute bottom-0 right-0 grid h-4 w-4 place-items-center rounded-tl-md bg-black/70 text-white">
          <Icon name="lock" size={10} />
        </span>
      )}
    </span>
  );
}
