import { Card, EvaluatedHand, HandCategory, Suit } from './types';

export const SUITS: Suit[] = ['s', 'h', 'd', 'c'];

export const SUIT_SYMBOL: Record<Suit, string> = {
  s: '♠',
  h: '♥',
  d: '♦',
  c: '♣',
};

export const RANK_LABEL: Record<number, string> = {
  2: '2',
  3: '3',
  4: '4',
  5: '5',
  6: '6',
  7: '7',
  8: '8',
  9: '9',
  10: '10',
  11: 'J',
  12: 'Q',
  13: 'K',
  14: 'A',
};

export const RANK_NAME_SINGULAR: Record<number, string> = {
  2: 'Dos',
  3: 'Tres',
  4: 'Cuatro',
  5: 'Cinco',
  6: 'Seis',
  7: 'Siete',
  8: 'Ocho',
  9: 'Nueve',
  10: 'Diez',
  11: 'Jota',
  12: 'Reina',
  13: 'Rey',
  14: 'As',
};

export const RANK_NAME_PLURAL: Record<number, string> = {
  2: 'Doses',
  3: 'Treses',
  4: 'Cuatros',
  5: 'Cincos',
  6: 'Seises',
  7: 'Sietes',
  8: 'Ochos',
  9: 'Nueves',
  10: 'Dieces',
  11: 'Jotas',
  12: 'Reinas',
  13: 'Reyes',
  14: 'Ases',
};

function secureRandomInt(maxExclusive: number): number {
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const arr = new Uint32Array(1);
    const limit = Math.floor(0xffffffff / maxExclusive) * maxExclusive;
    let val = 0;
    do {
      crypto.getRandomValues(arr);
      val = arr[0];
    } while (val >= limit);
    return val % maxExclusive;
  }
  return Math.floor(Math.random() * maxExclusive);
}

/**
 * Generates and Fisher-Yates shuffles a full 52-card deck.
 */
export function createShuffledDeck(): Card[] {
  const deck: Card[] = [];
  for (const suit of SUITS) {
    for (let rank = 2; rank <= 14; rank += 1) {
      deck.push({ id: `${rank}${suit}`, rank, suit });
    }
  }
  for (let i = deck.length - 1; i > 0; i -= 1) {
    const j = secureRandomInt(i + 1);
    const tmp = deck[i];
    deck[i] = deck[j];
    deck[j] = tmp;
  }
  return deck;
}

/**
 * Evaluates strictly 5 cards and returns category, tiebreakers, and Spanish names.
 */
export function evaluateFiveCards(cards: Card[]): EvaluatedHand {
  const sorted = [...cards].sort((a, b) => b.rank - a.rank);
  const ranks = sorted.map((c) => c.rank);
  const suits = sorted.map((c) => c.suit);

  const isFlush = suits.every((s) => s === suits[0]);

  let isStraight = false;
  let straightHigh = 0;
  const uniqueRanks = Array.from(new Set(ranks));
  if (uniqueRanks.length === 5) {
    if (uniqueRanks[0] - uniqueRanks[4] === 4) {
      isStraight = true;
      straightHigh = uniqueRanks[0];
    } else if (
      uniqueRanks[0] === 14 &&
      uniqueRanks[1] === 5 &&
      uniqueRanks[2] === 4 &&
      uniqueRanks[3] === 3 &&
      uniqueRanks[4] === 2
    ) {
      // Wheel straight: A-2-3-4-5
      isStraight = true;
      straightHigh = 5;
    }
  }

  const countsMap = new Map<number, number>();
  for (const r of ranks) {
    countsMap.set(r, (countsMap.get(r) ?? 0) + 1);
  }
  const groups = Array.from(countsMap.entries()).sort((a, b) => {
    if (b[1] !== a[1]) return b[1] - a[1];
    return b[0] - a[0];
  });

  if (isFlush && isStraight) {
    if (straightHigh === 14) {
      return {
        category: 9,
        shortName: 'Escalera Real',
        name: 'Escalera Real',
        tiebreakers: [14],
        bestCards: sorted,
      };
    }
    return {
      category: 8,
      shortName: 'Escalera de Color',
      name: `Escalera de Color al ${RANK_NAME_SINGULAR[straightHigh]}`,
      tiebreakers: [straightHigh],
      bestCards: sorted,
    };
  }

  if (groups[0][1] === 4) {
    const quad = groups[0][0];
    const kicker = groups[1][0];
    return {
      category: 7,
      shortName: 'Póquer',
      name: `Póquer de ${RANK_NAME_PLURAL[quad]}`,
      tiebreakers: [quad, kicker],
      bestCards: sorted,
    };
  }

  if (groups[0][1] === 3 && groups[1][1] === 2) {
    const trip = groups[0][0];
    const pair = groups[1][0];
    return {
      category: 6,
      shortName: 'Full House',
      name: `Full de ${RANK_NAME_PLURAL[trip]} y ${RANK_NAME_PLURAL[pair]}`,
      tiebreakers: [trip, pair],
      bestCards: sorted,
    };
  }

  if (isFlush) {
    return {
      category: 5,
      shortName: 'Color',
      name: `Color al ${RANK_NAME_SINGULAR[ranks[0]]}`,
      tiebreakers: ranks,
      bestCards: sorted,
    };
  }

  if (isStraight) {
    return {
      category: 4,
      shortName: 'Escalera',
      name: `Escalera al ${RANK_NAME_SINGULAR[straightHigh]}`,
      tiebreakers: [straightHigh],
      bestCards: sorted,
    };
  }

  if (groups[0][1] === 3) {
    const trip = groups[0][0];
    const kickers = groups.slice(1).map((g) => g[0]);
    return {
      category: 3,
      shortName: 'Trío',
      name: `Trío de ${RANK_NAME_PLURAL[trip]}`,
      tiebreakers: [trip, ...kickers],
      bestCards: sorted,
    };
  }

  if (groups[0][1] === 2 && groups[1][1] === 2) {
    const highPair = groups[0][0];
    const lowPair = groups[1][0];
    const kicker = groups[2][0];
    return {
      category: 2,
      shortName: 'Doble Par',
      name: `Doble Par (${RANK_NAME_PLURAL[highPair]} y ${RANK_NAME_PLURAL[lowPair]})`,
      tiebreakers: [highPair, lowPair, kicker],
      bestCards: sorted,
    };
  }

  if (groups[0][1] === 2) {
    const pair = groups[0][0];
    const kickers = groups.slice(1).map((g) => g[0]);
    return {
      category: 1,
      shortName: 'Par',
      name: `Par de ${RANK_NAME_PLURAL[pair]}`,
      tiebreakers: [pair, ...kickers],
      bestCards: sorted,
    };
  }

  return {
    category: 0,
    shortName: 'Carta Alta',
    name: `Carta Alta (${RANK_NAME_SINGULAR[ranks[0]]})`,
    tiebreakers: ranks,
    bestCards: sorted,
  };
}

/**
 * Compares two evaluated hands.
 * Returns > 0 if a wins, < 0 if b wins, 0 if exact tie (split pot).
 */
export function compareHands(a: EvaluatedHand, b: EvaluatedHand): number {
  if (a.category !== b.category) {
    return a.category - b.category;
  }
  const len = Math.max(a.tiebreakers.length, b.tiebreakers.length);
  for (let i = 0; i < len; i += 1) {
    const av = a.tiebreakers[i] ?? 0;
    const bv = b.tiebreakers[i] ?? 0;
    if (av !== bv) return av - bv;
  }
  return 0;
}

/**
 * Finds the best 5-card hand from 5, 6, or 7 cards.
 */
export function evaluateBestHand(cards: Card[]): EvaluatedHand {
  if (cards.length < 5) {
    const sorted = [...cards].sort((a, b) => b.rank - a.rank);
    const high = sorted[0]?.rank ?? 2;
    return {
      category: 0,
      shortName: 'Carta Alta',
      name: `Carta Alta (${RANK_NAME_SINGULAR[high]})`,
      tiebreakers: sorted.map((c) => c.rank),
      bestCards: sorted,
    };
  }

  if (cards.length === 5) {
    return evaluateFiveCards(cards);
  }

  let best: EvaluatedHand | null = null;
  const n = cards.length;
  for (let i = 0; i < n - 4; i += 1) {
    for (let j = i + 1; j < n - 3; j += 1) {
      for (let k = j + 1; k < n - 2; k += 1) {
        for (let l = k + 1; l < n - 1; l += 1) {
          for (let m = l + 1; m < n; m += 1) {
            const candidate = evaluateFiveCards([
              cards[i],
              cards[j],
              cards[k],
              cards[l],
              cards[m],
            ]);
            if (!best || compareHands(candidate, best) > 0) {
              best = candidate;
            }
          }
        }
      }
    }
  }
  return best!;
}

/**
 * Returns a clean live Spanish description of the player's current hand
 * including Pre-Flop pocket pairs / suited connectors.
 */
export function describeLiveHand(holeCards: Card[], communityCards: Card[]): {
  label: string;
  category: HandCategory;
} {
  if (holeCards.length < 2) {
    return { label: 'Esperando cartas', category: 0 };
  }

  if (communityCards.length >= 3) {
    const evaluated = evaluateBestHand([...holeCards, ...communityCards]);
    return { label: evaluated.name, category: evaluated.category };
  }

  const [a, b] = [...holeCards].sort((x, y) => y.rank - x.rank);
  if (a.rank === b.rank) {
    return {
      label: `Par de ${RANK_NAME_PLURAL[a.rank]}`,
      category: 1,
    };
  }

  const suited = a.suit === b.suit ? ' del mismo palo' : '';
  return {
    label: `Carta Alta: ${RANK_LABEL[a.rank]}-${RANK_LABEL[b.rank]}${suited}`,
    category: 0,
  };
}

export const HAND_RANKING_GUIDE = [
  { name: 'Escalera Real', example: 'A-K-Q-J-10 del mismo palo' },
  { name: 'Escalera de Color', example: '5 cartas seguidas del mismo palo' },
  { name: 'Póquer', example: '4 cartas iguales' },
  { name: 'Full House', example: 'Trío + Par' },
  { name: 'Color', example: '5 cartas del mismo palo' },
  { name: 'Escalera', example: '5 seguidas (A-2-3-4-5 válida)' },
  { name: 'Trío', example: '3 cartas iguales' },
  { name: 'Doble Par', example: '2 pares distintos' },
  { name: 'Par', example: '2 cartas iguales' },
  { name: 'Carta Alta', example: 'Gana la carta más alta' },
];
