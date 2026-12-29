export interface ChipDenom {
  value: number;
  label: string;
  face: string;
  faceLight: string;
  edge: string;
  edgeDark: string;
  spot: string;
  inlay: string;
  inlayBorder: string;
  text: string;
}

/**
 * Sober, authentic matte clay casino chip palettes inspired by classic European/Las Vegas clay sets.
 * High readability without glossy plastic saturation.
 */
const PALETTES = {
  ivory: {
    face: '#e3dcd0',
    faceLight: '#efeae0',
    edge: '#bab09e',
    edgeDark: '#7a705f',
    spot: '#8b2a31',
    inlay: '#f0ebe1',
    inlayBorder: '#9b907d',
    text: '#231f1a',
  },
  emerald: {
    face: '#1b5840',
    faceLight: '#287255',
    edge: '#123e2d',
    edgeDark: '#082117',
    spot: '#dfd7c5',
    inlay: '#ede7da',
    inlayBorder: '#164a35',
    text: '#103727',
  },
  crimson: {
    face: '#8c2a31',
    faceLight: '#aa3b44',
    edge: '#651d23',
    edgeDark: '#360e11',
    spot: '#e4dcca',
    inlay: '#eee7da',
    inlayBorder: '#752229',
    text: '#4a1419',
  },
  plum: {
    face: '#5a3256',
    faceLight: '#764770',
    edge: '#3d213a',
    edgeDark: '#21101f',
    spot: '#e2dac9',
    inlay: '#eee6d9',
    inlayBorder: '#4e2b4b',
    text: '#391d36',
  },
  obsidian: {
    face: '#24282b',
    faceLight: '#3c4247',
    edge: '#16191b',
    edgeDark: '#090b0c',
    spot: '#c2a266',
    inlay: '#1c2023',
    inlayBorder: '#9c804b',
    text: '#e6dcc5',
  },
  gold: {
    face: '#a67d34',
    faceLight: '#c79e51',
    edge: '#7a5a22',
    edgeDark: '#423010',
    spot: '#efe8d8',
    inlay: '#f0e9da',
    inlayBorder: '#8a6729',
    text: '#3b290b',
  },
};

function labelForValue(val: number): string {
  if (val >= 1000) {
    const k = val / 1000;
    return Number.isInteger(k) ? `${k}K` : `${k.toFixed(1)}K`;
  }
  return String(val);
}

/**
 * Generates 4 room-scaled clay chip denominations anchored to the room's small blind.
 * Every player stack divides cleanly into these real chips with an exact sum.
 */
export function getRoomDenominations(sb: number): ChipDenom[] {
  const safeSb = Math.max(1, Math.round(sb));
  const d0 = safeSb; // e.g. 5 (Londres), 25 (Sídney), 100 (Moscú), 500 (Vegas), 2500 (Macao)
  const d1 = safeSb * 2; // bb (10, 50, 200, 1000, 5000)
  const d2 = safeSb * 5; // 2.5x bb (25, 125, 500, 2500, 12500)
  const d3 = safeSb * 10; // 5x bb (50, 250, 1000, 5000, 25000)

  // Sober matte palettes tailored to each room's stakes
  const styleSet =
    safeSb >= 2500
      ? [PALETTES.crimson, PALETTES.plum, PALETTES.obsidian, PALETTES.gold]
      : safeSb >= 500
      ? [PALETTES.emerald, PALETTES.crimson, PALETTES.plum, PALETTES.gold]
      : safeSb >= 100
      ? [PALETTES.ivory, PALETTES.crimson, PALETTES.obsidian, PALETTES.gold]
      : [PALETTES.ivory, PALETTES.emerald, PALETTES.crimson, PALETTES.obsidian];

  return [
    { value: d0, label: labelForValue(d0), ...styleSet[0] },
    { value: d1, label: labelForValue(d1), ...styleSet[1] },
    { value: d2, label: labelForValue(d2), ...styleSet[2] },
    { value: d3, label: labelForValue(d3), ...styleSet[3] },
  ];
}

export interface ChipInventory {
  denoms: ChipDenom[];
  counts: number[]; // parallel to denoms, index 0 = smallest, 3 = largest
  remainder: number; // sub-sb chips if any (e.g. odd chip from split pot)
}

/**
 * Exact real-time breakdown of a chip balance into playable casino stacks.
 * Guarantees: sum(denoms[i].value * counts[i]) + remainder === amount.
 */
export function decomposeExactChips(amount: number, denoms: ChipDenom[]): ChipInventory {
  let left = Math.max(0, Math.floor(amount));
  const counts = denoms.map(() => 0);

  // Reserve a healthy mix of smaller playable chips so the rack always feels tangible
  if (denoms.length === 4 && left >= denoms[1].value * 2) {
    const seed0 = Math.min(4, Math.floor((left * 0.25) / denoms[0].value));
    if (seed0 > 0) {
      counts[0] += seed0;
      left -= seed0 * denoms[0].value;
    }
    const seed1 = Math.min(3, Math.floor((left * 0.35) / denoms[1].value));
    if (seed1 > 0) {
      counts[1] += seed1;
      left -= seed1 * denoms[1].value;
    }
  }

  // Greedy pass from largest down to smallest
  for (let i = denoms.length - 1; i >= 0; i -= 1) {
    if (left >= denoms[i].value) {
      const add = Math.floor(left / denoms[i].value);
      counts[i] += add;
      left -= add * denoms[i].value;
    }
  }

  return { denoms, counts, remainder: left };
}

/**
 * Cleanly extracts a specific `takeAmount` from an existing inventory if possible
 * (breaking larger chips automatically if needed so exact bet amounts always work).
 */
export function computeRemainingInventory(
  totalChips: number,
  stagedAmount: number,
  denoms: ChipDenom[]
): {
  rack: ChipInventory;
  staged: ChipInventory;
} {
  const safeStaged = Math.max(0, Math.min(totalChips, Math.floor(stagedAmount)));
  const safeRemaining = Math.max(0, Math.floor(totalChips - safeStaged));
  return {
    rack: decomposeExactChips(safeRemaining, denoms),
    staged: decomposeExactChips(safeStaged, denoms),
  };
}

export interface ExactChipStack {
  denom: ChipDenom;
  count: number;
}

/**
 * Exact greedy breakdown of a bet or pot into physical denomination towers.
 * Returns up to `maxTowers` stacks with up to `maxPerTower` rendered layers each
 * so bets visibly reflect the real clay chips on the table.
 */
export function decomposeExactBetStacks(
  amount: number,
  denoms: ChipDenom[],
  maxTowers = 4,
  maxPerTower = 10
): ExactChipStack[] {
  let left = Math.max(0, Math.floor(amount));
  if (left <= 0 || denoms.length === 0) return [];

  const out: ExactChipStack[] = [];
  for (let i = denoms.length - 1; i >= 0; i -= 1) {
    if (left >= denoms[i].value) {
      const exactCount = Math.floor(left / denoms[i].value);
      out.push({
        denom: denoms[i],
        count: Math.min(maxPerTower, exactCount),
      });
      left -= exactCount * denoms[i].value;
      if (out.length >= maxTowers) break;
    }
  }

  // If sub-minimum remainder chips exist (e.g. split odd chip), show 1 base chip
  if (out.length === 0) {
    out.push({ denom: denoms[0], count: 1 });
  }
  return out;
}

/**
 * Flattens an exact bet amount into an ordered list of individual clay chips
 * for staggered flying arc animations (bet-to-pot sweeps & pot-to-winner payouts).
 */
export function expandExactChipList(
  amount: number,
  denoms: ChipDenom[],
  maxChips = 10
): ChipDenom[] {
  const stacks = decomposeExactBetStacks(amount, denoms, 4, maxChips);
  const chips: ChipDenom[] = [];
  for (const s of stacks) {
    for (let i = 0; i < s.count; i += 1) {
      chips.push(s.denom);
      if (chips.length >= maxChips) return chips;
    }
  }
  return chips;
}
