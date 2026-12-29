export type Suit = 's' | 'h' | 'd' | 'c';

export interface Card {
  id: string;
  rank: number; // 2..14 (14 = A)
  suit: Suit;
}

export type GameMode = 'ai' | 'local2p';

export type Street = 'PREFLOP' | 'FLOP' | 'TURN' | 'RIVER' | 'SHOWDOWN';

export type HandCategory =
  | 0 // Carta Alta
  | 1 // Par
  | 2 // Doble Par
  | 3 // Trío
  | 4 // Escalera
  | 5 // Color
  | 6 // Full House
  | 7 // Póquer
  | 8 // Escalera de Color
  | 9; // Escalera Real

export interface EvaluatedHand {
  category: HandCategory;
  name: string;
  shortName: string;
  tiebreakers: number[];
  bestCards: Card[];
}

export type ActionType = 'fold' | 'check' | 'call' | 'raise' | 'allin';

export interface PlayerAction {
  type: ActionType;
  amount?: number; // raiseTo total on this street
  isBluff?: boolean;
}

export interface RoomConfig {
  id: string;
  city: string;
  subtitle: string;
  minLevel: number;
  buyIn: number;
  prizePot: number;
  sb: number;
  bb: number;
  aiName: string;
  aiTitle: string;
  aiLevel: number;
  aiAvatarId: string;
  aiAggression: number; // 0..1
  aiBluffRate: number; // 0..1
  aiTightness: number; // 0..1
  theme: {
    feltCenter: string;
    feltEdge: string;
    railBase: string;
    railBorder: string;
    accent: string;
    accentDark: string;
    cardBgTop: string;
    cardBgBottom: string;
    badgeText: string;
  };
  xpWinMatch: number;
  xpWinHand: number;
  xpLoseMatch: number;
}

export interface PlayerProfile {
  name: string;
  player2Name: string;
  avatarId: string;
  coins: number;
  xp: number;
  level: number;
  wins: number;
  losses: number;
  handsWon: number;
  bestHandName: string;
  bestHandCategory: number;
  soundEnabled: boolean;
  fourColorDeck: boolean;
  turnSeconds: number; // 0 = sin límite
  freeReloadCount: number;
}

export interface TablePlayer {
  index: 0 | 1;
  name: string;
  avatarId: string;
  level: number;
  isAI: boolean;
  chips: number;
  streetBet: number;
  totalBetInHand: number;
  holeCards: Card[];
  folded: boolean;
  allIn: boolean;
  hasActed: boolean;
  lastActionLabel: string | null;
}

export interface ActionToast {
  id: number;
  playerIndex: 0 | 1;
  text: string;
  tone: 'neutral' | 'good' | 'raise' | 'fold' | 'allin' | 'bluff';
}

export interface FlyingChip {
  id: number;
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  arcX?: number;
  arcY?: number;
  landRot?: number;
  onStack?: boolean;
  color: string;
  denom?: import('./chipDenominations').ChipDenom;
  delay: number;
}

export interface HandResult {
  winners: (0 | 1)[];
  winAmountPerWinner: number;
  winningCardIds: string[];
  reason: string;
  playerHands: [EvaluatedHand | null, EvaluatedHand | null];
  isFoldWin: boolean;
  isSplit: boolean;
}

export interface MatchSummary {
  winnerIndex: 0 | 1;
  winnerName: string;
  room: RoomConfig;
  coinsDelta: number;
  xpEarned: number;
  leveledUp: boolean;
  newLevel: number;
  handsPlayed: number;
  forfeited?: boolean;
}
