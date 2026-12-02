/**
 * The Mario Kart poster (120×160): Waluigi and Shy Guy racing down Rainbow Road.
 * Drop `public/assets/room/posters/poster-mario-kart.png` (3:4) to replace it.
 */
import { Poster, DISPLAY, starPath } from './PostersArt';

const BANDS = ['#ff3b4f', '#ff9500', '#ffd23f', '#36c45a', '#2f9dff', '#9b5cff'];
const VANISH: [number, number] = [60, 62];

/** A front-on kart: two fat rear wheels, a body in the racer's colour, the driver's bust above. */
function Kart({ x, y, s, body, trim, children }: { x: number; y: number; s: number; body: string; trim: string; children: React.ReactNode }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <ellipse cx="0" cy="26" rx="30" ry="4" fill="#000" opacity="0.35" />
      {/* wheels */}
      <rect x="-31" y="6" width="12" height="20" rx="4" fill="#1d1a24" stroke="#000" strokeWidth="1" />
      <rect x="19" y="6" width="12" height="20" rx="4" fill="#1d1a24" stroke="#000" strokeWidth="1" />
      <path d="M-28 10 V22 M28 10 V22" stroke="#6b6f7a" strokeWidth="1.400" />
      {/* driver sits above the body */}
      {children}
      {/* body */}
      <path d="M-24 4 Q-26 -4 -14 -6 H14 Q26 -4 24 4 L28 18 Q0 26 -28 18 Z" fill={body} stroke={trim} strokeWidth="1.600" strokeLinejoin="round" />
      <path d="M-16 4 Q0 0 16 4" stroke="#fff" strokeWidth="2" fill="none" opacity="0.5" strokeLinecap="round" />
      <circle cx="-15" cy="14" r="3.400" fill="#fff4b0" stroke={trim} strokeWidth="1" />
      <circle cx="15" cy="14" r="3.400" fill="#fff4b0" stroke={trim} strokeWidth="1" />
      {/* steering wheel */}
      <ellipse cx="0" cy="-5" rx="7" ry="3" fill="none" stroke="#1d1a24" strokeWidth="2.200" />
    </g>
  );
}

export function MarioKartPoster() {
  return (
    <Poster>
      <defs>
        <linearGradient id="mk-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#120a3a" />
          <stop offset="1" stopColor="#4a1d8c" />
        </linearGradient>
      </defs>
      <rect width="120" height="160" fill="url(#mk-sky)" />
      {[[10, 40], [26, 54], [96, 38], [108, 58], [78, 52], [40, 36], [14, 70], [104, 76], [88, 66], [54, 46]].map(([x, y], i) => (
        <path key={i} d={starPath(x, y, 2.200 - (i % 3) * 0.5, 0.9, 4)} fill="#fff4b0" />
      ))}
      {/* the road runs off to the horizon in rainbow stripes */}
      {BANDS.map((c, i) => {
        const x0 = -30 + i * (180 / 6);
        const x1 = -30 + (i + 1) * (180 / 6);
        return <path key={c} d={`M${VANISH[0]} ${VANISH[1]} L${x0} 160 L${x1} 160 Z`} fill={c} />;
      })}
      {[-20, 8, 36, 64, 92].map((x) => (
        <path key={x} d={`M${VANISH[0]} ${VANISH[1]} L${x} 160`} stroke="#fff" strokeWidth="0.600" opacity="0.35" />
      ))}
      <path d="M0 62 H120" stroke="#9b5cff" strokeWidth="1.200" opacity="0.5" />
      {/* a peel in the road */}
      <g transform="translate(60 116) scale(0.9)">
        <path d="M-9 4 Q-16 2 -17 8 Q-10 12 -2 9 Z M9 4 Q16 2 17 8 Q10 12 2 9 Z" fill="#ffe033" stroke="#b88400" strokeWidth="1.200" strokeLinejoin="round" />
        <path d="M-4 -12 Q-7 3 -7 8 Q0 11 7 8 Q7 3 4 -12 Q0 -15 -4 -12 Z" fill="#ffe94d" stroke="#b88400" strokeWidth="1.200" strokeLinejoin="round" />
        <path d="M-4 -12 Q0 -21 4 -12 Q0 -15 -4 -12 Z" fill="#7a4a10" />
      </g>
      {/* Waluigi, left */}
      <Kart x={34} y={104} s={0.9} body="#6b2fa3" trim="#1a0730">
        <path d="M-13 -5 Q-14 -14 0 -15 Q14 -14 13 -5 Z" fill="#7a3cb8" stroke="#1a0730" strokeWidth="1.200" />
        <ellipse cx="0" cy="-27" rx="11" ry="12" fill="#f6c79d" stroke="#1a0730" strokeWidth="1.200" />
        <path d="M-13 -26 Q-14 -42 0 -42 Q14 -42 13 -26 Z" fill="#6b2fa3" stroke="#1a0730" strokeWidth="1.200" />
        <path d="M-17 -26 Q0 -34 17 -26 Q12 -22 0 -23 Q-12 -22 -17 -26 Z" fill="#4e1f7a" stroke="#1a0730" strokeWidth="1" />
        <circle cx="0" cy="-35" r="4.600" fill="#ffd400" stroke="#1a0730" strokeWidth="0.800" />
        <path d="M-2.400 -37.600 H2.800 V-35.600 H-0.400 V-31.400 H-2.400 Z" fill="#6b2fa3" />
        <ellipse cx="-4" cy="-24" rx="2.200" ry="2.800" fill="#fff" stroke="#1a0730" strokeWidth="0.600" />
        <ellipse cx="4" cy="-24" rx="2.200" ry="2.800" fill="#fff" stroke="#1a0730" strokeWidth="0.600" />
        <circle cx="-3.600" cy="-23.600" r="1" fill="#1a0730" />
        <circle cx="3.600" cy="-23.600" r="1" fill="#1a0730" />
        <path d="M-1.600 -24 Q3.600 -24.800 4.400 -19 Q4 -15 0 -15.600 Q-2 -19 -1.600 -24 Z" fill="#f4a3a8" stroke="#b85c64" strokeWidth="0.700" />
        <path d="M-9 -17 Q-4 -21 0 -17 Q4 -21 9 -17 Q4 -13 0 -15 Q-4 -13 -9 -17 Z" fill="#1a1a1a" />
      </Kart>
      {/* Shy Guy, right (a touch closer) */}
      <Kart x={88} y={120} s={1} body="#e8362d" trim="#7a1010">
        <path d="M-13 -5 Q-15 -16 0 -17 Q15 -16 13 -5 Z" fill="#d62828" stroke="#7a1010" strokeWidth="1.200" />
        <path d="M-14 -22 Q-18 -46 0 -48 Q18 -46 14 -22 Z" fill="#d62828" stroke="#7a1010" strokeWidth="1.200" strokeLinejoin="round" />
        <ellipse cx="0" cy="-30" rx="9" ry="12.500" fill="#f7f2e2" stroke="#2b2233" strokeWidth="1" />
        <ellipse cx="-3.400" cy="-34" rx="1.800" ry="3.600" fill="#1a1a1a" />
        <ellipse cx="3.400" cy="-34" rx="1.800" ry="3.600" fill="#1a1a1a" />
        <ellipse cx="0" cy="-24" rx="1.800" ry="2.400" fill="#1a1a1a" />
      </Kart>
      {/* titles */}
      <rect width="120" height="26" fill="#120a3a" opacity="0.85" />
      <text x="60" y="18.500" textAnchor="middle" fontFamily={DISPLAY} fontSize="13.500" fill="#ffd23f" stroke="#e8362d" strokeWidth="1.600" paintOrder="stroke" letterSpacing="0.6" transform="rotate(-2 60 16)">
        MARIO KART
      </text>
      <rect y="142" width="120" height="18" fill="#120a3a" opacity="0.85" />
      <text x="60" y="154" textAnchor="middle" fontFamily={DISPLAY} fontSize="6.600" fill="#fff4de" letterSpacing="1.200">
        SHY GUY × WALUIGI
      </text>
    </Poster>
  );
}
