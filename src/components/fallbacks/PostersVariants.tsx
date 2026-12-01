/**
 * Second (third, fourth…) designs for poster families, plus the New Year
 * poster (120×160). Drop real art into `public/assets/room/posters/<id>.png`.
 */
import { Poster, DISPLAY, starPath } from './PostersArt';
import { SERIF } from './PostersTravel';

/* ------------------------------------------------------------------ */
/* Sleepy Monk Coffee                                                  */
/* ------------------------------------------------------------------ */

export function SleepyMonkPoster() {
  return (
    <Poster>
      <rect width="120" height="160" fill="#e9d7b4" />
      <circle cx="60" cy="86" r="45" fill="#c8793a" />
      <text x="60" y="22" textAnchor="middle" fontFamily={DISPLAY} fontSize="11.5" fill="#4a2a14">
        SLEEPY MONK
      </text>
      {/* hooded monk, dozing over his cup */}
      <path d="M24 128 Q24 90 44 80 Q36 44 60 40 Q84 44 76 80 Q96 90 96 128 Z" fill="#6b4428" stroke="#3a2010" strokeWidth="1.4" />
      <ellipse cx="60" cy="66" rx="14" ry="17" fill="#e8b48c" />
      <path d="M50 64 q4 4 8 0 M62 64 q4 4 8 0" stroke="#3a2010" strokeWidth="1.6" fill="none" strokeLinecap="round" />
      <path d="M55 75 q5 3 10 0" stroke="#3a2010" strokeWidth="1.3" fill="none" strokeLinecap="round" />
      <path d="M46 102 H74 L71 122 Q60 128 49 122 Z" fill="#fff4de" stroke="#3a2010" strokeWidth="1.2" />
      <path d="M74 106 q10 2 4 10 l-5 -1" fill="none" stroke="#3a2010" strokeWidth="2" />
      <ellipse cx="46" cy="114" rx="7" ry="6" fill="#e8b48c" />
      <ellipse cx="74" cy="116" rx="7" ry="6" fill="#e8b48c" />
      <path d="M55 98 q-4 -6 0 -10 q4 -4 0 -9 M66 98 q-4 -6 0 -10" stroke="#fff4de" strokeWidth="1.6" fill="none" strokeLinecap="round" />
      <g fill="#4a2a14" fontFamily={DISPLAY}>
        <text x="88" y="52" fontSize="12">z</text>
        <text x="98" y="42" fontSize="9">z</text>
        <text x="106" y="34" fontSize="7">z</text>
      </g>
      <rect y="132" width="120" height="28" fill="#4a2a14" />
      <text x="60" y="146" textAnchor="middle" fontFamily={SERIF} fontSize="11" fill="#fff4de">
        Coffee Roasters
      </text>
      <text x="60" y="155" textAnchor="middle" fontFamily={DISPLAY} fontSize="5" fill="#e9b268" letterSpacing="1.6">
        CANNON BEACH, OR
      </text>
    </Poster>
  );
}

/** An old monastery arch, with a monk offering a mug right under the name. */
export function MonkRoastPoster() {
  // Stones of the rounded arch, then the two pillars.
  const voussoirs = Array.from({ length: 9 }, (_, i) => {
    const a0 = Math.PI + (i / 9) * Math.PI;
    const a1 = Math.PI + ((i + 1) / 9) * Math.PI;
    const at = (r: number, a: number) => `${(60 + r * Math.cos(a)).toFixed(1)} ${(62 + r * Math.sin(a)).toFixed(1)}`;
    return `M${at(40, a0)} L${at(56, a0)} A56 56 0 0 1 ${at(56, a1)} L${at(40, a1)} A40 40 0 0 0 ${at(40, a0)} Z`;
  });
  const shades = ['#c9a876', '#b8935f', '#d6b888', '#a98455'];
  return (
    <Poster>
      <rect width="120" height="160" fill="#7a5a3c" />
      {/* the warm room seen through the arch */}
      <path d="M20 138 V62 A40 40 0 0 1 100 62 V138 Z" fill="#3a2415" />
      <path d="M26 138 V64 A34 34 0 0 1 94 64 V138 Z" fill="#4d311c" />
      <circle cx="74" cy="92" r="26" fill="#ffb55c" opacity="0.18" />
      {voussoirs.map((d, i) => (
        <path key={i} d={d} fill={shades[i % shades.length]} stroke="#5c4226" strokeWidth="1" />
      ))}
      {[0, 1, 2, 3, 4].map((i) => (
        <g key={i} stroke="#5c4226" strokeWidth="1">
          <rect x="4" y={62 + i * 15.200} width="16" height="15.200" fill={shades[(i + 1) % shades.length]} />
          <rect x="100" y={62 + i * 15.200} width="16" height="15.200" fill={shades[(i + 2) % shades.length]} />
        </g>
      ))}
      <path d="M8 70 l5 6 l-2 6 M106 108 l6 4 M12 120 l4 -3" stroke="#6b4c2c" strokeWidth="0.800" fill="none" />
      {/* flagstones */}
      <rect y="138" width="120" height="22" fill="#8a6a46" />
      <path d="M0 146 H120 M22 138 V146 M58 138 V146 M96 138 V146 M40 146 V160 M82 146 V160" stroke="#5c4226" strokeWidth="1" />
      {/* name, centred under the arch */}
      <g fontFamily={DISPLAY} textAnchor="middle" fill="#f6e3bc" stroke="#2b190c" strokeWidth="2" paintOrder="stroke">
        <text x="60" y="52" fontSize="12.500">
          SLEEPY
        </text>
        <text x="60" y="67" fontSize="14">
          MONK
        </text>
      </g>
      {/* the monk, standing at the left of the arch */}
      <g stroke="#20120a" strokeWidth="1.200" strokeLinejoin="round">
        <path d="M22 139 L25 104 Q27 92 34 90 Q43 92 45 104 L49 139 Z" fill="#8a5c36" />
        <path d="M23 90 Q22 70 35 68 Q48 70 46 90 Q40 98 35 98 Q28 97 23 90 Z" fill="#6f4626" />
        <ellipse cx="36" cy="84" rx="7.600" ry="9" fill="#e8b48c" />
        {/* outstretched arm and open hand */}
        <path d="M38 101 Q48 101 55 106 L56 115 Q46 116 36 112 Z" fill="#7d5230" />
        <path d="M54 107 Q60 106 68 109 Q66 115 57 114 Z" fill="#e8b48c" />
      </g>
      <path d="M31.500 83 q2.300 2.200 4.600 0 M38 83 q2.300 2.200 4.600 0" stroke="#20120a" strokeWidth="1" fill="none" strokeLinecap="round" />
      <path d="M34 89.500 q2.600 1.800 5.200 0" stroke="#20120a" strokeWidth="0.900" fill="none" strokeLinecap="round" />
      <path d="M28 114 Q35 119 44 115 M35 119 l-1 10 M37 119 l3 9" stroke="#e9d7b4" strokeWidth="1.400" fill="none" strokeLinecap="round" />
      {/* the mug in his hand, directly under the name */}
      <path d="M52 92 H69 L68 107 Q60.500 111 53 107 Z" fill="#fbf3e2" stroke="#20120a" strokeWidth="1.200" />
      <path d="M69 95 Q76 96 73 102 Q71 104 68.500 103" fill="none" stroke="#20120a" strokeWidth="2.200" />
      <ellipse cx="60.500" cy="92.500" rx="8.500" ry="2" fill="#5a3418" />
      <path d="M57 88 q-3.500 -4 0 -7.500 q3 -3 0.500 -6 M65 88 q-3.500 -4 0 -7.500" stroke="#fff4de" strokeWidth="1.400" fill="none" strokeLinecap="round" opacity="0.85" />
      <text x="60" y="155.500" textAnchor="middle" fontFamily={SERIF} fontSize="9" fill="#fff4de">
        coffee roasters
      </text>
    </Poster>
  );
}

/* ------------------------------------------------------------------ */

export function TillamookScoopPoster() {
  return (
    <Poster>
      <rect width="120" height="160" fill="#ffd9e4" />
      <rect width="120" height="40" fill="#14325c" />
      <text x="60" y="26" textAnchor="middle" fontFamily={SERIF} fontSize="21" fill="#fff">
        Tillamook
      </text>
      <path d="M40 98 L60 144 L80 98 Z" fill="#d99a4e" stroke="#8a5a1e" strokeWidth="1.2" />
      <path d="M45 104 L68 126 M53 100 L73 116 M75 104 L52 126 M67 100 L47 116" stroke="#8a5a1e" strokeWidth="0.9" />
      <circle cx="46" cy="90" r="17" fill="#fff0c8" />
      <circle cx="74" cy="90" r="17" fill="#e2567a" />
      <circle cx="60" cy="68" r="19" fill="#8a5a34" />
      <path d="M30 96 q6 12 12 2 q8 14 18 2 q8 12 18 0 q8 8 12 -4 L88 90 H32 Z" fill="#fff0c8" opacity="0.7" />
      {[[52, 62], [66, 58], [70, 74], [56, 76], [40, 86], [82, 86], [74, 100]].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="1.8" fill={i < 4 ? '#3a2010' : '#fff'} />
      ))}
      <text x="60" y="155" textAnchor="middle" fontFamily={DISPLAY} fontSize="9" fill="#14325c" letterSpacing="2">
        ICE CREAM
      </text>
    </Poster>
  );
}

export function WaluigiTimePoster() {
  return (
    <Poster>
      <rect width="120" height="160" fill="#ffd400" />
      {Array.from({ length: 14 }, (_, i) => {
        const a = (i / 14) * Math.PI * 2;
        return <path key={i} d={`M60 80 L${60 + 130 * Math.cos(a)} ${80 + 130 * Math.sin(a)} L${60 + 130 * Math.cos(a + 0.2)} ${80 + 130 * Math.sin(a + 0.2)} Z`} fill="#5b2392" />;
      })}
      <circle cx="60" cy="76" r="32" fill="#2b0f45" stroke="#ffd400" strokeWidth="3" />
      <path d="M48 60 H74 V69 H58 V94 H48 Z" fill="#ffd400" />
      <path d="M26 104 Q42 94 60 105 Q78 94 94 104 Q106 102 108 92 Q112 114 92 118 Q74 124 60 112 Q46 124 28 118 Q8 114 12 92 Q14 102 26 104 Z" fill="#14070f" stroke="#ffd400" strokeWidth="1.4" />
      <text x="58" y="30" textAnchor="middle" fontFamily={DISPLAY} fontSize="18" fill="#ffd400" stroke="#2b0f45" strokeWidth="3" paintOrder="stroke" transform="rotate(-6 60 26)">
        WALUIGI
      </text>
      <text x="62" y="148" textAnchor="middle" fontFamily={DISPLAY} fontSize="24" fill="#fff" stroke="#2b0f45" strokeWidth="3.4" paintOrder="stroke" transform="rotate(5 60 142)">
        TIME!
      </text>
    </Poster>
  );
}

export function JurassicAmberPoster({ u }: { u: string }) {
  return (
    <Poster>
      <defs>
        <radialGradient id={`${u}-am`} cx="0.4" cy="0.35" r="0.75">
          <stop offset="0" stopColor="#ffe28a" />
          <stop offset="0.55" stopColor="#f29a1f" />
          <stop offset="1" stopColor="#8a3a05" />
        </radialGradient>
      </defs>
      <rect width="120" height="160" fill="#140b07" />
      <path d="M60 30 C88 32 100 58 96 86 C92 114 76 126 56 122 C32 118 22 96 26 70 C30 46 40 29 60 30 Z" fill={`url(#${u}-am)`} stroke="#ffb347" strokeWidth="1.4" />
      <path d="M42 48 Q52 38 64 40" stroke="#fff6d0" strokeWidth="3" fill="none" strokeLinecap="round" opacity="0.75" />
      {/* the trapped mosquito */}
      <g stroke="#2b1304" strokeWidth="1.3" fill="none" strokeLinecap="round">
        <path d="M56 72 L42 62 L36 68 M58 80 L42 82 L34 94 M62 86 L52 98 L50 110 M66 72 L78 60 L86 62 M68 80 L82 82 L88 92 M66 88 L74 100 L82 104 M56 68 L46 52" />
      </g>
      <ellipse cx="64" cy="82" rx="5.4" ry="13" fill="#2b1304" transform="rotate(-24 64 82)" />
      <circle cx="57" cy="68" r="4.4" fill="#2b1304" />
      <path d="M62 76 Q82 56 90 70 Q80 80 64 80 Z" fill="#fff" opacity="0.35" stroke="#2b1304" strokeWidth="0.6" />
      <text x="60" y="19" textAnchor="middle" fontFamily={DISPLAY} fontSize="8" fill="#ffb347" letterSpacing="2.4">
        ISLA NUBLAR
      </text>
      <text x="60" y="142" textAnchor="middle" fontFamily={DISPLAY} fontSize="13" fill="#ffcf33" stroke="#7a1d0c" strokeWidth="1" paintOrder="stroke">
        JURASSIC
      </text>
      <text x="60" y="155.5" textAnchor="middle" fontFamily={DISPLAY} fontSize="11" fill="#ffcf33" stroke="#7a1d0c" strokeWidth="1" paintOrder="stroke" letterSpacing="3">
        PARK
      </text>
    </Poster>
  );
}

/* ------------------------------------------------------------------ */
/* The rest of the saga                                                */
/* ------------------------------------------------------------------ */

function SagaTitle({ title }: { title: string }) {
  return (
    <text x="60" y="146" textAnchor="middle" fontFamily={SERIF} fontSize={title.length > 9 ? 16 : 22} fill="#f4f1ee" letterSpacing="0.5">
      {title}
    </text>
  );
}

export function NewMoonPoster() {
  return (
    <Poster>
      <rect width="120" height="160" fill="#07070a" />
      <path d="M60 118 Q58 134 50 140" stroke="#3f6b3a" strokeWidth="3" fill="none" strokeLinecap="round" />
      {/* ruffled white tulip with red-edged petals */}
      <path d="M60 36 C76 48 94 52 88 78 C96 94 80 114 60 118 C40 114 24 94 32 78 C26 52 44 48 60 36 Z" fill="#f4eef0" />
      <path d="M60 36 C50 58 44 80 60 118 C76 80 70 58 60 36 Z" fill="#fff" stroke="#c9b8bc" strokeWidth="0.8" />
      <path d="M32 78 C44 70 50 96 60 118 M88 78 C76 70 70 96 60 118" stroke="#c9b8bc" strokeWidth="1" fill="none" />
      <path d="M60 36 C66 44 70 44 74 48 C68 56 66 48 60 36 Z M88 78 C84 66 90 66 87 58 C96 66 94 76 88 78 Z M32 78 C28 64 36 62 34 56 C26 64 26 74 32 78 Z M60 118 C70 106 78 112 86 96 C86 110 74 116 60 118 Z" fill="#b30f1f" />
      <path d="M48 88 q4 12 12 22" stroke="#b30f1f" strokeWidth="2" fill="none" opacity="0.7" />
      {/* a fallen petal */}
      <path d="M92 118 q14 -4 12 10 q-14 4 -12 -10 Z" fill="#b30f1f" />
      <SagaTitle title="new moon" />
    </Poster>
  );
}

export function EclipsePoster() {
  return (
    <Poster>
      <rect width="120" height="160" fill="#07070a" />
      {/* a torn red satin ribbon */}
      <path d="M-4 62 C22 40 40 90 62 70 L58 78 L66 76 L60 84 C40 104 20 66 -4 86 Z" fill="#b30f1f" />
      <path d="M-4 66 C22 48 40 92 60 74" stroke="#ff6a6a" strokeWidth="3" fill="none" opacity="0.65" />
      <path d="M124 52 C100 40 86 96 68 82 L72 74 L64 76 L70 68 C88 50 104 28 124 36 Z" fill="#8f0a18" />
      <path d="M124 41 C104 36 90 70 72 74" stroke="#ff6a6a" strokeWidth="2.4" fill="none" opacity="0.6" />
      <path d="M62 78 q4 6 2 12 M66 74 q8 4 10 12 M60 82 q-6 6 -5 14" stroke="#b30f1f" strokeWidth="0.9" fill="none" />
      <circle cx="60" cy="26" r="9" fill="#f4f1ee" opacity="0.9" />
      <circle cx="64" cy="24" r="8.6" fill="#07070a" />
      <SagaTitle title="eclipse" />
    </Poster>
  );
}

export function BreakingDawnPoster() {
  return (
    <Poster>
      <rect width="120" height="160" fill="#07070a" />
      <path d="M0 100 L120 90 V128 L0 140 Z" fill="#2a0a0e" />
      {[0, 1, 2, 3, 4].map((i) => (
        <path key={i} d={`M${i * 26} 100 l13 -1 l-4 34 l-15 1.500 Z`} fill="#4a1018" />
      ))}
      {/* white queen */}
      <path d="M36 112 H66 L62 104 Q54 86 58 62 H44 Q48 86 40 104 Z" fill="#f4f1ee" />
      <rect x="40" y="56" width="22" height="7" rx="2" fill="#f4f1ee" />
      <path d="M40 56 L36 36 L45 46 L51 30 L57 46 L66 36 L62 56 Z" fill="#f4f1ee" />
      <circle cx="51" cy="28" r="3" fill="#f4f1ee" />
      <rect x="32" y="112" width="38" height="8" rx="2" fill="#d9d4d0" />
      <path d="M46 66 Q50 84 44 104" stroke="#c9c2be" strokeWidth="2" fill="none" />
      {/* red pawn */}
      <circle cx="90" cy="84" r="8" fill="#b30f1f" />
      <path d="M82 112 Q88 102 86 92 H94 Q92 102 98 112 Z" fill="#b30f1f" />
      <rect x="78" y="111" width="24" height="7" rx="2" fill="#8f0a18" />
      <circle cx="87" cy="81" r="2" fill="#ff8a8a" />
      <SagaTitle title="breaking dawn" />
    </Poster>
  );
}

/* ------------------------------------------------------------------ */
/* New York                                                            */
/* ------------------------------------------------------------------ */

export function BrooklynPoster({ u }: { u: string }) {
  return (
    <Poster>
      <defs>
        <linearGradient id={`${u}-bk`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2f3a6e" />
          <stop offset="0.65" stopColor="#f08a5a" />
          <stop offset="1" stopColor="#ffd28a" />
        </linearGradient>
      </defs>
      <rect width="120" height="160" fill={`url(#${u}-bk)`} />
      <path d="M0 118 V102 H8 V90 H16 V106 H24 V96 H30 V118 Z M90 118 V94 H98 V84 H104 V100 H112 V92 H120 V118 Z" fill="#33224a" />
      {/* cables */}
      <path d="M-10 92 Q18 84 40 46 Q60 102 80 46 Q102 84 130 92" fill="none" stroke="#2a1c1c" strokeWidth="1.6" />
      {Array.from({ length: 21 }, (_, i) => {
        const x = i * 6;
        const y = x < 40 ? 92 - ((x + 10) / 50) ** 2 * 46 : x > 80 ? 92 - ((130 - x) / 50) ** 2 * 46 : 46 + (1 - ((x - 60) / 20) ** 2) * 28;
        return <path key={i} d={`M${x} ${y} V108`} stroke="#2a1c1c" strokeWidth="0.5" />;
      })}
      {/* stone towers with pointed arches */}
      {[40, 80].map((x) => (
        <g key={x}>
          <path d={`M${x - 11} 124 L${x - 9} 44 H${x + 9} L${x + 11} 124 Z`} fill="#8a5a48" stroke="#3a1c14" strokeWidth="1" />
          <rect x={x - 11} y="40" width="22" height="5" fill="#a87058" stroke="#3a1c14" strokeWidth="0.8" />
          {[-4.6, 4.6].map((dx) => (
            <path key={dx} d={`M${x + dx - 3} 104 V68 Q${x + dx} 54 ${x + dx + 3} 68 V104 Z`} fill="#f08a5a" />
          ))}
        </g>
      ))}
      <rect y="106" width="120" height="5" fill="#2a1c1c" />
      <rect y="124" width="120" height="36" fill="#26365c" />
      <path d="M12 128 h22 M70 129 h30" stroke="#f08a5a" strokeWidth="1.2" />
      <text x="60" y="147" textAnchor="middle" fontFamily={DISPLAY} fontSize="15" fill="#ffd28a">
        BROOKLYN
      </text>
      <text x="60" y="156" textAnchor="middle" fontFamily={SERIF} fontSize="7.4" fill="#fff4de" letterSpacing="3">
        NEW YORK
      </text>
    </Poster>
  );
}

export function LindustriePoster() {
  return (
    <Poster>
      <rect width="120" height="160" fill="#f4efe2" />
      {Array.from({ length: 64 }, (_, i) => (Math.floor(i / 8) + (i % 8)) % 2 === 0 && <rect key={i} x={(i % 8) * 15} y={36 + Math.floor(i / 8) * 13} width="15" height="13" fill="#c8372d" opacity="0.18" />)}
      <rect width="120" height="34" fill="#1d1a18" />
      <text x="60" y="22" textAnchor="middle" fontFamily={DISPLAY} fontSize="10.5" fill="#f4efe2" textLength="104" lengthAdjust="spacingAndGlyphs">
        L&apos;INDUSTRIE
      </text>
      {/* the slice */}
      <path d="M22 52 Q60 40 98 52 L60 130 Z" fill="#f2b63c" stroke="#a8661e" strokeWidth="1.2" strokeLinejoin="round" />
      <path d="M20 52 Q60 36 100 52 Q101 60 96 61 Q60 47 24 61 Q19 60 20 52 Z" fill="#c9823a" stroke="#7a4a18" strokeWidth="1.2" />
      <path d="M31 64 Q60 54 89 64 L60 120 Z" fill="#e2573a" opacity="0.65" />
      {[[48, 70, 9], [72, 74, 8], [58, 94, 8], [66, 56, 5]].map(([x, y, r], i) => (
        <ellipse key={i} cx={x} cy={y} rx={r} ry={r * 0.72} fill="#fffaf0" stroke="#e0d4b8" strokeWidth="0.7" />
      ))}
      {[[60, 74, 30], [48, 88, -40], [70, 90, 70], [60, 108, 10]].map(([x, y, r], i) => (
        <path key={i} d="M-6 0 Q0 -6 6 0 Q0 6 -6 0 Z M-6 0 H6" fill="#3f8a3c" stroke="#1d5a24" strokeWidth="0.6" transform={`translate(${x} ${y}) rotate(${r})`} />
      ))}
      <rect y="136" width="120" height="24" fill="#1d1a18" />
      <text x="60" y="148" textAnchor="middle" fontFamily={SERIF} fontSize="10" fill="#f4efe2">
        Pizzeria
      </text>
      <text x="60" y="156.5" textAnchor="middle" fontFamily={DISPLAY} fontSize="5.4" fill="#f2b63c" letterSpacing="2">
        WILLIAMSBURG
      </text>
    </Poster>
  );
}

/* ------------------------------------------------------------------ */

export function NewYearPoster() {
  const bursts: [number, number, number, string][] = [
    [30, 38, 18, '#ffd166'],
    [90, 56, 22, '#ff5ea8'],
    [46, 80, 12, '#5fe4ff'],
    [98, 22, 10, '#b98cff'],
  ];
  return (
    <Poster>
      <rect width="120" height="160" fill="#0a1030" />
      {bursts.map(([x, y, r, c]) => (
        <g key={`${x}-${y}`} stroke={c} strokeWidth="1.8" strokeLinecap="round">
          {Array.from({ length: 12 }, (_, i) => {
            const a = (i / 12) * Math.PI * 2;
            return <path key={i} d={`M${x + r * 0.35 * Math.cos(a)} ${y + r * 0.35 * Math.sin(a)} L${x + r * Math.cos(a)} ${y + r * Math.sin(a)}`} />;
          })}
          <circle cx={x} cy={y} r="1.6" fill="#fff" stroke="none" />
        </g>
      ))}
      <text x="60" y="104" textAnchor="middle" fontFamily={SERIF} fontSize="17" fill="#fff4de">
        hello
      </text>
      <text x="60" y="137" textAnchor="middle" fontFamily={DISPLAY} fontSize="34" fill="#ffd166" stroke="#7a3d00" strokeWidth="1.6" paintOrder="stroke" textLength="100" lengthAdjust="spacingAndGlyphs">
        2027
      </text>
      <path d={starPath(18, 148, 4, 1.8)} fill="#fff4de" />
      <path d={starPath(102, 148, 4, 1.8)} fill="#fff4de" />
      <text x="60" y="152" textAnchor="middle" fontFamily={DISPLAY} fontSize="5.6" fill="#9fb8ff" letterSpacing="2">
        HAPPY NEW YEAR
      </text>
    </Poster>
  );
}

/* ------------------------------------------------------------------ */

export function MtBachelorPoster({ u }: { u: string }) {
  const pine = (x: number, y: number, h: number, fill: string) => (
    <path key={`${x}-${y}`} d={`M${x} ${y - h} L${x + h * 0.3} ${y - h * 0.58} H${x + h * 0.14} L${x + h * 0.42} ${y - h * 0.22} H${x + h * 0.22} L${x + h * 0.52} ${y} H${x - h * 0.52} L${x - h * 0.22} ${y - h * 0.22} H${x - h * 0.42} L${x - h * 0.14} ${y - h * 0.58} H${x - h * 0.3} Z`} fill={fill} />
  );
  return (
    <Poster>
      <defs>
        <linearGradient id={`${u}-mb`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1d4f9a" />
          <stop offset="0.75" stopColor="#a8dcf5" />
        </linearGradient>
      </defs>
      <rect width="120" height="160" fill={`url(#${u}-mb)`} />
      <circle cx="98" cy="46" r="9" fill="#fff1b8" />
      {/* the volcano cone */}
      <path d="M-6 122 L36 70 Q50 48 58 42 Q64 40 70 45 Q80 56 92 76 L128 122 Z" fill="#eef6ff" />
      <path d="M64 43 Q80 56 92 76 L128 122 H70 L74 96 L66 80 L72 64 Z" fill="#b9d2ee" />
      <path d="M40 84 L48 72 L46 90 L36 104 Z M82 84 L96 102 L86 100 Z M56 62 L62 52 L64 70 L58 80 Z" fill="#8fb0d6" />
      {/* chairlift */}
      <path d="M-2 66 L122 108" stroke="#2b3348" strokeWidth="0.900" />
      {[
        [22, 74],
        [52, 84],
      ].map(([x, y]) => (
        <g key={x} stroke="#2b3348" strokeWidth="1">
          <path d={`M${x} ${y} V${y + 9}`} />
          <rect x={x - 5} y={y + 9} width="10" height="3.600" rx="1" fill="#e23b3b" />
        </g>
      ))}
      <path d="M-4 118 Q40 108 70 120 T124 112 V140 H-4 Z" fill="#fff" />
      {[8, 20, 96, 108, 118].map((x, i) => pine(x, 126 + (i % 2) * 6, 22 + (i % 3) * 5, '#16483c'))}
      {/* a skier carving down */}
      <path d="M42 122 Q54 116 64 126" stroke="#a8c8e8" strokeWidth="1.400" fill="none" />
      <circle cx="66" cy="119" r="3" fill="#e23b3b" />
      <path d="M65 122 L62 129 L67 131 M63 126 L56 123" stroke="#2b3348" strokeWidth="2" fill="none" strokeLinecap="round" />
      <path d="M56 132 L76 134" stroke="#ffb81f" strokeWidth="1.800" strokeLinecap="round" />
      <text x="60" y="19" textAnchor="middle" fontFamily={DISPLAY} fontSize="11.500" fill="#fff" textLength="104" lengthAdjust="spacingAndGlyphs">
        MT. BACHELOR
      </text>
      <rect y="140" width="120" height="20" fill="#16483c" />
      <text x="60" y="153.500" textAnchor="middle" fontFamily={SERIF} fontSize="10" fill="#fff4de">
        Bend, Oregon
      </text>
    </Poster>
  );
}
