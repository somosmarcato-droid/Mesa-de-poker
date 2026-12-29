import { AVATAR_OPTIONS } from '../game/rooms';

export function PlayerAvatar({
  avatarId,
  size = 44,
  className = '',
}: {
  avatarId: string;
  size?: number;
  className?: string;
}) {
  const opt = AVATAR_OPTIONS.find((a) => a.id === avatarId) ?? AVATAR_OPTIONS[0];

  return (
    <div
      style={{ width: size, height: size, backgroundColor: opt.bg }}
      className={`rounded-full flex items-center justify-center shrink-0 select-none border-2 border-white/20 shadow-inner ${className}`}
    >
      <svg viewBox="0 0 40 40" className="w-[70%] h-[70%]" aria-hidden="true">
        {avatarId === 'ace' && (
          <path
            d="M20 5 L31 24 C31 28 27 31 23 30 L21.5 29.2 L23 35 L17 35 L18.5 29.2 L17 30 C13 31 9 28 9 24 Z"
            fill={opt.accent}
          />
        )}
        {avatarId === 'royal' && (
          <>
            <path d="M7 28 L5 13 L14 19 L20 9 L26 19 L35 13 L33 28 Z" fill={opt.accent} />
            <rect x="7" y="30" width="26" height="4" rx="2" fill={opt.accent} opacity="0.85" />
          </>
        )}
        {avatarId === 'emerald' && (
          <>
            <circle cx="20" cy="13" r="6.5" fill={opt.accent} />
            <circle cx="13" cy="22" r="6.5" fill={opt.accent} />
            <circle cx="27" cy="22" r="6.5" fill={opt.accent} />
            <path d="M18 25 L22 25 L24 35 L16 35 Z" fill={opt.accent} />
          </>
        )}
        {avatarId === 'crimson' && (
          <path d="M20 5 L33 20 L20 35 L7 20 Z" fill={opt.accent} />
        )}
        {avatarId === 'graphite' && (
          <>
            <circle cx="20" cy="14" r="6.5" fill={opt.accent} />
            <path d="M9 33 C9 25 14 22 20 22 C26 22 31 25 31 33 Z" fill={opt.accent} />
          </>
        )}
        {avatarId === 'amber' && (
          <>
            <circle cx="20" cy="20" r="14" fill="none" stroke={opt.accent} strokeWidth="4" strokeDasharray="6 4" />
            <circle cx="20" cy="20" r="7.5" fill={opt.accent} />
          </>
        )}
      </svg>
    </div>
  );
}

export function CoinIcon({ size = 18, className = '' }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" className={`shrink-0 ${className}`} aria-hidden="true">
      <circle cx="12" cy="12" r="10.5" fill="#F59E0B" stroke="#FDE68A" strokeWidth="1.5" />
      <circle cx="12" cy="12" r="7" fill="none" stroke="#B45309" strokeWidth="1.5" strokeDasharray="3 2" />
      <circle cx="12" cy="12" r="4" fill="#FBBF24" />
    </svg>
  );
}

export function ChipDisc({
  color = '#F59E0B',
  size = 24,
  className = '',
}: {
  color?: string;
  size?: number;
  className?: string;
}) {
  const height = Math.round(size * 0.78);
  return (
    <svg
      width={size}
      height={height}
      viewBox="0 0 36 28"
      className={`shrink-0 ${className}`}
      aria-hidden="true"
    >
      <ellipse cx="18" cy="22" rx="15" ry="4.5" fill="rgba(0,0,0,0.38)" />
      <path d="M3 10.5 L3 17 A15 7.5 0 0 0 33 17 L33 10.5 Z" fill={color} />
      <path d="M3 10.5 L3 17 A15 7.5 0 0 0 33 17 L33 10.5 Z" fill="rgba(0,0,0,0.32)" />
      <path d="M15.5 17.5 L15.5 23.2 A15 7.5 0 0 0 20.5 23.2 L20.5 17.5 Z" fill="#FFFFFF" opacity="0.82" />
      <ellipse cx="18" cy="10.5" rx="15" ry="7.6" fill={color} />
      <ellipse
        cx="18"
        cy="10.5"
        rx="13.2"
        ry="6.5"
        fill="none"
        stroke="rgba(255,255,255,0.88)"
        strokeWidth="2.1"
        strokeDasharray="4.5 7.2"
      />
      <ellipse
        cx="18"
        cy="10.5"
        rx="8.6"
        ry="4.2"
        fill="rgba(255,255,255,0.16)"
        stroke="rgba(0,0,0,0.28)"
        strokeWidth="1"
      />
    </svg>
  );
}

export function CityEmblem({ roomId, accent }: { roomId: string; accent: string }) {
  return (
    <svg viewBox="0 0 220 96" className="w-full h-full" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      {/* Subtle horizon glow */}
      <circle cx="110" cy="76" r="58" fill={accent} opacity="0.14" />
      <circle cx="110" cy="76" r="38" fill={accent} opacity="0.12" />

      {roomId === 'londres' && (
        <g fill="rgba(255,255,255,0.2)">
          {/* Big Ben & London skyline */}
          <rect x="24" y="64" width="28" height="32" />
          <rect x="58" y="52" width="20" height="44" />
          <rect x="88" y="22" width="16" height="74" fill="rgba(255,255,255,0.34)" />
          <polygon points="88,22 96,4 104,22" fill={accent} opacity="0.7" />
          <circle cx="96" cy="34" r="4.5" fill="#FFFFFF" opacity="0.8" />
          {/* Tower Bridge arches */}
          <rect x="116" y="42" width="10" height="54" fill="rgba(255,255,255,0.28)" />
          <rect x="158" y="42" width="10" height="54" fill="rgba(255,255,255,0.28)" />
          <polygon points="116,42 121,30 126,42" fill={accent} opacity="0.65" />
          <polygon points="158,42 163,30 168,42" fill={accent} opacity="0.65" />
          <rect x="126" y="66" width="32" height="5" />
          <rect x="126" y="49" width="32" height="3" />
          <rect x="176" y="58" width="24" height="38" />
          <circle cx="38" cy="40" r="14" fill="none" stroke="rgba(255,255,255,0.28)" strokeWidth="2.5" />
        </g>
      )}

      {roomId === 'sidney' && (
        <g>
          {/* Opera House sails */}
          <path d="M26 88 Q42 36 86 88 Z" fill="rgba(255,255,255,0.34)" />
          <path d="M58 88 Q80 24 124 88 Z" fill="rgba(255,255,255,0.44)" />
          <path d="M98 88 Q116 42 152 88 Z" fill="rgba(255,255,255,0.3)" />
          <path d="M132 88 Q154 52 178 88 Z" fill={accent} opacity="0.5" />
          {/* Harbour bridge */}
          <path d="M12 88 Q110 18 208 88" fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="3.5" />
          <rect x="0" y="86" width="220" height="10" fill="rgba(0,0,0,0.2)" />
        </g>
      )}

      {roomId === 'moscu' && (
        <g fill="rgba(255,255,255,0.26)">
          {/* Stylized cathedral onion domes */}
          <rect x="44" y="58" width="18" height="38" />
          <path d="M42 58 Q53 34 64 58 Z" fill={accent} opacity="0.72" />
          <rect x="74" y="42" width="22" height="54" />
          <path d="M72 42 Q85 16 98 42 Z" fill="rgba(255,255,255,0.4)" />
          <rect x="102" y="28" width="28" height="68" fill="rgba(255,255,255,0.32)" />
          <path d="M99 28 Q116 0 133 28 Z" fill={accent} opacity="0.82" />
          <rect x="136" y="44" width="22" height="52" />
          <path d="M134 44 Q147 18 160 44 Z" fill="rgba(255,255,255,0.38)" />
          <rect x="164" y="60" width="20" height="36" />
          <path d="M162 60 Q174 38 186 60 Z" fill={accent} opacity="0.65" />
          <rect x="18" y="72" width="202" height="24" fill="rgba(0,0,0,0.18)" />
        </g>
      )}

      {roomId === 'vegas' && (
        <g>
          {/* Neon desert skyline + diamond star */}
          <rect x="20" y="54" width="24" height="42" fill="rgba(255,255,255,0.18)" />
          <rect x="48" y="34" width="22" height="62" fill="rgba(255,255,255,0.28)" />
          <polygon points="74,96 96,44 118,96" fill={accent} opacity="0.45" />
          <rect x="114" y="22" width="28" height="74" fill="rgba(255,255,255,0.32)" />
          <rect x="148" y="40" width="24" height="56" fill="rgba(255,255,255,0.22)" />
          <polygon points="172,96 184,18 196,96" fill="rgba(255,255,255,0.28)" />
          <ellipse cx="184" cy="30" rx="10" ry="3.5" fill={accent} opacity="0.85" />
          {/* Iconic star */}
          <polygon points="128,8 131,15 139,15 132,20 135,28 128,23 121,28 124,20 117,15 125,15" fill={accent} opacity="0.88" />
        </g>
      )}

      {roomId === 'macao' && (
        <g>
          {/* Lotus tower silhouette */}
          <rect x="28" y="52" width="22" height="44" fill="rgba(255,255,255,0.18)" />
          <rect x="56" y="40" width="20" height="56" fill="rgba(255,255,255,0.24)" />
          <path d="M90 96 L104 42 L116 42 L130 96 Z" fill="rgba(255,255,255,0.28)" />
          <path d="M84 48 Q110 8 136 48 Q110 62 84 48 Z" fill={accent} opacity="0.72" />
          <rect x="108" y="4" width="4" height="22" fill="#FFFFFF" opacity="0.8" />
          <rect x="144" y="46" width="22" height="50" fill="rgba(255,255,255,0.24)" />
          <rect x="172" y="58" width="24" height="38" fill="rgba(255,255,255,0.18)" />
          {/* Subtle crown accents */}
          <circle cx="110" cy="40" r="5" fill="#FDE68A" opacity="0.85" />
        </g>
      )}
    </svg>
  );
}
