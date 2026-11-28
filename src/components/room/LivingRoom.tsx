/**
 * The CRT Living Room hub (home screen).
 *
 *  ┌ top bar: wordmark · 🏆 trophies · 🔥 daily hub · light · TV Mode · settings
 *  ├ wall: poster · [topper / CRT TV] · poster        (display zone)
 *  ├ console: front-loading VCR + SEED · SURF · OFF   ┐
 *  ├ shelf: VHS tapes (or Decor panel)                ├ thumb zone
 *  └ dock: Arcade · Decorate · Stats                  ┘
 *
 * Tapes physically travel: picking one flies it from the shelf into the VCR
 * (then the CRT tunes in); swapping, SURF, Eject and OFF pop the old tape out
 * so it tumbles off the bottom of the screen (see TapeFlights).
 */
import { useEffect, useRef, useState } from 'react';
import { GAME_IDS, type GameId } from '@/config/gameIds';
import { SLOT_LABELS, allUnlockables, isUnlocked, slotRule, type DecorSlot } from '@/config/decorCatalog';
import { launchGame } from '@/app/router';
import { useArcadeStore, useProgress } from '@/store/useArcadeStore';
import { listSaves } from '@/store/saves';
import { useElementSize } from '@/hooks/useElementSize';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { feedback } from '@/utils/feedback';
import { toast } from '@/components/ui/Toast';
import { RoomTopBar } from './RoomTopBar';
import { CrtTv } from './CrtTv';
import { WallPoster, TvTopper, WallString, WallClock } from './WallDecor';
import { TvConsole } from './TvConsole';
import { VhsShelf } from './VhsShelf';
import { DecorPanel, type PanelTab } from './DecorPanel';
import { BottomDock, type RoomTab } from './BottomDock';
import { StatsSheet } from './StatsSheet';
import { ShareCardSheet } from './ShareCardSheet';
import { SettingsSheet } from './SettingsSheet';
import { SeedSheet } from './SeedSheet';
import { TrophiesSheet } from './TrophiesSheet';
import { DailyHubSheet, DailyReceiptSheet } from './DailyHubSheet';
import { TapeFlights, type TapeFlightsHandle } from './TapeFlights';

const TV_HEIGHT_RATIO = 0.74; // cabinet height ÷ width
const TOPPER_RATIO = 0.22;
/** After a tape slides in: the CRT's 200ms static, then a beat before a seeded launch. */
const LAUNCH_AFTER_LOAD_MS = 420;

type SheetId = 'settings' | 'share' | 'seed' | 'trophies' | 'daily' | 'receipt' | null;

export function LivingRoom() {
  const [tab, setTab] = useState<RoomTab>('arcade');
  const [sheet, setSheet] = useState<SheetId>(null);
  const [zen, setZen] = useState(false);
  const [loadingId, setLoadingId] = useState<GameId | null>(null);
  const [decorTab, setDecorTab] = useState<PanelTab>('posterLeft');
  const loadingRef = useRef<GameId | null>(null);
  const slotRef = useRef<HTMLDivElement>(null);
  const flights = useRef<TapeFlightsHandle>(null);
  const reducedMotion = useReducedMotion();

  const lighting = useArcadeStore((s) => s.settings.lighting);
  const unlockAll = useArcadeStore((s) => s.settings.unlockAllDecor);
  const decor = useArcadeStore((s) => s.decor);
  const selectedId = useArcadeStore((s) => s.selectedGameId);
  const seenUnlocks = useArcadeStore((s) => s.seenUnlocks);
  const selectGame = useArcadeStore((s) => s.selectGame);
  const markUnlocksSeen = useArcadeStore((s) => s.markUnlocksSeen);

  const progress = useProgress();

  // Which tapes have an in-progress board (read once per visit to the room).
  const [savedIds] = useState(() => new Set(GAME_IDS.filter((id) => listSaves(id).length > 0)));

  // Celebrate decor unlocked since the last visit.
  useEffect(() => {
    if (unlockAll) return;
    const fresh = allUnlockables().filter((i) => i.rule.kind !== 'default' && isUnlocked(i.rule, progress, false) && !seenUnlocks.includes(i.id));
    if (fresh.length === 0) return;
    const t = window.setTimeout(() => {
      feedback('unlock');
      if (fresh.length > 2) toast(`${fresh.length} new decor unlocks — tap Decorate!`, { icon: 'sparkle', tone: 'success' });
      else fresh.forEach((i) => toast(`Unlocked: ${i.name}!`, { icon: 'sparkle', tone: 'success' }));
      markUnlocksSeen(fresh.map((i) => i.id));
    }, 500);
    return () => window.clearTimeout(t);
  }, [progress, unlockAll, seenUnlocks, markUnlocksSeen]);

  const decorating = tab === 'decorate';

  const play = (id: GameId) => {
    feedback('select');
    launchGame(id, { kind: 'resume' });
  };

  // ── VCR: tape physics ───────────────────────────────────────────
  const slotRect = () => slotRef.current?.getBoundingClientRect() ?? null;

  /** Pop the tape that's in the deck (or flying into it) out of the slot. */
  const ejectLoaded = () => {
    const current = useArcadeStore.getState().selectedGameId;
    const flying = loadingRef.current;
    loadingRef.current = null;
    setLoadingId(null);
    flights.current?.cancelLoads();
    const rect = slotRect();
    if (reducedMotion || !rect) return;
    if (current) flights.current?.eject(current, rect);
    else if (flying) flights.current?.eject(flying, rect);
  };

  /** Fly a tape from the shelf into the VCR; `then` runs once it's loaded. */
  const loadTape = (id: GameId, then?: () => void) => {
    setZen(false);
    if (useArcadeStore.getState().selectedGameId === id && !loadingRef.current) {
      then?.();
      return;
    }
    ejectLoaded();
    const from = document.querySelector(`[data-tape="${id}"]`)?.getBoundingClientRect();
    const to = slotRect();
    if (reducedMotion || !from || !to || !flights.current) {
      selectGame(id);
      then?.();
      return;
    }
    loadingRef.current = id;
    setLoadingId(id);
    void flights.current.load(id, from, to).then((ok) => {
      if (!ok || loadingRef.current !== id) return;
      loadingRef.current = null;
      setLoadingId(null);
      feedback('deal');
      selectGame(id);
      then?.();
    });
  };

  const onSelectTape = (id: GameId) => {
    if (tab !== 'arcade') setTab('arcade');
    if (id === selectedId && !loadingRef.current) {
      play(id);
      return;
    }
    if (id === loadingRef.current) return;
    feedback('select');
    loadTape(id);
  };

  const eject = () => {
    ejectLoaded();
    selectGame(null);
    setZen(false);
  };

  const off = () => {
    const hadTape = Boolean(useArcadeStore.getState().selectedGameId || loadingRef.current);
    ejectLoaded();
    selectGame(null);
    setZen(true);
    if (!hadTape) feedback('select');
  };

  const surf = () => {
    const current = loadingRef.current ?? selectedId;
    const pool = GAME_IDS.filter((g) => g !== current);
    loadTape(pool[Math.floor(Math.random() * pool.length)]);
  };

  const launchSeed = (id: GameId, seed: string, opts: string) => {
    if (tab !== 'arcade') setTab('arcade');
    loadTape(id, () => {
      window.setTimeout(() => {
        feedback('select');
        launchGame(id, { kind: 'new', seedCode: seed, shareOpts: opts });
      }, LAUNCH_AFTER_LOAD_MS);
    });
  };

  // ── Decor ───────────────────────────────────────────────────────
  // Room spots grow with milestones: Double Stack (2nd TV-top spot), Gallery Wall (2nd poster per wall).
  const slotOpen = (slot: DecorSlot) => isUnlocked(slotRule(slot), progress, unlockAll);
  const topper2Open = slotOpen('topper2');
  const galleryOpen = slotOpen('posterLeft2');
  const pickSlot = (slot: DecorSlot) => {
    feedback('select');
    setDecorTab(slot);
  };
  const slotProps = (slot: DecorSlot) => ({ decorating, active: decorating && decorTab === slot, label: SLOT_LABELS[slot], onTap: () => pickSlot(slot) });
  const showLeft2 = galleryOpen && (Boolean(decor.posterLeft2) || decorating);
  const showRight2 = galleryOpen && (Boolean(decor.posterRight2) || decorating);
  const showTopper2 = topper2Open && (Boolean(decor.topper2) || decorating);

  // ── Sizing ────────────────────────────────────────────────────────
  const [wallRef, wall] = useElementSize<HTMLDivElement>();
  const showTopper = Boolean(decor.topper) || showTopper2 || decorating;
  const usableW = Math.max(0, wall.width - 24);
  const topperFactor = showTopper ? TOPPER_RATIO : 0.03;
  const tvMax = wall.width >= 640 ? 560 : 440;
  // Tall phone walls: posters hang above the TV so the TV can use most of the width.
  const stackedPosterW = Math.round(Math.min(120, Math.max(64, usableW * 0.25)));
  const stackedPosterH = stackedPosterW * 1.45;
  const stackedTv = Math.min(usableW * 0.88, tvMax, (wall.height - stackedPosterH - 34) / TV_HEIGHT_RATIO, (wall.height - 8) / (TV_HEIGHT_RATIO + topperFactor));
  const stacked = stackedTv >= usableW * 0.62;
  const sidePosterW = Math.round(Math.min(130, Math.max(52, usableW * 0.17)));
  const sideTv = Math.min(usableW - sidePosterW * 2 - 20, (wall.height - 10) / (TV_HEIGHT_RATIO + topperFactor), tvMax);
  const tvW = Math.round(Math.max(160, stacked ? stackedTv : sideTv));
  const posterW = stacked ? stackedPosterW : sidePosterW;
  const topperSize = Math.round(tvW * TOPPER_RATIO);
  const tvH = tvW * TV_HEIGHT_RATIO;
  // Posters hang just above the TV line (never above the top margin).
  const posterTop = Math.max(26, wall.height - tvH - stackedPosterH - 18);
  const galleryUp = showLeft2 || showRight2;
  const posterEdge = galleryUp ? '3%' : '5%';
  const poster2W = Math.round(posterW * 0.74);
  const poster2Inset = Math.round(posterW * 0.8);
  const poster2Top = Math.max(30, posterTop - stackedPosterH * 0.46);
  const clockSize = Math.round(Math.min(64, usableW * 0.15));
  const showClock = stacked && posterTop > clockSize + 30;

  const wallBackground =
    lighting === 'late-night'
      ? `radial-gradient(55% 60% at 50% 78%, rgb(var(--room-glow) / 0.30), transparent 70%),
         repeating-linear-gradient(90deg, rgb(var(--room-wall-2) / 0.55) 0 2px, transparent 2px 30px),
         linear-gradient(180deg, rgb(var(--room-wall-2)) 0%, rgb(var(--room-wall)) 100%)`
      : `linear-gradient(112deg, transparent 18%, rgb(255 244 214 / 0.45) 26%, transparent 34%, transparent 46%, rgb(255 244 214 / 0.35) 53%, transparent 60%),
         repeating-linear-gradient(90deg, rgb(var(--room-wall-2) / 0.6) 0 2px, transparent 2px 30px),
         linear-gradient(180deg, rgb(var(--room-wall)) 0%, rgb(var(--room-wall-2)) 100%)`;

  const closeSheet = () => setSheet(null);

  return (
    <div className="fixed inset-0 flex flex-col overflow-hidden text-room-ink" style={{ background: 'rgb(var(--room-wall))' }}>
      <div className="pointer-events-none absolute inset-0" style={{ background: wallBackground }} aria-hidden="true" />

      <div className="relative mx-auto flex h-full w-full max-w-[520px] flex-col md:max-w-[680px]">
        <RoomTopBar totalClears={progress.totalClears} onTrophies={() => setSheet('trophies')} onDaily={() => setSheet('daily')} onSettings={() => setSheet('settings')} />

        {/* ── Wall: posters + TV ─────────────────────────────── */}
        <section ref={wallRef} className="relative min-h-0 flex-1" aria-label="Living room wall">
          <WallString kind={decor.wallString} lit={lighting === 'late-night'} width={wall.width} />
          {wall.width > 0 && (
            <>
              {showClock && (
                <div className="absolute left-1/2 -translate-x-1/2" style={{ top: Math.max(30, posterTop / 2 - clockSize / 2 + 8) }}>
                  <WallClock size={clockSize} />
                </div>
              )}
              {stacked && (
                <>
                  {/* Gallery Wall: the second posters hang higher and further in, a staggered collage. */}
                  {showLeft2 && (
                    <div className="absolute" style={{ left: `calc(${posterEdge} + ${poster2Inset}px)`, top: poster2Top }}>
                      <WallPoster id={decor.posterLeft2} width={poster2W} tilt={4} {...slotProps('posterLeft2')} />
                    </div>
                  )}
                  {showRight2 && (
                    <div className="absolute" style={{ right: `calc(${posterEdge} + ${poster2Inset}px)`, top: poster2Top + 6 }}>
                      <WallPoster id={decor.posterRight2} width={poster2W} tilt={-3.5} {...slotProps('posterRight2')} />
                    </div>
                  )}
                  <div className="absolute" style={{ left: posterEdge, top: posterTop }}>
                    <WallPoster id={decor.posterLeft} width={posterW} tilt={-3} {...slotProps('posterLeft')} />
                  </div>
                  <div className="absolute" style={{ right: posterEdge, top: posterTop + 8 }}>
                    <WallPoster id={decor.posterRight} width={posterW} tilt={2.5} {...slotProps('posterRight')} />
                  </div>
                </>
              )}
              <div className="absolute inset-0 flex items-end justify-center gap-[10px] px-3">
                {!stacked && (
                  <div className="flex flex-col items-center justify-center self-stretch" style={{ width: posterW, marginBottom: tvW * 0.12, gap: posterW * 0.14 }}>
                    <WallPoster id={decor.posterLeft} width={showLeft2 ? Math.round(posterW * 0.9) : posterW} tilt={-2} {...slotProps('posterLeft')} />
                    {showLeft2 && (
                      <div style={{ marginLeft: posterW * 0.22 }}>
                        <WallPoster id={decor.posterLeft2} width={Math.round(posterW * 0.72)} tilt={3} {...slotProps('posterLeft2')} />
                      </div>
                    )}
                  </div>
                )}
                <div className="flex flex-col items-center">
                  {showTopper && (
                    <div className="-mb-[2px] flex items-end justify-center" style={{ height: topperSize, gap: Math.round(topperSize * 0.08) }}>
                      {(decor.topper || decorating) && <TvTopper id={decor.topper} size={topperSize} {...slotProps('topper')} />}
                      {showTopper2 && <TvTopper id={decor.topper2} size={topperSize} {...slotProps('topper2')} />}
                    </div>
                  )}
                  <div className="relative">
                    <div className="pointer-events-none absolute -inset-[16%] -z-10 rounded-full bg-[radial-gradient(closest-side,rgb(var(--room-glow)/0.38),transparent)] animate-pulse-soft" />
                    <CrtTv
                      selectedId={selectedId}
                      hasSave={selectedId ? savedIds.has(selectedId) : false}
                      width={tvW}
                      lighting={lighting}
                      zen={zen}
                      onPlay={play}
                      onDaily={(id) => {
                        feedback('select');
                        launchGame(id, { kind: 'new', daily: true });
                      }}
                    />
                  </div>
                </div>
                {!stacked && (
                  <div className="flex flex-col items-center justify-center self-stretch" style={{ width: posterW, marginBottom: tvW * 0.12, gap: posterW * 0.14 }}>
                    <WallPoster id={decor.posterRight} width={showRight2 ? Math.round(posterW * 0.9) : posterW} tilt={2.5} {...slotProps('posterRight')} />
                    {showRight2 && (
                      <div style={{ marginRight: posterW * 0.22 }}>
                        <WallPoster id={decor.posterRight2} width={Math.round(posterW * 0.72)} tilt={-3} {...slotProps('posterRight2')} />
                      </div>
                    )}
                  </div>
                )}
              </div>
            </>
          )}
        </section>

        {/* ── TV stand: VCR console + shelf ───────────────────── */}
        <section className="relative shrink-0" aria-label="TV stand">
          <div
            className="absolute inset-0 rounded-t-[10px]"
            style={{
              background: `repeating-linear-gradient(93deg, rgb(0 0 0 / 0.05) 0 3px, transparent 3px 11px),
                           linear-gradient(180deg, rgb(var(--room-wood)) 0%, rgb(var(--room-wood-2)) 100%)`,
              boxShadow: 'inset 0 3px 0 rgb(255 255 255 / 0.16), 0 -6px 16px -6px rgb(0 0 0 / 0.5)',
            }}
          />
          <div className="relative">
            <TvConsole loadedId={selectedId} loadingId={loadingId} zen={zen} slotRef={slotRef} onEject={eject} onSeed={() => setSheet('seed')} onSurf={surf} onOff={off} />
            {decorating ? <DecorPanel progress={progress} tab={decorTab} onTab={setDecorTab} /> : <VhsShelf selectedId={selectedId} loadingId={loadingId} savedIds={savedIds} onSelect={onSelectTape} />}
          </div>
        </section>

        <BottomDock tab={tab} onChange={setTab} />
      </div>

      <TapeFlights ref={flights} />

      <StatsSheet
        open={tab === 'stats'}
        onClose={() => setTab('arcade')}
        onPlay={(id) => {
          setTab('arcade');
          play(id);
        }}
        onShare={() => setSheet('share')}
      />
      <ShareCardSheet open={sheet === 'share'} onClose={closeSheet} />
      <SettingsSheet open={sheet === 'settings'} onClose={closeSheet} />
      <SeedSheet open={sheet === 'seed'} onClose={closeSheet} selectedId={selectedId} onLaunch={launchSeed} />
      <TrophiesSheet open={sheet === 'trophies'} onClose={closeSheet} progress={progress} />
      <DailyHubSheet
        open={sheet === 'daily'}
        onClose={closeSheet}
        onPlayDaily={(id) => {
          closeSheet();
          feedback('select');
          launchGame(id, { kind: 'new', daily: true });
        }}
        onShareReceipt={() => setSheet('receipt')}
      />
      <DailyReceiptSheet open={sheet === 'receipt'} onClose={() => setSheet('daily')} />
    </div>
  );
}
