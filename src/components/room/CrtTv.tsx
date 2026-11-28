/**
 * The CRT television. States:
 *  - idle:    bouncing Strawberry Electric screensaver featuring the #1 favorite
 *  - static:  ~220ms analog static while "changing channel"
 *  - preview: the selected tape's preview art + on-screen display + PLAY
 */
import { useEffect, useRef, useState } from 'react';
import type { GameId } from '@/config/gameIds';
import { getGame, FONT_CLASS } from '@/config/gamesRegistry';
import { ArtSlot } from '@/components/ArtSlot';
import { TvPreviewArt } from '@/components/fallbacks/ShelfArt';
import { Icon } from '@/components/ui/Icon';
import { useArcadeStore, favoriteGame } from '@/store/useArcadeStore';
import { formatMetric, formatNumber, cx } from '@/utils/format';
import { dayKey } from '@/utils/seededRandom';
import type { LightingMode } from '@/store/useArcadeStore';

interface CrtTvProps {
  selectedId: GameId | null;
  hasSave: boolean;
  width: number;
  lighting: LightingMode;
  onPlay: (id: GameId) => void;
  onDaily: (id: GameId) => void;
}

const STATIC_MS = 220;

export function CrtTv({ selectedId, hasSave, width, lighting, onPlay, onDaily }: CrtTvProps) {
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
              {shownId ? <PreviewScreen key={shownId} id={shownId} hasSave={hasSave} scale={scale} onPlay={onPlay} onDaily={onDaily} /> : <Screensaver scale={scale} />}
            </div>
            {showStatic && <div className="crt-static" />}
            <div className="crt-roll" />
          </div>
        </div>
        {/* Control strip */}
        <div className="flex items-center justify-between px-[3%]" style={{ height: 34 * scale }}>
          <span className="font-display tracking-wider" style={{ fontSize: 9 * scale, color: afternoon ? '#6d6556' : '#8a8496' }}>
            SE-2000 <span className="opacity-60">ULTRA·GLOW</span>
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
                background: shownId ? '#5dff8a' : '#ff4d6d',
                boxShadow: `0 0 ${6 * scale}px ${shownId ? '#5dff8a' : '#ff4d6d'}`,
              }}
              title="Power"
            />
          </div>
        </div>
      </div>
    </div>
  );
}

function Screensaver({ scale }: { scale: number }) {
  const fav = useArcadeStore((s) => favoriteGame(s.stats));
  const favTitle = fav ? getGame(fav).title : null;
  const w = 128 * scale;
  const h = 46 * scale;
  return (
    <div className="absolute inset-0 bg-[radial-gradient(120%_100%_at_50%_0%,#1a1440_0%,#07060f_70%)]">
      <div className="absolute inset-[5%]" style={{ ['--dvd-w' as string]: `${w}px`, ['--dvd-h' as string]: `${h}px` }}>
        <div className="dvd-x">
          <div className="dvd-y flex flex-col items-center justify-center text-center" style={{ width: w, height: h }}>
            <div className="font-display leading-none text-[#ff4f8b] text-shadow-glow" style={{ fontSize: 13 * scale }}>
              STRAWBERRY
            </div>
            <div className="flex items-center gap-1 font-display leading-none text-[#7ff3ff] text-shadow-glow" style={{ fontSize: 11 * scale }}>
              <span>⚡</span>ELECTRIC
            </div>
            <div className="mt-1 truncate font-crt leading-none text-[#fff4c2]" style={{ fontSize: 12 * scale, maxWidth: w }}>
              {favTitle ? `★ FAVE: ${favTitle.toUpperCase()}` : 'COUCH ARCADE'}
            </div>
          </div>
        </div>
      </div>
      <div className="absolute inset-x-0 bottom-[6%] text-center font-crt uppercase tracking-widest text-white/60 animate-pulse-soft" style={{ fontSize: 13 * scale }}>
        ▼ pick a tape ▼
      </div>
      <div className="absolute left-[5%] top-[5%] font-crt text-[#5dff8a]" style={{ fontSize: 13 * scale }}>
        AV1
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

  return (
    <div className="crt-power-on absolute inset-0">
      <ArtSlot art={meta.art.tvPreview} fallback={<TvPreviewArt id={id} />} fill badgePosition="tl" />
      {/* OSD */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-black/40" />
      <div className="absolute left-[4%] top-[4%] font-crt leading-none text-[#5dff8a] drop-shadow" style={fs(15)}>
        CH {String(meta.channel).padStart(2, '0')}
      </div>
      <div className="absolute right-[4%] top-[4%] flex gap-1">
        {hasSave && (
          <span className="rounded bg-[#5dff8a] px-1 font-crt leading-tight text-black animate-pulse-soft" style={fs(12)}>
            ▶▶ RESUME
          </span>
        )}
        {dailyDone ? (
          <span className="rounded bg-[#ffd166] px-1 font-crt leading-tight text-black" style={fs(12)}>
            DAILY ✓
          </span>
        ) : (
          <button
            type="button"
            onClick={() => onDaily(id)}
            className="rounded bg-black/55 font-crt uppercase leading-tight text-[#ffd166] ring-1 ring-[#ffd166]/70 active:translate-y-px"
            style={{ ...fs(13), padding: `${2 * scale}px ${5 * scale}px` }}
            aria-label={`Play today's Daily Tape of ${meta.title}`}
          >
            ☀ Daily tape
          </button>
        )}
      </div>
      <div className="absolute inset-x-[4%] bottom-[5%] flex items-end gap-2">
        <div className="min-w-0 flex-1">
          <div className={cx('line-clamp-2 leading-[1.05] text-white drop-shadow-[0_2px_0_rgba(0,0,0,0.6)]', FONT_CLASS[meta.theme.font])} style={fs(meta.theme.font === 'display' ? 16 : 19)}>
            {meta.title}
          </div>
          <div className="mt-1 truncate font-crt leading-none text-white/85" style={fs(13)}>
            PLAYED {stats.timesPlayed}× · HI {formatNumber(stats.highScore)}
            {best ? ` · ${best.label.replace(/ \(.+\)/, '').toUpperCase()} ${formatMetric(best.value, best.format)}` : ''}
          </div>
        </div>
        <button
          type="button"
          onClick={() => onPlay(id)}
          className="flex shrink-0 items-center gap-1 rounded-md bg-[#ff3d6e] font-display text-white shadow-[0_3px_0_#8a1238] ring-1 ring-white/30 active:translate-y-[2px] active:shadow-none"
          style={{ ...fs(12), padding: `${7 * scale}px ${10 * scale}px` }}
          aria-label={`${hasSave ? 'Resume' : 'Play'} ${meta.title}`}
        >
          <Icon name="play" size={12 * scale} /> {hasSave ? 'RESUME' : 'PLAY'}
        </button>
      </div>
    </div>
  );
}
