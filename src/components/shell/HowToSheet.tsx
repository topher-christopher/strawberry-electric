import type { GameMeta } from '@/config/gamesRegistry';
import { FONT_CLASS } from '@/config/gamesRegistry';
import { Sheet } from '@/components/ui/Sheet';
import { HINT_RULE } from '@/games/hints';
import { UNDO_RULE } from '@/games/undos';

export function HowToSheet({ meta, open, onClose }: { meta: GameMeta; open: boolean; onClose: () => void }) {
  return (
    <Sheet
      open={open}
      onClose={onClose}
      tone="game"
      title={<span className={FONT_CLASS[meta.theme.font]}>How to play</span>}
      footer={
        <button type="button" onClick={onClose} className="mb-1 h-14 w-full rounded-2xl bg-game-accent text-base font-bold text-game-onAccent shadow-key active:translate-y-px">
          Got it — let's play
        </button>
      }
    >
      <p className="mb-3 text-sm text-game-muted">{meta.tagline}</p>
      <ol className="space-y-3">
        {meta.howTo.map((step, i) => (
          <li key={i} className="flex gap-3">
            <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-game-accent text-sm font-bold text-game-onAccent">{i + 1}</span>
            <span className="pt-0.5 text-[15px] leading-snug">{step}</span>
          </li>
        ))}
      </ol>
      <p className="mt-4 rounded-xl bg-game-bg/70 px-3 py-2 text-xs leading-snug text-game-muted">
        Progress saves automatically, and the timer pauses itself if you look away for a while.
      </p>
      {/* Triple Berry has no Hint, and neither it nor Wordberry has Undo. */}
      {meta.id !== 'triple-berry' && (
        <p className="mt-2 flex items-start gap-2 rounded-xl bg-game-accent/10 px-3 py-2 text-xs leading-snug ring-1 ring-game-accent/30">
          <span aria-hidden="true">💡</span>
          <span>
            <b>Hints are tracked.</b> {HINT_RULE} on top of your score — and no-hint wins count toward the rarest room decor.
          </span>
        </p>
      )}
      {meta.id !== 'wordberry' && meta.id !== 'triple-berry' && (
        <p className="mt-2 flex items-start gap-2 rounded-xl bg-game-accent/10 px-3 py-2 text-xs leading-snug ring-1 ring-game-accent/30">
          <span aria-hidden="true">⏮️</span>
          <span>
            <b>So are Undos.</b> {UNDO_RULE}. Undo is still there whenever you need it. Wins with no hints and no Undo are the purest.
          </span>
        </p>
      )}
    </Sheet>
  );
}
