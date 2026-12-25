/**
 * The Guided Table's teaching screens: the coach card on the table and the
 * Learn sheet (this move, the other players, the tiles, the basics).
 */
import { Sheet } from '@/components/ui/Sheet';
import { cx } from '@/utils/format';
import { BASICS, TILE_GUIDE, type Advice, type Note, type PlayerRead, type TableReport } from './coach';
import { MahjongTile } from './TileFace';

export type LearnTab = 'move' | 'hands' | 'table' | 'tiles' | 'basics';

const TAB_LABEL: Record<LearnTab, string> = { move: 'This move', hands: 'Hands', table: 'Players', tiles: 'Tiles', basics: 'Basics' };

/** A row of tile faces (by kind). */
export function Tiles({ kinds, w = 24 }: { kinds: number[]; w?: number }) {
  return (
    <span className="flex flex-wrap items-center gap-[2px]">
      {kinds.map((k, i) => (
        <MahjongTile key={`${k}-${i}`} id={k >= 34 ? 136 + (k - 34) : k * 4} w={w} />
      ))}
    </span>
  );
}

function NoteCard({ note, tone }: { note: Note; tone?: 'accent' | 'warn' }) {
  return (
    <div className={cx('rounded-xl px-3 py-2 ring-1', tone === 'accent' ? 'bg-game-accent/10 ring-game-accent/40' : tone === 'warn' ? 'bg-game-accent2/10 ring-game-accent2/40' : 'bg-game-bg/60 ring-game-line')}>
      <h4 className="text-[13px] font-bold leading-snug">{note.title}</h4>
      <p className="mt-0.5 text-[13px] leading-snug">{note.body}</p>
      {note.tiles && note.tiles.length > 0 && (
        <div className="mt-1.5">
          <Tiles kinds={note.tiles} />
        </div>
      )}
    </div>
  );
}

function Section({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section className="space-y-2">
      <div>
        <h3 className="font-serif text-lg leading-tight">{title}</h3>
        {hint && <p className="text-xs text-game-muted">{hint}</p>}
      </div>
      {children}
    </section>
  );
}

/** The coach's call, right on the table. */
export function CoachCard({ advice, report, onOpen }: { advice: Advice; report: TableReport; onOpen: (tab: LearnTab) => void }) {
  const calling = advice.move.type === 'claim' || advice.move.type === 'pass';
  const other = calling ? advice.whatIf[0] : undefined;
  const news = report.news[report.news.length - 1];
  return (
    <div className="w-full max-w-[560px] rounded-2xl bg-game-surface p-2.5 md:max-w-[660px] md:p-4 text-left ring-2 ring-game-accent/60">
      <div className="flex items-center justify-between gap-2">
        <div className="text-[10px] font-bold uppercase tracking-wider text-game-accent">Coach says</div>
        <div className="flex gap-1.5">
          <button type="button" onClick={() => onOpen('table')} className="h-9 rounded-xl bg-game-bg px-3 text-[12px] font-bold ring-1 ring-game-line active:translate-y-px">
            Players
          </button>
          <button type="button" onClick={() => onOpen('move')} className="h-9 rounded-xl bg-game-accent px-4 text-[12px] font-bold text-game-onAccent active:translate-y-px">
            {calling ? 'Why? When not to?' : 'Explain'}
          </button>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-serif text-lg leading-tight">{advice.headline}</span>
        <Tiles kinds={advice.tiles} w={20} />
      </div>
      <p className="mt-1 text-[13px] leading-snug md:text-base">{advice.why}</p>
      {other && (
        <p className="mt-1.5 rounded-lg bg-game-bg/70 px-2 py-1.5 text-[12px] leading-snug md:text-[15px]">
          <b>{other.title}.</b> {other.body}
        </p>
      )}
      {report.headline && <p className="mt-1.5 rounded-lg bg-game-accent2/10 px-2 py-1.5 text-[12px] font-semibold leading-snug ring-1 ring-game-accent2/40 md:text-[15px]">👀 {report.headline}</p>}
      {news && !calling && (
        <p className="mt-1.5 text-[12px] leading-snug text-game-muted md:text-[15px]">
          <b>{news.title}.</b> {news.body}
        </p>
      )}
    </div>
  );
}

const LEVEL = { quiet: ['Quiet', 'bg-game-bg text-game-muted ring-game-line'], watch: ['Watch', 'bg-game-accent/15 text-game-accent ring-game-accent/50'], danger: ['Careful', 'bg-game-accent2 text-white ring-game-accent2'] } as const;

function PlayerCard({ player }: { player: PlayerRead }) {
  const [label, tone] = LEVEL[player.level];
  return (
    <div className="space-y-2 rounded-2xl p-2 ring-1 ring-game-line">
      <div className="flex items-center justify-between gap-2">
        <div className="text-[15px] font-bold leading-tight">
          {player.name} <span className="text-xs font-normal text-game-muted">{player.position}</span>
          <div className="text-xs font-semibold">{player.verdict}</div>
        </div>
        <span className={cx('shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold uppercase ring-1', tone)}>{label}</span>
      </div>
      {player.facts.map((f, i) => (
        <NoteCard key={i} note={f} />
      ))}
    </div>
  );
}

export function LearnSheet({
  tab,
  tabs,
  onTab,
  onClose,
  advice,
  report,
  goals,
  handsPage,
}: {
  tab: LearnTab | null;
  /** Which tabs this table offers (the Open Table only has the reference ones). */
  tabs: LearnTab[];
  onTab: (tab: LearnTab) => void;
  onClose: () => void;
  advice: Advice | null;
  report: TableReport | null;
  goals: Note[];
  handsPage: React.ReactNode;
}) {
  return (
    <Sheet
      open={tab !== null}
      onClose={onClose}
      tone="game"
      tall
      title={<span className="font-serif">Learn Mahjong</span>}
      footer={
        <button type="button" onClick={onClose} className="mb-1 h-12 w-full rounded-2xl bg-game-accent font-bold text-game-onAccent shadow-key active:translate-y-px">
          Back to the table
        </button>
      }
    >
      <div className="sticky top-0 z-10 -mx-1 mb-3 flex gap-1 bg-game-surface px-1 pb-2" role="tablist">
        {tabs.map((t) => (
          <button
            key={t}
            type="button"
            role="tab"
            aria-selected={tab === t}
            onClick={(e) => {
              onTab(t);
              e.currentTarget.parentElement?.parentElement?.scrollTo({ top: 0 });
            }}
            className={cx('h-10 flex-1 rounded-xl text-[13px] font-bold ring-1', tab === t ? 'bg-game-accent text-game-onAccent ring-game-accent' : 'bg-game-bg ring-game-line')}
          >
            {TAB_LABEL[t]}
          </button>
        ))}
      </div>

      {tab === 'move' &&
        (advice ? (
          <div className="space-y-4">
            <div className="rounded-2xl bg-game-accent/10 p-3 ring-2 ring-game-accent/60">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-serif text-xl">{advice.headline}</span>
                <Tiles kinds={advice.tiles} />
              </div>
              <p className="mt-1 text-sm leading-snug">{advice.why}</p>
            </div>
            {advice.notes.map((n, i) => (
              <NoteCard key={i} note={n} />
            ))}
            {advice.whatIf.length > 0 && (
              <Section title="If things were different" hint="Not for this turn. These are the times you’d do something else.">
                {advice.whatIf.map((n, i) => (
                  <NoteCard key={i} note={n} />
                ))}
              </Section>
            )}
            {advice.choices.length > 0 && (
              <Section title="Every choice, compared" hint="Best first. Fewer steps always wins; “helpful” (unseen tiles that move you closer) settles ties.">
                <ul className="space-y-1">
                  {advice.choices.map((c, i) => (
                    <li key={i} className={cx('flex items-center gap-2 rounded-xl px-2 py-1.5 ring-1', c.best ? 'bg-game-accent/10 ring-game-accent/60' : 'ring-game-line')}>
                      <span className="flex w-[64px] shrink-0 justify-center">{c.tiles.length ? <Tiles kinds={c.tiles} w={c.tiles.length > 1 ? 15 : 22} /> : <span className="text-lg text-game-muted">✋</span>}</span>
                      <span className="min-w-0 flex-1 text-[12px] leading-snug">
                        <b>
                          {c.label}
                          {c.best && ' ★'}
                        </b>
                        <br />
                        {c.result}
                      </span>
                    </li>
                  ))}
                </ul>
              </Section>
            )}
            <Section title="Your hand, sorted out" hint={advice.move.type === 'discard' ? 'How it looks after that throw.' : advice.move.type === 'claim' ? 'How it looks if you follow the coach.' : 'How it looks right now.'}>
              {advice.reading.map((n, i) => (
                <NoteCard key={i} note={n} />
              ))}
            </Section>
            <Section title="Bonus hands, right now" hint="Extra points if you win this way. Never required.">
              {goals.map((n, i) => (
                <NoteCard key={i} note={n} tone={n.title.includes('worth') || n.title.includes('reach') ? 'accent' : undefined} />
              ))}
            </Section>
          </div>
        ) : (
          <p className="text-sm text-game-muted">This hand is over. Deal a new one from Options, or read the Basics while you’re here.</p>
        ))}

      {tab === 'hands' && handsPage}

      {tab === 'table' && report && (
        <div className="space-y-4">
          {report.headline && <p className="rounded-xl bg-game-accent2/10 px-3 py-2 text-sm font-semibold ring-1 ring-game-accent2/40">👀 {report.headline}</p>}
          <NoteCard note={report.wall} />
          {report.news.length > 0 && (
            <Section title="What just happened">
              {report.news.map((n, i) => (
                <NoteCard key={i} note={n} />
              ))}
            </Section>
          )}
          <Section title="What each player is showing" hint="You can’t see their tiles, but their sets and throws give them away.">
            {report.players.map((p) => (
              <PlayerCard key={p.seat} player={p} />
            ))}
          </Section>
        </div>
      )}

      {(tab === 'tiles' || tab === 'basics') && (
        <div className="space-y-2">
          {(tab === 'tiles' ? TILE_GUIDE : BASICS).map((n, i) => (
            <NoteCard key={i} note={n} />
          ))}
        </div>
      )}
    </Sheet>
  );
}
