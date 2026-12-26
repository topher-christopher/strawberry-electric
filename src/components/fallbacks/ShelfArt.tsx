/** Built-in VHS spine + CRT preview art, derived from each game's theme. */
import type { GameId } from '@/config/gameIds';
import { getGame, FONT_CLASS } from '@/config/gamesRegistry';
import { GameMotif } from './GameMotif';

export function SpineArt({ id }: { id: GameId }) {
  const meta = getGame(id);
  const t = meta.theme;
  const c = meta.spine ?? { label: t.bg, ink: t.ink, tab: t.accent, tabInk: t.surface, stripe: t.accent2 };
  // A 12-letter name (Berry Chords) needs smaller type to fit the label.
  const size = t.font === 'display' ? 'min(11px, 8.4cqw)' : meta.shortTitle.length > 11 ? 'min(13px, 8.3cqw)' : 'min(13px, 10.5cqw)';
  return (
    <div className="absolute inset-0 flex items-stretch bg-[#141216]" style={{ containerType: 'size' }}>
      {/* Tape case ridge */}
      <div className="w-[4%] bg-gradient-to-r from-black/60 to-white/10" />
      <div className="my-[8%] flex flex-1 items-center overflow-hidden rounded-[3px]" style={{ background: c.label }}>
        <div className="flex h-full w-[17%] shrink-0 items-center justify-center font-crt leading-none" style={{ background: c.tab, color: c.tabInk, fontSize: 'min(12px, 52cqh)' }}>
          {String(meta.channel).padStart(2, '0')}
        </div>
        <span
          className={`min-w-0 flex-1 truncate px-[5%] text-center leading-none ${FONT_CLASS[t.font]}`}
          style={{ color: c.ink, fontSize: size, fontWeight: t.font === 'sans' || t.font === 'mono' ? 800 : undefined }}
        >
          {meta.shortTitle}
        </span>
        <div className="h-full w-[5%] shrink-0" style={{ background: c.stripe }} />
      </div>
      <div className="flex w-[7%] flex-col items-center justify-center gap-[2px]">
        <span className="h-[2px] w-1.5 rounded bg-white/20" />
        <span className="h-[2px] w-1.5 rounded bg-white/20" />
        <span className="h-[2px] w-1.5 rounded bg-white/20" />
      </div>
    </div>
  );
}

export function TvPreviewArt({ id }: { id: GameId }) {
  const meta = getGame(id);
  const t = meta.theme;
  return (
    <div className="absolute inset-0 overflow-hidden" style={{ background: t.backdrop ?? t.bg }}>
      <div
        className="absolute inset-0 opacity-30"
        style={{ backgroundImage: `radial-gradient(${t.line} 1px, transparent 1.3px)`, backgroundSize: '10px 10px' }}
      />
      <div className="absolute -right-[8%] top-1/2 -translate-y-1/2 opacity-95 drop-shadow-[0_6px_10px_rgba(0,0,0,0.35)]">
        <GameMotif id={id} size={110} />
      </div>
      <div className="absolute -left-[6%] -top-[10%] rotate-[-12deg] opacity-20">
        <GameMotif id={id} size={80} />
      </div>
    </div>
  );
}
