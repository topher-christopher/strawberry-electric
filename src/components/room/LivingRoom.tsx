/**
 * The CRT Living Room hub (home screen).
 *
 *  ┌ top bar: wordmark · 🏆 trophies · 🔥 daily hub · light · TV Mode · settings
 *  ├ wall: string · posters · hanger / toppers / CRT TV · posters   (display zone)
 *  ├ console: front-loading VCR + SEED · SURF · OFF   ┐
 *  ├ shelf: VHS tapes (or Decor panel)                ├ thumb zone
 *  └ dock: Arcade · Decorate · Stats                  ┘
 *
 * On a tablet held sideways the room spans the whole screen: posters spread out
 * either side of a bigger TV, the console sits beside the shelf and the dock
 * moves into the top bar.
 *
 * Tapes physically travel: picking one flies it from the shelf into the VCR
 * (then the CRT tunes in); swapping, SURF, Eject and OFF pop the old tape out
 * so it tumbles off the bottom of the screen (see TapeFlights).
 */
import { useEffect, useRef, useState } from 'react';
import { GAME_IDS, PLAYABLE_IDS, type GameId } from '@/config/gameIds';
import { POSTER_SLOTS, SLOT_LABELS, isOwned, isSlotOpen, isWideTopper, collectiblesFor, plantsShown, previewTopper, shelfPlantShown, visibleDecor, type DecorKind, type DecorSlot, type PosterSlot, type TopperSlot } from '@/config/decorCatalog';
import { FLOWER_BY_ID } from '@/config/garden';
import { shelfPages } from '@/config/shelf';
import { PROFILES } from '@/config/profiles';
import { CIRCUIT_NAME, CIRCUIT_TAPES, circuitFromSeed } from '@/config/circuits';
import { getGame } from '@/config/gamesRegistry';
import { SPOT_UPGRADES, milestoneDone, trophiesFor } from '@/config/milestones';
import { artManifest, type TopperId } from '@/config/artManifest';
import { ArtSlot } from '@/components/ArtSlot';
import { WallpaperArt } from '@/components/fallbacks/Wallpapers';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { launchGame, takePendingRoomSheet } from '@/app/router';
import { useArcadeStore, useProgress } from '@/store/useArcadeStore';
import { listSaves } from '@/store/saves';
import { maybeNudgeExport } from '@/store/backups';
import { useElementSize } from '@/hooks/useElementSize';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { feedback } from '@/utils/feedback';
import { cx } from '@/utils/format';
import { dismissStickyToasts, toast } from '@/components/ui/Toast';
import { RoomTopBar } from './RoomTopBar';
import { CrtTv } from './CrtTv';
import { WallPoster, TvTopper, WallString, WallHanger, hangerClearance, stringHeight } from './WallDecor';
import { TvConsole } from './TvConsole';
import { VhsShelf, type VhsShelfHandle } from './VhsShelf';
import { DecorPanel, type DecorTab, type DecorPreview, type DecorReveal } from './DecorPanel';
import { CircuitSheet } from './CircuitSheet';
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
/** Height the wall hanger asks for, as a share of the TV's width. */
const HANGER_RATIO = 0.2;
const POSTER_ASPECT = 1.45;
const topperGap = (size: number) => Math.round(size * 0.08);
const TABLET_LANDSCAPE = '(orientation: landscape) and (min-width: 900px) and (min-height: 600px)';
/** After a tape slides in: the CRT's 200ms static, then a beat before a seeded launch. */
const LAUNCH_AFTER_LOAD_MS = 420;

import { isNewLetter, lettersFor } from '@/config/letters';
import { dayKey } from '@/utils/seededRandom';
import { LetterSheet, type MailTarget } from './LetterSheet';
import { PostItNote } from './PostItNote';

type SheetId = 'settings' | 'share' | 'seed' | 'trophies' | 'daily' | 'receipt' | 'circuit' | null;

/** Where an unlocked item lives in Decorate. */
const KIND_SLOT: Record<DecorKind, DecorTab> = { poster: 'posterLeft', topper: 'topper', alani: 'topper', hanger: 'hanger', wallpaper: 'wallpaper', string: 'wallString', icon: 'icon' };

export function LivingRoom() {
  const [tab, setTab] = useState<RoomTab>('arcade');
  const [sheet, setSheet] = useState<SheetId>(() => takePendingRoomSheet());
  const [mail, setMail] = useState<MailTarget | null>(null);
  const lettersRead = useArcadeStore((s) => s.lettersRead);
  const who = useArcadeStore((s) => s.profile.id);
  const presents = useArcadeStore((s) => s.presents);
  /** Checked every minute, so a letter dated tomorrow arrives even if the app was left open. */
  const [today, setToday] = useState(dayKey);
  const letters = lettersFor(who, today);
  const unreadLetters = letters.filter((l) => isNewLetter(l, lettersRead, presents));
  /** The mail icon opens the newest new letter, or the inbox (or the only letter there is). */
  const openMail = () => setMail(unreadLetters.length ? unreadLetters[unreadLetters.length - 1].id : letters.length === 1 ? letters[0].id : 'list');
  const [zen, setZen] = useState(false);
  const [loadingId, setLoadingId] = useState<GameId | null>(null);
  const [decorTab, setDecorTab] = useState<DecorTab>('posterLeft');
  const [preview, setPreview] = useState<DecorPreview | null>(null);
  const [reveal, setReveal] = useState<DecorReveal | null>(null);
  const loadingRef = useRef<GameId | null>(null);
  const slotRef = useRef<HTMLDivElement>(null);
  const shelfRef = useRef<VhsShelfHandle>(null);
  const circuit = useArcadeStore((s) => s.circuit);
  const flights = useRef<TapeFlightsHandle>(null);
  const reducedMotion = useReducedMotion();
  const wide = useMediaQuery(TABLET_LANDSCAPE);

  const lighting = useArcadeStore((s) => s.settings.lighting);
  const decor = useArcadeStore((s) => s.decor);
  const selectedId = useArcadeStore((s) => s.selectedGameId);
  const seenUnlocks = useArcadeStore((s) => s.seenUnlocks);
  const selectGame = useArcadeStore((s) => s.selectGame);
  const markUnlocksSeen = useArcadeStore((s) => s.markUnlocksSeen);

  const progress = useProgress();
  const trophies = trophiesFor(who);

  // Which tapes have an in-progress board, which were never played, and the shelf order (read once per visit to the room).
  const [savedIds] = useState(() => new Set(GAME_IDS.filter((id) => listSaves(id).length > 0)));
  const [shelf] = useState(() => {
    const stats = useArcadeStore.getState().stats;
    return { pages: shelfPages(stats, who ? PROFILES[who].pinned : undefined), fresh: new Set(GAME_IDS.filter((id) => stats[id].timesPlayed === 0)) };
  });

  /** Jump to Decorate with one item (or spot) open, e.g. from an unlock banner. */
  const openDecor = (slot: DecorTab, id?: string) => {
    feedback('select');
    dismissStickyToasts();
    setSheet(null);
    setTab('decorate');
    setDecorTab(slot);
    if (id) setReveal({ id, n: Date.now() });
  };
  const posterSpot = (): DecorSlot => POSTER_SLOTS.find((s) => isSlotOpen(s, progress) && !decor[s]) ?? POSTER_SLOTS.find((s) => isSlotOpen(s, progress)) ?? 'posterLeft';

  // Celebrate decor and room spots unlocked since the last visit.
  useEffect(() => {
    const fresh: { id: string; name: string; slot: DecorTab; item?: string }[] = [
      ...SPOT_UPGRADES.filter((m) => milestoneDone(m, progress)).map((m) => ({ id: m.id, name: `${m.name} spot`, slot: m.slots?.[0] ?? 'posterLeft' })),
      ...collectiblesFor(who)
        .filter((i) => isOwned(i.id, progress))
        .map((i) => ({ id: i.id as string, name: i.kind === 'poster' || i.kind === 'wallpaper' || i.kind === 'icon' ? `${i.name} ${i.kind}` : i.name, slot: i.id === 'topper-vase' ? ('flowers' as const) : i.kind === 'poster' ? posterSpot() : KIND_SLOT[i.kind], item: i.id as string })),
    ].filter((i) => !seenUnlocks.includes(i.id));
    if (fresh.length === 0) return;
    const t = window.setTimeout(() => {
      feedback('unlock');
      // Unlock banners stay until she dismisses them, so she can't miss what she just earned.
      // Tapping one opens that item in Decorate; a swipe or the ✕ just puts it away.
      if (fresh.length > 2) {
        const first = fresh.find((i) => i.item) ?? fresh[0];
        toast(`${fresh.length} new unlocks!`, { icon: 'sparkle', tone: 'success', sticky: true, tapLabel: 'Decorate', onTap: () => openDecor(first.slot, first.item) });
      } else fresh.forEach((i) => toast(`Unlocked: ${i.name}!`, { icon: 'sparkle', tone: 'success', sticky: true, onTap: () => openDecor(i.slot, i.item) }));
      markUnlocksSeen(fresh.map((i) => i.id));
    }, 500);
    return () => window.clearTimeout(t);
  }, [progress, seenUnlocks, markUnlocksSeen]);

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
    shelfRef.current?.reveal(id);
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
    const pool = PLAYABLE_IDS.filter((g) => g !== current);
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

  /** Start one tape of the Triple Feature: load it into the VCR, then deal that tape's board. */
  const playCircuitLeg = (id: GameId, seed: string, leg: number) => {
    setSheet(null);
    if (tab !== 'arcade') setTab('arcade');
    loadTape(id, () => {
      window.setTimeout(() => {
        feedback('select');
        launchGame(id, { kind: 'new', circuit: { seed, leg } });
      }, LAUNCH_AFTER_LOAD_MS);
    });
  };
  const circuitDone = circuit ? circuit.results.filter(Boolean).length : 0;
  const circuitNext = circuit ? circuit.results.findIndex((r) => !r) : -1;
  const circuitNextTape = circuit && circuitNext >= 0 ? circuitFromSeed(circuit.seed).legs[circuitNext] : null;

  // ── Decor ───────────────────────────────────────────────────────
  // Spots open as room upgrades are earned; only unlocked items are shown.
  // Something being previewed from the Decorate grid is drawn over what's equipped.
  const equipped = visibleDecor(decor, progress);
  const trying = decorating ? preview : null;
  const shown = trying ? (trying.slot === 'topper' || trying.slot === 'topper2' ? previewTopper(equipped, trying.slot as TopperSlot, trying.id as TopperId | null) : { ...equipped, [trying.slot]: trying.id }) : equipped;
  const pickSlot = (slot: DecorSlot) => {
    feedback('select');
    setDecorTab(slot);
  };

  // About once a week: a tap-to-back-up banner (progress only lives on this device).
  useEffect(() => {
    const t = window.setTimeout(maybeNudgeExport, 2500);
    return () => window.clearTimeout(t);
  }, []);

  // ── The garden: flowers wilt and new stems arrive; the orchid grows while it's out ──
  const plantsOut = plantsShown(equipped, progress);
  const vaseOwned = isOwned('topper-vase', progress);
  const shelfPlant = shelfPlantShown(shown, progress);
  useEffect(() => {
    const tend = () => {
      setToday(dayKey());
      const events = useArcadeStore.getState().tendGarden({ vaseOwned, vaseShown: plantsOut.vase, orchidShown: plantsOut.orchid });
      const earned = events.find((e) => e.kind === 'earned');
      const placed = events.find((e) => e.kind === 'placed');
      for (const e of events) {
        const f = FLOWER_BY_ID[e.flower];
        if (e.kind === 'wilted') {
          toast(`🥀 ${f.name} wilted. Grow another!`, { icon: 'info', onTap: () => openDecor('flowers') });
        }
      }
      if (placed) {
        const f = FLOWER_BY_ID[placed.flower];
        toast(`${f.emoji} ${f.name} is in the vase!`, { icon: 'sparkle', tone: 'success', onTap: () => openDecor('flowers') });
      } else if (earned) {
        const f = FLOWER_BY_ID[earned.flower];
        toast(`${f.emoji} ${f.name} grown! Put the vase out`, { icon: 'sparkle', tone: 'success', sticky: true, onTap: () => openDecor('flowers') });
      }
    };
    tend();
    const t = window.setInterval(tend, 60_000);
    return () => window.clearInterval(t);
    // Re-tend when what's out (or owned) changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vaseOwned, plantsOut.vase, plantsOut.orchid, progress.totalPlays]);
  const slotProps = (slot: DecorSlot) => ({ decorating, active: decorating && decorTab === slot, label: SLOT_LABELS[slot], onTap: () => pickSlot(slot) });
  /** An open spot takes up room when something is in it, or while decorating. */
  const uses = (slot: DecorSlot, value: unknown) => trying?.slot === slot || (isSlotOpen(slot, progress) && (Boolean(value) || decorating));
  const showLeft = uses('posterLeft', shown.posterLeft);
  const showRight = uses('posterRight', shown.posterRight);
  const showLeft2 = uses('posterLeft2', shown.posterLeft2);
  const showRight2 = uses('posterRight2', shown.posterRight2);
  // A wide topper has the same id in both spots and is drawn once across them.
  const wideTopper = isWideTopper(shown.topper) && shown.topper2 === shown.topper ? shown.topper : null;
  const showTopperL = !wideTopper && uses('topper', shown.topper);
  const showTopperR = !wideTopper && uses('topper2', shown.topper2);
  // The vase stands beside whatever is up there: two toppers (or a wide one) and the vase still fit the TV.
  const showTopper = Boolean(wideTopper) || showTopperL || showTopperR || shown.vaseOnTv;
  const showHanger = uses('hanger', shown.hanger);

  // ── Sizing ────────────────────────────────────────────────────────
  const [wallRef, wall] = useElementSize<HTMLDivElement>();
  const [standRef, stand] = useElementSize<HTMLDivElement>();
  const usableW = Math.max(0, wall.width - 24);
  const topperFactor = showTopper ? TOPPER_RATIO : 0.03;
  const hangerFactor = showHanger ? HANGER_RATIO : 0;
  // Some strings cross the middle of the wall, so the hanger drops below them.
  const topPad = showHanger ? hangerClearance(shown.wallString, wall.width) : 0;
  /** Largest TV that still leaves room for what stacks on top of it. */
  const tvByHeight = (wall.height - 8 - topPad) / (TV_HEIGHT_RATIO + topperFactor + hangerFactor);
  const tvMax = wall.width >= 640 ? 560 : 440;
  // With no posters up there is nothing to leave room for, so the TV can use the whole wall.
  const anyPoster = showLeft || showLeft2 || showRight || showRight2;
  // Tall phone walls: posters hang above the TV so the TV can use most of the width.
  const stackedPosterW = Math.round(Math.min(120, Math.max(64, usableW * 0.25)));
  const stackedPosterH = stackedPosterW * POSTER_ASPECT;
  const stackedTv = Math.min(usableW * 0.88, tvMax, (wall.height - (anyPoster ? stackedPosterH : 0) - 34) / TV_HEIGHT_RATIO, tvByHeight);
  const stacked = !wide && stackedTv >= usableW * 0.62;
  const sidePosterW = Math.round(Math.min(130, Math.max(52, usableW * 0.17)));
  const sideTv = Math.min(anyPoster ? usableW - sidePosterW * 2 - 20 : usableW * 0.88, tvByHeight, tvMax);
  // Sideways the TV comes first: the hanger gets a slightly smaller share of the height.
  const wideTv = Math.min((wall.height - 8 - topPad) / (TV_HEIGHT_RATIO + topperFactor + hangerFactor * 0.85), wall.width * 0.5, 820);
  const tvW = Math.round(Math.max(160, wide ? wideTv : stacked ? stackedTv : sideTv));
  const topperSize = Math.round(tvW * TOPPER_RATIO);
  const tvH = tvW * TV_HEIGHT_RATIO;
  /** Top of the TV + toppers stack: the hanger lives above this line. */
  const stackTop = wall.height - tvH - (showTopper ? topperSize : 4);
  /** Higher posters start below the string. */
  const stringClear = shown.wallString === 'none' ? 14 : stringHeight(shown.wallString, wall.width);
  const hasBack = showLeft2 || showRight2;

  // Phones and portrait tablets: front posters just above the TV line, back posters higher and further in.
  const postW = stacked ? stackedPosterW : sidePosterW;
  const posterTop = Math.max(26, wall.height - tvH - stackedPosterH - 18);
  const posterEdge = hasBack ? 0.03 : 0.05;
  const poster2W = Math.round(postW * 0.68);
  const poster2Inset = Math.round(postW * 0.91);
  const poster2Top = Math.round(Math.max(Math.min(stringClear, posterTop), posterTop - stackedPosterH * 0.46));

  // Tablet landscape: each side of the TV holds a front poster beside it and a back poster further out.
  const sideW = (wall.width - tvW) / 2;
  const wideGap = Math.max(14, sideW * 0.05);
  // Front and back posters are staggered in height, so they may share a little width.
  const widePosterW = Math.round(Math.max(56, Math.min((sideW - wideGap * 2) / (hasBack ? 1.72 : 1), (wall.height * 0.6) / POSTER_ASPECT, 260)));
  const wideBackW = Math.round(widePosterW * 0.9);
  const wideFrontX = Math.round(hasBack ? sideW - wideGap - widePosterW : (sideW - widePosterW) / 2);
  const wideBackX = Math.round(hasBack ? Math.max(8, wideGap * 0.8) : wideFrontX);
  const wideFrontTop = Math.round(Math.max(stringClear, wall.height - widePosterW * POSTER_ASPECT - wall.height * 0.05));
  const wideBackTop = Math.round(Math.min(Math.max(stringClear, wall.height * 0.07), wideFrontTop));

  // The hanger takes the clear space above the toppers, between the posters.
  const centreGap = stacked ? wall.width - 2 * (wall.width * posterEdge + (hasBack ? poster2Inset + poster2W : postW)) : tvW * 0.8;
  const hangerSize = Math.round(Math.max(44, Math.min(stackTop - topPad - 6, centreGap - 6, tvW * 0.36)));
  const hangerTop = Math.round(Math.max(topPad, topPad + (stackTop - topPad - hangerSize) / 2));

  /** The four poster spots, back ones first so the front ones overlap them. */
  const posters: { slot: PosterSlot; show: boolean; left?: number; right?: number; top: number; width: number; tilt: number }[] = wide
    ? [
        { slot: 'posterLeft2', show: showLeft2, left: wideBackX, top: wideBackTop, width: wideBackW, tilt: -3.5 },
        { slot: 'posterRight2', show: showRight2, right: wideBackX, top: wideBackTop + 8, width: wideBackW, tilt: 3 },
        { slot: 'posterLeft', show: showLeft, left: wideFrontX, top: wideFrontTop, width: widePosterW, tilt: 2 },
        { slot: 'posterRight', show: showRight, right: wideFrontX, top: wideFrontTop - 6, width: widePosterW, tilt: -2 },
      ]
    : stacked
      ? [
          { slot: 'posterLeft2', show: showLeft2, left: wall.width * posterEdge + poster2Inset, top: poster2Top, width: poster2W, tilt: 4 },
          { slot: 'posterRight2', show: showRight2, right: wall.width * posterEdge + poster2Inset, top: poster2Top + 6, width: poster2W, tilt: -3.5 },
          { slot: 'posterLeft', show: showLeft, left: wall.width * posterEdge, top: posterTop, width: postW, tilt: -3 },
          { slot: 'posterRight', show: showRight, right: wall.width * posterEdge, top: posterTop + 8, width: postW, tilt: 2.5 },
        ]
      : [];

  /** Short walls: a column of posters on each side of the TV. */
  const sideColumn = (front: PosterSlot, back: PosterSlot, showFront: boolean, showBack: boolean, mirror: 1 | -1) => (
    <div className="flex flex-col items-center justify-center self-stretch" style={{ width: sidePosterW, marginBottom: tvW * 0.12, gap: sidePosterW * 0.14 }}>
      {showFront && <WallPoster id={shown[front]} width={showBack ? Math.round(sidePosterW * 0.9) : sidePosterW} tilt={-2 * mirror} {...slotProps(front)} />}
      {showBack && (
        <div style={mirror === 1 ? { marginLeft: sidePosterW * 0.22 } : { marginRight: sidePosterW * 0.22 }}>
          <WallPoster id={shown[back]} width={Math.round(sidePosterW * 0.72)} tilt={3 * mirror} {...slotProps(back)} />
        </div>
      )}
    </div>
  );

  const wallBackground =
    lighting === 'late-night'
      ? `radial-gradient(55% 60% at 50% 78%, rgb(var(--room-glow) / 0.30), transparent 70%),
         repeating-linear-gradient(90deg, rgb(var(--room-wall-2) / 0.55) 0 2px, transparent 2px 30px),
         linear-gradient(180deg, rgb(var(--room-wall-2)) 0%, rgb(var(--room-wall)) 100%)`
      : `linear-gradient(112deg, transparent 18%, rgb(255 244 214 / 0.45) 26%, transparent 34%, transparent 46%, rgb(255 244 214 / 0.35) 53%, transparent 60%),
         repeating-linear-gradient(90deg, rgb(var(--room-wall-2) / 0.6) 0 2px, transparent 2px 30px),
         linear-gradient(180deg, rgb(var(--room-wall)) 0%, rgb(var(--room-wall-2)) 100%)`;

  const closeSheet = () => setSheet(null);
  const column = wide ? 'w-full' : 'w-full max-w-[520px] md:max-w-[680px]';

  return (
    <div className="fixed inset-0 flex flex-col overflow-hidden text-room-ink" style={{ background: 'rgb(var(--room-wall))' }}>
      {shown.wallpaper ? (
        // A wallpaper covers the room's own wall; the TV still glows at night.
        <div className="pointer-events-none absolute inset-0" aria-hidden="true">
          <ArtSlot art={artManifest.room.wallpapers[shown.wallpaper]} fallback={<WallpaperArt id={shown.wallpaper} scale={wall.width >= 640 ? 1.35 : 1} floor={Math.max(0, stand.height - 8)} skyline={Math.round(stand.height + tvH - 6)} rise={Math.max(120, Math.round(wall.height - tvH + 66))} wide={wide} />} badge={false} fill />
          {lighting === 'late-night' && <div className="absolute inset-0 bg-[radial-gradient(60%_45%_at_50%_55%,rgb(var(--room-glow)/0.26),transparent_70%),linear-gradient(180deg,rgb(8_4_24/0.04),rgb(8_4_24/0.12))]" />}
        </div>
      ) : (
        <div className="pointer-events-none absolute inset-0" style={{ background: wallBackground }} aria-hidden="true" />
      )}

      <div className={cx('relative mx-auto flex h-full flex-col', column)}>
        <RoomTopBar
          onPaper={Boolean(shown.wallpaper)}
          wide={wide}
          nav={wide ? <BottomDock tab={tab} onChange={setTab} inline /> : null}
          trophies={{ done: trophies.filter((m) => milestoneDone(m, progress)).length, total: trophies.length }}
          unreadMail={unreadLetters.length}
          onMail={openMail}
          progress={progress}
          nudgesPaused={sheet !== null || mail !== null || decorating}
          onTrophies={() => setSheet('trophies')}
          onDaily={() => setSheet('daily')}
          onSettings={() => setSheet('settings')}
        />

        {/* ── Wall: string, posters, hanger + TV ─────────────── */}
        <section ref={wallRef} className="relative min-h-0 flex-1" aria-label="Living room wall">
          <WallString kind={shown.wallString} width={wall.width} />
          {trying && (
            <div className="pointer-events-none absolute inset-x-0 bottom-1 z-30 flex justify-center">
              <span className="rounded-full bg-[#ffd166] px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-[#3b2a00] shadow-lift animate-pop-in">👀 Preview only</span>
            </div>
          )}
          {wall.width > 0 && (
            <>
              {/* A poster being previewed comes to the front so it can be seen whole. */}
              {posters
                .filter((p) => p.show)
                .map((p) => (
                  <div key={p.slot} className={cx('absolute', trying?.slot === p.slot && 'z-20')} style={{ left: p.left, right: p.right, top: p.top }}>
                    <WallPoster id={shown[p.slot]} width={p.width} tilt={p.tilt} {...slotProps(p.slot)} />
                  </div>
                ))}
              <div className="absolute inset-0 flex items-end justify-center gap-[10px] px-3">
                {!stacked && !wide && anyPoster && sideColumn('posterLeft', 'posterLeft2', showLeft, showLeft2, 1)}
                <div className="flex flex-col items-center">
                  {showTopper && (
                    <div className="relative z-10 -mb-[2px] flex items-end justify-center" style={{ height: topperSize, gap: topperGap(topperSize) }}>
                      {wideTopper && (
                        <TvTopper
                          id={wideTopper}
                          size={topperSize}
                          width={topperSize * 2 + topperGap(topperSize)}
                          flavors={shown.alaniFlavors}
                          lava={shown.lavaColor}
                          {...slotProps('topper')}
                          active={decorating && (decorTab === 'topper' || decorTab === 'topper2')}
                          label="TV Top (both)"
                        />
                      )}
                      {showTopperL && <TvTopper id={shown.topper} size={topperSize} flavors={shown.alaniFlavors} lava={shown.lavaColor} {...slotProps('topper')} />}
                      {showTopperR && <TvTopper id={shown.topper2} size={topperSize} flavors={shown.alaniFlavors} lava={shown.lavaColor} {...slotProps('topper2')} />}
                      {shown.vaseOnTv && (
                        <TvTopper
                          id="topper-vase"
                          size={topperSize}
                          flavors={shown.alaniFlavors}
                          lava={shown.lavaColor}
                          decorating={decorating}
                          active={decorating && decorTab === 'flowers'}
                          label="Vase"
                          onTap={() => {
                            feedback('select');
                            setDecorTab('flowers');
                          }}
                        />
                      )}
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
                    <PostItNote show={unreadLetters.length > 0} tvWidth={tvW} onOpen={openMail} />
                  </div>
                </div>
                {!stacked && !wide && anyPoster && sideColumn('posterRight', 'posterRight2', showRight, showRight2, -1)}
              </div>
              {showHanger && (
                <div className="absolute left-1/2 -translate-x-1/2" style={{ top: hangerTop }}>
                  <WallHanger id={shown.hanger} size={hangerSize} lit={lighting === 'late-night'} plant={shelfPlant} {...slotProps('hanger')} />
                </div>
              )}
            </>
          )}
        </section>

        <div ref={standRef} className="shrink-0">
          {/* ── TV stand: VCR console + shelf ─────────────────── */}
          <section className="relative" aria-label="TV stand">
            <div
              className="absolute inset-0 rounded-t-[10px]"
              style={{
                background: `repeating-linear-gradient(93deg, rgb(0 0 0 / 0.05) 0 3px, transparent 3px 11px),
                             linear-gradient(180deg, rgb(var(--room-wood)) 0%, rgb(var(--room-wood-2)) 100%)`,
                boxShadow: 'inset 0 3px 0 rgb(255 255 255 / 0.16), 0 -6px 16px -6px rgb(0 0 0 / 0.5)',
              }}
            />
            {decorating ? (
              // Decorating takes the whole stand: the VCR isn't needed here.
              <div className="relative">
                <DecorPanel wide={wide} progress={progress} slot={decorTab} onSlot={setDecorTab} onPreview={setPreview} reveal={reveal} />
              </div>
            ) : (
              <div className={cx('relative', wide && 'grid grid-cols-[minmax(0,420px)_minmax(0,1fr)] items-center pb-[env(safe-area-inset-bottom)] pt-1')}>
                {circuit && (
                  // Ticket stub over the VCR while a Triple Feature is running.
                  <button
                    type="button"
                    onClick={() => {
                      feedback('tap');
                      setSheet('circuit');
                    }}
                    className={cx('relative z-10 mx-3 mt-1.5 flex h-8 items-center gap-2 rounded-md bg-[#ffd23f] px-2.5 text-left text-[#3b2a00] shadow-[0_3px_0_#a8861c] active:translate-y-px', wide && 'col-span-2')}
                    aria-label={`${CIRCUIT_NAME}: ${circuitDone} of ${CIRCUIT_TAPES} tapes played. Open the scorecard`}
                  >
                    <span aria-hidden="true">🎬</span>
                    <span className="font-display text-[10px] uppercase tracking-wide">{CIRCUIT_NAME}</span>
                    <span className="font-crt text-[15px] leading-none">
                      {circuitDone}/{CIRCUIT_TAPES}
                    </span>
                    <span className="min-w-0 flex-1 truncate text-right text-[11px] font-bold">{circuitNextTape ? `Next: ${getGame(circuitNextTape.id).shortTitle} ▶` : 'All done: who won? ▶'}</span>
                  </button>
                )}
                <TvConsole loadedId={selectedId} loadingId={loadingId} zen={zen} slotRef={slotRef} onEject={eject} onSeed={() => setSheet('seed')} onSurf={surf} onOff={off} />
                <VhsShelf ref={shelfRef} wide={wide} pages={shelf.pages} freshIds={shelf.fresh} selectedId={selectedId} loadingId={loadingId} savedIds={savedIds} onSelect={onSelectTape} />
              </div>
            )}
          </section>

          {!wide && <BottomDock tab={tab} onChange={setTab} />}
        </div>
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
      <LetterSheet target={mail} onClose={() => setMail(null)} vaseOut={plantsOut.vase} onPlaceVase={() => useArcadeStore.getState().setDecor({ vaseOnTv: true })} />
      <ShareCardSheet open={sheet === 'share'} onClose={closeSheet} />
      <SettingsSheet open={sheet === 'settings'} onClose={closeSheet} onPickIcon={() => openDecor('icon')} />
      <SeedSheet open={sheet === 'seed'} onClose={closeSheet} selectedId={selectedId} onLaunch={launchSeed} onCircuit={() => setSheet('circuit')} />
      <CircuitSheet open={sheet === 'circuit'} onClose={closeSheet} onPlayLeg={playCircuitLeg} />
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
