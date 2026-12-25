import { useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import { MiniGameShell } from '@/components/MiniGameShell';
import { ArtSlot } from '@/components/ArtSlot';
import { Segmented } from '@/components/ui/Controls';
import { toast } from '@/components/ui/Toast';
import { artManifest } from '@/config/artManifest';
import { useGameSession, type GameSession } from '@/games/useGameSession';
import { findHint, isComplete, smartPour, topRun } from '@/games/shared/sortCore';
import { useElementSize } from '@/hooks/useElementSize';
import { feedback } from '@/utils/feedback';
import { cx } from '@/utils/format';
import { drinkEngine, drinkFor, isTall, POUR_ALL, type DrinkDef, type DrinkMode, type DrinkOptions, type DrinkState } from './engine';
import { nextKind, oneDrink, pourCup, serve, tallHint, type TallMove } from './tall';

const art = artManifest.games['drink-sort'];

function StickerFallback() {
  return (
    <svg viewBox="0 0 40 40" className="h-full w-full">
      <circle cx="20" cy="20" r="18" fill="#fff8ee" stroke="#e2475f" strokeWidth="2.5" />
      <path d="M22 9l-8 13h6l-3 10 9-14h-6l2-9z" fill="#e2475f" />
    </svg>
  );
}

function CoasterFallback() {
  return (
    <svg viewBox="0 0 40 40" className="h-full w-full">
      <circle cx="20" cy="20" r="19" fill="#c98b5b" />
      <circle cx="20" cy="20" r="15" fill="none" stroke="#f6e3c9" strokeWidth="1.5" strokeDasharray="3 2" />
      <circle cx="20" cy="20" r="9" fill="#e2475f" opacity="0.85" />
    </svg>
  );
}

function layerFx(d: DrinkDef): CSSProperties {
  const sheen = 'linear-gradient(90deg, rgb(255 255 255 / 0.10) 0%, rgb(255 255 255 / 0.22) 18%, transparent 34%, transparent 78%, rgb(0 0 0 / 0.18) 100%)';
  switch (d.fx) {
    case 'cola':
      // Near-black cola: a crisp silver rim on top so it reads against the dark counter.
      return { backgroundImage: `${sheen}, linear-gradient(180deg, ${d.light}55 0 2px, transparent 2px)`, boxShadow: `inset 0 2px 0 ${d.light}, inset 0 0 0 1px rgb(213 217 225 / 0.28)` };
    case 'spark':
      return {
        backgroundImage: `${sheen}, radial-gradient(#ffc2d6 1px, transparent 1.6px), radial-gradient(${d.light} 1.2px, transparent 1.8px)`,
        backgroundSize: '100% 100%, 11px 13px, 9px 10px',
        backgroundPosition: '0 0, 0 0, 4px 5px',
      };
    case 'shimmer':
      return {
        backgroundImage: `${sheen}, linear-gradient(115deg, transparent 30%, rgb(255 255 255 / 0.5) 45%, transparent 58%)`,
        backgroundSize: '100% 100%, 260% 100%',
        animation: 'water-shimmer 3.6s linear infinite',
        opacity: 0.92,
      };
    case 'fizz':
    default:
      return { backgroundImage: sheen };
  }
}

const BUBBLE_COLOR: Record<DrinkDef['fx'], string | null> = { fizz: 'rgb(255 255 255 / 0.75)', cola: '#d5d9e1', spark: '#ffd166', shimmer: null };

function Tumbler({ items, resolve, capacity, width, selected, hinted, onTap, shake, complete, ratio = 2.05 }: { items: number[]; resolve: (k: number) => DrinkDef; capacity: number; width: number; selected: boolean; hinted: boolean; onTap: () => void; shake: number; complete: boolean; ratio?: number }) {
  const height = width * ratio;
  // Group contiguous layers so pours animate as one growing/shrinking block.
  const segments: { kind: number; count: number }[] = [];
  items.forEach((k) => {
    const last = segments[segments.length - 1];
    if (last && last.kind === k) last.count++;
    else segments.push({ kind: k, count: 1 });
  });
  const unit = 82 / capacity; // % of glass height usable for liquid
  const topDrink = items.length ? resolve(items[items.length - 1]) : null;

  return (
    <button
      type="button"
      onClick={onTap}
      aria-label={items.length ? `Tumbler: ${items.map((k) => resolve(k).name).reverse().join(', ')} (top first)` : 'Empty tumbler'}
      className={cx('relative flex flex-col items-center transition-transform duration-200', selected && '-translate-y-3')}
      style={{ width }}
    >
      <div key={shake} className={cx('relative', shake > 0 && 'animate-shake', hinted && 'animate-hint rounded-b-[18px] rounded-t-md')} style={{ width, height }}>
        {/* Glass */}
        <div
          className="absolute inset-0 overflow-hidden border-[2.5px] border-white/80 bg-white/25 shadow-[inset_0_0_10px_rgba(255,255,255,0.6),0_6px_10px_-6px_rgba(0,0,0,0.4)]"
          style={{ clipPath: 'polygon(0 0, 100% 0, 92% 100%, 8% 100%)', borderRadius: '6px 6px 18px 18px' }}
        >
          <div className="absolute inset-x-0 bottom-0 flex flex-col-reverse" style={{ height: '100%' }}>
            {segments.map((seg, i) => {
              const d = resolve(seg.kind);
              const bubble = BUBBLE_COLOR[d.fx];
              return (
                <div key={i} className="relative w-full overflow-hidden transition-[height] duration-300 ease-out" style={{ height: `${seg.count * unit}%`, backgroundColor: d.color, ...layerFx(d) }}>
                  {bubble &&
                    [15, 40, 65, 82].map((x, b) => (
                      <span
                        key={b}
                        className="absolute bottom-0 rounded-full"
                        style={{
                          left: `${x}%`,
                          width: d.fx === 'spark' && b % 2 ? 3 : 4,
                          height: d.fx === 'spark' && b % 2 ? 3 : 4,
                          background: d.fx === 'spark' && b % 2 ? '#ffc2d6' : bubble,
                          boxShadow: d.fx === 'spark' ? `0 0 4px ${bubble}` : undefined,
                          animation: `soda-rise ${1.6 + b * 0.35}s linear ${b * 0.4}s infinite`,
                        }}
                      />
                    ))}
                  {i < segments.length - 1 && <span className="absolute inset-x-0 top-0 h-px bg-black/20" />}
                </div>
              );
            })}
          </div>
          {/* Ice cubes on the surface */}
          {topDrink && (
            <div className="absolute inset-x-0 flex justify-center gap-1" style={{ bottom: `calc(${items.length * unit}% - 6px)` }}>
              <span className="h-2.5 w-2.5 rotate-12 rounded-[3px] bg-white/60 ring-1 ring-white/80" />
              <span className="h-2 w-2 -rotate-6 rounded-[3px] bg-white/50 ring-1 ring-white/70" />
            </div>
          )}
          {/* Glass shine */}
          <span className="absolute bottom-[8%] left-[12%] top-[6%] w-[10%] rounded-full bg-white/35" />
        </div>
        <div className="absolute right-[10%] top-[3%] w-[26%] rotate-12 opacity-95">
          <ArtSlot art={art.cupSticker} fallback={<StickerFallback />} badge={false} className="rounded-full" />
        </div>
        {complete && <span className="absolute -top-2 left-1/2 -translate-x-1/2 rounded-full bg-game-accent2 px-1.5 text-[10px] font-black text-game-bg animate-pop-in">✓</span>}
      </div>
      <div className="relative -mt-2 w-[118%]" style={{ height: width * 1.18 * 0.34 }}>
        <div className="absolute inset-x-0 top-0 origin-top" style={{ transform: 'scaleY(0.34)' }}>
          <ArtSlot art={art.coasterArt} fallback={<CoasterFallback />} badge={false} className="rounded-full" />
        </div>
      </div>
    </button>
  );
}

export default function DrinkSort() {
  const session = useGameSession(drinkEngine);
  const { state } = session;
  const [boardRef, board] = useElementSize<HTMLDivElement>();
  const [shake, setShake] = useState<Record<number, number>>({});
  const [lifted, setLifted] = useState<number | null>(null);
  const [hint, setHint] = useState<{ from: number; to: number } | null>(null);

  useEffect(() => setHint(null), [state]);

  const n = state.tubes.length;
  const perRow = n <= 4 ? n : Math.ceil(n / 2);
  const rows = Math.ceil(n / perRow);
  const tumblerW = Math.max(40, Math.min(76, Math.floor((board.width - 24 - (perRow - 1) * 14) / perRow), Math.floor((board.height - 70) / rows / 2.55)));

  const tap = (i: number) => {
    if (session.result) return;
    const res = smartPour(state, i, POUR_ALL);
    if (!res) {
      feedback('invalid');
      setShake((s) => ({ ...s, [i]: (s[i] ?? 0) + 1 }));
      return;
    }
    setLifted(i);
    window.setTimeout(() => setLifted((l) => (l === i ? null : l)), 220);
    feedback(isComplete(res.next.tubes[res.to], state.capacity) ? 'clear' : 'move');
    session.apply(res.next);
  };

  const onHint = () => {
    const h = findHint(state, POUR_ALL);
    if (h) {
      setHint(h);
      session.noteHint();
      feedback('tap');
    } else toast('No pours left — try Undo', { icon: 'bulb' });
  };

  const resolve = (k: number) => drinkFor(state, k);
  const switchMode = (mode: DrinkMode) => {
    if (mode === (state.mode ?? 'sort')) return;
    session.newGame({ options: { mode }, resumeIfSaved: true });
  };
  const modeSwitch = (
    <Segmented<DrinkMode>
      size="sm"
      value={state.mode ?? 'sort'}
      onChange={switchMode}
      className="bg-black/30"
      options={[
        { value: 'sort', label: 'Classic Sort' },
        { value: 'tall', label: 'Tall Order' },
      ]}
    />
  );
  if (isTall(state)) return <TallOrder session={session} modeSwitch={modeSwitch} />;
  const rowsOfTubes = Array.from({ length: rows }, (_, r) => state.tubes.map((t, i) => ({ t, i })).slice(r * perRow, (r + 1) * perRow));

  return (
    <MiniGameShell session={session} onHint={onHint} topSlot={modeSwitch}>
      <div className="flex h-full flex-col">
        {/* Menu board legend */}
        <div className="mx-3 mt-2 flex flex-wrap justify-center gap-x-3 gap-y-1 rounded-xl bg-black/40 px-3 py-1.5 text-[10.5px] font-semibold text-game-ink shadow-lift ring-1 ring-white/10 backdrop-blur-sm">
          {state.palette.map((p, k) => {
            const d = drinkFor(state, k);
            return (
              <span key={p} className="flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-full ring-1 ring-white/70" style={{ background: d.color, boxShadow: d.fx === 'cola' ? 'inset 0 1px 0 #d5d9e1' : undefined }} />
                {d.name}
              </span>
            );
          })}
        </div>
        <div ref={boardRef} className="flex min-h-0 flex-1 flex-col items-center justify-center gap-5 px-3 pb-4">
          {board.width > 0 &&
            rowsOfTubes.map((row, r) => (
              <div key={r} className="flex items-end justify-center gap-3.5">
                {row.map(({ t, i }) => (
                  <Tumbler
                    key={i}
                    items={t}
                    resolve={resolve}
                    capacity={state.capacity}
                    width={tumblerW}
                    selected={lifted === i}
                    hinted={hint?.from === i || hint?.to === i}
                    shake={shake[i] ?? 0}
                    complete={isComplete(t, state.capacity)}
                    onTap={() => tap(i)}
                  />
                ))}
              </div>
            ))}
          <p className="text-center text-xs text-game-muted">
            Tap a glass to Smart Pour its top drink{topRunHint(state.tubes)}
          </p>
        </div>
      </div>
    </MiniGameShell>
  );
}

function topRunHint(tubes: number[][]): string {
  const done = tubes.filter((t) => t.length === 4 && topRun(t) === 4).length;
  return done ? ` · ${done} order${done > 1 ? 's' : ''} up!` : '.';
}

/* ------------------------------------------------------------------ */
/* Tall Order (one drink since v1.11)                                  */
/* ------------------------------------------------------------------ */

/** The tall glass: a dashed outline of the drink it wants, filling in solid as it's poured. */
function TallBottle({ recipe, filled, resolve, width, height, glow, ready, shake, onTap }: { recipe: number[]; filled: number; resolve: (k: number) => DrinkDef; width: number; height: number; glow: boolean; ready: boolean; shake: number; onTap: () => void }) {
  const layers: { kind: number; from: number; count: number }[] = [];
  recipe.forEach((k, i) => {
    const last = layers[layers.length - 1];
    if (last && last.kind === k) last.count++;
    else layers.push({ kind: k, from: i, count: 1 });
  });
  const unit = 86 / recipe.length;
  return (
    <button type="button" key={shake} onClick={onTap} className={cx('relative flex flex-col items-center', shake > 0 && 'animate-shake')} style={{ width }} aria-label={`Tall glass: ${filled} of ${recipe.length} sips poured`}>
      {/* neck + cap */}
      <span className="block rounded-t-md bg-white/25 ring-2 ring-white/70" style={{ width: width * 0.34, height: height * 0.07 }} />
      <span className="-mt-px block bg-[#ff2a5f] shadow" style={{ width: width * 0.42, height: 6, borderRadius: 3 }} />
      <span className={cx('relative mt-1 block overflow-hidden border-[3px] border-white/80 bg-white/15 shadow-[inset_0_0_14px_rgba(255,255,255,0.5),0_10px_18px_-8px_rgba(0,0,0,0.5)] transition-shadow', glow && 'animate-hint', ready && 'ring-4 ring-game-accent')} style={{ width, height: height * 0.88, borderRadius: `${width * 0.28}px ${width * 0.28}px ${width * 0.18}px ${width * 0.18}px` }}>
        <span className="absolute inset-x-0 bottom-0 flex flex-col-reverse" style={{ height: '100%' }}>
          {layers.map((l, i) => {
            const d = resolve(l.kind);
            const poured = Math.max(0, Math.min(l.count, filled - l.from));
            const isNext = filled >= l.from && filled < l.from + l.count;
            return (
              <span key={i} className="relative block w-full" style={{ height: `${l.count * unit}%` }}>
                {/* what this layer will be */}
                <span className={cx('absolute inset-[2px] rounded-sm border-2 border-dashed', isNext && layers.length > 1 && 'animate-pulse-soft')} style={{ borderColor: d.color === '#111115' ? '#d5d9e1' : d.color, background: `${d.color}26` }} />
                {/* what's been poured so far */}
                <span className="absolute inset-x-0 bottom-0 transition-[height] duration-300 ease-out" style={{ height: `${(poured / l.count) * 100}%`, backgroundColor: d.color, ...layerFx(d) }} />
              </span>
            );
          })}
        </span>
        <span className="absolute bottom-[6%] left-[10%] top-[6%] w-[9%] rounded-full bg-white/30" />
        {/* sip marks */}
        <span className="absolute inset-y-0 right-0 flex w-[16%] flex-col-reverse" aria-hidden="true">
          {recipe.map((_, i) => (
            <span key={i} className="block border-t-2 border-white/45" style={{ height: `${unit}%` }} />
          ))}
        </span>
      </span>
    </button>
  );
}

function TallOrder({ session, modeSwitch }: { session: GameSession<DrinkState, DrinkOptions>; modeSwitch: ReactNode }) {
  const { state } = session;
  const order = state.order!;
  const [boardRef, board] = useElementSize<HTMLDivElement>();
  const [shake, setShake] = useState<Record<number, number>>({});
  // Tap a cup to pick it up, then tap where it goes.
  const [held, setHeld] = useState<number | null>(null);
  const [glassShake, setGlassShake] = useState(0);
  const [hint, setHint] = useState<TallMove | null>(null);
  useEffect(() => {
    setHint(null);
    setHeld(null);
  }, [state]);

  const resolve = (k: number) => drinkFor(state, k);
  const cups = state.tubes.map((t, i) => ({ t, i }));
  const leftN = Math.ceil(cups.length / 2);
  const left = cups.slice(0, leftN);
  const right = cups.slice(leftN);
  const bottleW = Math.round(Math.max(84, Math.min(132, board.width * 0.3)));
  const cupW = Math.floor(Math.max(36, Math.min(72, (board.width - bottleW - 48) / 2, (board.height - 24) / leftN / 2.1)));
  const bottleH = Math.max(220, Math.min(board.height - 40, bottleW * 4.4));
  const want = nextKind(state);
  const wantDrink = want !== undefined ? resolve(want) : null;

  const nope = (i: number) => {
    feedback('invalid');
    setShake((s) => ({ ...s, [i]: (s[i] ?? 0) + 1 }));
  };
  const onTop = (i: number) => state.tubes[i][state.tubes[i].length - 1];

  const tap = (i: number) => {
    if (session.result) return;
    if (held === null) {
      if (!state.tubes[i].length) return nope(i);
      setHeld(i);
      feedback('select');
      return;
    }
    if (held === i) {
      setHeld(null);
      feedback('tap');
      return;
    }
    const next = pourCup(state, held, i);
    if (next) {
      feedback('move');
      session.apply(next);
      return;
    }
    // Not a pour: pick this cup up instead.
    nope(i);
    setHeld(state.tubes[i].length ? i : null);
  };

  const tapGlass = () => {
    if (session.result || want === undefined) return;
    // With nothing in hand, any cup that has the drink on top will do.
    const from = held ?? state.tubes.findIndex((t) => t.length > 0 && t[t.length - 1] === want);
    const next = from >= 0 ? serve(state, from) : null;
    if (!next) {
      feedback('invalid');
      setGlassShake((n) => n + 1);
      toast(`This glass only takes ${resolve(want).name}`, { icon: 'info' });
      return;
    }
    feedback('clear');
    session.apply(next);
  };

  const onHint = () => {
    const h = tallHint(state);
    if (h) {
      setHint(h);
      session.noteHint();
      feedback('tap');
    } else toast('This order is stuck. Try Undo', { icon: 'bulb' });
  };

  const column = (list: { t: number[]; i: number }[]) => (
    <div className="flex flex-col items-center justify-center gap-2">
      {list.map(({ t, i }) => (
        <Tumbler
          key={i}
          items={t}
          resolve={resolve}
          capacity={state.capacity}
          width={cupW}
          ratio={1.5}
          selected={held === i}
          hinted={hint !== null && (hint.from === i || (hint.kind === 'pour' && hint.to === i))}
          shake={shake[i] ?? 0}
          complete={false}
          onTap={() => tap(i)}
        />
      ))}
    </div>
  );

  return (
    <MiniGameShell session={session} onHint={onHint} topSlot={modeSwitch}>
      <div className="flex h-full flex-col">
        <div className="mx-3 mt-2 flex items-center justify-center gap-2 rounded-xl bg-black/40 px-3 py-1.5 text-[12px] font-semibold text-game-ink shadow-lift ring-1 ring-white/10 backdrop-blur-sm">
          {wantDrink ? (
            <>
              <span className="text-game-muted">{oneDrink(state) ? 'Fill the glass with' : 'Next for the glass:'}</span>
              <span className="h-3 w-3 rounded-full ring-1 ring-white/70" style={{ background: wantDrink.color, boxShadow: wantDrink.fx === 'cola' ? 'inset 0 1px 0 #d5d9e1' : undefined }} />
              {wantDrink.name}
            </>
          ) : (
            'Order up!'
          )}
          <span className="ml-auto tabular-nums text-game-muted">
            {order.filled}/{order.recipe.length}
          </span>
        </div>
        <div ref={boardRef} className="flex min-h-0 flex-1 items-center justify-center gap-4 px-3 pb-3 pt-2">
          {board.width > 0 && (
            <>
              {column(left)}
              <TallBottle recipe={order.recipe} filled={order.filled} resolve={resolve} width={bottleW} height={bottleH} glow={hint?.kind === 'serve'} ready={held !== null && onTop(held) === want} shake={glassShake} onTap={tapGlass} />
              {column(right)}
            </>
          )}
        </div>
        <p className="pb-2 text-center text-[13px] text-game-muted">{held === null ? 'Tap a cup to pick it up.' : `Now tap another cup${onTop(held) === want ? ', or the tall glass' : ' to pour it in'}.`}</p>
      </div>
    </MiniGameShell>
  );
}
