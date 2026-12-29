import { RANK_LABEL, SUIT_SYMBOL } from '../game/pokerEngine';
import { Card, Suit } from '../game/types';

function getSuitColor(suit: Suit, fourColor: boolean): string {
  if (suit === 'h') return '#9B2226';
  if (suit === 'd') return fourColor ? '#244B7A' : '#9B2226';
  if (suit === 'c') return fourColor ? '#1E5B3A' : '#1E2024';
  return '#1E2024';
}

/** Deterministic small hash returning [-1, 1] for subtle organic resting jitter. */
function cardHash(seed: string, salt = 0): number {
  let h = 2166136261 ^ salt;
  for (let i = 0; i < seed.length; i += 1) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 1000) / 500 - 1;
}

/** Classic casino diamond-lattice back palette: deep wine-red contrasts crisply over green baize. */
export function resolveCardBackPalette(backAccent?: string): { bg: string; ink: string; accent: string } {
  const hex = (backAccent ?? '').toLowerCase();
  // When table felt is green-ish, pair with classic wine-red casino deck; otherwise rich emerald.
  if (hex.includes('14') || hex.includes('0e') || hex.includes('12') || hex.includes('1c') || hex.includes('0b') || hex.includes('21') || hex.includes('29') || hex === '') {
    return { bg: '#5a1a23', ink: 'rgba(240, 236, 225, 0.22)', accent: '#7a2531' };
  }
  return { bg: '#133829', ink: 'rgba(240, 236, 225, 0.20)', accent: '#1b4f3a' };
}

/** Shared classic geometric diamond-lattice poker card back artwork. */
export function ClassicCardBackPattern({
  color,
  className = '',
  compact = false,
}: {
  color?: string;
  className?: string;
  compact?: boolean;
}) {
  const palette = resolveCardBackPalette(color);
  return (
    <div
      style={{
        backgroundColor: palette.bg,
        backgroundImage: `
          repeating-linear-gradient(45deg, transparent 0px, transparent 5px, ${palette.ink} 5px, ${palette.ink} 6px),
          repeating-linear-gradient(-45deg, transparent 0px, transparent 5px, ${palette.ink} 5px, ${palette.ink} 6px),
          radial-gradient(ellipse at 50% 50%, ${palette.accent} 0%, ${palette.bg} 76%)
        `,
      }}
      className={`relative w-full h-full overflow-hidden flex items-center justify-center border border-[#f0ece1]/35 shadow-[inset_0_0_8px_rgba(0,0,0,0.45)] ${className}`}
    >
      {/* Fine inner geometric hairline frame */}
      <div
        className="pointer-events-none absolute border border-[#f0ece1]/28"
        style={{ inset: compact ? '2px' : '3px', borderRadius: compact ? '1px' : '2px' }}
      />
      {/* Classic subtle bone-gold diamond rosette medallion */}
      <div
        className={`relative flex items-center justify-center border border-[#e3cfa2]/48 bg-[#0e0a09]/28 rotate-45 ${
          compact ? 'w-3.5 h-3.5 rounded-[1px]' : 'w-5 h-5 sm:w-6 sm:h-6 rounded-[2px]'
        }`}
      >
        <div
          className={`flex items-center justify-center border border-[#e3cfa2]/28 -rotate-45 ${
            compact ? 'w-2 h-2' : 'w-3 h-3 sm:w-3.5 sm:h-3.5'
          }`}
        >
          <span
            className={`text-[#ecd9ad]/85 font-bold leading-none ${
              compact ? 'text-[7px]' : 'text-[9px] sm:text-[10px]'
            }`}
          >
            ♦
          </span>
        </div>
      </div>
    </div>
  );
}

interface PlayingCardProps {
  card?: Card;
  faceUp?: boolean;
  size?: 'sm' | 'md' | 'lg' | 'xl' | 'metric';
  fourColor?: boolean;
  highlighted?: boolean;
  dimmed?: boolean;
  backAccent?: string;
  dealDelayMs?: number;
  dealFromY?: number;
  dealFromX?: number;
  interactive?: boolean;
  isLifted?: boolean;
  className?: string;
}

const SIZE_MAP = {
  sm: { box: 'w-[46px] h-[64px]', rank: 'text-[14px] leading-none', smallSuit: 'text-[9px] leading-none', centerSuit: 'text-[21px]', radius: 'rounded-[6px]', pad: 'p-1.5' },
  md: { box: 'w-[54px] h-[76px]', rank: 'text-[16px] leading-none', smallSuit: 'text-[10px] leading-none', centerSuit: 'text-[24px]', radius: 'rounded-[7px]', pad: 'p-1.5' },
  lg: { box: 'w-[56px] h-[78px] sm:w-[66px] sm:h-[92px] lg:w-[68px] lg:h-[96px]', rank: 'text-[15px] sm:text-[18px] leading-none', smallSuit: 'text-[10px] sm:text-[11px] leading-none', centerSuit: 'text-[22px] sm:text-[29px]', radius: 'rounded-[7px]', pad: 'p-1.5 sm:p-1.5' },
  // Seated player hole cards: balanced 74px × 104px so they rest cleanly inside the lower felt edge
  xl: { box: 'w-[66px] h-[92px] sm:w-[74px] sm:h-[104px]', rank: 'text-[19px] sm:text-[21px] leading-none', smallSuit: 'text-[11px] sm:text-[12px] leading-none', centerSuit: 'text-[30px] sm:text-[34px]', radius: 'rounded-[8px]', pad: 'p-1.5 sm:p-2' },
  metric: {
    box: 'w-[54px] h-[76px] sm:w-[66px] sm:h-[92px]',
    rank: 'text-[15px] sm:text-[18px] leading-none',
    smallSuit: 'text-[10px] sm:text-[11px] leading-none',
    centerSuit: 'text-[24px] sm:text-[30px]',
    radius: 'rounded-[7px]',
    pad: 'p-1.5',
  },
};

export function PlayingCardSlot({ size = 'lg' }: { size?: 'sm' | 'md' | 'lg' | 'xl' | 'metric' }) {
  const s = SIZE_MAP[size];
  return (
    <div
      className={`relative ${s.box} ${s.radius} flex items-center justify-center shrink-0 select-none pointer-events-none`}
      style={{
        // Subtle recessed baize slot impression (soft continuous border + slight inner sink, no dashed box)
        backgroundColor: 'rgba(0, 0, 0, 0.14)',
        border: '1px solid rgba(239, 233, 220, 0.12)',
        boxShadow:
          'inset 0 2px 5px rgba(0, 0, 0, 0.42), inset 0 0 0 1px rgba(0, 0, 0, 0.16), 0 1px 0 rgba(239, 233, 220, 0.08)',
      }}
      aria-hidden="true"
    >
      <span className="w-1.5 h-1.5 rounded-full bg-[#efe9dc]/10" />
    </div>
  );
}

export function PlayingCard({
  card,
  faceUp = false,
  size = 'lg',
  fourColor = false,
  highlighted = false,
  dimmed = false,
  backAccent = '#142921',
  dealDelayMs = 0,
  dealFromY = -90,
  dealFromX = 0,
  interactive = true,
  isLifted = false,
  className = '',
}: PlayingCardProps) {
  const s = SIZE_MAP[size];
  const color = card ? getSuitColor(card.suit, fourColor) : '#1E2024';
  const rank = card ? RANK_LABEL[card.rank] : '';
  const suitSym = card ? SUIT_SYMBOL[card.suit] : '';

  // Organic non-robotic landing rotation (±3.2°) and subtle curve arc
  const seed = card?.id ?? `${dealFromX}-${dealFromY}`;
  const restRot = Number((cardHash(seed, 11) * 3.2).toFixed(2));
  const restX = Number((cardHash(seed, 23) * 1.8).toFixed(1));
  const restY = Number((cardHash(seed, 37) * 1.4).toFixed(1));
  const arcX = Number((cardHash(seed, 53) * 20).toFixed(1));
  const startRot = Number(((dealFromX < 0 ? -1 : 1) * (14 + Math.abs(cardHash(seed, 71)) * 11)).toFixed(1));

  return (
    <div
      style={
        {
          '--deal-x': `${dealFromX}px`,
          '--deal-y': `${dealFromY}px`,
          '--arc-x': `${arcX}px`,
          '--rest-x': `${restX}px`,
          '--rest-y': `${restY}px`,
          '--rest-rot': `${restRot}deg`,
          '--deal-start-rot': `${startRot}deg`,
          animationDelay: `${dealDelayMs}ms`,
        } as React.CSSProperties
      }
      className={`relative card-perspective shrink-0 animate-card-deal ${s.box} ${
        interactive ? 'card-interactive' : ''
      } ${isLifted ? 'card-lifted z-30' : ''} ${
        highlighted ? 'win-card-highlight z-20' : ''
      } ${dimmed ? 'opacity-45 grayscale-[30%]' : 'opacity-100'} transition-opacity duration-200 ${className}`}
    >
      {/* Dynamic height-coupled contact shadow */}
      <div
        style={{ animationDelay: `${dealDelayMs}ms` }}
        className={`card-contact-shadow animate-card-shadow-land pointer-events-none absolute inset-[2px] ${s.radius} bg-black/58`}
        aria-hidden="true"
      />

      {/* Card body wrapper lifted smoothly on hover / drag */}
      <div className="card-lift-wrap relative w-full h-full">
        <div className={`card-inner ${faceUp && card ? 'is-flipped' : ''}`}>
          {/* Card Back — classic poker diamond-lattice with crisp bone-white border & soft downward shadow */}
          <div
            className={`card-face ${s.radius} bg-[#efe9dc] p-[3px] border border-[#d6cfc0]`}
            style={{
              boxShadow: '0 2px 0 #b8b09d, 0 7px 14px rgba(0,0,0,0.52)',
            }}
          >
            <ClassicCardBackPattern
              color={backAccent}
              compact={size === 'sm'}
              className="rounded-[4px]"
            />
          </div>

          {/* Card Front — warm cream-bone paper (#efe9dc border / #f0ece1 face), crisp ranks & real downward shadow */}
          <div
            className={`card-face card-face-front ${s.radius} border border-[#efe9dc] select-none overflow-hidden`}
            style={{
              background: 'linear-gradient(158deg, #f3efe4 0%, #f0ece1 55%, #e8e2d4 100%)',
              boxShadow:
                '0 2px 0 #c1b9a6, 0 7px 14px rgba(0,0,0,0.50), inset 0 1px 0 rgba(255,255,255,0.6)',
            }}
          >
            {card && (
              <div className={`relative w-full h-full flex flex-col justify-between ${s.pad}`} style={{ color }}>
                {/* Subtle matte paper edge vignette */}
                <div
                  className="absolute inset-0 pointer-events-none"
                  style={{
                    background:
                      'radial-gradient(ellipse at 50% 45%, transparent 58%, rgba(86,74,56,0.075) 100%)',
                  }}
                />

                {/* Top-left rank & suit */}
                <div className="relative flex flex-col items-center leading-none w-fit gap-0.5">
                  <span className={`font-display font-extrabold tracking-tight ${s.rank}`}>{rank}</span>
                  <span className={`${s.smallSuit}`}>{suitSym}</span>
                </div>

                {/* Center crisp suit emblem */}
                <div className={`absolute inset-0 flex items-center justify-center pointer-events-none ${s.centerSuit}`}>
                  <span className="leading-none opacity-92">{suitSym}</span>
                </div>

                {/* Bottom-right mirrored corner */}
                <div className="relative flex flex-col items-center leading-none w-fit self-end rotate-180 gap-0.5">
                  <span className={`font-display font-extrabold tracking-tight ${s.rank}`}>{rank}</span>
                  <span className={`${s.smallSuit}`}>{suitSym}</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
