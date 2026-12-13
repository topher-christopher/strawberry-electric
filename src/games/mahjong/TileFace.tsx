/**
 * Mahjong tiles: carved ivory faces with high-contrast suit art, drawn in SVG
 * (30×40). Drop-in art: the tile back, the 1 of Bamboo, the Red Dragon (a
 * Strawberry Electric bolt stamp) and the Flower tile. A small corner index
 * (3, E, ✿…) helps while learning.
 */
import type { CSSProperties } from 'react';
import { ArtSlot } from '@/components/ArtSlot';
import { EmblemGroup } from '@/components/fallbacks/Emblem';
import { artManifest } from '@/config/artManifest';
import { cx } from '@/utils/format';
import { kindOf, kindName, rankOf, suitOf } from './tiles';

const art = artManifest.games.mahjong;
const NUMERALS = ['一', '二', '三', '四', '五', '六', '七', '八', '九'];
const WINDS = ['東', '南', '西', '北'];
const WIND_INDEX = ['E', 'S', 'W', 'N'];
const DRAGON_INDEX = ['Rd', 'Gr', 'Wh'];

/** Where the pips sit for 1–9 (in a 30×40 face). */
const PIPS: [number, number][][] = [
  [[15, 20]],
  [[15, 11], [15, 29]],
  [[8, 9], [15, 20], [22, 31]],
  [[9, 11], [21, 11], [9, 29], [21, 29]],
  [[9, 10], [21, 10], [15, 20], [9, 30], [21, 30]],
  [[9, 9], [21, 9], [9, 20], [21, 20], [9, 31], [21, 31]],
  [[7, 8], [15, 11], [23, 14], [9, 24], [21, 24], [9, 33], [21, 33]],
  [[9, 7], [21, 7], [9, 15.5], [21, 15.5], [9, 24.5], [21, 24.5], [9, 33], [21, 33]],
  [[7, 9], [15, 9], [23, 9], [7, 20], [15, 20], [23, 20], [7, 31], [15, 31], [23, 31]],
];

function Dots({ n }: { n: number }) {
  const r = n === 1 ? 8 : n <= 4 ? 5 : n <= 6 ? 4.2 : 3.6;
  const colors = ['#1f6fb5', '#2e7d5b', '#c4302b'];
  return (
    <>
      {PIPS[n - 1].map(([x, y], i) => (
        <g key={i}>
          <circle cx={x} cy={y} r={r} fill={colors[(i + n) % 3]} />
          <circle cx={x} cy={y} r={r * 0.62} fill="#f6efd9" />
          <circle cx={x} cy={y} r={r * 0.32} fill={colors[(i + n + 1) % 3]} />
        </g>
      ))}
    </>
  );
}

function Stick({ x, y, color }: { x: number; y: number; color: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x="-2" y="-5.5" width="4" height="11" rx="1.8" fill={color} />
      <path d="M-2 0 H2" stroke="#f6efd9" strokeWidth="0.8" />
      <path d="M0 -4.5 V4.5" stroke="#ffffff" strokeOpacity="0.35" strokeWidth="0.6" />
    </g>
  );
}

function Bamboo({ n }: { n: number }) {
  return (
    <>
      {PIPS[n - 1].map(([x, y], i) => (
        <Stick key={i} x={x} y={y} color={i % 3 === 2 && n > 3 ? '#c4302b' : i % 2 ? '#1f6fb5' : '#2e7d5b'} />
      ))}
    </>
  );
}

/** 1 of Bamboo: traditionally a bird. */
function Bird() {
  return (
    <svg viewBox="0 0 30 40" style={{ width: '100%', height: '100%' }}>
      <path d="M8 26 C6 18 12 12 18 13 C23 14 25 19 23 23 C21 28 14 30 8 26 Z" fill="#2e7d5b" />
      <path d="M18 13 C19 8 23 6 26 8 C24 9 22 11 21 14 Z" fill="#c4302b" />
      <circle cx="21" cy="11" r="0.9" fill="#111" />
      <path d="M8 26 C4 28 3 32 5 36 C7 32 9 30 12 29 Z" fill="#1f6fb5" />
      <path d="M12 20 C14 22 17 22 19 20" stroke="#f6efd9" strokeWidth="0.8" fill="none" />
      <path d="M14 29 L13 34 M17 29 L18 34" stroke="#8a5a2b" strokeWidth="1" strokeLinecap="round" />
    </svg>
  );
}

function FlowerFace({ n }: { n: number }) {
  return (
    <svg viewBox="0 0 30 40" style={{ width: '100%', height: '100%' }}>
      <path d="M15 36 C15 28 12 24 8 22" stroke="#6b4423" strokeWidth="1.2" fill="none" />
      {[0, 72, 144, 216, 288].map((a) => (
        <ellipse key={a} cx="15" cy="13" rx="3.4" ry="5" fill="#f28fb3" transform={`rotate(${a} 15 18)`} />
      ))}
      <circle cx="15" cy="18" r="2.6" fill="#f3c94e" />
      <text x="25" y="37" textAnchor="middle" fontSize="7" fontWeight={800} fill="#c4302b" fontFamily="Georgia, serif">
        {n}
      </text>
    </svg>
  );
}

function Face({ kind }: { kind: number }) {
  const suit = suitOf(kind);
  if (suit === 'dots') return <Dots n={rankOf(kind)} />;
  if (suit === 'bamboo') return <Bamboo n={rankOf(kind)} />;
  if (suit === 'characters') {
    return (
      <>
        <text x="15" y="17" textAnchor="middle" fontSize="13" fontWeight={700} fill="#1f2a44" fontFamily='"Noto Serif SC", "Songti SC", "PingFang SC", serif'>
          {NUMERALS[rankOf(kind) - 1]}
        </text>
        <text x="15" y="34" textAnchor="middle" fontSize="13" fontWeight={700} fill="#c4302b" fontFamily='"Noto Serif SC", "Songti SC", "PingFang SC", serif'>
          萬
        </text>
      </>
    );
  }
  if (suit === 'winds') {
    return (
      <text x="15" y="28" textAnchor="middle" fontSize="19" fontWeight={700} fill="#1f2a44" fontFamily='"Noto Serif SC", "Songti SC", "PingFang SC", serif'>
        {WINDS[kind - 27]}
      </text>
    );
  }
  if (kind === 32) {
    return (
      <text x="15" y="28" textAnchor="middle" fontSize="19" fontWeight={700} fill="#2e7d5b" fontFamily='"Noto Serif SC", "Songti SC", "PingFang SC", serif'>
        發
      </text>
    );
  }
  // White Dragon: a blue frame.
  return <rect x="6" y="8" width="18" height="24" rx="2" fill="none" stroke="#1f6fb5" strokeWidth="2.2" strokeDasharray="4 1.6" />;
}

function cornerIndex(kind: number): string {
  const suit = suitOf(kind);
  if (suit === 'dots' || suit === 'bamboo' || suit === 'characters') return String(rankOf(kind));
  if (suit === 'winds') return WIND_INDEX[kind - 27];
  if (suit === 'dragons') return DRAGON_INDEX[kind - 31];
  if (suit === 'flowers') return '✿';
  return '';
}

export function MahjongTile({
  id,
  w,
  faceDown,
  dim,
  glow,
  hint,
  lifted,
  className,
  style,
}: {
  id: number;
  w: number;
  faceDown?: boolean;
  dim?: boolean;
  glow?: boolean;
  hint?: boolean;
  lifted?: boolean;
  className?: string;
  style?: CSSProperties;
}) {
  const h = w * (4 / 3);
  const depth = Math.max(2, w * 0.1);
  const kind = kindOf(id);
  const special = kind === 9 ? art.bamboo1 : kind === 31 ? art.dragonRed : kind >= 34 ? art.flowerTile : null;
  return (
    <span
      className={cx('relative inline-block shrink-0 select-none transition-transform duration-150', hint && 'animate-hint', className)}
      style={{ width: w, height: h + depth, transform: lifted ? `translateY(${-w * 0.25}px)` : undefined, opacity: dim ? 0.55 : 1, ...style }}
      aria-label={faceDown ? 'face-down tile' : kindName(kind)}
      role="img"
    >
      {/* the jade back showing under the ivory */}
      <span className="absolute inset-x-0 bottom-0 rounded-[18%]" style={{ top: depth, background: 'linear-gradient(#2e7d5b, #1d5a40)' }} />
      <span
        className="absolute inset-x-0 top-0 overflow-hidden rounded-[18%]"
        style={{
          height: h,
          background: faceDown ? undefined : 'linear-gradient(160deg, #fffdf4 0%, #f3ead2 100%)',
          boxShadow: glow ? '0 0 0 2px rgb(var(--g-accent)), 0 0 10px rgb(var(--g-accent) / 0.7)' : 'inset 0 0 0 1px rgba(0,0,0,0.12)',
        }}
      >
        {faceDown ? (
          <ArtSlot art={art.tileBack} fallback={<TileBack />} fill badge={false} />
        ) : special ? (
          <span className="absolute inset-[6%]">
            <ArtSlot art={special} fallback={kind === 9 ? <Bird /> : kind === 31 ? <RedDragon /> : <FlowerFace n={kind - 33} />} fit="contain" className="h-full w-full" badge={false} />
          </span>
        ) : (
          <svg viewBox="0 0 30 40" className="absolute inset-0 h-full w-full">
            <Face kind={kind} />
          </svg>
        )}
        {!faceDown && cornerIndex(kind) && w >= 22 && (
          <span className="absolute left-[7%] top-[3%] font-sans font-black leading-none text-[#1f2a44]/70" style={{ fontSize: Math.max(7, w * 0.22) }}>
            {cornerIndex(kind)}
          </span>
        )}
      </span>
    </span>
  );
}

/** Red Dragon: the Strawberry Electric emblem as a carved stamp. */
function RedDragon() {
  return (
    <svg viewBox="0 0 100 100" style={{ width: '100%', height: '100%' }}>
      <rect x="6" y="6" width="88" height="88" rx="10" fill="none" stroke="#c4302b" strokeWidth="5" />
      <EmblemGroup transform="translate(14 10) scale(0.72)" />
    </svg>
  );
}

function TileBack() {
  return (
    <svg viewBox="0 0 30 40" style={{ width: '100%', height: '100%' }}>
      <rect width="30" height="40" fill="#2e7d5b" />
      <rect x="3" y="3" width="24" height="34" rx="3" fill="none" stroke="#9fd8bd" strokeWidth="0.8" />
      <circle cx="15" cy="20" r="6" fill="none" stroke="#9fd8bd" strokeWidth="0.8" />
      <path d="M15 14 V26 M9 20 H21" stroke="#9fd8bd" strokeWidth="0.6" />
    </svg>
  );
}
