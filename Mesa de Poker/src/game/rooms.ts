import { PlayerProfile, RoomConfig } from './types';

export const AVATAR_OPTIONS = [
  { id: 'ace', label: 'As Dorado', bg: '#1E293B', accent: '#F59E0B' },
  { id: 'royal', label: 'Corona Real', bg: '#172554', accent: '#38BDF8' },
  { id: 'emerald', label: 'Trébol', bg: '#064E3B', accent: '#34D399' },
  { id: 'crimson', label: 'Diamante', bg: '#7F1D1D', accent: '#FB7185' },
  { id: 'graphite', label: 'Pica Negra', bg: '#1F2937', accent: '#E2E8F0' },
  { id: 'amber', label: 'Ficha VIP', bg: '#78350F', accent: '#FCD34D' },
] as const;

export const ROOMS: RoomConfig[] = [
  {
    id: 'londres',
    city: 'Londres',
    subtitle: 'Mesa Clásica',
    minLevel: 1,
    buyIn: 100,
    prizePot: 200,
    sb: 5,
    bb: 10,
    aiName: 'Arthur',
    aiTitle: 'Club Mayfair',
    aiLevel: 1,
    aiAvatarId: 'emerald',
    aiAggression: 0.30,
    aiBluffRate: 0.08,
    aiTightness: 0.35,
    theme: {
      feltCenter: '#147A53',
      feltEdge: '#0B4631',
      railBase: '#3A261A',
      railBorder: '#5C3D28',
      accent: '#10B981',
      accentDark: '#047857',
      cardBgTop: '#0F6A47',
      cardBgBottom: '#083B28',
      badgeText: '#6EE7B7',
    },
    xpWinMatch: 65,
    xpWinHand: 10,
    xpLoseMatch: 18,
  },
  {
    id: 'sidney',
    city: 'Sídney',
    subtitle: 'Bahía Azul',
    minLevel: 2,
    buyIn: 500,
    prizePot: 1000,
    sb: 25,
    bb: 50,
    aiName: 'Liam',
    aiTitle: 'Harbour Pro',
    aiLevel: 3,
    aiAvatarId: 'royal',
    aiAggression: 0.45,
    aiBluffRate: 0.14,
    aiTightness: 0.45,
    theme: {
      feltCenter: '#0F6A7E',
      feltEdge: '#093B4A',
      railBase: '#1F2A38',
      railBorder: '#33465D',
      accent: '#06B6D4',
      accentDark: '#0E7490',
      cardBgTop: '#0D5A6D',
      cardBgBottom: '#072E3B',
      badgeText: '#67E8F9',
    },
    xpWinMatch: 110,
    xpWinHand: 16,
    xpLoseMatch: 28,
  },
  {
    id: 'moscu',
    city: 'Moscú',
    subtitle: 'Salón Carmesí',
    minLevel: 4,
    buyIn: 2000,
    prizePot: 4000,
    sb: 100,
    bb: 200,
    aiName: 'Viktor',
    aiTitle: 'Estratega',
    aiLevel: 6,
    aiAvatarId: 'crimson',
    aiAggression: 0.60,
    aiBluffRate: 0.20,
    aiTightness: 0.56,
    theme: {
      feltCenter: '#832330',
      feltEdge: '#471119',
      railBase: '#272022',
      railBorder: '#4C393D',
      accent: '#F43F5E',
      accentDark: '#BE123C',
      cardBgTop: '#761E2A',
      cardBgBottom: '#3A0E14',
      badgeText: '#FDA4AF',
    },
    xpWinMatch: 180,
    xpWinHand: 24,
    xpLoseMatch: 45,
  },
  {
    id: 'vegas',
    city: 'Las Vegas',
    subtitle: 'Alta Mesa Strip',
    minLevel: 6,
    buyIn: 10000,
    prizePot: 20000,
    sb: 500,
    bb: 1000,
    aiName: 'Elena',
    aiTitle: 'Bellagio High',
    aiLevel: 9,
    aiAvatarId: 'amber',
    aiAggression: 0.72,
    aiBluffRate: 0.26,
    aiTightness: 0.62,
    theme: {
      feltCenter: '#243A73',
      feltEdge: '#111C3B',
      railBase: '#292218',
      railBorder: '#7A5B2A',
      accent: '#F59E0B',
      accentDark: '#B45309',
      cardBgTop: '#1F3366',
      cardBgBottom: '#0E1730',
      badgeText: '#FCD34D',
    },
    xpWinMatch: 280,
    xpWinHand: 36,
    xpLoseMatch: 70,
  },
  {
    id: 'macao',
    city: 'Macao',
    subtitle: 'VIP Privado',
    minLevel: 10,
    buyIn: 50000,
    prizePot: 100000,
    sb: 2500,
    bb: 5000,
    aiName: 'Kenji',
    aiTitle: 'Tiburón VIP',
    aiLevel: 14,
    aiAvatarId: 'graphite',
    aiAggression: 0.85,
    aiBluffRate: 0.31,
    aiTightness: 0.68,
    theme: {
      feltCenter: '#25262B',
      feltEdge: '#101114',
      railBase: '#2B1416',
      railBorder: '#991B1B',
      accent: '#EF4444',
      accentDark: '#991B1B',
      cardBgTop: '#26272D',
      cardBgBottom: '#111216',
      badgeText: '#FCA5A5',
    },
    xpWinMatch: 450,
    xpWinHand: 55,
    xpLoseMatch: 110,
  },
];

export function xpNeededForLevel(level: number): number {
  return 100 + (level - 1) * 85;
}

export function applyXpGain(currentLevel: number, currentXp: number, earnedXp: number): {
  level: number;
  xp: number;
  leveledUp: boolean;
} {
  let level = currentLevel;
  let xp = currentXp + earnedXp;
  let leveledUp = false;

  while (xp >= xpNeededForLevel(level)) {
    xp -= xpNeededForLevel(level);
    level += 1;
    leveledUp = true;
  }

  return { level, xp, leveledUp };
}

export const DEFAULT_PROFILE: PlayerProfile = {
  name: 'Jugador',
  player2Name: 'Jugador 2',
  avatarId: 'ace',
  coins: 1500,
  xp: 0,
  level: 1,
  wins: 0,
  losses: 0,
  handsWon: 0,
  bestHandName: '—',
  bestHandCategory: -1,
  soundEnabled: true,
  fourColorDeck: false,
  turnSeconds: 25,
  freeReloadCount: 0,
};

export function formatChips(n: number): string {
  return Math.max(0, Math.round(n)).toLocaleString('es-ES');
}

export function formatShortChips(n: number): string {
  const val = Math.max(0, Math.round(n));
  if (val >= 1_000_000) return `${(val / 1_000_000).toFixed(val % 1_000_000 === 0 ? 0 : 1)}M`;
  if (val >= 10_000) return `${(val / 1_000).toFixed(val % 1_000 === 0 ? 0 : 1)}K`;
  return val.toLocaleString('es-ES');
}
