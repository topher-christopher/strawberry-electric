/**
 * The CRT television. States:
 *  - idle:    bouncing Strawberry Electric logo ("▼ pick a tape ▼")
 *  - zen:     the same screensaver, prompt-free, after the console's OFF key
 *  - static:  200ms analog static while a tape tunes in
 *  - preview: the loaded tape's preview art + on-screen display + PLAY
 */
import { useEffect, useRef, useState } from 'react';
import type { GameId } from '@/config/gameIds';
import { getGame, FONT_CLASS, channelLabel } from '@/config/gamesRegistry';
import { ArtSlot } from '@/components/ArtSlot';
import { TvPreviewArt } from '@/components/fallbacks/ShelfArt';
import { EmblemGroup } from '@/components/fallbacks/Emblem';
import { Icon } from '@/components/ui/Icon';
import { useArcadeStore, favoriteGame } from '@/store/useArcadeStore';
import { formatMetric, formatNumber, cx } from '@/utils/format';
import { dayKey } from '@/utils/seededRandom';
import { isDailyTape } from '@/utils/daily';
import type { LightingMode } from '@/store/useArcadeStore';

interface CrtTvProps {
  selectedId: GameId | null;
  hasSave: boolean;
  width: number;
  lighting: LightingMode;
  zen: boolean;
  onPlay: (id: GameId) => void;
  onDaily: (id: GameId) => void;
}

const STATIC_MS = 200;

export function CrtTv({ selectedId, hasSave, width, lighting, zen, onPlay, onDaily }: CrtTvProps) {
  const [showStatic, setShowStatic] = useState(false);
  const [shownId, setShownId] = useState<GameId | null>(selectedId);
  const first = useRef(true);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      setShownId(selectedId);
      return;
    }
    setShowStatic(true);
    const t = window.setTimeout(() => {
      setShownId(selectedId);
      setShowStatic(false);
    }, STATIC_MS);
    return () => window.clearTimeout(t);
  }, [selectedId]);

  const afternoon = lighting === 'afternoon';
  const scale = width / 300; // design size

  return (
    <div className="relative select-none" style={{ width }} aria-label="CRT television">
      {/* Cabinet */}
      <div
        className="relative rounded-[26px] p-[5.5%] pb-0 shadow-bezel"
        style={{
          background: afternoon
            ? 'linear-gradient(170deg, #e4ddd0 0%, #cfc6b6 55%, #b7ad9c 100%)'
            : 'linear-gradient(170deg, #34303d 0%, #24212b 55%, #17151c 100%)',
          borderRadius: 26 * scale,
        }}
      >
        <div className="rounded-[20px] p-[2.2%]" style={{ background: afternoon ? '#8f8778' : '#0c0b10', borderRadius: 20 * scale }}>
          <div className="crt-screen" style={{ aspectRatio: '16 / 10', borderRadius: `${22 * scale}px / ${18 * scale}px` }}>
            <div className="crt-content">
              {shownId ? <PreviewScreen key={shownId} id={shownId} hasSave={hasSave} scale={scale} onPlay={onPlay} onDaily={onDaily} /> : <Screensaver scale={scale} zen={zen} />}
            </div>
            {showStatic && <div className="crt-static" />}
            <div className="crt-roll" />
          </div>
        </div>
        {/* Control strip */}
        <div className="flex items-center justify-between px-[3%]" style={{ height: 34 * scale }}>
          <span className="font-sans font-extrabold tracking-[0.03em]" style={{ fontSize: 10.5 * scale, color: afternoon ? '#5f584b' : '#a29cae' }}>
            Panasonic
          </span>
          <div className="flex items-center" style={{ gap: 6 * scale }}>
            <div className="flex flex-col" style={{ gap: 2 * scale }}>
              {[0, 1, 2].map((i) => (
                <span key={i} className="block rounded-full" style={{ width: 26 * scale, height: 2 * scale, background: afternoon ? '#a39a89' : '#0e0d12' }} />
              ))}
            </div>
            <span className="rounded-full" style={{ width: 10 * scale, height: 10 * scale, background: afternoon ? '#a39a89' : '#0e0d12', boxShadow: 'inset 0 1px 2px #0008' }} />
            <span className="rounded-full" style={{ width: 10 * scale, height: 10 * scale, background: afternoon ? '#a39a89' : '#0e0d12', boxShadow: 'inset 0 1px 2px #0008' }} />
            <span
              className="rounded-full"
              style={{
                width: 6 * scale,
                height: 6 * scale,
                background: shownId ? '#5dff8a' : zen ? '#c69cff' : '#ff4d6d',
                boxShadow: `0 0 ${6 * scale}px ${shownId ? '#5dff8a' : zen ? '#c69cff' : '#ff4d6d'}`,
              }}
              title="Power"
            />
          </div>
        </div>
      </div>
    </div>
  );
}

/** Bouncing DVD-style Strawberry Electric logo. */
function Screensaver({ scale, zen }: { scale: number; zen: boolean }) {
  const fav = useArcadeStore((s) => favoriteGame(s.stats));
  const favTitle = fav ? getGame(fav).title : null;
  const w = 132 * scale;
  const h = 52 * scale;
  return (
    <div className={cx('absolute inset-0', zen ? 'bg-[radial-gradient(120%_100%_at_50%_0%,#160f2e_0%,#050409_72%)]' : 'bg-[radial-gradient(120%_100%_at_50%_0%,#1a1440_0%,#07060f_70%)]')}>
      <div className="absolute inset-[5%]" style={{ ['--dvd-w' as string]: `${w}px`, ['--dvd-h' as string]: `${h}px` }}>
        <div className={cx('dvd-x', zen && 'dvd-slow')}>
          <div className={cx('dvd-y flex items-center justify-center gap-[6%]', zen && 'dvd-slow')} style={{ width: w, height: h }}>
            <svg viewBox="0 0 100 100" style={{ width: h * 0.86, height: h * 0.86 }} className="shrink-0 drop-shadow-[0_0_6px_rgba(255,79,139,0.6)]" aria-hidden="true">
              <EmblemGroup />
            </svg>
            <div className="dvd-hue min-w-0 text-left">
              <div className="font-display leading-none text-[#ff4f8b] text-shadow-glow" style={{ fontSize: 12.5 * scale }}>
                STRAWBERRY
              </div>
              <div className="font-display leading-none text-[#7ff3ff] text-shadow-glow" style={{ fontSize: 11 * scale, marginTop: 2 * scale }}>
                ELECTRIC
              </div>
              {!zen && (
                <div className="mt-1 truncate font-crt leading-none text-[#fff4c2]" style={{ fontSize: 11 * scale, maxWidth: w * 0.62 }}>
                  {favTitle ? `★ ${favTitle.toUpperCase()}` : 'COUCH ARCADE'}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
      {!zen && (
        <div className="absolute inset-x-0 bottom-[6%] text-center font-crt uppercase tracking-widest text-white/60 animate-pulse-soft" style={{ fontSize: 13 * scale }}>
          ▼ pick a tape ▼
        </div>
      )}
      <div className={cx('absolute left-[5%] top-[5%] font-crt', zen ? 'text-[#c69cff]/80' : 'text-[#5dff8a]')} style={{ fontSize: 13 * scale }}>
        {zen ? 'ZEN' : 'AV1'}
      </div>
    </div>
  );
}

function PreviewScreen({ id, hasSave, scale, onPlay, onDaily }: { id: GameId; hasSave: boolean; scale: number; onPlay: (id: GameId) => void; onDaily: (id: GameId) => void }) {
  const meta = getGame(id);
  const stats = useArcadeStore((s) => s.stats[id]);
  const dailyDone = useArcadeStore((s) => (s.dailyCleared[dayKey()] ?? []).includes(id));
  const metricKey = meta.metricOrder.find((k) => stats.bestMetrics[k]) ?? Object.keys(stats.bestMetrics)[0];
  const best = metricKey ? stats.bestMetrics[metricKey] : undefined;
  const fs = (px: number) => ({ fontSize: px * scale });
  const statsLine = [`PLAYED ${stats.timesPlayed}×`, `HI ${formatNumber(stats.highScore)}`, best ? `${best.label.replace(/ \(.+\)/, '').toUpperCase()} ${formatMetric(best.value, best.format)}` : null]
    .filter(Boolean)
    .join(' • ');
  // VT323 advances ~0.5em per glyph: shrink the line to always fit on one row.
  const statsFont = `min(${(13 * scale).toFixed(1)}px, ${(100 / (statsLine.length * 0.52)).toFixed(2)}cqw)`;

  return (
    <div className="crt-power-on absolute inset-0">
      <ArtSlot art={meta.art.tvPreview} fallback={<TvPreviewArt id={id} />} fill badgePosition="tl" />
      {/* OSD */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/35 to-black/40" />
      <div className="absolute left-[4%] top-[4%] font-crt leading-none text-[#5dff8a] drop-shadow" style={fs(15)}>
        CH {channelLabel(meta.channel)}
      </div>
      {hasSave && (
        <span className="absolute right-[4%] top-[4%] rounded bg-[#5dff8a] px-1 font-crt leading-tight text-black animate-pulse-soft" style={fs(12)}>
          ▶▶ RESUME
        </span>
      )}
      <div className="absolute inset-x-[4%] bottom-[4.5%] flex flex-col" style={{ gap: 4 * scale }}>
        <div className={cx('truncate leading-[1.05] text-white drop-shadow-[0_2px_0_rgba(0,0,0,0.6)]', FONT_CLASS[meta.theme.font])} style={fs(meta.theme.font === 'display' ? 16 : 19)}>
          {meta.title}
        </div>
        <div style={{ containerType: 'inline-size' }}>
          <div className="whitespace-nowrap font-crt leading-none text-white/90" style={{ fontSize: statsFont }}>
            {statsLine}
          </div>
        </div>
        <div className="flex items-center justify-between gap-2" style={{ marginTop: 2 * scale }}>
          {!isDailyTape(id) ? (
            <span className="rounded bg-black/45 font-crt uppercase leading-tight text-white/55" style={{ ...fs(12), padding: `${2 * scale}px ${5 * scale}px` }}>
              Off today&apos;s daily
            </span>
          ) : dailyDone ? (
            <span className="rounded bg-[#ffd166] font-crt leading-tight text-black" style={{ ...fs(12), padding: `${2 * scale}px ${5 * scale}px` }}>
              DAILY ✓
            </span>
          ) : (
            <button
              type="button"
              onClick={() => onDaily(id)}
              className="rounded bg-black/55 font-crt uppercase leading-tight text-[#ffd166] ring-1 ring-[#ffd166]/70 active:translate-y-px"
              style={{ ...fs(13), padding: `${4 * scale}px ${6 * scale}px` }}
              aria-label={`Play today's Daily Tape of ${meta.title}`}
            >
              ☀ Daily tape
            </button>
          )}
          <button
            type="button"
            onClick={() => onPlay(id)}
            className="flex shrink-0 items-center gap-1 rounded-md bg-[#ff3d6e] font-display text-white shadow-[0_3px_0_#8a1238] ring-1 ring-white/30 active:translate-y-[2px] active:shadow-none"
            style={{ ...fs(12), padding: `${6 * scale}px ${12 * scale}px` }}
            aria-label={`${hasSave ? 'Resume' : 'Play'} ${meta.title}`}
          >
            <Icon name="play" size={12 * scale} /> {hasSave ? 'RESUME' : 'PLAY'}
          </button>
        </div>
      </div>
    </div>
  );
}
