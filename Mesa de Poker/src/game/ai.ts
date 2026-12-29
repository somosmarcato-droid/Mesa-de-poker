import { evaluateBestHand } from './pokerEngine';
import { Card, PlayerAction, RoomConfig, Street } from './types';

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

/**
 * Computes a normalized pre-flop strength score in [0..1]
 * tuned for Heads-Up (1v1) Texas Hold'em.
 */
function preflopStrength(hole: Card[]): number {
  if (hole.length < 2) return 0.35;
  const [a, b] = [...hole].sort((x, y) => y.rank - x.rank);
  const high = a.rank;
  const low = b.rank;
  const suited = a.suit === b.suit;
  const gap = high - low;

  // Base Chen-inspired value
  let score = 0;
  if (high === 14) score = 10;
  else if (high === 13) score = 8;
  else if (high === 12) score = 7;
  else if (high === 11) score = 6;
  else score = high / 2;

  if (high === low) {
    score = Math.max(5, score * 2);
    if (high === 5) score += 1;
    // Pocket pairs are extra strong in Heads-Up
    score += 1.5;
  } else {
    if (suited) score += 2;
    if (gap === 1) score += 0.6;
    else if (gap === 2) score -= 0.7;
    else if (gap === 3) score -= 1.8;
    else if (gap === 4) score -= 3.2;
    else score -= 4.5;

    if (high <= 11 && gap <= 1) score += 0.9;
  }

  // Normalize roughly from [-2..21.5] -> [0.05..0.99]
  return clamp((score + 2) / 22.5, 0.05, 0.99);
}

/**
 * Estimates draw potential (flush draw, straight draw) on Flop/Turn.
 */
function drawBonus(hole: Card[], board: Card[]): number {
  if (board.length === 0 || board.length >= 5) return 0;
  const all = [...hole, ...board];
  let bonus = 0;

  // Flush draw
  const suitCounts = new Map<string, number>();
  for (const c of all) {
    suitCounts.set(c.suit, (suitCounts.get(c.suit) ?? 0) + 1);
  }
  const maxSuit = Math.max(...suitCounts.values());
  if (maxSuit === 4) bonus += board.length === 3 ? 0.16 : 0.11;
  else if (maxSuit === 3 && board.length === 3) bonus += 0.04;

  // Open-ended / gutshot straight draw detection
  const uniqueRanks = Array.from(new Set(all.map((c) => c.rank))).sort((a, b) => a - b);
  if (uniqueRanks.includes(14)) uniqueRanks.unshift(1);

  let bestWindow = 0;
  for (let start = 1; start <= 10; start += 1) {
    const end = start + 4;
    let count = 0;
    for (const r of uniqueRanks) {
      if (r >= start && r <= end) count += 1;
    }
    if (count > bestWindow) bestWindow = count;
  }
  if (bestWindow === 4) bonus += board.length === 3 ? 0.13 : 0.08;

  // Overcards
  const maxBoard = Math.max(...board.map((c) => c.rank));
  const overcards = hole.filter((c) => c.rank > maxBoard).length;
  if (board.length === 3 && overcards === 2) bonus += 0.07;

  return bonus;
}

/**
 * Computes post-flop strength score in [0..1], accounting for whether
 * the AI actually uses its hole cards (not just playing the board).
 */
function postflopStrength(hole: Card[], board: Card[]): number {
  const best = evaluateBestHand([...hole, ...board]);
  let base = 0.18;

  switch (best.category) {
    case 9:
    case 8:
      base = 0.99;
      break;
    case 7:
      base = 0.97;
      break;
    case 6:
      base = 0.94;
      break;
    case 5:
      base = 0.87;
      break;
    case 4:
      base = 0.81;
      break;
    case 3:
      base = 0.74;
      break;
    case 2:
      base = 0.63 + (best.tiebreakers[0] / 14) * 0.08;
      break;
    case 1: {
      const pairRank = best.tiebreakers[0];
      const boardRanks = board.map((c) => c.rank);
      const maxBoard = Math.max(...boardRanks);
      const pairOnBoard = boardRanks.filter((r) => r === pairRank).length >= 2;
      if (pairOnBoard) {
        // Playing a board pair only
        const highHole = Math.max(hole[0].rank, hole[1].rank);
        base = 0.25 + (highHole / 14) * 0.12;
      } else if (pairRank >= maxBoard) {
        // Top pair or overpair
        base = 0.56 + (pairRank / 14) * 0.12;
      } else {
        // Middle or bottom pair
        base = 0.39 + (pairRank / 14) * 0.1;
      }
      break;
    }
    default: {
      const highHole = Math.max(hole[0].rank, hole[1].rank);
      base = 0.12 + (highHole / 14) * 0.17;
      break;
    }
  }

  return clamp(base + drawBonus(hole, board), 0.05, 0.99);
}

export interface AiDecisionContext {
  holeCards: Card[];
  communityCards: Card[];
  street: Street;
  pot: number;
  toCall: number;
  aiChips: number;
  aiStreetBet: number;
  currentBet: number;
  minRaiseTo: number;
  maxRaiseTo: number;
  bigBlind: number;
  room: RoomConfig;
  playerAllIn: boolean;
}

export function decideAiAction(ctx: AiDecisionContext): PlayerAction {
  const {
    holeCards,
    communityCards,
    street,
    pot,
    toCall,
    aiChips,
    aiStreetBet,
    currentBet,
    minRaiseTo,
    maxRaiseTo,
    bigBlind,
    room,
  } = ctx;

  const canCheck = toCall === 0;
  const canRaise = maxRaiseTo >= minRaiseTo && aiChips > toCall;
  const stackRatio = toCall / Math.max(1, aiChips);
  const potOdds = toCall / Math.max(1, pot + toCall);

  const rawStrength =
    street === 'PREFLOP'
      ? preflopStrength(holeCards)
      : postflopStrength(holeCards, communityCards);

  // Small randomness so AI feels human and less robotic
  const jitter = (Math.random() - 0.5) * 0.11;
  const strength = clamp(rawStrength + jitter, 0.03, 0.99);

  // Bluff probability scaled by room personality and stack safety
  const bluffChance =
    room.aiBluffRate *
    (street === 'PREFLOP' ? 0.55 : street === 'RIVER' ? 0.9 : 0.72) *
    (canCheck ? 1.1 : 0.65);
  const wantsBluff = Math.random() < bluffChance && canRaise && stackRatio < 0.35;

  const computeRaiseTo = (potFraction: number): number => {
    const rawTarget = currentBet + Math.max(bigBlind, Math.round(pot * potFraction));
    const rounded = Math.round(rawTarget / Math.max(1, Math.round(bigBlind / 2))) * Math.max(1, Math.round(bigBlind / 2));
    return clamp(rounded, minRaiseTo, maxRaiseTo);
  };

  // Monster hand
  if (strength >= 0.84) {
    if (canRaise) {
      if (street === 'RIVER' && Math.random() < 0.48 + room.aiAggression * 0.25) {
        return { type: 'allin' };
      }
      if (aiChips <= pot * 0.85 && Math.random() < 0.55) {
        return { type: 'allin' };
      }
      // Slow-play occasionally on flop/turn
      if (street !== 'RIVER' && canCheck && Math.random() < 0.22) {
        return { type: 'check' };
      }
      return { type: 'raise', amount: computeRaiseTo(0.65 + room.aiAggression * 0.35) };
    }
    return canCheck ? { type: 'check' } : { type: 'call' };
  }

  // Strong hand
  if (strength >= 0.66) {
    if (canRaise && Math.random() < 0.42 + room.aiAggression * 0.38) {
      const target = computeRaiseTo(0.45 + room.aiAggression * 0.3);
      if (target >= maxRaiseTo) return { type: 'allin' };
      return { type: 'raise', amount: target };
    }
    if (canCheck) return { type: 'check' };
    // Avoid calling massive overbets only if super tight
    if (stackRatio > 0.85 && strength < 0.72 && Math.random() < room.aiTightness * 0.35) {
      return { type: 'fold' };
    }
    return { type: 'call' };
  }

  // Medium hand
  if (strength >= 0.46) {
    if (canCheck) {
      if (canRaise && Math.random() < 0.18 + room.aiAggression * 0.22) {
        return { type: 'raise', amount: computeRaiseTo(0.4) };
      }
      return { type: 'check' };
    }

    // Pot odds evaluation for calling
    const threshold = potOdds + (0.08 - room.aiTightness * 0.06);
    if (strength >= threshold && stackRatio <= 0.55) {
      return { type: 'call' };
    }
    if (toCall <= bigBlind * 2) {
      return { type: 'call' };
    }
    return { type: 'fold' };
  }

  // Weak / drawing hand
  if (canCheck) {
    if (wantsBluff) {
      const target = computeRaiseTo(0.45 + Math.random() * 0.35);
      return { type: 'raise', amount: Math.min(target, aiStreetBet + Math.round(aiChips * 0.45)), isBluff: true };
    }
    return { type: 'check' };
  }

  // Cheap limp pre-flop in Heads-Up
  if (street === 'PREFLOP' && toCall <= bigBlind && strength >= 0.30 - (1 - room.aiTightness) * 0.14) {
    return { type: 'call' };
  }

  // Good pot odds call or semi-bluff raise
  if (strength >= potOdds + 0.06 && stackRatio < 0.25) {
    return { type: 'call' };
  }

  if (wantsBluff && toCall <= pot * 0.4) {
    return { type: 'raise', amount: computeRaiseTo(0.55), isBluff: true };
  }

  return { type: 'fold' };
}
