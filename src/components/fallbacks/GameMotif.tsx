/** Small per-game vector motifs used on spines, TV previews and the stats list. */
import type { GameId } from '@/config/gameIds';
import { getGame } from '@/config/gamesRegistry';

export function GameMotif({ id, size = 40, className }: { id: GameId; size?: number; className?: string }) {
  const t = getGame(id).theme;
  const s = { width: size, height: size };
  switch (id) {
    case 'spider-solitaire':
      return (
        <svg viewBox="0 0 48 48" style={s} className={className}>
          <rect x="6" y="10" width="20" height="28" rx="3" fill="#fff" stroke={t.line} transform="rotate(-14 16 24)" />
          <rect x="14" y="8" width="20" height="28" rx="3" fill="#fff" stroke={t.line} />
          <rect x="22" y="10" width="20" height="28" rx="3" fill="#fff" stroke={t.line} transform="rotate(14 32 24)" />
          <path d="M32 17c-3 4-7 6-7 10a3.2 3.2 0 0 0 6 1.6L30 33h4l-1-4.4a3.2 3.2 0 0 0 6-1.6c0-4-4-6-7-10z" fill="#1d1d1f" transform="rotate(14 32 24)" />
        </svg>
      );
    case 'drink-sort':
      return (
        <svg viewBox="0 0 48 48" style={s} className={className}>
          <path d="M12 8h24l-3 34H15z" fill="#ffffff22" stroke={t.ink} strokeWidth="2" strokeLinejoin="round" />
          <path d="M14.4 30h19.2l-.9 11H15.3z" fill="#111115" />
          <path d="M14.4 30h19.2" stroke="#d5d9e1" strokeWidth="1.2" />
          <path d="M13.6 22h20.8l-.8 8H14.4z" fill="#ff2a5f" />
          <path d="M13 15h22l-.6 7H13.6z" fill="#5ce62e" />
          <rect x="16" y="10" width="7" height="7" rx="1.5" fill="#7dd3fcaa" transform="rotate(12 19 13)" />
          <path d="M28 4l3 12" stroke="#ff6b1a" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );
    case 'zen-tile-match':
      return (
        <svg viewBox="0 0 48 48" style={s} className={className}>
          <rect x="11" y="9" width="28" height="34" rx="5" fill="#a87443" />
          <rect x="9" y="6" width="28" height="34" rx="5" fill="#fbf3e2" stroke="#c9a16e" strokeWidth="1.5" />
          <circle cx="23" cy="23" r="4" fill="#f2c14e" />
          {[0, 72, 144, 216, 288].map((r) => (
            <ellipse key={r} cx="23" cy="15" rx="3.6" ry="5" fill={t.accent2} transform={`rotate(${r} 23 23)`} />
          ))}
          <circle cx="23" cy="23" r="3.5" fill="#f2c14e" />
        </svg>
      );
    case 'tripeaks':
      return (
        <svg viewBox="0 0 48 48" style={s} className={className}>
          {[
            [4, 24],
            [17, 14],
            [30, 24],
          ].map(([x, y], i) => (
            <rect key={i} x={x} y={y} width="14" height="19" rx="2.5" fill="#fff" stroke={t.ink} strokeOpacity="0.4" />
          ))}
          <text x="24" y="28" textAnchor="middle" fontSize="10" fontWeight="700" fill={t.accent} fontFamily="Georgia, serif">A</text>
          <text x="11" y="38" textAnchor="middle" fontSize="9" fontWeight="700" fill={t.ink} fontFamily="Georgia, serif">K</text>
          <text x="37" y="38" textAnchor="middle" fontSize="9" fontWeight="700" fill={t.accent} fontFamily="Georgia, serif">2</text>
          <circle cx="40" cy="8" r="5" fill="#ffd166" />
        </svg>
      );
    case 'arrow-tap-away':
      return (
        <svg viewBox="0 0 48 48" style={s} className={className}>
          {[
            [6, 6, '#ffb3d1', 'M12 18V10M9 13l3-3 3 3'],
            [26, 6, '#a8e6da', 'M28 14h8M33 11l3 3-3 3'],
            [6, 26, '#cdbdf7', 'M18 32h-8M13 29l-3 3 3 3'],
            [26, 26, '#ffe4a0', 'M32 30v8M29 35l3 3 3-3'],
          ].map(([x, y, c, d], i) => (
            <g key={i}>
              <rect x={x as number} y={y as number} width="16" height="16" rx="4" fill={c as string} />
              <path d={d as string} stroke={t.ink} strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            </g>
          ))}
        </svg>
      );
    case 'bento-blocks':
      return (
        <svg viewBox="0 0 48 48" style={s} className={className}>
          <rect x="4" y="7" width="40" height="34" rx="5" fill="#2b1f1a" />
          <rect x="7" y="10" width="34" height="28" rx="2.5" fill="#f3e6cf" />
          <path d="M24 10v28M7 24h17" stroke="#b07d4f" strokeWidth="2" />
          {/* tamago, salmon, edamame, sakura blocks */}
          <rect x="9" y="12" width="6.5" height="6.5" rx="1.6" fill="#f7c948" />
          <rect x="16" y="12" width="6.5" height="6.5" rx="1.6" fill="#f7c948" />
          <rect x="9" y="26" width="6.5" height="6.5" rx="1.6" fill="#ff8a65" />
          <rect x="26" y="12" width="6.5" height="6.5" rx="1.6" fill="#8bc34a" />
          <rect x="26" y="19" width="6.5" height="6.5" rx="1.6" fill="#8bc34a" />
          <rect x="33" y="19" width="6.5" height="6.5" rx="1.6" fill="#8bc34a" />
          <rect x="26" y="29" width="6.5" height="6.5" rx="1.6" fill={t.accent} />
          <circle cx="36.5" cy="32" r="2.6" fill="#ef6f8f" />
        </svg>
      );
    case 'pop-them':
      return (
        <svg viewBox="0 0 48 48" style={s} className={className}>
          {[
            [12, 12, 0],
            [24, 12, 0],
            [36, 12, 1],
            [12, 24, 2],
            [24, 24, 0],
            [36, 24, 1],
            [12, 36, 2],
            [24, 36, 3],
            [36, 36, 1],
          ].map(([x, y, k], i) => (
            <circle key={i} cx={x} cy={y} r="5.2" fill={['#111', '#fff', '#888', '#fff'][k]} stroke="#111" strokeWidth="1.6" strokeDasharray={k === 3 ? '2 1.5' : undefined} />
          ))}
        </svg>
      );
    case 'ten-crush':
      return (
        <svg viewBox="0 0 48 48" style={s} className={className}>
          <rect x="4" y="8" width="40" height="32" rx="3" fill="#fbfaf5" stroke="#1a1a1a" strokeWidth="1.5" />
          <path d="M4 24h40M17 8v32M31 8v32" stroke="#1a1a1a" strokeOpacity="0.25" />
          <text x="10.5" y="21" textAnchor="middle" fontFamily="Georgia, serif" fontSize="11" fill="#1a1a1a">3</text>
          <text x="24" y="21" textAnchor="middle" fontFamily="Georgia, serif" fontSize="11" fill="#1a1a1a">7</text>
          <text x="38" y="21" textAnchor="middle" fontFamily="Georgia, serif" fontSize="11" fill="#1a1a1a" opacity="0.3">5</text>
          <text x="10.5" y="36" textAnchor="middle" fontFamily="Georgia, serif" fontSize="11" fill="#1a1a1a">4</text>
          <text x="24" y="36" textAnchor="middle" fontFamily="Georgia, serif" fontSize="11" fill="#1a1a1a">4</text>
          <path d="M6 18l14-4" stroke="#b33a3a" strokeWidth="2" strokeLinecap="round" />
          <circle cx="17" cy="16" r="9.5" fill="none" stroke="#b33a3a" strokeWidth="1.6" opacity="0.8" />
        </svg>
      );
    case 'sudoku':
      return (
        <svg viewBox="0 0 48 48" style={s} className={className}>
          <rect x="5" y="5" width="38" height="38" rx="3" fill="#fffdf7" stroke={t.ink} strokeWidth="2" />
          <path d="M17.7 5v38M30.3 5v38M5 17.7h38M5 30.3h38" stroke={t.ink} strokeOpacity="0.35" strokeWidth="1.2" />
          <text x="11.3" y="15.5" textAnchor="middle" fontSize="9" fontFamily="Georgia, serif" fill={t.ink}>5</text>
          <text x="24" y="28" textAnchor="middle" fontSize="9" fontFamily="Georgia, serif" fill={t.accent}>3</text>
          <text x="36.6" y="40.6" textAnchor="middle" fontSize="9" fontFamily="Georgia, serif" fill={t.ink}>8</text>
          <text x="36.6" y="15.5" textAnchor="middle" fontSize="9" fontFamily="Georgia, serif" fill={t.accent2}>1</text>
        </svg>
      );
  }
}
