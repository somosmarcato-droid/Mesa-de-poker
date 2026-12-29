import { useMemo } from 'react';

interface ChipPalette {
  top: string;
  topLight: string;
  side: string;
  sideDark: string;
  edgeSpot: string;
  innerRing: string;
  inlay: string;
  text: string;
  label: string;
  value: number;
}

/**
 * Sober matte clay palettes synchronized with chipDenominations.ts
 */
export const CHIP_DENOMINATIONS: ChipPalette[] = [
  {
    value: 10000,
    label: '10K',
    top: '#a67d34',
    topLight: '#c79e51',
    side: '#7a5a22',
    sideDark: '#423010',
    edgeSpot: '#efe8d8',
    innerRing: '#8a6729',
    inlay: '#f0e9da',
    text: '#3b290b',
  },
  {
    value: 5000,
    label: '5K',
    top: '#24282b',
    topLight: '#3c4247',
    side: '#16191b',
    sideDark: '#090b0c',
    edgeSpot: '#c2a266',
    innerRing: '#9c804b',
    inlay: '#1c2023',
    text: '#e6dcc5',
  },
  {
    value: 1000,
    label: '1K',
    top: '#5a3256',
    topLight: '#764770',
    side: '#3d213a',
    sideDark: '#21101f',
    edgeSpot: '#e2dac9',
    innerRing: '#4e2b4b',
    inlay: '#eee6d9',
    text: '#391d36',
  },
  {
    value: 500,
    label: '500',
    top: '#5a3256',
    topLight: '#764770',
    side: '#3d213a',
    sideDark: '#21101f',
    edgeSpot: '#e2dac9',
    innerRing: '#4e2b4b',
    inlay: '#eee6d9',
    text: '#391d36',
  },
  {
    value: 100,
    label: '100',
    top: '#8c2a31',
    topLight: '#aa3b44',
    side: '#651d23',
    sideDark: '#360e11',
    edgeSpot: '#e4dcca',
    innerRing: '#752229',
    inlay: '#eee7da',
    text: '#4a1419',
  },
  {
    value: 25,
    label: '25',
    top: '#1b5840',
    topLight: '#287255',
    side: '#123e2d',
    sideDark: '#082117',
    edgeSpot: '#dfd7c5',
    innerRing: '#164a35',
    inlay: '#ede7da',
    text: '#103727',
  },
  {
    value: 5,
    label: '5',
    top: '#e3dcd0',
    topLight: '#efeae0',
    side: '#bab09e',
    sideDark: '#7a705f',
    edgeSpot: '#8b2a31',
    innerRing: '#9b907d',
    inlay: '#f0ebe1',
    text: '#231f1a',
  },
];

function getPaletteByAccent(color?: string): ChipPalette {
  if (!color) return CHIP_DENOMINATIONS[4];
  const lower = color.toLowerCase();
  if (lower.includes('f59e0b') || lower.includes('fbbf24') || lower.includes('d97706') || lower.includes('b8893c') || lower.includes('a67d34')) return CHIP_DENOMINATIONS[0];
  if (lower.includes('10b981') || lower.includes('059669') || lower.includes('34d399') || lower.includes('1b5840')) return CHIP_DENOMINATIONS[5];
  if (lower.includes('5a3256') || lower.includes('7c3aed') || lower.includes('06b6d4') || lower.includes('2563eb')) return CHIP_DENOMINATIONS[3];
  if (lower.includes('ef4444') || lower.includes('f43f5e') || lower.includes('dc2626') || lower.includes('8c2a31')) return CHIP_DENOMINATIONS[4];
  if (lower.includes('e3dcd0') || lower.includes('f0ece1')) return CHIP_DENOMINATIONS[6];
  return CHIP_DENOMINATIONS[1];
}

// Precomputed fluted vertical edge tick X coordinates along the front visible rim (x in 4..44)
const FLUTE_ANGLES = Array.from({ length: 17 }, (_, i) => ((i + 1) * Math.PI) / 18);

/**
 * Single detailed SVG matte clay casino chip drawn in oblique perspective
 * with fluted edge grooves, cleanly aligned clipped edge spots, and recessed center inlay.
 */
export function Chip3D({
  palette,
  color,
  width = 36,
  showShadow = true,
  showLabel = true,
  className = '',
}: {
  palette?: ChipPalette;
  color?: string;
  width?: number;
  showShadow?: boolean;
  showLabel?: boolean;
  className?: string;
}) {
  const p = palette ?? getPaletteByAccent(color);
  const height = Math.round(width * 0.72);
  const gradId = useMemo(
    () => `chip-g-${p.value}-${p.side.replace('#', '')}-${Math.round(width)}`,
    [p.side, p.value, width]
  );

  return (
    <svg
      width={width}
      height={height}
      viewBox="0 0 48 34"
      className={`shrink-0 overflow-visible ${className}`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`${gradId}-side`} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor={p.sideDark} />
          <stop offset="22%" stopColor={p.side} />
          <stop offset="50%" stopColor={p.topLight} />
          <stop offset="78%" stopColor={p.side} />
          <stop offset="100%" stopColor={p.sideDark} />
        </linearGradient>
        <radialGradient id={`${gradId}-top`} cx="36%" cy="30%" r="74%">
          <stop offset="0%" stopColor={p.topLight} />
          <stop offset="56%" stopColor={p.top} />
          <stop offset="100%" stopColor={p.sideDark} />
        </radialGradient>
        <clipPath id={`${gradId}-top-clip`}>
          <ellipse cx="24" cy="13" rx="20" ry="10.2" />
        </clipPath>
        <clipPath id={`${gradId}-side-clip`}>
          <path d="M4 13 L4 21.6 A20 10.2 0 0 0 44 21.6 L44 13 Z" />
        </clipPath>
      </defs>

      {/* Soft grounded contact shadow */}
      {showShadow && (
        <ellipse cx="24" cy="27.8" rx="20.2" ry="5.8" fill="rgba(0,0,0,0.44)" />
      )}

      {/* Extruded 3D cylindrical side wall */}
      <g clipPath={`url(#${gradId}-side-clip)`}>
        <path
          d="M4 13 L4 21.6 A20 10.2 0 0 0 44 21.6 L44 13 Z"
          fill={`url(#${gradId}-side)`}
        />

        {/* 3 aligned clay edge spots visible across the front rim */}
        <path d="M7.2 17.5 L7.2 26.5 L12.2 27.6 L12.2 19.2 Z" fill={p.edgeSpot} opacity="0.88" />
        <path d="M20.8 22.8 L20.8 32.2 L27.2 32.2 L27.2 22.8 Z" fill={p.edgeSpot} opacity="0.95" />
        <path d="M35.8 19.2 L35.8 27.6 L40.8 26.5 L40.8 17.5 Z" fill={p.edgeSpot} opacity="0.84" />

        {/* Fine fluted / ribbed milled edge grooves */}
        {FLUTE_ANGLES.map((a, idx) => {
          const x = 24 + Math.cos(a) * 20;
          const y = 13 + Math.sin(a) * 10.2;
          return (
            <g key={idx}>
              <line x1={x} y1={y - 0.5} x2={x} y2={y + 8.8} stroke="rgba(0,0,0,0.22)" strokeWidth="0.65" />
              <line x1={x + 0.55} y1={y - 0.5} x2={x + 0.55} y2={y + 8.8} stroke="rgba(255,248,232,0.10)" strokeWidth="0.4" />
            </g>
          );
        })}

        {/* Bottom rim shadow bevel */}
        <path
          d="M4 21.6 A20 10.2 0 0 0 44 21.6"
          fill="none"
          stroke="rgba(0,0,0,0.48)"
          strokeWidth="1.2"
        />
      </g>

      {/* Top elliptical clay face */}
      <g clipPath={`url(#${gradId}-top-clip)`}>
        <ellipse cx="24" cy="13" rx="20" ry="10.2" fill={`url(#${gradId}-top)`} />

        {/* Integrated top edge spots aligned flush with side-wall spots */}
        <ellipse
          cx="24"
          cy="13"
          rx="17.8"
          ry="9"
          fill="none"
          stroke={p.edgeSpot}
          strokeWidth="5.4"
          strokeDasharray="6.8 10.6"
          strokeDashoffset="1.2"
          opacity="0.92"
        />

        {/* Recessed groove divider ring */}
        <ellipse
          cx="24"
          cy="13"
          rx="13.8"
          ry="7"
          fill="none"
          stroke="rgba(0,0,0,0.32)"
          strokeWidth="1.1"
        />

        {/* Matte recessed center inlay medallion */}
        <ellipse
          cx="24"
          cy="13"
          rx="12.4"
          ry="6.3"
          fill={p.inlay}
          stroke={p.innerRing}
          strokeWidth="1.0"
        />

        {/* Fine dotted inner security ring */}
        <ellipse
          cx="24"
          cy="13"
          rx="10.4"
          ry="5.1"
          fill="none"
          stroke={p.innerRing}
          strokeWidth="0.65"
          strokeDasharray="1.5 2.4"
          opacity="0.5"
        />

        {/* Crisp center denomination */}
        {showLabel && (
          <text
            x="24"
            y="13.6"
            textAnchor="middle"
            dominantBaseline="middle"
            fill={p.text}
            fontSize={p.label.length >= 3 ? '6.6' : '7.8'}
            fontWeight="800"
            fontFamily='"Barlow Condensed", system-ui, sans-serif'
            transform="translate(24, 13) scale(1, 0.62) translate(-24, -13)"
          >
            {p.label}
          </text>
        )}
      </g>

      {/* Subtle matte satin outer rim highlight + crisp border */}
      <ellipse
        cx="24"
        cy="13"
        rx="19.8"
        ry="10.1"
        fill="none"
        stroke="rgba(0,0,0,0.32)"
        strokeWidth="0.7"
      />
      <path
        d="M9.5 9.2 A17.5 8.5 0 0 1 29.5 4.2"
        fill="none"
        stroke="rgba(255,248,232,0.28)"
        strokeWidth="0.9"
        strokeLinecap="round"
      />
    </svg>
  );
}

interface BuiltTower {
  palette: ChipPalette;
  count: number;
  offsetX: number;
  offsetY: number;
  zIndex: number;
}

function buildTowers(amount: number, maxTowers: number, maxPerTower: number): BuiltTower[] {
  if (amount <= 0) return [];
  let remaining = Math.round(amount);
  const towers: { palette: ChipPalette; count: number }[] = [];

  for (const denom of CHIP_DENOMINATIONS) {
    if (remaining < denom.value) continue;
    const rawCount = Math.floor(remaining / denom.value);
    if (rawCount > 0) {
      towers.push({
        palette: denom,
        count: Math.min(maxPerTower, Math.max(1, rawCount)),
      });
      remaining -= rawCount * denom.value;
    }
    if (towers.length >= maxTowers) break;
  }

  if (towers.length === 0) {
    towers.push({ palette: CHIP_DENOMINATIONS[CHIP_DENOMINATIONS.length - 1], count: 1 });
  }

  const layouts: Record<number, Array<{ x: number; y: number; z: number }>> = {
    1: [{ x: 0, y: 0, z: 2 }],
    2: [
      { x: -12, y: -3, z: 1 },
      { x: 11, y: 3, z: 3 },
    ],
    3: [
      { x: -16, y: -2, z: 2 },
      { x: 0, y: -7, z: 1 },
      { x: 15, y: 4, z: 3 },
    ],
  };

  const preset = layouts[towers.length] ?? layouts[3];
  return towers.map((t, idx) => ({
    ...t,
    offsetX: preset[idx].x,
    offsetY: preset[idx].y,
    zIndex: preset[idx].z,
  }));
}

interface ChipStack3DProps {
  amount: number;
  chipWidth?: number;
  maxTowers?: 1 | 2 | 3;
  maxPerTower?: number;
  stepPx?: number;
  className?: string;
}

/**
 * Multi-tower 2D perspective chip stack with progressive darkening between layers
 * and soft grounded contact shadow.
 */
export function ChipStack3D({
  amount,
  chipWidth = 34,
  maxTowers = 3,
  maxPerTower = 6,
  stepPx = 4.1,
  className = '',
}: ChipStack3DProps) {
  const towers = useMemo(
    () => buildTowers(amount, maxTowers, maxPerTower),
    [amount, maxPerTower, maxTowers]
  );

  if (amount <= 0 || towers.length === 0) return null;

  const chipHeight = Math.round(chipWidth * 0.72);
  const spreadScale = chipWidth / 34;
  const maxHeight = Math.max(...towers.map((t) => t.count)) * stepPx + chipHeight;
  const containerWidth =
    towers.length === 1
      ? chipWidth + 4
      : towers.length === 2
      ? chipWidth + 28 * spreadScale
      : chipWidth + 38 * spreadScale;

  return (
    <div
      className={`relative shrink-0 pointer-events-none select-none ${className}`}
      style={{
        width: containerWidth,
        height: Math.max(chipHeight + 6, maxHeight + 8),
      }}
      aria-hidden="true"
    >
      {/* Shared soft felt contact shadow */}
      <div
        className="absolute left-1/2 bottom-0 -translate-x-1/2 rounded-full bg-black/48 blur-[4px]"
        style={{
          width: containerWidth * 0.88,
          height: chipWidth * 0.32,
        }}
      />

      {towers.map((tower, tIdx) => (
        <div
          key={`${tower.palette.value}-${tIdx}`}
          className="absolute bottom-1 left-1/2"
          style={{
            width: chipWidth,
            height: chipHeight + (tower.count - 1) * stepPx,
            transform: `translate3d(calc(-50% + ${tower.offsetX * spreadScale}px), ${tower.offsetY * spreadScale}px, 0)`,
            zIndex: tower.zIndex,
          }}
        >
          {Array.from({ length: tower.count }).map((_, i) => {
            const jitterX = i === 0 ? 0 : (i % 2 === 0 ? 0.65 : -0.65);
            // Progressive darkening for lower chips so stack volume reads clearly
            const brightness = Math.max(0.68, 1 - (tower.count - 1 - i) * 0.068);
            return (
              <div
                key={i}
                className="absolute left-0"
                style={{
                  bottom: i * stepPx,
                  transform: `translateX(${jitterX}px)`,
                  filter: `brightness(${brightness.toFixed(3)})`,
                  zIndex: i,
                }}
              >
                <Chip3D
                  palette={tower.palette}
                  width={chipWidth}
                  showShadow={i === 0}
                  showLabel={i === tower.count - 1}
                />
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}
