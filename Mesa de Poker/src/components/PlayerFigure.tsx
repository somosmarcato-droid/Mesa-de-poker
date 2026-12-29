export type FigureMood = 'idle' | 'thinking' | 'betting' | 'winning' | 'folded' | 'allin';

interface PlayerFigureProps {
  name: string;
  level: number;
  chipsText: string;
  variant: 'player' | 'londres' | 'sidney' | 'moscu' | 'vegas' | 'macao' | 'local2';
  mood: FigureMood;
  isActive: boolean;
  timeLeft: number;
  totalTime: number;
  position: 'top' | 'bottom';
  accentColor: string;
  onClick?: () => void;
}

const VARIANT_STYLE: Record<
  PlayerFigureProps['variant'],
  { shirt: string; tie: string; skin: string; hat?: string; glasses?: boolean; scarf?: boolean; badge: string }
> = {
  player: { shirt: '#1E293B', tie: '#F59E0B', skin: '#F3D2B8', badge: '#F59E0B' },
  local2: { shirt: '#1E3A8A', tie: '#38BDF8', skin: '#EBC3A6', badge: '#38BDF8' },
  londres: { shirt: '#064E3B', tie: '#34D399', skin: '#F1CFB3', hat: '#111827', badge: '#10B981' },
  sidney: { shirt: '#0E7490', tie: '#67E8F9', skin: '#E2B492', glasses: true, badge: '#06B6D4' },
  moscu: { shirt: '#7F1D1D', tie: '#FDA4AF', skin: '#F4D8C1', scarf: true, badge: '#F43F5E' },
  vegas: { shirt: '#1E1B4B', tie: '#FBBF24', skin: '#D9A782', glasses: true, hat: '#78350F', badge: '#F59E0B' },
  macao: { shirt: '#18181B', tie: '#EF4444', skin: '#F2D0B6', glasses: true, badge: '#EF4444' },
};

/**
 * Clean modular placeholder character ("muñeco") sitting at the table.
 * Designed as an isolated component so full custom artwork/avatars can easily swap in later.
 */
export function PlayerFigure({
  name,
  level,
  chipsText,
  variant,
  mood,
  isActive,
  timeLeft,
  totalTime,
  position,
  accentColor,
  onClick,
}: PlayerFigureProps) {
  const st = VARIANT_STYLE[variant] ?? VARIANT_STYLE.player;
  const ringSize = 68;
  const stroke = 3.5;
  const r = (ringSize - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const hasTimer = isActive && totalTime > 0;
  const pct = hasTimer ? Math.max(0, Math.min(1, timeLeft / totalTime)) : 1;
  const offset = circ * (1 - pct);
  const ringColor = !isActive
    ? 'rgba(255,255,255,0.14)'
    : pct > 0.5
    ? '#10B981'
    : pct > 0.28
    ? '#F59E0B'
    : '#EF4444';

  const moodClass =
    mood === 'winning'
      ? '-translate-y-1.5 scale-105'
      : mood === 'folded'
      ? 'opacity-55 scale-95'
      : mood === 'betting'
      ? position === 'top'
        ? 'translate-y-1'
        : '-translate-y-1'
      : mood === 'allin'
      ? 'scale-105'
      : '';

  const eyeOffsetY = mood === 'folded' ? 1.8 : mood === 'thinking' ? -0.6 : 0;

  return (
    <div
      onClick={onClick}
      className={`flex items-center gap-2.5 select-none transition-all duration-300 ${moodClass} ${
        position === 'top' ? 'flex-row' : 'flex-row'
      }`}
    >
      {/* Articulated Geometric Pawn / Character + Timer Ring */}
      <div className="relative shrink-0 flex items-center justify-center" style={{ width: ringSize, height: ringSize }}>
        {/* Active glow halo */}
        {(isActive || mood === 'winning' || mood === 'allin') && (
          <div
            className="absolute inset-0 rounded-full blur-md opacity-45 pointer-events-none transition-opacity duration-300"
            style={{
              backgroundColor:
                mood === 'winning' ? '#FBBF24' : mood === 'allin' ? '#EF4444' : accentColor,
            }}
          />
        )}

        {/* Turn timer SVG ring */}
        <svg
          width={ringSize}
          height={ringSize}
          className="absolute inset-0 -rotate-90 pointer-events-none"
          aria-hidden="true"
        >
          <circle cx={ringSize / 2} cy={ringSize / 2} r={r} fill="rgba(9,15,29,0.82)" stroke="rgba(255,255,255,0.12)" strokeWidth={stroke} />
          <circle
            cx={ringSize / 2}
            cy={ringSize / 2}
            r={r}
            fill="none"
            stroke={ringColor}
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={circ}
            strokeDashoffset={offset}
            style={{ transition: 'stroke-dashoffset 0.25s linear, stroke 0.2s ease' }}
          />
        </svg>

        {/* Character SVG Figure */}
        <svg
          viewBox="0 0 64 64"
          className={`relative z-10 w-[56px] h-[56px] rounded-full overflow-hidden transition-transform duration-300 ${
            mood === 'thinking' ? 'rotate-[-4deg]' : mood === 'winning' ? 'rotate-[2deg]' : ''
          }`}
          aria-hidden="true"
        >
          {/* Backdrop circle tint */}
          <defs>
            <radialGradient id={`fig-bg-${variant}-${position}`} cx="40%" cy="25%" r="75%">
              <stop offset="0%" stopColor="rgba(255,255,255,0.16)" />
              <stop offset="100%" stopColor="rgba(2,6,23,0.45)" />
            </radialGradient>
          </defs>
          <circle cx="32" cy="32" r="32" fill={`url(#fig-bg-${variant}-${position})`} />

          {/* Shoulders / Suit Torso */}
          <path
            d="M11 64 C11 46 20 40 32 40 C44 40 53 46 53 64 Z"
            fill={st.shirt}
          />
          {/* Subtle collar/lapel */}
          <path d="M26 41 L32 52 L38 41 Z" fill="rgba(255,255,255,0.9)" />
          {/* Tie or scarf */}
          {st.scarf ? (
            <path d="M18 44 Q32 51 46 44 L44 50 Q32 57 20 50 Z" fill={st.tie} />
          ) : (
            <path d="M30 43 L34 43 L35 55 L32 60 L29 55 Z" fill={st.tie} />
          )}

          {/* Neck */}
          <rect x="28" y="34" width="8" height="9" rx="3" fill={st.skin} opacity="0.92" />

          {/* Ears */}
          <circle cx="19" cy="27" r="3.2" fill={st.skin} />
          <circle cx="45" cy="27" r="3.2" fill={st.skin} />

          {/* Head */}
          <ellipse cx="32" cy="26" rx="12.5" ry="13.5" fill={st.skin} />
          {/* Subtle cheek shading */}
          <ellipse cx="24" cy="30" rx="2.5" ry="1.4" fill="rgba(239,68,68,0.16)" />
          <ellipse cx="40" cy="30" rx="2.5" ry="1.4" fill="rgba(239,68,68,0.16)" />

          {/* Hair / Hat */}
          {st.hat ? (
            <g>
              <rect x="17" y="13" width="30" height="4.5" rx="2" fill={st.hat} />
              <path d="M21 14 L23 5 C23 3 41 3 41 5 L43 14 Z" fill={st.hat} />
              <rect x="22" y="11" width="20" height="2.4" fill={st.badge} opacity="0.85" />
            </g>
          ) : (
            <path
              d="M19.5 23 C19.5 11 44.5 11 44.5 23 C42 16 22 16 19.5 23 Z"
              fill={variant === 'local2' ? '#1E3A8A' : '#1E293B'}
            />
          )}

          {/* Eyes or Sunglasses */}
          {st.glasses ? (
            <g transform={`translate(0, ${eyeOffsetY})`}>
              <rect x="21.5" y="22.5" width="9.5" height="6" rx="2" fill="#0F172A" />
              <rect x="33" y="22.5" width="9.5" height="6" rx="2" fill="#0F172A" />
              <rect x="30.5" y="24.5" width="3" height="1.8" fill="#0F172A" />
              <line x1="23" y1="24" x2="27" y2="27" stroke="rgba(255,255,255,0.45)" strokeWidth="1.2" strokeLinecap="round" />
              <line x1="34.5" y1="24" x2="38.5" y2="27" stroke="rgba(255,255,255,0.45)" strokeWidth="1.2" strokeLinecap="round" />
            </g>
          ) : (
            <g transform={`translate(0, ${eyeOffsetY})`}>
              {mood === 'winning' ? (
                <>
                  <path d="M24 25 Q27 22 30 25" fill="none" stroke="#1E293B" strokeWidth="2.1" strokeLinecap="round" />
                  <path d="M34 25 Q37 22 40 25" fill="none" stroke="#1E293B" strokeWidth="2.1" strokeLinecap="round" />
                </>
              ) : (
                <>
                  <circle cx="27" cy="25" r={mood === 'allin' ? 2.4 : 2} fill="#0F172A" />
                  <circle cx="37" cy="25" r={mood === 'allin' ? 2.4 : 2} fill="#0F172A" />
                  <circle cx="27.7" cy="24.3" r="0.6" fill="#FFFFFF" />
                  <circle cx="37.7" cy="24.3" r="0.6" fill="#FFFFFF" />
                </>
              )}
              {/* Eyebrows expressing mood */}
              {mood === 'thinking' || mood === 'allin' ? (
                <>
                  <line x1="24" y1="20.5" x2="29.5" y2="21.8" stroke="#1E293B" strokeWidth="1.8" strokeLinecap="round" />
                  <line x1="40" y1="20.5" x2="34.5" y2="21.8" stroke="#1E293B" strokeWidth="1.8" strokeLinecap="round" />
                </>
              ) : null}
            </g>
          )}

          {/* Mouth */}
          {mood === 'winning' ? (
            <path d="M27.5 31 Q32 35.5 36.5 31" fill="none" stroke="#7C2D12" strokeWidth="2" strokeLinecap="round" />
          ) : mood === 'folded' ? (
            <path d="M28.5 33 Q32 31.2 35.5 33" fill="none" stroke="#7C2D12" strokeWidth="1.7" strokeLinecap="round" />
          ) : mood === 'thinking' ? (
            <line x1="29.5" y1="32.2" x2="35" y2="31.8" stroke="#7C2D12" strokeWidth="1.7" strokeLinecap="round" />
          ) : (
            <path d="M28.5 31.5 Q32 33.8 35.5 31.5" fill="none" stroke="#7C2D12" strokeWidth="1.7" strokeLinecap="round" />
          )}
        </svg>

        {/* Level / timer pill */}
        <span
          className="absolute -bottom-1 -right-1 z-20 px-1.5 py-0.5 rounded-full bg-[#0d1110] border border-white/15 text-[9px] font-mono font-bold text-[#d4b679] leading-none tabular-nums"
        >
          {hasTimer ? `${Math.ceil(timeLeft)}s` : `N${level}`}
        </span>
      </div>

      {/* Compact Sober Nameplate */}
      <div className="bg-[#0e1211]/88 border border-white/10 rounded-lg px-2.5 py-1 shadow-md min-w-[78px]">
        <div className="font-display font-bold text-sm text-[#e8e3d8] leading-none truncate max-w-[104px]">
          {name}
        </div>
        <div className="font-mono font-semibold text-xs text-[#d6b676] tabular-nums leading-tight mt-0.5">
          {chipsText}
        </div>
      </div>
    </div>
  );
}
