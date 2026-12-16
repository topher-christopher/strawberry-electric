import type { Config } from 'tailwindcss';

/** Channel-based CSS variable color so Tailwind opacity modifiers (`bg-room-panel/80`) still work. */
const v = (name: string) => `rgb(var(--${name}) / <alpha-value>)`;

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // Living-room hub tokens (swap with the lighting mode via [data-light]).
        room: {
          wall: v('room-wall'),
          wall2: v('room-wall-2'),
          floor: v('room-floor'),
          wood: v('room-wood'),
          wood2: v('room-wood-2'),
          panel: v('room-panel'),
          ink: v('room-ink'),
          muted: v('room-muted'),
          glow: v('room-glow'),
          accent: v('room-accent'),
          neon: v('room-neon'),
          line: v('room-line'),
        },
        // Per-game tokens (set by MiniGameShell from the game's theme).
        game: {
          bg: v('g-bg'),
          surface: v('g-surface'),
          ink: v('g-ink'),
          muted: v('g-muted'),
          accent: v('g-accent'),
          accent2: v('g-accent-2'),
          onAccent: v('g-on-accent'),
          line: v('g-line'),
        },
      },
      fontFamily: {
        crt: ['VT323', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
        display: ['Bungee', 'Impact', 'system-ui', 'sans-serif'],
        hand: ['Caveat', '"Bradley Hand"', '"Segoe Print"', 'cursive'],
        serif: ['"DM Serif Display"', 'Georgia', '"Times New Roman"', 'serif'],
        news: ['Georgia', '"Times New Roman"', 'Times', 'serif'],
        mono: ['ui-monospace', 'SFMono-Regular', 'Menlo', 'Consolas', 'monospace'],
        sans: ['system-ui', '-apple-system', 'BlinkMacSystemFont', '"Segoe UI"', 'Roboto', 'sans-serif'],
      },
      boxShadow: {
        bezel: 'inset 0 2px 0 rgb(255 255 255 / 0.12), inset 0 -3px 0 rgb(0 0 0 / 0.35), 0 10px 24px -8px rgb(0 0 0 / 0.6)',
        key: '0 2px 0 rgb(0 0 0 / 0.35), inset 0 1px 0 rgb(255 255 255 / 0.25)',
        lift: '0 8px 20px -6px rgb(0 0 0 / 0.45)',
      },
      keyframes: {
        shake: {
          '0%, 100%': { transform: 'translateX(0)' },
          '20%': { transform: 'translateX(-5px)' },
          '40%': { transform: 'translateX(5px)' },
          '60%': { transform: 'translateX(-3px)' },
          '80%': { transform: 'translateX(3px)' },
        },
        'pop-in': {
          '0%': { transform: 'scale(0.6)', opacity: '0' },
          '70%': { transform: 'scale(1.06)', opacity: '1' },
          '100%': { transform: 'scale(1)', opacity: '1' },
        },
        'fade-in': {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        'fade-up': {
          '0%': { transform: 'translateY(12px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
        'float-up': {
          '0%': { transform: 'translate(-50%, 0) scale(0.9)', opacity: '0' },
          '15%': { opacity: '1' },
          '100%': { transform: 'translate(-50%, -42px) scale(1.05)', opacity: '0' },
        },
        'float-up-big': {
          '0%': { transform: 'translate(-50%, 0) scale(0.5)', opacity: '0' },
          '18%': { transform: 'translate(-50%, -12px) scale(1.25)', opacity: '1' },
          '32%': { transform: 'translate(-50%, -16px) scale(1)', opacity: '1' },
          '75%': { opacity: '1' },
          '100%': { transform: 'translate(-50%, -64px) scale(1)', opacity: '0' },
        },
        'sheet-up': {
          '0%': { transform: 'translateY(100%)' },
          '100%': { transform: 'translateY(0)' },
        },
        pulse_soft: {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.55' },
        },
        hint: {
          '0%, 100%': { boxShadow: '0 0 0 0 rgb(var(--g-accent) / 0.0)' },
          '50%': { boxShadow: '0 0 0 4px rgb(var(--g-accent) / 0.85)' },
        },
      },
      animation: {
        shake: 'shake 0.32s ease-in-out',
        'pop-in': 'pop-in 0.28s ease-out both',
        'fade-in': 'fade-in 0.18s ease-out both',
        'fade-up': 'fade-up 0.3s ease-out both',
        'float-up': 'float-up 0.9s ease-out forwards',
        'float-up-big': 'float-up-big 1.3s ease-out forwards',
        'sheet-up': 'sheet-up 0.28s cubic-bezier(0.2, 0.9, 0.3, 1) both',
        'pulse-soft': 'pulse_soft 1.6s ease-in-out infinite',
        hint: 'hint 0.9s ease-in-out 3',
      },
    },
  },
  plugins: [],
} satisfies Config;
