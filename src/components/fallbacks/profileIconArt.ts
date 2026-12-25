/**
 * Built-in profile icons as plain SVG text (64×64), so the same drawing works
 * as an <img> on screen and on the receipt canvas. Drop
 * `public/assets/room/icons/<id>.png` (1:1) to replace one.
 */
import type { ProfileIconId } from '@/config/profileIcons';

const DARK = '#2b2233';
const wrap = (bg: string, inner: string, ring = '#ffffff') =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="128" height="128"><circle cx="32" cy="32" r="31" fill="${bg}"/>${inner}<circle cx="32" cy="32" r="30" fill="none" stroke="${ring}" stroke-width="3"/></svg>`;

const BOLT = 'M36 10 L18 36 H30 L26 54 L46 27 H34 Z';

const ART: Record<ProfileIconId, string> = {
  'icon-strawberry': wrap(
    '#ffd3e2',
    `<path d="M32 18c13 0 18 8 16 18-2 9-9 17-16 19-7-2-14-10-16-19-2-10 3-18 16-18z" fill="#ff2d55" stroke="#8a1236" stroke-width="2"/><path d="M20 19c4-6 8-7 12-3 4-4 8-3 12 3-5 0-8 1-12 4-4-3-7-4-12-4z" fill="#3fbf6a" stroke="#1d6b3a" stroke-width="1.8" stroke-linejoin="round"/>${[[24, 30], [40, 30], [22, 38], [42, 38], [27, 46], [37, 46]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="1.3" ry="2" fill="#ffe66d"/>`).join('')}<path d="M34 27l-7 11h5l-2 9 8-12h-5l3-8z" fill="#fff35c" stroke="#8a1236" stroke-width="1.2" stroke-linejoin="round"/>`,
  ),
  'icon-bolt': wrap('#1d2f6f', `<circle cx="32" cy="32" r="21" fill="#2f55c9"/><path d="${BOLT}" fill="#ffe23d" stroke="${DARK}" stroke-width="2.4" stroke-linejoin="round"/>`),
  'icon-tape': wrap(
    '#ffb84d',
    `<rect x="11" y="19" width="42" height="27" rx="3.5" fill="#26222e" stroke="${DARK}" stroke-width="1.6"/><rect x="16" y="23" width="32" height="13" rx="2" fill="#fff4dc"/><rect x="16" y="23" width="32" height="3.6" fill="#ff4f8b"/><circle cx="25" cy="31" r="3.4" fill="#26222e"/><circle cx="39" cy="31" r="3.4" fill="#26222e"/><circle cx="25" cy="31" r="1.3" fill="#fff"/><circle cx="39" cy="31" r="1.3" fill="#fff"/><path d="M20 46l3-6h18l3 6z" fill="#3b3547"/>`,
  ),
  'icon-tile': wrap(
    '#2f8f68',
    `<rect x="20" y="14" width="27" height="38" rx="5" fill="#1c6a4b"/><rect x="17" y="11" width="27" height="38" rx="5" fill="#fffaf0" stroke="#d6c9aa" stroke-width="1.2"/><path d="M30.500 16v28M23 23.500h15v9H23z" fill="none" stroke="#d3273e" stroke-width="3.4" stroke-linejoin="round" stroke-linecap="round"/>`,
  ),
  'icon-popcorn': wrap(
    '#7a2e8c',
    `<path d="M19 28h26l-4 26H23z" fill="#fff"/><path d="M19 28h5l1.500 26H23zM29 28h6l-.5 26h-5zM40 28h5l-4 26h-2.500z" fill="#e23b3b"/>${[[20, 25], [27, 19], [35, 18], [43, 24], [31, 25], [38, 26]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="6" fill="#fff0b8" stroke="#e0b84a" stroke-width="1.2"/>`).join('')}`,
  ),
  'icon-moon': wrap(
    '#1a1440',
    `<path d="M41 13a21 21 0 1 0 9 30A17 17 0 0 1 41 13z" fill="#ffe08a" stroke="#c99a2e" stroke-width="1.6"/><path d="M24 34q3 3 6 0M23 42q5 4 9 0" stroke="#8a6420" stroke-width="2" fill="none" stroke-linecap="round"/>${[[46, 20, 1.8], [52, 30, 1.3], [44, 31, 1.2]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff"/>`).join('')}`,
  ),
  'icon-soda': wrap(
    '#ffe2a8',
    `<path d="M38 7l-5 15" stroke="#ff4f8b" stroke-width="3.4" stroke-linecap="round"/><path d="M17 20h30l-4 34H21z" fill="#fff" stroke="${DARK}" stroke-width="2" stroke-linejoin="round"/><path d="M19 29h26l-2.700 23H21.700z" fill="#ff6b1a"/>${[[26, 36], [36, 41], [30, 46], [38, 33]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.900" fill="#ffd2a8"/>`).join('')}`,
  ),
  'icon-butter': wrap(
    '#6aa9d8',
    `<ellipse cx="32" cy="44" rx="22" ry="7" fill="#fff"/><path d="M15 32l17-8 17 6v10l-17 8-17-6z" fill="#ffd84a" stroke="#b88a12" stroke-width="1.8" stroke-linejoin="round"/><path d="M15 32l17 6 17-8M32 38v10" stroke="#b88a12" stroke-width="1.6" fill="none"/><circle cx="25" cy="40" r="1.700" fill="${DARK}"/><circle cx="20" cy="38.200" r="1.700" fill="${DARK}"/><path d="M20 42q2 2.500 4.500 1.300" stroke="${DARK}" stroke-width="1.400" fill="none" stroke-linecap="round"/>`,
  ),
  'icon-panda': wrap(
    '#8fd3a5',
    `<circle cx="18" cy="19" r="8" fill="${DARK}"/><circle cx="46" cy="19" r="8" fill="${DARK}"/><circle cx="32" cy="35" r="20" fill="#fff"/><ellipse cx="24" cy="33" rx="5" ry="6.500" fill="${DARK}" transform="rotate(20 24 33)"/><ellipse cx="40" cy="33" rx="5" ry="6.500" fill="${DARK}" transform="rotate(-20 40 33)"/><circle cx="25" cy="32" r="1.900" fill="#fff"/><circle cx="39" cy="32" r="1.900" fill="#fff"/><ellipse cx="32" cy="41" rx="3" ry="2" fill="${DARK}"/><path d="M28 46q4 3 8 0" stroke="${DARK}" stroke-width="1.800" fill="none" stroke-linecap="round"/>`,
  ),
  'icon-letters': wrap(
    '#fff1d6',
    [['W', 9, '#ff4f8b'], ['O', 24.5, '#f2a531'], ['W', 40, '#3fae7a']].map(([ch, x, c]) => `<rect x="${x}" y="24" width="15" height="16" rx="3" fill="${c}"/><text x="${Number(x) + 7.5}" y="36.500" text-anchor="middle" font-family="Arial, sans-serif" font-weight="900" font-size="12" fill="#fff">${ch}</text>`).join(''),
    '#ff4f8b',
  ),
  'icon-storm': wrap(
    '#3b1d6e',
    `<path d="M17 30a9 9 0 0 1 8-13 11 11 0 0 1 20 3 8 8 0 0 1 3 15H21a7 7 0 0 1-4-5z" fill="#cfd6f2" stroke="${DARK}" stroke-width="1.800"/><path d="M34 29L23 44h8l-3 12 13-17h-8l4-10z" fill="#ffe23d" stroke="${DARK}" stroke-width="1.800" stroke-linejoin="round"/>`,
    '#ffe23d',
  ),
  'icon-bus': wrap(
    '#8fd0f2',
    `<rect x="12" y="18" width="40" height="28" rx="6" fill="#ffc42e" stroke="${DARK}" stroke-width="2"/><rect x="16" y="23" width="9" height="9" rx="2" fill="#dff3ff"/><rect x="27.500" y="23" width="9" height="9" rx="2" fill="#dff3ff"/><rect x="39" y="23" width="9" height="9" rx="2" fill="#dff3ff"/><path d="M12 37h40" stroke="#e2475f" stroke-width="3"/><circle cx="21" cy="46" r="5" fill="${DARK}"/><circle cx="43" cy="46" r="5" fill="${DARK}"/><circle cx="21" cy="46" r="2" fill="#cfd6e2"/><circle cx="43" cy="46" r="2" fill="#cfd6e2"/>`,
  ),
  'icon-rocket': wrap(
    '#141a3c',
    `<g transform="rotate(35 32 32)"><path d="M25 44l-7 8 1-13zM39 44l7 8-1-13z" fill="#e23b3b"/><path d="M32 8c8 7 9 17 8 37H24c-1-20 0-30 8-37z" fill="#f4f1ea" stroke="${DARK}" stroke-width="1.600"/><path d="M32 8c4 3.500 6.300 7.500 7.300 13H24.700C25.700 15.500 28 11.500 32 8z" fill="#e23b3b"/><circle cx="32" cy="29" r="4.600" fill="#6cc7ef" stroke="${DARK}" stroke-width="1.600"/><path d="M27 46h10l-5 12z" fill="#ffb42e"/></g><circle cx="14" cy="22" r="1.500" fill="#fff"/><circle cx="50" cy="46" r="1.500" fill="#fff"/><circle cx="17" cy="46" r="1.200" fill="#fff"/>`,
  ),
  'icon-rainbow': wrap(
    '#bfe8ff',
    ['#e23b3b', '#f28b24', '#f2d318', '#39b54a', '#2f7dd6', '#8a4fc9'].map((c, i) => `<path d="M${10 + i * 3.2} 42a${22 - i * 3.2} ${22 - i * 3.2} 0 0 1 ${44 - i * 6.4} 0" fill="none" stroke="${c}" stroke-width="3.400"/>`).join('') + `<g fill="#fff"><circle cx="15" cy="44" r="6"/><circle cx="22" cy="45" r="5"/><circle cx="49" cy="44" r="6"/><circle cx="42" cy="45" r="5"/></g>`,
  ),
  'icon-disco': wrap(
    '#d63a8f',
    `<path d="M32 4v12" stroke="#fff" stroke-width="2"/><circle cx="32" cy="34" r="19" fill="#b9c4dc" stroke="${DARK}" stroke-width="1.800"/><path d="M14 28h36M13 35h38M16 43h32M32 15c-12 8-12 30 0 38M32 15c12 8 12 30 0 38M32 15v38" stroke="#7683a6" stroke-width="1.400" fill="none"/><path d="M20 21l5 0 0 5-6 0zM36 29l6 0 0 5-6 0zM26 37l5 0 0 5-5 0z" fill="#fff"/><path d="M52 10l1.500 4 4 1.500-4 1.500-1.500 4-1.500-4-4-1.500 4-1.500z" fill="#ffe66d"/>`,
  ),
  'icon-crown': wrap(
    '#5a2391',
    `<path d="M13 24l10 9 9-16 9 16 10-9-4 24H17z" fill="#ffd23f" stroke="#a8761a" stroke-width="2" stroke-linejoin="round"/><circle cx="13" cy="23" r="3" fill="#ff4f8b"/><circle cx="32" cy="16" r="3" fill="#5fe4ff"/><circle cx="51" cy="23" r="3" fill="#ff4f8b"/><circle cx="32" cy="40" r="3.400" fill="#e2245e"/><circle cx="23" cy="41" r="2.200" fill="#3fae7a"/><circle cx="41" cy="41" r="2.200" fill="#3fae7a"/>`,
  ),
  'icon-snowman': wrap(
    '#4b86c6',
    `<path d="M4 50q28-12 56 0v14H4z" fill="#eaf4ff"/><circle cx="32" cy="45" r="13" fill="#fff"/><circle cx="32" cy="27" r="10" fill="#fff"/><path d="M22 20h20v-3h-4V8H26v9h-4z" fill="${DARK}"/><path d="M26 15h12" stroke="#e23b3b" stroke-width="2.600"/><circle cx="28.500" cy="26" r="1.500" fill="${DARK}"/><circle cx="35.500" cy="26" r="1.500" fill="${DARK}"/><path d="M32 28.500l8 2-8 1.600z" fill="#ff8a2a"/><path d="M23 35q9 5 18 0l1 4q-10 5-20 0z" fill="#e23b3b"/><circle cx="32" cy="46" r="1.500" fill="${DARK}"/><circle cx="32" cy="51" r="1.500" fill="${DARK}"/>`,
  ),
  'icon-party': wrap(
    '#1f1a3d',
    `<path d="M20 48L36 13l13 27z" fill="#ff4f8b" stroke="${DARK}" stroke-width="1.600" stroke-linejoin="round"/><path d="M27 33l17-3M23 41l24-5" stroke="#ffe23d" stroke-width="3"/><circle cx="36" cy="13" r="5" fill="#5fe4ff"/><path d="M16 49q16 8 36-8" stroke="#ffe23d" stroke-width="3.600" fill="none" stroke-linecap="round"/>${[[14, 22, '#ffe23d'], [20, 15, '#5fe4ff'], [52, 20, '#ff8fb8'], [54, 48, '#7bd88f'], [12, 38, '#ff8fb8']].map(([x, y, c]) => `<circle cx="${x}" cy="${y}" r="2" fill="${c}"/>`).join('')}`,
  ),
  'icon-golden': wrap(
    '#a8d8c0',
    `<path d="M15 24c-6 8-6 20 0 25 5-2 6-10 6-18zM49 24c6 8 6 20 0 25-5-2-6-10-6-18z" fill="#b9752a"/><path d="M32 12c12 0 18 8 18 20 0 11-8 21-18 21S14 43 14 32c0-12 6-20 18-20z" fill="#e6a94c"/><path d="M32 30c7 0 11 6 11 12s-5 11-11 11-11-5-11-11 4-12 11-12z" fill="#f8dca6"/><circle cx="24" cy="29" r="2.700" fill="${DARK}"/><circle cx="40" cy="29" r="2.700" fill="${DARK}"/><circle cx="24.900" cy="28.100" r=".9" fill="#fff"/><circle cx="40.900" cy="28.100" r=".9" fill="#fff"/><path d="M27.500 36h9q0 5-4.500 5t-4.500-5z" fill="${DARK}"/><path d="M32 41v3M25 44q3.500 3.500 7 0 3.500 3.500 7 0" stroke="${DARK}" stroke-width="1.700" fill="none" stroke-linecap="round"/><path d="M29 46h6v3a3 3 0 0 1-6 0z" fill="#ff7b9a"/>`,
  ),
  'icon-crab': wrap(
    '#ffe3a3',
    `<g stroke="#1b4f8f" stroke-width="2.800" fill="none" stroke-linecap="round"><path d="M18 40l-8 3M19 45l-7 6M46 40l8 3M45 45l7 6M17 34l-6-8M47 34l6-8"/></g><path d="M7 25c-2-7 3-12 8-10-4 2-3 4 0 5 1 4-4 7-8 5zM57 25c2-7-3-12-8-10 4 2 3 4 0 5-1 4 4 7 8 5z" fill="#e2502f"/><path d="M12 36q20-14 40 0-4 15-20 15T12 36z" fill="#3f7fc9" stroke="#1b4f8f" stroke-width="1.800"/><path d="M26 28v-5M38 28v-5" stroke="#1b4f8f" stroke-width="2.200"/><circle cx="26" cy="21" r="2.800" fill="${DARK}"/><circle cx="38" cy="21" r="2.800" fill="${DARK}"/><path d="M27 42q5 4 10 0" stroke="#123a6b" stroke-width="2" fill="none" stroke-linecap="round"/>`,
  ),
  'icon-roadster': wrap(
    '#cfe6f5',
    `<path d="M3 47h58" stroke="#8aa0b0" stroke-width="2"/><path d="M8 42c0-6 5-7 11-8 5-7 9-9 16-9 8 0 12 5 15 9 5 1 7 3 7 8z" fill="#d3202f" stroke="#7a0f1a" stroke-width="1.800" stroke-linejoin="round"/><path d="M23 34c4-5 6-6 11-6v6zM36 28c5 0 8 2 11 6H36z" fill="#22303d"/><circle cx="19" cy="43" r="5.500" fill="${DARK}"/><circle cx="46" cy="43" r="5.500" fill="${DARK}"/><circle cx="19" cy="43" r="2.300" fill="#cfd6e2"/><circle cx="46" cy="43" r="2.300" fill="#cfd6e2"/><path d="M53 37h4" stroke="#fff3b0" stroke-width="2.400" stroke-linecap="round"/>`,
  ),
  'icon-cybertruck': wrap(
    '#e58a4f',
    `<path d="M3 48h58" stroke="#8a4a22" stroke-width="2"/><path d="M6 41l1-7 21-12 28 10 2 9z" fill="#c3cad3" stroke="#5d6671" stroke-width="1.800" stroke-linejoin="round"/><path d="M17 32l11-6.500 15 5.500z" fill="#26303a"/><path d="M7 34l49-1" stroke="#fff" stroke-width="1.600"/><circle cx="18" cy="42" r="5.800" fill="${DARK}"/><circle cx="46" cy="42" r="5.800" fill="${DARK}"/><circle cx="18" cy="42" r="2.200" fill="#8a939e"/><circle cx="46" cy="42" r="2.200" fill="#8a939e"/>`,
  ),
};

export const profileIconSvg = (id: ProfileIconId): string => ART[id];
export const profileIconUri = (id: ProfileIconId): string => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(ART[id])}`;
