import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { EmblemGroup } from '@/components/fallbacks/Emblem';
import { Icon } from '@/components/ui/Icon';
import { LETTERS, isNewLetter, letterDate, lettersFor, lettersNewestFirst, type Letter } from '@/config/letters';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { useArcadeStore } from '@/store/useArcadeStore';
import { feedback } from '@/utils/feedback';
import { cx } from '@/utils/format';
import { PresentBox } from './PresentBox';

/** What to show when the mail opens: the inbox, or one letter. */
export type MailTarget = 'list' | string;

const INK = '#2b3a67';
const PINK = '#d81e5b';
/** Airmail border: red and blue slashes on cream. */
const AIRMAIL = 'repeating-linear-gradient(135deg, #e0405a 0 14px, #fff4e0 14px 22px, #2f6fd6 22px 36px, #fff4e0 36px 44px)';

/**
 * The inbox and the letters: cozy airmail paper, typed out in handwriting as if
 * someone were writing it right now. Tap the paper to finish the writing.
 */
export function LetterSheet({ target, onClose, vaseOut, onPlaceVase }: { target: MailTarget | null; onClose: () => void; vaseOut: boolean; onPlaceVase: () => void }) {
  const lettersRead = useArcadeStore((s) => s.lettersRead);
  const markLettersRead = useArcadeStore((s) => s.markLettersRead);
  const who = useArcadeStore((s) => s.profile.id);
  const mine = lettersFor(who);
  const [view, setView] = useState<MailTarget>('list');
  /** Letters opened since the mail was last shut (they count as read in the inbox right away). */
  const [opened, setOpened] = useState<string[]>([]);

  useEffect(() => {
    if (target) {
      setView(target);
      setOpened([]);
    }
  }, [target]);

  const open = target !== null;
  const letter = LETTERS.find((l) => l.id === view);
  useEffect(() => {
    if (letter) setOpened((ids) => (ids.includes(letter.id) ? ids : [...ids, letter.id]));
  }, [letter]);

  const close = useCallback(() => {
    // A letter counts as read once she closes it, which is when the sticky note peels off the TV.
    if (opened.length) markLettersRead(opened);
    setOpened([]);
    onClose();
  }, [markLettersRead, onClose, opened]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, close]);

  if (!open) return null;
  const alreadyRead = letter ? lettersRead.includes(letter.id) : false;

  return createPortal(
    <div className="fixed inset-0 z-[60] flex items-center justify-center px-3 pb-[max(env(safe-area-inset-bottom),12px)] pt-[max(env(safe-area-inset-top),12px)]" role="presentation">
      <button type="button" aria-label="Close mail" className="absolute inset-0 cursor-default bg-black/65 backdrop-blur-[2px] animate-fade-up" onClick={close} tabIndex={-1} />
      <div role="dialog" aria-modal="true" aria-label={letter ? 'A letter for you' : 'Mail'} className="letter-in relative flex max-h-full w-full max-w-[430px] flex-col">
        <button
          type="button"
          onClick={close}
          aria-label="Close letter"
          className="absolute -top-1 right-0 z-10 grid h-11 w-11 -translate-y-full place-items-center rounded-full bg-black/45 text-white ring-1 ring-white/30 backdrop-blur active:scale-90"
        >
          <Icon name="close" size={20} strokeWidth={2.6} />
        </button>
        {letter ? (
          <LetterPaper
            key={letter.id}
            letter={letter}
            fast={alreadyRead}
            onList={mine.length > 1 ? () => setView('list') : undefined}
            present={
              letter.present && (
                <PresentBox
                  id={letter.present}
                  vaseOut={vaseOut}
                  onPlaceVase={() => {
                    close();
                    onPlaceVase();
                  }}
                />
              )
            }
          />
        ) : (
          <Inbox letters={lettersNewestFirst(who)} lettersRead={[...lettersRead, ...opened]} onPick={(id) => setView(id)} />
        )}
      </div>
    </div>,
    document.body,
  );
}

/* ------------------------------------------------------------------ */

function Paper({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className="min-h-0 overflow-hidden rounded-md p-[7px] shadow-[0_24px_50px_-14px_rgb(0_0_0/0.8)]" style={{ background: AIRMAIL }}>
      <div className={cx('max-h-[calc(100dvh-120px)] overflow-y-auto overscroll-contain rounded-[3px] bg-[#fff8ea] font-hand text-[#3b2a4d]', className)}>{children}</div>
    </div>
  );
}

function Inbox({ letters, lettersRead, onPick }: { letters: Letter[]; lettersRead: string[]; onPick: (id: string) => void }) {
  const presents = useArcadeStore((s) => s.presents);
  return (
    <Paper className="px-4 pb-4 pt-4">
      <h2 className="font-hand text-[34px] font-bold leading-none" style={{ color: PINK }}>
        Mail
      </h2>
      <p className="mb-3 font-hand text-[19px] leading-tight opacity-70">Every note, saved for you.</p>
      <ul className="space-y-2">
        {letters.map((l) => {
          const unread = isNewLetter(l, lettersRead, presents);
          return (
            <li key={l.id}>
              <button
                type="button"
                onClick={() => {
                  feedback('select');
                  onPick(l.id);
                }}
                className="flex min-h-[64px] w-full items-center gap-3 rounded-lg bg-white/70 px-3 py-2 text-left ring-1 ring-[#c8b79a]/70 transition active:scale-[0.98]"
              >
                <span className="relative grid h-10 w-10 shrink-0 place-items-center rounded-full text-white" style={{ background: unread ? PINK : '#9a8fb0' }}>
                  <Icon name="mail" size={20} />
                  {unread && <span className="absolute -right-0.5 -top-0.5 h-3.5 w-3.5 rounded-full bg-[#ffd400] ring-2 ring-[#fff8ea]" aria-label="New" />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className={cx('block truncate font-hand text-[21px] leading-tight', unread ? 'font-bold' : 'font-medium')}>{l.title.replace('\n', ' ')}</span>
                  <span className="block font-hand text-[18px] leading-tight opacity-65">
                    {letterDate(l.date)} · {l.signoff}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </Paper>
  );
}

/* ------------------------------------------------------------------ */

/** Pause after each character, in ms (on top of the base speed). */
const PAUSE: Record<string, number> = { '.': 260, '!': 300, '?': 300, ',': 110, '&': 60, '-': 40 };

function LetterPaper({ letter, fast, onList, present }: { letter: Letter; fast: boolean; onList?: () => void; present?: ReactNode }) {
  const reduce = useReducedMotion();
  const parts = useMemo(() => [letter.title, ...letter.body, letter.signoff], [letter]);
  const full = useMemo(() => parts.join(''), [parts]);
  const [typed, setTyped] = useState(reduce ? full.length : 0);
  const done = typed >= full.length;
  const caret = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (typed >= full.length) return;
    const base = fast ? 7 : 22;
    const delay = typed === 0 ? 700 : base + (fast ? 0 : (PAUSE[full[typed - 1]] ?? 0));
    const timer = window.setTimeout(() => setTyped((n) => n + 1), delay);
    return () => window.clearTimeout(timer);
  }, [typed, full, fast]);

  // Keep the pen in view as the paper fills up.
  useEffect(() => {
    if (typed % 6 === 0 && typed > 0 && typed < full.length) caret.current?.scrollIntoView({ block: 'nearest' });
  }, [typed, full.length]);

  let offset = 0;
  const rendered = parts.map((text, i) => {
    const start = offset;
    offset += text.length;
    const shown = Math.max(0, Math.min(text.length, typed - start));
    const active = !done && typed >= start && typed < start + text.length;
    const style = i === 0 ? 'title' : i === parts.length - 1 ? 'sign' : 'body';
    return (
      <p key={i} aria-hidden="true" className={cx(style === 'title' && 'mb-2.5 whitespace-pre-line text-[20px] min-[400px]:text-[23px] font-bold leading-[1.02]', style === 'body' && 'mb-2 text-[23px] font-medium leading-[28px]', style === 'sign' && 'mt-4 text-[34px] font-bold leading-none')} style={{ color: style === 'body' ? INK : PINK }}>
        {text.slice(0, shown)}
        {active && <span ref={caret} className="pen-caret" style={{ background: style === 'body' ? INK : PINK }} />}
        <span className="invisible">{text.slice(shown)}</span>
        {style === 'sign' && done && (
          <span className="heart-pop ml-1.5 inline-block text-[28px]" style={{ color: '#ff3d6e' }}>
            ♥
          </span>
        )}
      </p>
    );
  });

  return (
    <Paper className="relative">
      <div
        className="cursor-pointer px-5 pb-3 pt-4"
        onClick={() => {
          if (!done) {
            feedback('tap');
            setTyped(full.length);
          }
        }}
      >
        <div className="mb-3 flex items-start justify-between gap-3">
          <div>
            <p className="font-crt text-[15px] tracking-[0.1em]" style={{ color: '#8a7aa5' }}>
              STRAWBERRY ELECTRIC · MAIL
            </p>
            <p className="font-hand text-[25px] font-bold leading-tight" style={{ color: INK }}>
              {letterDate(letter.date)}
            </p>
          </div>
          <Stamp />
        </div>
        {/* Screen readers get the whole letter at once instead of every typed letter. */}
        <div className="sr-only">
          <h2>{letter.title.replace('\n', ' ')}</h2>
          {letter.body.map((p) => (
            <p key={p}>{p}</p>
          ))}
          <p>{letter.signoff}</p>
        </div>
        <div>{rendered}</div>
      </div>
      {done && present}
      <div className="flex items-center justify-between gap-2 px-4 pb-3">
        <span className="font-hand text-[18px] opacity-55">{done ? '' : 'tap the paper to finish writing'}</span>
        {onList && (
          <button type="button" onClick={onList} className="flex h-10 items-center gap-1.5 rounded-full bg-[#2b3a67]/10 px-3.5 font-hand text-[20px] font-bold active:scale-95" style={{ color: INK }}>
            <Icon name="mail" size={16} /> All letters
          </button>
        )}
      </div>
    </Paper>
  );
}

/** A postage stamp with the strawberry on it, cancelled by wavy lines. */
function Stamp() {
  return (
    <svg viewBox="0 0 64 76" className="h-[76px] w-[64px] shrink-0 -rotate-3" aria-hidden="true">
      <path
        d="M4 4h6l2-3 2 3h6l2-3 2 3h6l2-3 2 3h6l2-3 2 3h6v6l3 2-3 2v6l3 2-3 2v6l3 2-3 2v6l3 2-3 2v6h-6l-2 3-2-3h-6l-2 3-2-3h-6l-2 3-2-3h-6l-2 3-2-3H4v-6l-3-2 3-2v-6l-3-2 3-2v-6l-3-2 3-2v-6l-3-2 3-2z"
        fill="#fff"
        stroke="#d9c9ad"
        strokeWidth="1"
      />
      <rect x="9" y="9" width="46" height="58" rx="2" fill="#fff0f3" stroke="#f3b8c6" strokeWidth="1" />
      <svg x="14" y="16" width="36" height="36" viewBox="0 0 100 100">
        <EmblemGroup />
      </svg>
      <text x="32" y="63" textAnchor="middle" fontFamily="VT323, monospace" fontSize="10" fill="#d81e5b" letterSpacing="1.200">
        1st CLASS
      </text>
      <g stroke="#2b3a67" strokeWidth="1.600" fill="none" strokeLinecap="round" opacity="0.55">
        <path d="M-2 28q5-5 10 0t10 0 10 0 10 0 10 0 10 0 10 0" />
        <path d="M-2 36q5-5 10 0t10 0 10 0 10 0 10 0 10 0 10 0" />
        <path d="M-2 44q5-5 10 0t10 0 10 0 10 0 10 0 10 0 10 0" />
      </g>
    </svg>
  );
}
