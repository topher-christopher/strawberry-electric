/**
 * The Christmas '26 countdown hanger (100×100): a tear-off calendar plaque on the wall. Its number is
 * live (days until Christmas), so it is always drawn in code — no art slot. The year is part of
 * every holiday item's id and name, so a later Christmas can add its own decor.
 */
import { useEffect, useState } from 'react';
import { daysUntilChristmas } from '@/config/seasons';
import { dayKey } from '@/utils/seededRandom';

const DISPLAY = 'Bungee, Impact, sans-serif';
const full = { width: '100%', height: '100%', display: 'block', overflow: 'visible' } as const;

/** Today's key, re-checked every minute so the plaque flips at midnight while the app is open. */
export function useToday(): string {
  const [today, setToday] = useState(() => dayKey());
  useEffect(() => {
    const t = window.setInterval(() => setToday((prev) => (prev === dayKey() ? prev : dayKey())), 60_000);
    return () => window.clearInterval(t);
  }, []);
  return today;
}

/** What the plaque and its tap bubble say for `days` to go. */
export function countdownLines(days: number): { big: string; small: string } {
  if (days === 0) return { big: 'MERRY', small: 'CHRISTMAS!' };
  return { big: String(days), small: days === 1 ? 'DAY TO GO' : 'DAYS TO GO' };
}

/** A calendar plaque on a nail: snow on top, holly in the corner, today's number in red. */
export function XmasCountdownHanger() {
  const days = daysUntilChristmas(useToday());
  const { big, small } = countdownLines(days);
  const today = days === 0;
  return (
    <svg viewBox="0 0 100 100" style={full}>
      {/* nail and cord */}
      <path d="M30 10 L50 3 L70 10" stroke="#8b6a3a" strokeWidth="1.600" fill="none" strokeLinejoin="round" />
      <circle cx="50" cy="3" r="2.200" fill="#c9ccd6" stroke="#6b6f7a" strokeWidth="0.800" />
      {/* card */}
      <rect x="12" y="14" width="76" height="76" rx="9" fill="#fff7e6" stroke="#b3261e" strokeWidth="2.400" />
      <path d="M12 23 Q12 14 21 14 H79 Q88 14 88 23 V37 H12 Z" fill="#c8372d" />
      {/* the title is fitted to the band and the holly sits outside it, so no letter is ever covered */}
      <text x="50" y="32" textAnchor="middle" fontFamily={DISPLAY} fontSize="9" fill="#fff4de" textLength="58" lengthAdjust="spacingAndGlyphs">
        CHRISTMAS
      </text>
      {/* rings */}
      {[30, 50, 70].map((x) => (
        <rect key={x} x={x - 1.600} y="9" width="3.200" height="10" rx="1.600" fill="#c9ccd6" stroke="#6b6f7a" strokeWidth="0.800" />
      ))}
      {/* the number */}
      <text x="50" y={today ? 62 : 70} textAnchor="middle" fontFamily={DISPLAY} fontSize={today ? 17 : big.length >= 3 ? 27 : 34} fill="#c8372d" stroke="#fff7e6" strokeWidth="0.600" paintOrder="stroke" textLength={today ? 56 : big.length >= 3 ? 46 : undefined} lengthAdjust="spacingAndGlyphs">
        {big}
      </text>
      <text x="50" y={today ? 80 : 83} textAnchor="middle" fontFamily={DISPLAY} fontSize={today ? 11 : 8} fill="#2f6b3a" letterSpacing="0.6" textLength={today ? 62 : undefined} lengthAdjust="spacingAndGlyphs">
        {small}
      </text>
      {/* snow cap */}
      <path d="M10 18 Q12 10 22 14 Q30 6 40 13 Q50 7 60 13 Q70 6 78 14 Q88 10 90 18 Q88 22 82 21 Q78 25 72 21 Q66 25 60 21 Q54 25 48 21 Q42 25 36 21 Q30 25 24 21 Q16 24 10 18 Z" fill="#fff" stroke="#d6e4ee" strokeWidth="0.800" strokeLinejoin="round" />
      {/* holly, tucked over the top-right corner */}
      <g transform="translate(5 -10)">
        <path d="M80 24 Q90 18 96 26 Q88 32 80 24 Z M80 24 Q84 36 94 36 Q92 26 80 24 Z" fill="#2f8f3a" stroke="#1d5a24" strokeWidth="1" strokeLinejoin="round" />
        <circle cx="80" cy="26" r="3.200" fill="#e0262f" />
        <circle cx="85" cy="29" r="3" fill="#e0262f" />
        <circle cx="78.500" cy="31" r="2.800" fill="#e0262f" />
        <circle cx="79" cy="24.800" r="0.900" fill="#fff" opacity="0.7" />
      </g>
    </svg>
  );
}
