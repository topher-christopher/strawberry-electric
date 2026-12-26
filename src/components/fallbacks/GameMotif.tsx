/** Small per-game vector motifs used on spines, TV previews and the stats list. */
import { DotGlyph } from './DotGlyph';
import { EmblemGroup } from './Emblem';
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
    case 'tape-return':
      return (
        <svg viewBox="0 0 48 48" style={s} className={className}>
          <rect x="4" y="4" width="40" height="40" rx="5" fill="#141734" stroke="#363c70" strokeWidth="1.5" />
          <rect x="7" y="7" width="9" height="20" rx="2" fill="#2a2a30" />
          <rect x="8.5" y="11" width="6" height="11" rx="1" fill="#7fcfc1" />
          <rect x="31" y="22" width="10" height="19" rx="2" fill="#2a2a30" />
          <rect x="32.5" y="26" width="7" height="11" rx="1" fill="#ffd23f" />
          <rect x="7" y="30" width="22" height="9" rx="2" fill="#2a2a30" />
          <rect x="11" y="31.5" width="14" height="6" rx="1" fill="#cdbdf7" />
          <rect x="16" y="16" width="22" height="10" rx="2.5" fill="#ff3d6e" style={{ filter: 'drop-shadow(0 0 3px #ff3d6e)' }} />
          <path d="M23.5 18.5c3.2 0 4.6 1.6 4 4-.6 2.4-2.4 3.2-4 3.4-1.6-.2-3.4-1-4-3.4-.6-2.4.8-4 4-4z" fill="#fff" />
          <path d="M24.6 17.8l-2.4 3.6h1.6l-.8 2.8 2.8-3.8h-1.6z" fill="#ffd23f" />
          <path d="M44 18v8" stroke="#5dff8a" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );
    case 'next-train':
      return (
        <svg viewBox="0 0 48 48" style={s} className={className}>
          <path d="M2 14h44M2 24h44M2 34h44" stroke="#b9b2a5" strokeWidth="1.4" />
          <rect x="5" y="9.5" width="22" height="9" rx="4.5" fill="#d9dcdc" stroke="#7b8585" strokeWidth="1" />
          <rect x="7" y="9.5" width="18" height="2.4" rx="1.2" fill="#ed8b00" />
          <rect x="18" y="19.5" width="25" height="9" rx="4.5" fill="#d9dcdc" stroke="#7b8585" strokeWidth="1" />
          <rect x="20" y="19.5" width="21" height="2.4" rx="1.2" fill="#009cde" />
          <rect x="8" y="29.5" width="18" height="9" rx="4.5" fill="#d9dcdc" stroke="#7b8585" strokeWidth="1" />
          <rect x="10" y="29.5" width="14" height="2.4" rx="1.2" fill="#bf0d3e" />
          <path d="M28 14l3-2.6v5.2z" fill="#2a2826" />
          <path d="M15 24l-3-2.6v5.2z" fill="#2a2826" />
          <circle cx="40" cy="40" r="3.4" fill="#919d9d" />
          <circle cx="32" cy="40" r="3.4" fill="#ed8b00" />
        </svg>
      );
    case 'pop-them-2':
      return (
        <svg viewBox="0 0 48 48" style={s} className={className}>
          <defs>
            <linearGradient id="gm-holo" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#ffd6ec" />
              <stop offset="0.45" stopColor="#d9ceff" />
              <stop offset="0.75" stopColor="#c4f5ee" />
              <stop offset="1" stopColor="#ffe9b8" />
            </linearGradient>
          </defs>
          <rect x="4" y="4" width="40" height="40" rx="6" fill="#2a2238" />
          {[
            [7, 7, '#ff4fa3'],
            [25, 7, '#7c5cff'],
            [7, 25, '#22b8a6'],
            [25, 25, '#ffb020'],
          ].map(([x, y, c], i) => (
            <g key={i}>
              <rect x={x as number} y={y as number} width="16" height="16" rx="4" fill={c as string} />
              <rect x={x as number} y={y as number} width="16" height="16" rx="4" fill="url(#gm-holo)" opacity="0.35" />
              <path d={`M${(x as number) + 3} ${(y as number) + 5} q4 -3 9 -1`} stroke="#fff" strokeOpacity="0.7" strokeWidth="1.6" fill="none" strokeLinecap="round" />
            </g>
          ))}
          <path d="M26 15l-6 9h4l-2 8 7-10h-4l2-7z" fill="#fff" stroke="#2a2238" strokeWidth="1.2" strokeLinejoin="round" />
          <text x="37" y="44" textAnchor="middle" fontSize="11" fontWeight="900" fill="#ffd1ec" fontFamily="Bungee, Impact, sans-serif">2</text>
        </svg>
      );
    case 'wordberry':
      return (
        <svg viewBox="0 0 48 48" style={s} className={className}>
          <rect x="2" y="2" width="44" height="44" rx="7" fill="#fff0f3" stroke="#e8b4c0" />
          {[
            [6, 7, '#1f8a4c', 'B'],
            [18.5, 7, '#d99a00', 'E'],
            [31, 7, '#8d7f84', 'R'],
            [6, 20, '#1f8a4c', 'R'],
            [18.5, 20, '#1f8a4c', 'Y'],
          ].map(([x, y, c, l], i) => (
            <g key={i}>
              <rect x={x as number} y={y as number} width="11" height="11" rx="2.5" fill={c as string} />
              <text x={(x as number) + 5.5} y={(y as number) + 8.6} textAnchor="middle" fontSize="8.5" fontWeight="900" fill="#fff" fontFamily="system-ui, sans-serif">{l}</text>
            </g>
          ))}
          <EmblemGroup transform="translate(22 19) scale(0.27)" />
        </svg>
      );
    case 'dots':
      return (
        <svg viewBox="0 0 48 48" style={s} className={className}>
          <path d="M10 10h14v14h14v14" stroke="#ef3e5b" strokeWidth="5" fill="none" strokeLinecap="round" strokeLinejoin="round" opacity="0.35" />
          {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
            <g key={i} transform={`translate(${2 + (i % 3) * 14} ${2 + Math.floor(i / 3) * 14})`}>
              <svg width="16" height="16" viewBox="0 0 40 40">
                <DotGlyph kind={[0, 0, 3, 1, 0, 0, 2, 3, 0][i]} />
              </svg>
            </g>
          ))}
        </svg>
      );
    case 'paper-moon':
      return (
        <svg viewBox="0 0 48 48" style={s} className={className}>
          {[
            ['M24 4L41.3 14 24 24z', '#2e6f73'],
            ['M41.3 14v20L24 24z', '#255b63'],
            ['M41.3 34L24 44V24z', '#e4572e'],
            ['M24 44L6.7 34 24 24z', '#c9482a'],
            ['M6.7 34V14L24 24z', '#2e6f73'],
            ['M6.7 14L24 4v20z', '#367f82'],
          ].map(([d, c]) => (
            <path key={d} d={d} fill={c} stroke={c} strokeWidth="0.6" strokeLinejoin="round" />
          ))}
          {/* A crescent folded from four strips */}
          <path d="M27 9L15 15l6 6z" fill="#fbf0d6" />
          <path d="M15 15l-3 10 8 0 1-4z" fill="#ecdcb8" />
          <path d="M12 25l5 10 7-5-4-5z" fill="#fbf0d6" />
          <path d="M17 35l13 2-6-7z" fill="#dfcda4" />
        </svg>
      );
    case 'strawberry-fade':
      return (
        <svg viewBox="0 0 48 48" style={s} className={className}>
          {['#fbe3ec', '#f3b6cd', '#e083b3', '#f7c9b8', '#ea94a6', '#c764a4', '#f0a98f', '#d9707f', '#a0478f'].map((c, i) => (
            <rect key={c} x={4 + (i % 3) * 13.3} y={4 + Math.floor(i / 3) * 13.3} width="13.6" height="13.6" fill={c} />
          ))}
          <circle cx="10.7" cy="10.7" r="1.4" fill="#2f2a38" />
          <circle cx="37.3" cy="37.3" r="1.4" fill="#2f2a38" />
        </svg>
      );
    case 'triple-berry':
      return (
        <svg viewBox="0 0 48 48" style={s} className={className}>
          {(
            [
              [3, 4, '#4f8445', '#fff', '1'],
              [25, 4, '#d8385c', '#fff', '2'],
              [14, 25, '#fff1df', '#5a2338', '3'],
            ] as const
          ).map(([x, y, c, ink, l]) => (
            <g key={l}>
              <rect x={x} y={y} width="20" height="20" rx="6" fill={c} />
              <text x={x + 10} y={y + 14.500} textAnchor="middle" fontSize="13" fontWeight="800" fill={ink} fontFamily="system-ui, sans-serif">{l}</text>
            </g>
          ))}
        </svg>
      );
    case 'track-operator':
      return (
        <svg viewBox="0 0 48 48" style={s} className={className}>
          <rect x="2" y="2" width="44" height="44" rx="6" fill="#3f4a3a" />
          <path d="M14 2v14l20 14v16M34 2v14L14 30v16" stroke="#77736b" strokeWidth="7" fill="none" />
          <path d="M14 2v14l20 14v16M34 2v14L14 30v16" stroke="#c9cdd1" strokeWidth="3" fill="none" />
          <path d="M14 2v14l20 14v16M34 2v14L14 30v16" stroke="#77736b" strokeWidth="1.2" fill="none" />
          <rect x="30" y="34" width="8" height="12" rx="2.5" fill="#dde1e5" stroke="#4f555b" />
          <rect x="33" y="34" width="2" height="12" fill="#009cde" />
          <circle cx="14" cy="16" r="5" fill="#fffaf0" stroke="#4a4d52" strokeWidth="1.5" />
          <path d="M11.5 16h4.5m-2-2 2 2-2 2" stroke="#2a2826" strokeWidth="1.4" fill="none" strokeLinecap="round" />
          <rect x="38" y="4" width="7" height="13" rx="2" fill="#1e2023" />
          <circle cx="41.5" cy="8" r="2" fill="#ff3b3b" />
          <circle cx="41.5" cy="13" r="2" fill="#3ee07a" opacity="0.35" />
        </svg>
      );
    case 'tape-jam':
      return (
        <svg viewBox="0 0 48 48" style={s} className={className}>
          <rect x="3" y="3" width="42" height="42" rx="5" fill="#1d1830" stroke="#2d2645" strokeWidth="1.5" />
          <rect x="1" y="12" width="3.5" height="10" rx="1" fill="#ff3d6e" />
          <rect x="43.5" y="26" width="3.5" height="14" rx="1" fill="#38d6c4" />
          <rect x="18" y="1" width="12" height="3.5" rx="1" fill="#ffd23f" />
          <rect x="8" y="13" width="18" height="8" rx="2" fill="#2a2a30" />
          <rect x="11" y="14.5" width="12" height="5" rx="1" fill="#ff3d6e" />
          <rect x="30" y="22" width="8" height="18" rx="2" fill="#2a2a30" />
          <rect x="31.5" y="25" width="5" height="12" rx="1" fill="#38d6c4" />
          <rect x="10" y="27" width="14" height="14" rx="2" fill="#2a2a30" />
          <rect x="12" y="29" width="10" height="10" rx="1" fill="#ffd23f" />
          <path d="M20 8h8M24 6v4" stroke="#ffd23f" strokeWidth="1.4" strokeLinecap="round" />
          <circle cx="39" cy="10" r="3" fill="#f6f0ff" />
          <circle cx="40.2" cy="9" r="2.6" fill="#1d1830" />
        </svg>
      );
    case 'mahjong':
      return (
        <svg viewBox="0 0 48 48" style={s} className={className}>
          {[
            [4, 12, -10, '#2e7d5b'],
            [17, 8, 0, '#c4302b'],
            [30, 12, 10, '#1f6fb5'],
          ].map(([x, y, r, c], i) => (
            <g key={i} transform={`rotate(${r} ${(x as number) + 7} ${(y as number) + 12})`}>
              <rect x={x as number} y={(y as number) + 3} width="14" height="20" rx="2.6" fill="#1d5a40" />
              <rect x={x as number} y={y as number} width="14" height="20" rx="2.6" fill="#fbf6e6" stroke="#d6c393" strokeWidth="0.8" />
              {i === 0 && [6, 10, 14].map((yy) => <rect key={yy} x={(x as number) + 5.5} y={(y as number) + yy - 2} width="3" height="5" rx="1.2" fill={c as string} />)}
              {i === 1 && <text x={(x as number) + 7} y={(y as number) + 15} textAnchor="middle" fontSize="11" fontWeight="700" fill={c as string} fontFamily="'Songti SC', serif">中</text>}
              {i === 2 && [7, 13].map((yy) => <circle key={yy} cx={(x as number) + 7} cy={(y as number) + yy} r="2.6" fill="none" stroke={c as string} strokeWidth="1.6" />)}
            </g>
          ))}
        </svg>
      );
    case 'butter-melt':
      return (
        <svg viewBox="0 0 48 48" style={s} className={className}>
          <path d="M24 26l18 9-18 9-18-9z" fill="#c9955a" stroke="#8a5a31" strokeWidth="1" />
          <path d="M6 35v3l18 9v-3z" fill="#a87443" />
          <path d="M42 35v3l-18 9v-3z" fill="#8a5a31" />
          <path d="M24 31l5 2.5-5 2.5-5-2.5z" fill="#2b2622" />
          <path d="M24 6l9 4.5v16L24 31l-9-4.5v-16z" fill="#ffe08a" />
          <path d="M24 6l9 4.5-9 4.5-9-4.5z" fill="#fff2bf" />
          <path d="M24 15v16l9-4.5v-16z" fill="#f2c45a" />
          <path d="M15 14.5l9 4.5M15 18.5l9 4.5M15 22.5l9 4.5" stroke="#d6a548" strokeWidth="0.8" />
          <path d="M11 4c1.5 2-1.5 3 0 5M37 3c1.5 2-1.5 3 0 5" stroke="#c44b2b" strokeWidth="1.4" fill="none" strokeLinecap="round" opacity="0.7" />
        </svg>
      );
  }
}
