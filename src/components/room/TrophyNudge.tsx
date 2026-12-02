import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import { Icon } from '@/components/ui/Icon';
import { useHasStickyToast } from '@/components/ui/Toast';
import { nudgesFor, pickNudge, type Nudge } from '@/config/nudges';
import type { ProgressSummary } from '@/config/progress';
import { feedback } from '@/utils/feedback';

/** Quiet time between nudges, remembered while the app stays open. */
const COOLDOWN_MS = 90_000;
const SHOW_MS = 10_000;
const RECHECK_MS = 45_000;
let lastShownAt = 0;
let lastId: string | null = null;

/**
 * A little speech bubble under the 🏆 pill: "just 1 more win to unlock …".
 * Pops up now and then when she lands on (or lingers in) the room, never on top
 * of a sheet or an unlock banner. A tap opens what it's about; ✕ sends it away.
 */
export function TrophyNudge({ anchorRef, progress, paused, onOpen }: { anchorRef: RefObject<HTMLElement>; progress: ProgressSummary; paused: boolean; onOpen: (action: NonNullable<Nudge['action']>) => void }) {
  const [nudge, setNudge] = useState<Nudge | null>(null);
  const [box, setBox] = useState<{ left: number; top: number; width: number; arrow: number } | null>(null);
  const banner = useHasStickyToast();
  const blocked = paused || banner;
  const blockedRef = useRef(blocked);
  blockedRef.current = blocked;
  const progressRef = useRef(progress);
  progressRef.current = progress;

  const place = useCallback(() => {
    const el = anchorRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const vw = window.innerWidth;
    const width = Math.min(268, vw - 16);
    const cx = r.left + r.width / 2;
    const left = Math.min(Math.max(8, cx - width / 2), vw - width - 8);
    setBox({ left, top: r.bottom + 10, width, arrow: Math.min(Math.max(18, cx - left), width - 18) });
  }, [anchorRef]);

  const tryShow = useCallback(
    (chance: number) => {
      if (blockedRef.current || Date.now() - lastShownAt < COOLDOWN_MS || Math.random() > chance) return;
      const pick = pickNudge(nudgesFor(progressRef.current), lastId);
      if (!pick) return;
      lastShownAt = Date.now();
      lastId = pick.id;
      place();
      setNudge(pick);
    },
    [place],
  );

  // Soon after she lands in the room, and now and then while she lingers.
  useEffect(() => {
    const first = window.setTimeout(() => tryShow(0.8), 1600);
    const again = window.setInterval(() => tryShow(0.5), RECHECK_MS);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(again);
    };
  }, [tryShow]);

  useEffect(() => {
    if (!nudge) return;
    const t = window.setTimeout(() => setNudge(null), SHOW_MS);
    window.addEventListener('resize', place);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener('resize', place);
    };
  }, [nudge, place]);

  useEffect(() => {
    if (blocked) setNudge(null);
  }, [blocked]);

  if (!nudge || !box) return null;
  return createPortal(
    <div role="status" className="fixed z-[55] animate-pop-in" style={{ left: box.left, top: `calc(${box.top}px)`, width: box.width }}>
      <span className="absolute -top-1.5 h-3 w-3 rotate-45 rounded-tl-[3px] border-l border-t border-room-line/80 bg-room-panel" style={{ left: box.arrow - 6 }} aria-hidden="true" />
      <div className="flex items-stretch rounded-2xl bg-room-panel text-room-ink shadow-[0_10px_26px_-8px_rgba(0,0,0,0.6)] ring-1 ring-room-line/80">
        <button
          type="button"
          onClick={() => {
            feedback('tap');
            setNudge(null);
            if (nudge.action) onOpen(nudge.action);
          }}
          className="flex min-w-0 flex-1 items-center gap-2 py-2.5 pl-3 pr-1 text-left text-[13px] font-semibold leading-snug"
        >
          <span aria-hidden="true" className="shrink-0 text-[18px]">
            {nudge.kind === 'close' ? '🏆' : '💡'}
          </span>
          <span className="min-w-0">{nudge.text}</span>
        </button>
        <button type="button" aria-label="Dismiss tip" onClick={() => setNudge(null)} className="grid w-9 shrink-0 place-items-center text-room-muted active:text-room-ink">
          <Icon name="close" size={14} strokeWidth={2.6} />
        </button>
      </div>
    </div>,
    document.body,
  );
}
