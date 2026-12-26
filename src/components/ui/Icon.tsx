import type { SVGProps } from 'react';

const PATHS = {
  back: <path d="M15 18l-6-6 6-6" />,
  undo: (
    <>
      <path d="M9 14L4 9l5-5" />
      <path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" />
    </>
  ),
  refresh: (
    <>
      <path d="M3 12a9 9 0 0 1 15.5-6.2L21 8" />
      <path d="M21 3v5h-5" />
      <path d="M21 12a9 9 0 0 1-15.5 6.2L3 16" />
      <path d="M3 21v-5h5" />
    </>
  ),
  dice: (
    <>
      <rect x="3" y="3" width="18" height="18" rx="4" />
      <circle cx="8" cy="8" r="1.2" fill="currentColor" />
      <circle cx="12" cy="12" r="1.2" fill="currentColor" />
      <circle cx="16" cy="16" r="1.2" fill="currentColor" />
    </>
  ),
  mail: (
    <>
      <rect x="3" y="5" width="18" height="14" rx="2.500" />
      <path d="M3.500 7.500L12 13.500l8.500-6" />
    </>
  ),
  /* Decorate tabs */
  poster: (
    <>
      <rect x="4" y="3" width="16" height="18" rx="1.5" />
      <path d="M7 17l3.5-5 2.5 3 1.5-2 2.5 4z" />
      <circle cx="15" cy="8" r="1.6" />
    </>
  ),
  topper: (
    <>
      <rect x="3" y="11" width="18" height="10" rx="2.5" />
      <path d="M7 11V7.5a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1V11" />
      <path d="M16.5 11V8" />
      <path d="M16.5 2.5l.9 2 2.1.4-1.6 1.4.4 2-1.8-1.1-1.8 1.1.4-2-1.6-1.4 2.1-.4z" />
    </>
  ),
  hanger: (
    <>
      <path d="M12 2.5v1" />
      <path d="M12 3.5L7 9.5M12 3.5l5 6" />
      <circle cx="12" cy="14.5" r="6.5" />
      <path d="M12 11.5v3l2 1.5" />
    </>
  ),
  wallpaper: (
    <>
      <path d="M7 3h10a2.5 2.5 0 0 1 2.5 2.5v12" />
      <path d="M7 3a2.5 2.5 0 0 0-2.500 2.500V21h12v-3.500h3" />
      <path d="M8.500 9h4.500M8.500 13h4.500M8.500 17h4.500" />
      <path d="M19.500 17.500A1.750 1.750 0 0 1 16.500 18" />
    </>
  ),
  garland: (
    <>
      <path d="M2 5c3 4 7 5.5 10 5.5S19 9 22 5" />
      <path d="M6 8.8v2M12 10.5v2.500M18 8.8v2" />
      <path d="M6 11c-2 2-2 5 0 6.500 2-1.500 2-4.500 0-6.500zM12 13c-2 2-2 5.500 0 7 2-1.500 2-5 0-7zM18 11c-2 2-2 5 0 6.500 2-1.500 2-4.500 0-6.500z" />
    </>
  ),
  flower: (
    <>
      <circle cx="12" cy="8.5" r="2" />
      <path d="M12 6.500c-1.800-1.600-1.800-4 0-4s1.800 2.400 0 4zM14 8.500c1.600-1.800 4-1.800 4 0s-2.400 1.800-4 0zM12 10.500c1.800 1.600 1.800 4 0 4s-1.800-2.400 0-4zM10 8.500c-1.600 1.800-4 1.800-4 0s2.400-1.800 4 0z" />
      <path d="M12 14.500V22M12 20c0-2.500 2-4 5-4 0 2.500-2 4-5 4z" />
    </>
  ),
  bulb: (
    <>
      <path d="M9 18h6" />
      <path d="M10 21.5h4" />
      <path d="M12 2.5a6.5 6.5 0 0 0-3.8 11.8c.6.5.8 1.2.8 2V17h6v-.7c0-.8.3-1.5.8-2A6.5 6.5 0 0 0 12 2.5z" />
    </>
  ),
  trophy: (
    <>
      <path d="M8 21h8" />
      <path d="M12 16v5" />
      <path d="M7 4h10v5a5 5 0 0 1-10 0z" />
      <path d="M17 5.5h3v1.5a3 3 0 0 1-3 3" />
      <path d="M7 5.5H4v1.5a3 3 0 0 0 3 3" />
    </>
  ),
  tv: (
    <>
      <rect x="2.5" y="7" width="19" height="14" rx="2.5" />
      <path d="M16.5 2.5L12 7 7.5 2.5" />
    </>
  ),
  paint: (
    <>
      <rect x="3" y="3" width="14" height="6" rx="1.5" />
      <path d="M17 6h3v5h-8v4" />
      <rect x="10" y="15" width="4" height="6" rx="1" />
    </>
  ),
  sliders: (
    <>
      <path d="M4 6h9" />
      <path d="M19 6h1" />
      <circle cx="16" cy="6" r="2.2" />
      <path d="M4 12h3" />
      <path d="M13 12h7" />
      <circle cx="10" cy="12" r="2.2" />
      <path d="M4 18h11" />
      <circle cx="18" cy="18" r="2.2" />
    </>
  ),
  sun: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
    </>
  ),
  moon: <path d="M20.5 13.2A8.5 8.5 0 1 1 10.8 3.5a6.6 6.6 0 0 0 9.7 9.7z" />,
  muted: (
    <>
      <path d="M11 5L6 9H2.5v6H6l5 4z" />
      <path d="M22 9l-6 6M16 9l6 6" />
    </>
  ),
  sound: (
    <>
      <path d="M11 5L6 9H2.5v6H6l5 4z" />
      <path d="M15.5 8.5a5 5 0 0 1 0 7" />
      <path d="M18.5 5.5a9.5 9.5 0 0 1 0 13" />
    </>
  ),
  play: <path d="M7 4.5l12.5 7.5L7 19.5z" fill="currentColor" />,
  pause: (
    <>
      <rect x="6.5" y="5" width="3.5" height="14" rx="1" fill="currentColor" stroke="none" />
      <rect x="14" y="5" width="3.5" height="14" rx="1" fill="currentColor" stroke="none" />
    </>
  ),
  crown: (
    <>
      <path d="M4 19h16" />
      <path d="M4 8l4.5 4L12 5l3.5 7L20 8l-1.8 8H5.8z" fill="currentColor" fillOpacity="0.2" />
    </>
  ),
  close: <path d="M6 6l12 12M18 6L6 18" />,
  share: (
    <>
      <path d="M12 3v12" />
      <path d="M7.5 7.5L12 3l4.5 4.5" />
      <path d="M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6" />
    </>
  ),
  copy: (
    <>
      <rect x="9" y="9" width="11" height="11" rx="2" />
      <path d="M5 15V6a2 2 0 0 1 2-2h8" />
    </>
  ),
  lock: (
    <>
      <rect x="5" y="11" width="14" height="10" rx="2" />
      <path d="M8 11V7.5a4 4 0 0 1 8 0V11" />
    </>
  ),
  check: <path d="M5 12.5l4.5 4.5L19.5 7" />,
  star: <path d="M12 2.8l2.8 5.9 6.4.7-4.8 4.4 1.3 6.4L12 17l-5.7 3.2 1.3-6.4L2.8 9.4l6.4-.7z" />,
  calendar: (
    <>
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M3 10h18M8 3v4M16 3v4" />
    </>
  ),
  info: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v6M12 7.5v.2" />
    </>
  ),
  help: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M9.5 9.3a2.6 2.6 0 1 1 3.7 2.3c-.7.3-1.2 1-1.2 1.8v.4" />
      <path d="M12 17v.2" />
    </>
  ),
  plus: <path d="M12 5v14M5 12h14" />,
  pencil: (
    <>
      <path d="M4 20l1-4.5L16.5 4a2.1 2.1 0 0 1 3 3L8 18.5z" />
      <path d="M14.5 6l3 3" />
    </>
  ),
  eraser: (
    <>
      <path d="M8.5 20.5l-5-5L14 5l6 6-9.5 9.5z" />
      <path d="M8.5 20.5H20" />
      <path d="M9 10l5.5 5.5" />
    </>
  ),
  sparkle: <path d="M12 3l1.9 5.6L19.5 10.5l-5.6 1.9L12 18l-1.9-5.6L4.5 10.5l5.6-1.9z" />,
  home: (
    <>
      <path d="M3 11l9-8 9 8" />
      <path d="M5.5 9.5V20h13V9.5" />
    </>
  ),
  download: (
    <>
      <path d="M12 3v12" />
      <path d="M7 10.5l5 5 5-5" />
      <path d="M5 21h14" />
    </>
  ),
  upload: (
    <>
      <path d="M12 21V9" />
      <path d="M7 13.5l5-5 5 5" />
      <path d="M5 3h14" />
    </>
  ),
  trash: (
    <>
      <path d="M4 7h16M10 11v6M14 11v6" />
      <path d="M6 7l1 13h10l1-13" />
      <path d="M9 7V4h6v3" />
    </>
  ),
  flame: <path d="M12 22c3.9 0 7-2.8 7-6.8 0-3.9-2.6-5.8-3.8-9.7-1.8 1.6-2.8 3.4-2.8 5.6-1-.8-1.9-2.2-1.9-4.1C8.3 9 5 11.7 5 15.4 5 19.2 8.1 22 12 22z" />,
  stack: (
    <>
      <rect x="4" y="3" width="13" height="17" rx="2" />
      <path d="M8 21h11a2 2 0 0 0 0 0V7" />
    </>
  ),
  menu: (
    <>
      <circle cx="5" cy="12" r="1.3" fill="currentColor" />
      <circle cx="12" cy="12" r="1.3" fill="currentColor" />
      <circle cx="19" cy="12" r="1.3" fill="currentColor" />
    </>
  ),
  grid: (
    <>
      <rect x="3.5" y="3.5" width="17" height="17" rx="2" />
      <path d="M9.2 3.5v17M14.8 3.5v17M3.5 9.2h17M3.5 14.8h17" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </>
  ),
  eject: (
    <>
      <path d="M12 5l7.5 8.5h-15z" fill="currentColor" />
      <path d="M4.5 18.5h15" />
    </>
  ),
  power: (
    <>
      <path d="M12 3v8" />
      <path d="M6.6 6.8a7.5 7.5 0 1 0 10.8 0" />
    </>
  ),
  shuffle: (
    <>
      <path d="M16 3h5v5" />
      <path d="M4 20L21 3" />
      <path d="M21 16v5h-5" />
      <path d="M15 15l6 6" />
      <path d="M4 4l5 5" />
    </>
  ),
} as const;

export type IconName = keyof typeof PATHS;

export function Icon({ name, size = 20, strokeWidth = 2, ...rest }: { name: IconName; size?: number; strokeWidth?: number } & SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...rest}
    >
      {PATHS[name]}
    </svg>
  );
}
