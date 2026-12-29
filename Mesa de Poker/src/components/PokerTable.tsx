import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Award,
  Eye,
  RotateCcw,
  Settings,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { decideAiAction } from '../game/ai';
import { pokerAudio } from '../game/audio';
import {
  compareHands,
  createShuffledDeck,
  describeLiveHand,
  evaluateBestHand,
} from '../game/pokerEngine';
import { formatChips, formatShortChips } from '../game/rooms';
import {
  ActionToast,
  Card,
  FlyingChip,
  GameMode,
  HandResult,
  MatchSummary,
  PlayerAction,
  PlayerProfile,
  RoomConfig,
  Street,
  TablePlayer,
} from '../game/types';
import { expandExactChipList, getRoomDenominations } from '../game/chipDenominations';
import { Chip3D } from './Chip3D';
import { PlayerAvatar } from './CityArt';
import { BareFeltBet, FlyingClayChip, FreeFeltChipField } from './FreeFeltChips';
import { FigureMood, PlayerFigure } from './PlayerFigure';
import { PlayingCard, PlayingCardSlot } from './PlayingCard';
import { PokerTableFrame } from './PokerTableFrame';
import { RaiseSlider } from './RaiseSlider';
import { DeckShoe, MuckPile } from './TableProps';

interface PokerTableProps {
  room: RoomConfig;
  profile: PlayerProfile;
  mode: GameMode;
  onLeave: (forfeited: boolean) => void;
  onHandWonByPlayer: (bestHandName: string, bestHandCategory: number, xpEarned: number) => void;
  onMatchFinished: (winnerIndex: 0 | 1, handsPlayed: number, forfeited: boolean) => MatchSummary;
  onStakeRematch: () => boolean;
  onToggleSound: () => void;
  onOpenSettings: () => void;
}

interface InternalHandState {
  players: [TablePlayer, TablePlayer];
  deck: Card[];
  community: Card[];
  pot: number;
  street: Street;
  buttonIndex: 0 | 1;
  activePlayer: 0 | 1;
  currentBet: number;
  lastRaiseSize: number;
  handNumber: number;
  phase: 'DEALING' | 'BETTING' | 'SHOWDOWN' | 'HAND_OVER' | 'MATCH_OVER';
  result: HandResult | null;
}

export function PokerTable({
  room,
  profile,
  mode,
  onLeave,
  onHandWonByPlayer,
  onMatchFinished,
  onStakeRematch,
  onToggleSound,
  onOpenSettings,
}: PokerTableProps) {
  const genRef = useRef(0);
  const timersRef = useRef<number[]>([]);
  const toastIdRef = useRef(0);
  const chipIdRef = useRef(0);
  const lastTickSecRef = useRef<number | null>(null);

  const buildInitialPlayers = useCallback((): [TablePlayer, TablePlayer] => {
    const p0: TablePlayer = {
      index: 0,
      name: profile.name,
      avatarId: profile.avatarId,
      level: profile.level,
      isAI: false,
      chips: room.buyIn,
      streetBet: 0,
      totalBetInHand: 0,
      holeCards: [],
      folded: false,
      allIn: false,
      hasActed: false,
      lastActionLabel: null,
    };
    const p1: TablePlayer = {
      index: 1,
      name: mode === 'local2p' ? profile.player2Name : room.aiName,
      avatarId: mode === 'local2p' ? 'royal' : room.aiAvatarId,
      level: mode === 'local2p' ? profile.level : room.aiLevel,
      isAI: mode === 'ai',
      chips: room.buyIn,
      streetBet: 0,
      totalBetInHand: 0,
      holeCards: [],
      folded: false,
      allIn: false,
      hasActed: false,
      lastActionLabel: null,
    };
    return [p0, p1];
  }, [mode, profile.avatarId, profile.level, profile.name, profile.player2Name, room.aiAvatarId, room.aiLevel, room.aiName, room.buyIn]);

  const [handState, setHandState] = useState<InternalHandState>(() => ({
    players: buildInitialPlayers(),
    deck: [],
    community: [],
    pot: 0,
    street: 'PREFLOP',
    buttonIndex: 0,
    activePlayer: 0,
    currentBet: 0,
    lastRaiseSize: room.bb,
    handNumber: 0,
    phase: 'DEALING',
    result: null,
  }));

  const stateRef = useRef<InternalHandState>(handState);
  useEffect(() => {
    stateRef.current = handState;
  }, [handState]);

  const [raiseValue, setRaiseValue] = useState<number>(room.bb * 2);
  const [timeLeft, setTimeLeft] = useState<number>(profile.turnSeconds || 25);
  const [toasts, setToasts] = useState<ActionToast[]>([]);
  const [flyingChips, setFlyingChips] = useState<FlyingChip[]>([]);
  const [privacyReady, setPrivacyReady] = useState<boolean>(true);
  const [matchSummary, setMatchSummary] = useState<MatchSummary | null>(null);
  const [confirmLeave, setConfirmLeave] = useState<boolean>(false);
  const [nextHandCountdown, setNextHandCountdown] = useState<number | null>(null);
  const [focusPulse, setFocusPulse] = useState<'pot' | 'board' | null>(null);
  const [stagedBet, setStagedBet] = useState<number>(0);
  const [sliderPreviewActive, setSliderPreviewActive] = useState<boolean>(false);
  const [muckCount, setMuckCount] = useState<number>(0);
  const [cardDrag, setCardDrag] = useState<{ dx: number; dy: number; active: boolean }>({
    dx: 0,
    dy: 0,
    active: false,
  });
  const cardDragStartRef = useRef<{ x: number; y: number; pointerId: number } | null>(null);
  const [knockRipple, setKnockRipple] = useState<{ id: number; x: number; y: number } | null>(null);
  const knockIdRef = useRef(0);
  const focusPulseIdRef = useRef(0);
  const roomDenoms = useMemo(() => getRoomDenominations(room.sb), [room.sb]);

  const clearAllTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  const schedule = useCallback((fn: () => void, ms: number) => {
    const gen = genRef.current;
    const id = window.setTimeout(() => {
      if (gen !== genRef.current) return;
      fn();
    }, ms);
    timersRef.current.push(id);
    return id;
  }, []);

  const triggerFocusPulse = useCallback(
    (target: 'pot' | 'board', durationMs = 1050) => {
      const id = ++focusPulseIdRef.current;
      setFocusPulse(target);
      schedule(() => {
        if (focusPulseIdRef.current === id) {
          setFocusPulse(null);
        }
      }, durationMs);
    },
    [schedule]
  );

  const pushToast = useCallback(
    (playerIndex: 0 | 1, text: string, tone: ActionToast['tone'] = 'neutral') => {
      const id = ++toastIdRef.current;
      setToasts((prev) => [...prev.filter((t) => t.playerIndex !== playerIndex), { id, playerIndex, text, tone }]);
      schedule(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 1550);
    },
    [schedule]
  );

  const spawnChips = useCallback(
    (
      dir: 'p0ToPot' | 'p1ToPot' | 'potToP0' | 'potToP1' | 'p0ToFront' | 'p1ToFront',
      count = 3,
      hasExistingStack = true,
      exactAmount?: number
    ) => {
      const exactList =
        exactAmount && exactAmount > 0
          ? expandExactChipList(exactAmount, roomDenoms, Math.max(count, 8))
          : [];
      const totalChips = exactList.length > 0 ? exactList.length : count;
      const color =
        dir === 'potToP0' || dir === 'potToP1'
          ? '#a67d34'
          : room.theme.accent;
      const newChips: FlyingChip[] = [];

      for (let i = 0; i < totalChips; i += 1) {
        const spread = (i - (totalChips - 1) / 2) * (totalChips > 5 ? 11 : 16);
        const jitterX = (Math.random() - 0.5) * 14;
        const jitterY = (Math.random() - 0.5) * 8;
        let fromX = 0;
        let fromY = 0;
        let toX = 0;
        let toY = 0;
        if (dir === 'p0ToFront') {
          fromX = 110 + spread * 0.6;
          fromY = 205;
          toX = spread * 0.35 + jitterX * 0.5;
          toY = 98 + jitterY * 0.5;
        } else if (dir === 'p1ToFront') {
          fromX = 115 + spread * 0.5;
          fromY = -205;
          toX = spread * 0.35 + jitterX * 0.5;
          toY = -102 + jitterY * 0.5;
        } else if (dir === 'p0ToPot') {
          fromX = spread * 0.4;
          fromY = 98;
          toX = spread * 0.38 + jitterX;
          toY = -16 + jitterY;
        } else if (dir === 'p1ToPot') {
          fromX = spread * 0.4;
          fromY = -102;
          toX = spread * 0.38 + jitterX;
          toY = -16 + jitterY;
        } else if (dir === 'potToP0') {
          fromX = spread * 0.45;
          fromY = -16;
          toX = -110 + spread * 0.6 + jitterX;
          toY = 198 + jitterY;
        } else {
          fromX = spread * 0.45;
          fromY = -16;
          toX = 120 + spread * 0.6 + jitterX;
          toY = -195 + jitterY;
        }
        const arcSide = (i % 2 === 0 ? 1 : -1) * (12 + Math.random() * 14);
        const arcLift = 30 + Math.random() * 20;
        const landRot = Number(((Math.random() - 0.5) * 14).toFixed(1));
        const delay = i * (totalChips > 5 ? 48 : 66);
        const onStack = hasExistingStack || i > 0;
        newChips.push({
          id: ++chipIdRef.current,
          fromX,
          fromY,
          toX,
          toY,
          arcX: arcSide,
          arcY: arcLift,
          landRot,
          onStack,
          color,
          denom: exactList[i],
          delay,
        });
        // Dry clay chip "clack" synced to the 68% touchdown frame of the 720ms arc
        schedule(() => {
          pokerAudio.chipImpact(onStack, onStack ? 0.92 + Math.random() * 0.2 : 0.84);
        }, delay + 485);
      }
      setFlyingChips((prev) => [...prev, ...newChips]);
      schedule(() => {
        const ids = new Set(newChips.map((c) => c.id));
        setFlyingChips((prev) => prev.filter((c) => !ids.has(c.id)));
      }, 760 + totalChips * 68);
    },
    [room.theme.accent, roomDenoms, schedule]
  );

  const commitState = useCallback((next: InternalHandState) => {
    stateRef.current = next;
    setHandState(next);
  }, []);

  const refundUncalledExcess = (players: [TablePlayer, TablePlayer]): number => {
    const [p0, p1] = players;
    if (p0.totalBetInHand === p1.totalBetInHand) return 0;
    const higherIdx: 0 | 1 = p0.totalBetInHand > p1.totalBetInHand ? 0 : 1;
    const lowerIdx: 0 | 1 = higherIdx === 0 ? 1 : 0;
    const diff = players[higherIdx].totalBetInHand - players[lowerIdx].totalBetInHand;
    if (diff > 0) {
      players[higherIdx].chips += diff;
      players[higherIdx].totalBetInHand -= diff;
      players[higherIdx].streetBet = Math.max(0, players[higherIdx].streetBet - diff);
      return diff;
    }
    return 0;
  };

  const concludeMatch = useCallback(
    (winnerIndex: 0 | 1, handsPlayed: number) => {
      clearAllTimers();
      setNextHandCountdown(null);
      const summary = onMatchFinished(winnerIndex, handsPlayed, false);
      if (winnerIndex === 0) {
        pokerAudio.winMatch();
        if (summary.leveledUp) {
          schedule(() => pokerAudio.levelUp(), 480);
        }
      } else {
        pokerAudio.loseMatch();
      }
      setMatchSummary(summary);
    },
    [clearAllTimers, onMatchFinished, schedule]
  );

  const finishHand = useCallback(
    (
      base: InternalHandState,
      isFoldWin: boolean,
      foldWinnerIndex?: 0 | 1
    ) => {
      const players: [TablePlayer, TablePlayer] = [
        { ...base.players[0] },
        { ...base.players[1] },
      ];
      let pot = base.pot;

      if (isFoldWin && foldWinnerIndex !== undefined) {
        const winner = players[foldWinnerIndex];
        winner.chips += pot;
        const result: HandResult = {
          winners: [foldWinnerIndex],
          winAmountPerWinner: pot,
          winningCardIds: [],
          reason: `${players[1 - foldWinnerIndex].name} se retiró`,
          playerHands: [null, null],
          isFoldWin: true,
          isSplit: false,
        };
        commitState({
          ...base,
          players,
          pot: 0,
          street: 'SHOWDOWN',
          phase: 'HAND_OVER',
          result,
        });
        spawnChips(foldWinnerIndex === 0 ? 'potToP0' : 'potToP1', 4, true, pot);
        if (foldWinnerIndex === 0) {
          pokerAudio.winHand();
          onHandWonByPlayer('—', -1, room.xpWinHand);
        } else {
          pokerAudio.chipImpact(true, 0.85);
        }
      } else {
        // Refund any uncalled excess chips from an unmatched all-in
        const refunded = refundUncalledExcess(players);
        pot = Math.max(0, pot - refunded);

        const h0 = evaluateBestHand([...players[0].holeCards, ...base.community]);
        const h1 = evaluateBestHand([...players[1].holeCards, ...base.community]);
        const cmp = compareHands(h0, h1);

        let winners: (0 | 1)[];
        let winningCardIds: string[] = [];
        let reason = '';
        let isSplit = false;

        if (cmp > 0) {
          winners = [0];
          winningCardIds = h0.bestCards.map((c) => c.id);
          reason = h0.name;
          players[0].chips += pot;
          spawnChips('potToP0', 5, true, pot);
          pokerAudio.winHand();
          onHandWonByPlayer(h0.shortName, h0.category, room.xpWinHand);
        } else if (cmp < 0) {
          winners = [1];
          winningCardIds = h1.bestCards.map((c) => c.id);
          reason = h1.name;
          players[1].chips += pot;
          spawnChips('potToP1', 5, true, pot);
          pokerAudio.chipImpact(true, 0.9);
        } else {
          winners = [0, 1];
          isSplit = true;
          const bbIndex: 0 | 1 = (1 - base.buttonIndex) as 0 | 1;
          const half = Math.floor(pot / 2);
          const remainder = pot - half * 2;
          players[0].chips += half + (bbIndex === 0 ? remainder : 0);
          players[1].chips += half + (bbIndex === 1 ? remainder : 0);
          winningCardIds = Array.from(
            new Set([...h0.bestCards.map((c) => c.id), ...h1.bestCards.map((c) => c.id)])
          );
          reason = `Empate · ${h0.name}`;
          spawnChips('potToP0', 3, true, half);
          spawnChips('potToP1', 3, true, half);
          pokerAudio.winHand();
        }

        const result: HandResult = {
          winners,
          winAmountPerWinner: isSplit ? Math.floor(pot / 2) : pot,
          winningCardIds,
          reason,
          playerHands: [h0, h1],
          isFoldWin: false,
          isSplit,
        };

        commitState({
          ...base,
          players,
          pot: 0,
          street: 'SHOWDOWN',
          phase: 'HAND_OVER',
          result,
        });
      }

      // Check if match ended (someone busted out)
      const bustedIdx = players[0].chips <= 0 ? 0 : players[1].chips <= 0 ? 1 : null;
      if (bustedIdx !== null) {
        const matchWinner: 0 | 1 = (1 - bustedIdx) as 0 | 1;
        schedule(() => {
          concludeMatch(matchWinner, base.handNumber);
        }, 2100);
        return;
      }

      setNextHandCountdown(4);
    },
    [commitState, concludeMatch, onHandWonByPlayer, room.xpWinHand, schedule, spawnChips]
  );

  const runOutAllIn = useCallback(
    (startState: InternalHandState) => {
      // Sweep remaining street bets into the center pot in staggered arcs
      if (startState.players[0].streetBet > 0) {
        spawnChips('p0ToPot', 4, true, startState.players[0].streetBet);
      }
      if (startState.players[1].streetBet > 0) {
        spawnChips('p1ToPot', 4, true, startState.players[1].streetBet);
      }
      const players: [TablePlayer, TablePlayer] = [
        { ...startState.players[0], streetBet: 0, hasActed: true },
        { ...startState.players[1], streetBet: 0, hasActed: true },
      ];
      const refunded = refundUncalledExcess(players);
      const current: InternalHandState = {
        ...startState,
        players,
        pot: Math.max(0, startState.pot - refunded),
        currentBet: 0,
        phase: 'SHOWDOWN',
      };
      commitState(current);
      setSliderPreviewActive(false);

      let working = current;
      let delay = 520;

      const dealNext = (street: Street, count: number) => {
        schedule(() => {
          const deck = [...working.deck];
          const added = deck.splice(0, count);
          working = {
            ...working,
            deck,
            community: [...working.community, ...added],
            street,
          };
          commitState(working);
          pokerAudio.flipCard();
          for (let ci = 0; ci < count; ci += 1) {
            schedule(() => pokerAudio.cardLand(0.95), (ci < 3 ? ci * 80 : 0) + 315);
          }
        }, delay);
        delay += 760;
      };

      if (working.community.length === 0) {
        dealNext('FLOP', 3);
      }
      if (working.community.length < 4 && (working.community.length === 0 || working.community.length === 3)) {
        dealNext('TURN', 1);
      }
      if (working.community.length < 5) {
        dealNext('RIVER', 1);
      }

      schedule(() => {
        finishHand(working, false);
      }, delay + 250);
    },
    [commitState, finishHand, schedule, spawnChips]
  );

  const advanceStreet = useCallback(
    (base: InternalHandState) => {
      // Sweep exact physical chips from both front betting zones smoothly into center pot
      if (base.players[0].streetBet > 0) {
        spawnChips('p0ToPot', 3, true, base.players[0].streetBet);
      }
      if (base.players[1].streetBet > 0) {
        spawnChips('p1ToPot', 3, true, base.players[1].streetBet);
      }
      const players: [TablePlayer, TablePlayer] = [
        { ...base.players[0], streetBet: 0, hasActed: false, lastActionLabel: null },
        { ...base.players[1], streetBet: 0, hasActed: false, lastActionLabel: null },
      ];
      const bbIndex: 0 | 1 = (1 - base.buttonIndex) as 0 | 1;
      const deck = [...base.deck];
      let community = [...base.community];
      let nextStreet: Street = base.street;

      if (base.street === 'PREFLOP') {
        community = [...community, ...deck.splice(0, 3)];
        nextStreet = 'FLOP';
        pokerAudio.dealCard();
        schedule(() => pokerAudio.cardLand(0.92), 315);
        schedule(() => pokerAudio.cardLand(1.0), 395);
        schedule(() => pokerAudio.cardLand(0.9), 475);
      } else if (base.street === 'FLOP') {
        community = [...community, ...deck.splice(0, 1)];
        nextStreet = 'TURN';
        pokerAudio.flipCard();
        schedule(() => pokerAudio.cardLand(1.0), 315);
      } else if (base.street === 'TURN') {
        community = [...community, ...deck.splice(0, 1)];
        nextStreet = 'RIVER';
        pokerAudio.flipCard();
        schedule(() => pokerAudio.cardLand(1.05), 315);
      } else {
        finishHand(base, false);
        return;
      }

      const nextState: InternalHandState = {
        ...base,
        players,
        deck,
        community,
        street: nextStreet,
        currentBet: 0,
        lastRaiseSize: room.bb,
        activePlayer: bbIndex,
        phase: 'BETTING',
      };
      commitState(nextState);
      triggerFocusPulse('board', 1150);
      setStagedBet(0);
      setSliderPreviewActive(false);
      setRaiseValue(Math.min(players[bbIndex].chips, room.bb * 2));
      setTimeLeft(profile.turnSeconds || 25);
      lastTickSecRef.current = null;
      if (mode === 'local2p') {
        setPrivacyReady(false);
      }
    },
    [commitState, finishHand, mode, profile.turnSeconds, room.bb, schedule, spawnChips, triggerFocusPulse]
  );

  const startNewHand = useCallback(
    (prevPlayers: [TablePlayer, TablePlayer], prevButton: 0 | 1, handNumber: number) => {
      clearAllTimers();
      setNextHandCountdown(null);
      setToasts([]);
      setStagedBet(0);
      setSliderPreviewActive(false);
      setCardDrag({ dx: 0, dy: 0, active: false });

      const nextButton: 0 | 1 = handNumber === 1 ? (Math.random() < 0.5 ? 0 : 1) : ((1 - prevButton) as 0 | 1);
      const sbIndex = nextButton;
      const bbIndex: 0 | 1 = (1 - sbIndex) as 0 | 1;

      const deck = createShuffledDeck();
      const players: [TablePlayer, TablePlayer] = [
        {
          ...prevPlayers[0],
          holeCards: [deck.shift()!, deck.shift()!],
          streetBet: 0,
          totalBetInHand: 0,
          folded: false,
          allIn: false,
          hasActed: false,
          lastActionLabel: null,
        },
        {
          ...prevPlayers[1],
          holeCards: [deck.shift()!, deck.shift()!],
          streetBet: 0,
          totalBetInHand: 0,
          folded: false,
          allIn: false,
          hasActed: false,
          lastActionLabel: null,
        },
      ];

      // Post Small Blind & Big Blind
      const sbPost = Math.min(players[sbIndex].chips, room.sb);
      players[sbIndex].chips -= sbPost;
      players[sbIndex].streetBet = sbPost;
      players[sbIndex].totalBetInHand = sbPost;
      if (players[sbIndex].chips === 0) players[sbIndex].allIn = true;

      const bbPost = Math.min(players[bbIndex].chips, room.bb);
      players[bbIndex].chips -= bbPost;
      players[bbIndex].streetBet = bbPost;
      players[bbIndex].totalBetInHand = bbPost;
      if (players[bbIndex].chips === 0) players[bbIndex].allIn = true;

      const pot = sbPost + bbPost;
      const currentBet = Math.max(sbPost, bbPost);

      const state: InternalHandState = {
        players,
        deck,
        community: [],
        pot,
        street: 'PREFLOP',
        buttonIndex: nextButton,
        activePlayer: sbIndex, // Heads-Up: SB / Dealer acts first pre-flop
        currentBet,
        lastRaiseSize: room.bb,
        handNumber,
        phase: 'DEALING',
        result: null,
      };
      commitState(state);
      pokerAudio.dealCard();
      schedule(() => pokerAudio.cardLand(0.85), 310);
      schedule(() => pokerAudio.dealCard(), 120);
      schedule(() => pokerAudio.cardLand(0.88), 400);
      schedule(() => pokerAudio.chipImpact(false, 0.72), 260);
      schedule(() => pokerAudio.chipImpact(true, 0.78), 360);

      if (mode === 'local2p') {
        setPrivacyReady(false);
      }

      schedule(() => {
        if (players[0].allIn || players[1].allIn) {
          // If one posted blind all-in and the other already matched/exceeded
          if (players[0].allIn && players[1].allIn) {
            runOutAllIn(stateRef.current);
            return;
          }
          const actingIdx: 0 | 1 = players[sbIndex].allIn ? bbIndex : sbIndex;
          const actingP = players[actingIdx];
          if (actingP.streetBet >= currentBet && players[1 - actingIdx].allIn) {
            runOutAllIn(stateRef.current);
            return;
          }
          commitState({ ...stateRef.current, activePlayer: actingIdx, phase: 'BETTING' });
        } else {
          commitState({ ...stateRef.current, phase: 'BETTING' });
        }

        const activeP = stateRef.current.players[stateRef.current.activePlayer];
        const minR = Math.min(
          activeP.chips + activeP.streetBet,
          stateRef.current.currentBet + stateRef.current.lastRaiseSize
        );
        setRaiseValue(minR);
        setTimeLeft(profile.turnSeconds || 25);
        lastTickSecRef.current = null;
      }, 420);
    },
    [clearAllTimers, commitState, mode, profile.turnSeconds, room.bb, room.sb, runOutAllIn, schedule]
  );

  const applyAction = useCallback(
    (playerIndex: 0 | 1, action: PlayerAction) => {
      const base = stateRef.current;
      if (base.phase !== 'BETTING' || base.activePlayer !== playerIndex) return;
      setStagedBet(0);
      setSliderPreviewActive(false);

      const players: [TablePlayer, TablePlayer] = [
        { ...base.players[0] },
        { ...base.players[1] },
      ];
      const p = players[playerIndex];
      const otherIndex: 0 | 1 = (1 - playerIndex) as 0 | 1;
      const other = players[otherIndex];

      let pot = base.pot;
      let currentBet = base.currentBet;
      let lastRaiseSize = base.lastRaiseSize;
      const toCall = Math.max(0, currentBet - p.streetBet);
      const maxRaiseTo = p.streetBet + p.chips;
      const minRaiseTo = Math.min(maxRaiseTo, currentBet + Math.max(lastRaiseSize, room.bb));

      if (action.type === 'fold') {
        p.folded = true;
        p.hasActed = true;
        p.lastActionLabel = 'SE RETIRA';
        setMuckCount((c) => c + 2);
        pushToast(playerIndex, 'SE RETIRA', 'fold');
        pokerAudio.foldCard();
        finishHand({ ...base, players, pot }, true, otherIndex);
        return;
      }

      if (action.type === 'check') {
        if (toCall > 0) {
          // Safety fallback: treat illegal check as call or fold
          applyAction(playerIndex, { type: 'fold' });
          return;
        }
        p.hasActed = true;
        p.lastActionLabel = 'PASA';
        pushToast(playerIndex, 'PASA', 'neutral');
        pokerAudio.checkKnock();
      } else if (action.type === 'call') {
        const pay = Math.min(toCall, p.chips);
        p.chips -= pay;
        p.streetBet += pay;
        p.totalBetInHand += pay;
        pot += pay;
        p.hasActed = true;
        if (p.chips === 0) {
          p.allIn = true;
          p.lastActionLabel = 'ALL-IN';
          pushToast(playerIndex, `ALL-IN ${formatShortChips(pay)}`, 'allin');
          pokerAudio.chipPickup();
        } else {
          p.lastActionLabel = `IGUALA ${formatShortChips(pay)}`;
          pushToast(playerIndex, `IGUALA ${formatShortChips(pay)}`, 'good');
          pokerAudio.chipPickup();
        }
        // Move exact chips forward from seat stack into the front betting zone on the felt
        spawnChips(playerIndex === 0 ? 'p0ToFront' : 'p1ToFront', 3, base.players[playerIndex].streetBet > 0, pay);
        triggerFocusPulse('pot', 920);
      } else if (action.type === 'raise' || action.type === 'allin') {
        const requested = action.type === 'allin' ? maxRaiseTo : (action.amount ?? minRaiseTo);
        const raiseTo = Math.max(minRaiseTo, Math.min(maxRaiseTo, Math.round(requested)));
        const pay = Math.max(0, raiseTo - p.streetBet);
        p.chips -= pay;
        p.streetBet += pay;
        p.totalBetInHand += pay;
        pot += pay;
        p.hasActed = true;

        const raiseDiff = raiseTo - currentBet;
        if (raiseDiff > 0) {
          if (raiseDiff >= lastRaiseSize) {
            lastRaiseSize = raiseDiff;
          }
          currentBet = raiseTo;
          if (!other.allIn) {
            other.hasActed = false;
          }
        }

        if (p.chips === 0) {
          p.allIn = true;
          p.lastActionLabel = 'ALL-IN';
          pushToast(playerIndex, `ALL-IN ${formatShortChips(p.streetBet)}`, 'allin');
          pokerAudio.chipPickup();
        } else {
          p.lastActionLabel = `SUBE A ${formatShortChips(raiseTo)}`;
          pushToast(
            playerIndex,
            `SUBE A ${formatShortChips(raiseTo)}`,
            action.isBluff ? 'bluff' : 'raise'
          );
          pokerAudio.chipPickup();
        }
        // Move exact chips forward from seat stack into the front betting zone on the felt
        spawnChips(playerIndex === 0 ? 'p0ToFront' : 'p1ToFront', p.allIn ? 5 : 3, base.players[playerIndex].streetBet > 0, pay);
        triggerFocusPulse('pot', 1100);
      }

      const nextState: InternalHandState = {
        ...base,
        players,
        pot,
        currentBet,
        lastRaiseSize,
      };

      // Check if betting round is complete
      const bothEqual = players[0].streetBet === players[1].streetBet;
      const bothActed = players[0].hasActed && players[1].hasActed;
      const anyAllIn = players[0].allIn || players[1].allIn;
      const opponentCovered =
        (players[0].allIn && players[1].hasActed && players[1].streetBet >= players[0].streetBet) ||
        (players[1].allIn && players[0].hasActed && players[0].streetBet >= players[1].streetBet);

      if (anyAllIn && (bothEqual || opponentCovered) && (bothActed || (players[0].allIn && players[1].allIn))) {
        commitState({ ...nextState, phase: 'SHOWDOWN' });
        if (base.street === 'RIVER') {
          schedule(() => finishHand(nextState, false), 550);
        } else {
          runOutAllIn(nextState);
        }
        return;
      }

      if (bothEqual && bothActed) {
        commitState({ ...nextState, phase: 'DEALING' });
        schedule(() => {
          advanceStreet(nextState);
        }, 520);
        return;
      }

      // Pass turn to other player
      const updatedState: InternalHandState = {
        ...nextState,
        activePlayer: otherIndex,
        phase: 'BETTING',
      };
      commitState(updatedState);

      const nextMax = other.streetBet + other.chips;
      const nextMin = Math.min(nextMax, currentBet + Math.max(lastRaiseSize, room.bb));
      setRaiseValue(nextMin);
      setTimeLeft(profile.turnSeconds || 25);
      lastTickSecRef.current = null;
      if (mode === 'local2p') {
        setPrivacyReady(false);
      }
    },
    [advanceStreet, commitState, finishHand, mode, profile.turnSeconds, pushToast, room.bb, runOutAllIn, schedule, spawnChips, triggerFocusPulse]
  );

  // Initialize first hand on mount
  useEffect(() => {
    genRef.current += 1;
    const initial = buildInitialPlayers();
    startNewHand(initial, 0, 1);
    return () => {
      genRef.current += 1;
      clearAllTimers();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Trigger AI decision when it's AI's turn
  useEffect(() => {
    if (handState.phase !== 'BETTING') return;
    const active = handState.players[handState.activePlayer];
    if (!active.isAI) return;

    const thinkingMs = 680 + Math.floor(Math.random() * 680);
    const id = schedule(() => {
      const s = stateRef.current;
      if (s.phase !== 'BETTING') return;
      const ai = s.players[s.activePlayer];
      if (!ai.isAI) return;
      const opp = s.players[1 - s.activePlayer];
      const toCall = Math.max(0, s.currentBet - ai.streetBet);
      const maxRaiseTo = ai.streetBet + ai.chips;
      const minRaiseTo = Math.min(maxRaiseTo, s.currentBet + Math.max(s.lastRaiseSize, room.bb));
      const action = decideAiAction({
        holeCards: ai.holeCards,
        communityCards: s.community,
        street: s.street,
        pot: s.pot,
        toCall,
        aiChips: ai.chips,
        aiStreetBet: ai.streetBet,
        currentBet: s.currentBet,
        minRaiseTo,
        maxRaiseTo,
        bigBlind: room.bb,
        room,
        playerAllIn: opp.allIn,
      });
      applyAction(ai.index, action);
    }, thinkingMs);

    return () => {
      window.clearTimeout(id);
    };
  }, [applyAction, handState.activePlayer, handState.handNumber, handState.phase, handState.street, room, schedule]);

  // Turn countdown timer for human player(s)
  useEffect(() => {
    if (handState.phase !== 'BETTING' || matchSummary) return;
    const total = profile.turnSeconds;
    if (total <= 0) return;
    const active = handState.players[handState.activePlayer];
    if (active.isAI) return;
    if (mode === 'local2p' && !privacyReady) return;

    const interval = window.setInterval(() => {
      setTimeLeft((prev) => {
        const next = Math.max(0, prev - 0.25);
        const ceilSec = Math.ceil(next);
        if (ceilSec <= 7 && ceilSec >= 1 && lastTickSecRef.current !== ceilSec) {
          lastTickSecRef.current = ceilSec;
          pokerAudio.timerTick(ceilSec <= 3);
        }
        if (next <= 0) {
          window.clearInterval(interval);
          const s = stateRef.current;
          if (s.phase === 'BETTING') {
            const p = s.players[s.activePlayer];
            if (!p.isAI) {
              const toCall = Math.max(0, s.currentBet - p.streetBet);
              applyAction(p.index, { type: toCall === 0 ? 'check' : 'fold' });
            }
          }
        }
        return next;
      });
    }, 250);

    return () => window.clearInterval(interval);
  }, [applyAction, handState.activePlayer, handState.phase, matchSummary, mode, privacyReady, profile.turnSeconds]);

  // Auto-advance countdown after a hand finishes
  useEffect(() => {
    if (nextHandCountdown === null || handState.phase !== 'HAND_OVER' || matchSummary) return;
    if (nextHandCountdown <= 0) {
      startNewHand(stateRef.current.players, stateRef.current.buttonIndex, stateRef.current.handNumber + 1);
      return;
    }
    const id = window.setTimeout(() => {
      setNextHandCountdown((c) => (c === null ? null : c - 1));
    }, 1000);
    return () => window.clearTimeout(id);
  }, [handState.phase, matchSummary, nextHandCountdown, startNewHand]);

  // Derived view state for bottom player
  const viewerIndex: 0 | 1 =
    mode === 'local2p' && handState.phase === 'BETTING' ? handState.activePlayer : 0;
  const oppIndex: 0 | 1 = (1 - viewerIndex) as 0 | 1;

  const activePlayer = handState.players[handState.activePlayer];
  const isHumanTurn =
    handState.phase === 'BETTING' && !activePlayer.isAI && (mode === 'ai' || privacyReady) && !matchSummary;

  const toCall = Math.max(0, handState.currentBet - activePlayer.streetBet);
  const maxRaiseTo = activePlayer.streetBet + activePlayer.chips;
  const minRaiseTo = Math.min(maxRaiseTo, handState.currentBet + Math.max(handState.lastRaiseSize, room.bb));
  const canRaise = isHumanTurn && activePlayer.chips > toCall && maxRaiseTo >= minRaiseTo;
  const safeRaiseValue = Math.max(minRaiseTo, Math.min(maxRaiseTo, raiseValue));
  const raiseStep = Math.max(5, Math.round(room.sb));

  const revealOpponentCards =
    handState.phase === 'SHOWDOWN' ||
    (handState.phase === 'HAND_OVER' && !handState.result?.isFoldWin);

  const liveHandInfo = useMemo(() => {
    const viewPlayer = handState.players[viewerIndex];
    if (mode === 'local2p' && !privacyReady && handState.phase === 'BETTING') {
      return { label: 'Cartas ocultas', category: 0 };
    }
    return describeLiveHand(viewPlayer.holeCards, handState.community);
  }, [handState.community, handState.phase, handState.players, mode, privacyReady, viewerIndex]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!isHumanTurn || confirmLeave || matchSummary) return;
      const key = e.key.toLowerCase();
      if (key === 'f') {
        applyAction(activePlayer.index, { type: 'fold' });
      } else if (key === 'c' || key === ' ') {
        e.preventDefault();
        applyAction(activePlayer.index, { type: toCall === 0 ? 'check' : 'call' });
      } else if (key === 'r' && canRaise) {
        applyAction(activePlayer.index, { type: 'raise', amount: safeRaiseValue });
      } else if (key === 'a') {
        applyAction(activePlayer.index, { type: 'allin' });
      } else if (key === 'arrowup' && canRaise) {
        e.preventDefault();
        setRaiseValue((v) => Math.min(maxRaiseTo, v + raiseStep));
      } else if (key === 'arrowdown' && canRaise) {
        e.preventDefault();
        setRaiseValue((v) => Math.max(minRaiseTo, v - raiseStep));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activePlayer.index, applyAction, canRaise, confirmLeave, isHumanTurn, matchSummary, maxRaiseTo, minRaiseTo, raiseStep, safeRaiseValue, toCall]);

  const handleStageChange = useCallback(
    (nextStaged: number) => {
      const clamped = Math.max(0, Math.min(activePlayer.chips, Math.floor(nextStaged)));
      setStagedBet(clamped);
      if (clamped > toCall) {
        setRaiseValue(Math.max(minRaiseTo, Math.min(maxRaiseTo, activePlayer.streetBet + clamped)));
      }
    },
    [activePlayer.chips, activePlayer.streetBet, maxRaiseTo, minRaiseTo, toCall]
  );

  const handleCommitStaged = useCallback(() => {
    if (!isHumanTurn || stagedBet <= 0) return;
    if (stagedBet >= activePlayer.chips) {
      applyAction(activePlayer.index, { type: 'allin' });
      return;
    }
    if (toCall > 0 && stagedBet === toCall) {
      applyAction(activePlayer.index, { type: 'call' });
      return;
    }
    const totalTo = activePlayer.streetBet + stagedBet;
    if (totalTo >= minRaiseTo) {
      applyAction(activePlayer.index, { type: 'raise', amount: totalTo });
      return;
    }
    if (toCall > 0 && stagedBet < toCall) {
      const missing = toCall - stagedBet;
      pushToast(activePlayer.index, `Faltan ${formatShortChips(missing)} para igualar`, 'neutral');
      return;
    }
    pushToast(activePlayer.index, `Subida mínima: ${formatShortChips(minRaiseTo - activePlayer.streetBet)}`, 'neutral');
  }, [activePlayer.chips, activePlayer.index, activePlayer.streetBet, applyAction, isHumanTurn, minRaiseTo, pushToast, stagedBet, toCall]);

  const handleRematch = () => {
    if (!onStakeRematch()) {
      onLeave(false);
      return;
    }
    setMatchSummary(null);
    setMuckCount(0);
    const freshPlayers = buildInitialPlayers();
    startNewHand(freshPlayers, 0, 1);
  };

  const handleConfirmForfeit = () => {
    clearAllTimers();
    setConfirmLeave(false);
    onLeave(true);
  };

  const streetLabel: Record<Street, string> = {
    PREFLOP: 'Pre-Flop',
    FLOP: 'Flop',
    TURN: 'Turn',
    RIVER: 'River',
    SHOWDOWN: 'Showdown',
  };

  const winningIds = new Set(handState.result?.winningCardIds ?? []);
  const isShowdownHighlight = handState.phase === 'HAND_OVER' && !handState.result?.isFoldWin && winningIds.size > 0;

  // Smooth non-abrupt focus target derivation
  const focusTarget: 'player' | 'opponent' | 'board' | 'pot' | 'showdown' =
    handState.phase === 'SHOWDOWN' || handState.phase === 'HAND_OVER'
      ? 'showdown'
      : focusPulse
      ? focusPulse
      : handState.phase === 'DEALING'
      ? 'board'
      : activePlayer.isAI && handState.phase === 'BETTING'
      ? 'opponent'
      : isHumanTurn
      ? 'player'
      : 'board';

  // Angled player perspective camera transforms (~25–27deg tilt: real depth without flattening)
  const cameraTransformMap: Record<typeof focusTarget, string> = {
    player: 'rotateX(25.5deg) translate3d(0px, -6px, 0px) scale(1.0)',
    opponent: 'rotateX(27.5deg) translate3d(0px, 0px, 0px) scale(0.995)',
    board: 'rotateX(25deg) translate3d(0px, -4px, 0px) scale(1.005)',
    pot: 'rotateX(26deg) translate3d(0px, -3px, 0px) scale(1.008)',
    showdown: 'rotateX(23.5deg) translate3d(0px, -4px, 0px) scale(1.008)',
  };

  // Directional soft spotlight position gliding gently across the felt
  const spotlightTransformMap: Record<typeof focusTarget, string> = {
    player: 'translate3d(0%, 34%, 0) scale(1.05)',
    opponent: 'translate3d(0%, -34%, 0) scale(0.95)',
    board: 'translate3d(0%, -2%, 0) scale(1.12)',
    pot: 'translate3d(0%, -10%, 0) scale(0.9)',
    showdown: 'translate3d(0%, 0%, 0) scale(1.25)',
  };

  const oppFocusStyle =
    focusTarget === 'opponent'
      ? 'opacity-100 scale-[1.03]'
      : focusTarget === 'showdown'
      ? 'opacity-100 scale-100'
      : 'opacity-85 scale-[0.985]';

  const boardFocusStyle =
    focusTarget === 'board' || focusTarget === 'pot' || focusTarget === 'showdown'
      ? 'opacity-100 scale-[1.025]'
      : 'opacity-92 scale-100';

  const playerFocusStyle =
    focusTarget === 'player'
      ? 'opacity-100 scale-[1.02]'
      : focusTarget === 'showdown'
      ? 'opacity-100 scale-100'
      : 'opacity-90 scale-[0.99]';

  // Character ("muñeco") mood mapping
  const getMood = (idx: 0 | 1): FigureMood => {
    const p = handState.players[idx];
    if (p.folded) return 'folded';
    if (handState.phase === 'HAND_OVER' && handState.result?.winners.includes(idx)) return 'winning';
    if (p.allIn) return 'allin';
    if (handState.phase === 'BETTING' && handState.activePlayer === idx) {
      return p.isAI ? 'thinking' : 'betting';
    }
    return 'idle';
  };

  const oppVariant =
    mode === 'local2p'
      ? 'local2'
      : (room.id as 'londres' | 'sidney' | 'moscu' | 'vegas' | 'macao');

  // Diegetic gesture: double-click/tap open felt to Check (Pasar)
  const handleFeltDoubleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isHumanTurn || toCall !== 0) return;
    if ((e.target as HTMLElement).closest('button, canvas, [data-card-drag], [data-free-stack]')) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const id = ++knockIdRef.current;
    setKnockRipple({ id, x: e.clientX - rect.left, y: e.clientY - rect.top });
    schedule(() => {
      setKnockRipple((prev) => (prev?.id === id ? null : prev));
    }, 650);
    applyAction(activePlayer.index, { type: 'check' });
  };

  // Diegetic gesture: drag/flick private hole cards downward or left toward muck to Fold
  const handleCardPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isHumanTurn) return;
    cardDragStartRef.current = { x: e.clientX, y: e.clientY, pointerId: e.pointerId };
    e.currentTarget.setPointerCapture(e.pointerId);
    setCardDrag({ dx: 0, dy: 0, active: true });
  };

  const handleCardPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const start = cardDragStartRef.current;
    if (!start || start.pointerId !== e.pointerId) return;
    setCardDrag({ dx: e.clientX - start.x, dy: e.clientY - start.y, active: true });
  };

  const handleCardPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const start = cardDragStartRef.current;
    if (!start || start.pointerId !== e.pointerId) return;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    cardDragStartRef.current = null;
    setCardDrag({ dx: 0, dy: 0, active: false });

    // Flick/drag strongly upward toward muck/board or downward off rail => Fold
    if (dy < -95 || dy > 85 || dx < -130) {
      applyAction(activePlayer.index, { type: 'fold' });
    }
  };

  const isFoldDragIntent =
    cardDrag.active && (cardDrag.dy < -65 || cardDrag.dy > 55 || cardDrag.dx < -90);

  return (
    <div
      className="h-full w-full relative overflow-hidden select-none text-[#eae5da]"
      style={{
        background:
          'radial-gradient(ellipse 88% 78% at 50% 42%, #242926 0%, #161a19 52%, #0e1110 100%)',
      }}
    >
      {/* Subtle dark room penumbra illuminated by single soft overhead fixture centered above table */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse 62% 54% at 50% 44%, rgba(255, 224, 174, 0.055) 0%, rgba(16, 18, 17, 0.08) 52%, rgba(4, 6, 5, 0.42) 100%)',
        }}
        aria-hidden="true"
      />

      {/* FLOATING MINIMAL TOP-LEFT UTILITY ICONS */}
      <div className="absolute top-3 left-3 sm:top-4 sm:left-4 z-40 flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => setConfirmLeave(true)}
          className="flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-[#111514]/88 hover:bg-[#1b211f] border border-white/10 text-xs font-semibold text-stone-200 transition-colors shadow-md"
        >
          <ArrowLeft className="w-3.5 h-3.5 text-[#d4b679]" />
          <span className="hidden sm:inline">Lobby</span>
        </button>
        <button
          type="button"
          onClick={onToggleSound}
          aria-label={profile.soundEnabled ? 'Silenciar' : 'Activar sonido'}
          className="w-8 h-8 rounded-full bg-[#111514]/88 hover:bg-[#1b211f] border border-white/10 flex items-center justify-center text-stone-200 transition-colors shadow-md"
        >
          {profile.soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5 text-rose-400" />}
        </button>
        <button
          type="button"
          onClick={onOpenSettings}
          aria-label="Ajustes"
          className="w-8 h-8 rounded-full bg-[#111514]/88 hover:bg-[#1b211f] border border-white/10 flex items-center justify-center text-stone-200 transition-colors shadow-md"
        >
          <Settings className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* FLOATING MINIMAL TOP-RIGHT ROOM META */}
      <div className="absolute top-3 right-3 sm:top-4 sm:right-4 z-40 flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#111514]/88 border border-white/10 text-[11px] font-semibold text-stone-200 shadow-md pointer-events-none">
        <span className="font-display font-bold text-sm uppercase tracking-wide text-[#d6b676] leading-none">
          {room.city}
        </span>
        <span className="text-white/20">·</span>
        <span className="text-stone-300">{streetLabel[handState.street]}</span>
        <span className="text-white/20 hidden sm:inline">·</span>
        <span className="font-mono text-stone-400 tabular-nums hidden sm:inline">
          {formatShortChips(room.sb)}/{formatShortChips(room.bb)}
        </span>
      </div>

      {/* LAYER 1 (z-10): Angled 3D Poker Table Surface (no clipped HUD children inside!) */}
      <PokerTableFrame
        city={room.city}
        feltCenter={room.theme.feltCenter}
        feltEdge={room.theme.feltEdge}
        focusTarget={focusTarget}
        cameraTransform={cameraTransformMap[focusTarget]}
        spotlightTransform={spotlightTransformMap[focusTarget]}
        onFeltDoubleClick={handleFeltDoubleClick}
      />

      {/* Double-tap felt knock ripple (unclipped overlay) */}
      {knockRipple && (
        <div
          key={knockRipple.id}
          className="pointer-events-none absolute z-30 -translate-x-1/2 -translate-y-1/2"
          style={{ left: knockRipple.x, top: knockRipple.y }}
        >
          <div className="w-20 h-20 rounded-full border border-[#f0ece1]/50 animate-ping" />
        </div>
      )}

      {/* LAYER 2 (z-20): Entire Active Play Plane Anchored ON the Green Baize */}
      <div
        onDoubleClick={handleFeltDoubleClick}
        className="absolute inset-0 z-20 flex flex-col items-center justify-between pt-3 sm:pt-5 pb-[96px] sm:pb-[106px] px-3 sm:px-6 md:pr-20 lg:pr-24"
      >
        {/* ── TOP SEAT: Opponent (Arthur) + Cards + Stack + Separate Front Bet ── */}
        <div className={`focus-zone relative z-20 flex flex-col items-center gap-1 ${oppFocusStyle}`}>
          <div className="flex items-center justify-center gap-3 sm:gap-4">
            <PlayerFigure
              name={handState.players[oppIndex].name}
              level={handState.players[oppIndex].level}
              chipsText={formatChips(handState.players[oppIndex].chips)}
              variant={oppVariant}
              mood={getMood(oppIndex)}
              isActive={handState.phase === 'BETTING' && handState.activePlayer === oppIndex}
              timeLeft={timeLeft}
              totalTime={profile.turnSeconds}
              position="top"
              accentColor={room.theme.accent}
            />

            {/* Opponent hole cards */}
            <div className="relative flex items-center gap-1.5">
              {handState.players[oppIndex].holeCards.map((c, idx) => (
                <PlayingCard
                  key={`${handState.handNumber}-opp-${c.id}`}
                  card={c}
                  faceUp={revealOpponentCards}
                  size="md"
                  fourColor={profile.fourColorDeck}
                  backAccent={room.theme.feltEdge}
                  dealDelayMs={idx * 90 + 120}
                  dealFromY={-50}
                  highlighted={isShowdownHighlight && winningIds.has(c.id)}
                  dimmed={isShowdownHighlight && !winningIds.has(c.id)}
                />
              ))}
              {/* DEALER / BB puck */}
              <span
                style={{
                  boxShadow:
                    handState.buttonIndex === oppIndex
                      ? '0 3px 0 #9b8861, 0 6px 12px rgba(0,0,0,0.72)'
                      : '0 3px 0 #090b0b, 0 6px 12px rgba(0,0,0,0.72)',
                }}
                className={`absolute -bottom-2 -right-5 w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center font-display font-extrabold text-[10px] sm:text-[11px] border ${
                  handState.buttonIndex === oppIndex
                    ? 'bg-[#e6decb] text-[#1c1812] border-[#b8a57e]'
                    : 'bg-[#171c1b] text-stone-300 border-white/18'
                }`}
              >
                {handState.buttonIndex === oppIndex ? 'D' : 'BB'}
              </span>

              {/* Opponent Action Toast */}
              {toasts
                .filter((t) => t.playerIndex === oppIndex)
                .map((t) => (
                  <div
                    key={t.id}
                    className={`animate-action-toast absolute -right-2 sm:-right-28 top-1/2 -translate-y-1/2 px-3 py-1 rounded-lg font-display font-extrabold text-sm tracking-wide uppercase shadow-lg whitespace-nowrap z-30 ${
                      t.tone === 'fold'
                        ? 'bg-rose-600 text-white'
                        : t.tone === 'raise' || t.tone === 'bluff'
                        ? 'bg-amber-400 text-slate-950'
                        : t.tone === 'allin'
                        ? 'bg-rose-500 text-white border border-amber-300'
                        : t.tone === 'good'
                        ? 'bg-emerald-500 text-slate-950'
                        : 'bg-slate-900 text-white border border-white/20'
                    }`}
                  >
                    {t.text}
                  </div>
                ))}
            </div>

            {/* Opponent physical sculpted chip stack */}
            {handState.players[oppIndex].chips > 0 && (
              <div className="hidden md:flex">
                <BareFeltBet
                  amount={handState.players[oppIndex].chips}
                  denoms={roomDenoms}
                  chipRadius={12.5}
                  maxTowers={2}
                  maxPerTower={6}
                  showText={false}
                />
              </div>
            )}
          </div>

          {/* Opponent Front Bet: compact stack clearly separated from center Pot, discreet number below */}
          <div className="min-h-[34px] flex items-center justify-center">
            {handState.players[oppIndex].streetBet > 0 && (
              <BareFeltBet
                amount={handState.players[oppIndex].streetBet}
                denoms={roomDenoms}
                chipRadius={11.5}
                maxTowers={3}
                maxPerTower={6}
              />
            )}
          </div>
        </div>

        {/* ── CENTER BOARD: Straight Deck (LEFT) + Separate Pot + 5 Recessed Community Slots + Muck (RIGHT) ── */}
        <div className={`focus-zone relative z-10 flex items-center justify-center gap-4 sm:gap-7 lg:gap-9 -mt-2 w-full ${boardFocusStyle}`}>
          {/* Straightened Deck Shoe aligned square to the board axis */}
          <DeckShoe accentColor={room.theme.feltEdge} />

          <div className="flex flex-col items-center gap-1.5 sm:gap-2">
            {/* Center Pot — visually separated from both players' front bets */}
            <div className="flex flex-col items-center justify-center min-h-[36px]">
              {handState.pot > 0 ? (
                <BareFeltBet
                  amount={handState.pot}
                  denoms={roomDenoms}
                  chipRadius={13.5}
                  maxTowers={4}
                  maxPerTower={8}
                  subtleText={`Bote ${formatChips(handState.pot)}`}
                />
              ) : (
                <span
                  className="font-mono text-[10px] font-semibold uppercase tracking-widest text-stone-300/48"
                  style={{ textShadow: '0 1px 3px rgba(0,0,0,0.85)' }}
                >
                  Bote 0
                </span>
              )}
            </div>

            {/* 5 Community Cards & Recessed Slots */}
            <div className="flex items-center justify-center gap-1.5 sm:gap-2">
              {[0, 1, 2, 3, 4].map((slotIdx) => {
                const card = handState.community[slotIdx];
                if (!card) {
                  return <PlayingCardSlot key={`slot-${slotIdx}`} size="lg" />;
                }
                return (
                  <PlayingCard
                    key={`${handState.handNumber}-comm-${card.id}`}
                    card={card}
                    faceUp={true}
                    size="lg"
                    fourColor={profile.fourColorDeck}
                    backAccent={room.theme.feltEdge}
                    dealDelayMs={slotIdx < 3 ? slotIdx * 80 : 0}
                    dealFromY={-30}
                    dealFromX={-120}
                    highlighted={isShowdownHighlight && winningIds.has(card.id)}
                    dimmed={isShowdownHighlight && !winningIds.has(card.id)}
                  />
                );
              })}
            </div>

            {/* Hand Result Floating Banner / AI Thinking */}
            {handState.phase === 'HAND_OVER' && handState.result && !matchSummary && (
              <div className="animate-modal-in absolute left-1/2 -translate-x-1/2 top-full mt-2 z-40 flex flex-wrap items-center justify-center gap-3 px-4 py-2 rounded-2xl bg-[#101413]/95 border border-[#b89756]/35 shadow-2xl whitespace-nowrap">
                <div className="text-center sm:text-left">
                  <div className="font-display font-bold text-base sm:text-lg text-[#d9ba79] uppercase leading-none">
                    {handState.result.isSplit
                      ? 'Bote dividido'
                      : `${handState.players[handState.result.winners[0]].name} gana ${formatChips(
                          handState.result.winAmountPerWinner
                        )}`}
                  </div>
                  <div className="text-[11px] text-stone-300 mt-0.5">{handState.result.reason}</div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    startNewHand(
                      stateRef.current.players,
                      stateRef.current.buttonIndex,
                      stateRef.current.handNumber + 1
                    )
                  }
                  className="px-3 py-1 rounded-xl bg-[#b8893c] hover:bg-[#c89646] text-[#14110c] font-display font-extrabold text-sm uppercase tracking-wide transition-colors whitespace-nowrap"
                >
                  Siguiente{nextHandCountdown !== null ? ` (${nextHandCountdown}s)` : ''}
                </button>
              </div>
            )}

            {handState.phase === 'BETTING' && activePlayer.isAI && (
              <div className="text-[11px] font-medium text-white/85 bg-black/48 px-3 py-0.5 rounded-full">
                {activePlayer.name} está pensando…
              </div>
            )}
          </div>

          {/* Muck Pile to the right of the community cards */}
          <MuckPile count={muckCount} isDropTarget={isFoldDragIntent} accentColor={room.theme.feltEdge} />
        </div>

        {/* Dedicated open felt band leaving "LONDRES" watermark clear and unobstructed */}
        <div className="h-5 sm:h-7 pointer-events-none" aria-hidden="true" />

        {/* ── LOWER FELT: Player's Front Bet + Compact Flanking Chip Stacks + 74×104px Hole Cards ── */}
        <div className={`focus-zone relative z-20 w-full flex flex-col items-center gap-1 overflow-visible ${playerFocusStyle}`}>
          {/* Player Front Bet: compact stack straight ahead of player cards, separate from center Pot */}
          {(() => {
            const playerStreetBet = handState.players[viewerIndex].streetBet;
            const sliderPreviewExtra =
              sliderPreviewActive && canRaise
                ? Math.max(0, safeRaiseValue - playerStreetBet)
                : 0;
            const previewExtra = stagedBet > 0 ? stagedBet : sliderPreviewExtra;
            const hasFrontChips = playerStreetBet + previewExtra > 0;
            return (
              <div className="min-h-[34px] flex items-end justify-center z-20">
                {hasFrontChips && (
                  <BareFeltBet
                    amount={playerStreetBet}
                    previewExtra={previewExtra}
                    denoms={roomDenoms}
                    chipRadius={11.5}
                    maxTowers={3}
                    maxPerTower={6}
                    interactive={stagedBet > 0 && isHumanTurn}
                    onPullBack={() => {
                      pokerAudio.chipImpact(true, 0.72);
                      setStagedBet(0);
                    }}
                  />
                )}
              </div>
            );
          })()}

          {/* Seated Card & Chip Row anchored squarely inside the lower green baize */}
          <div className="relative w-full flex items-end justify-center min-h-[108px] overflow-visible">
            {/* Compact ordered flanking chip stacks resting directly beside the player's cards on the felt */}
            <FreeFeltChipField
              totalChips={handState.players[viewerIndex].chips}
              stagedAmount={stagedBet}
              denoms={roomDenoms}
              toCall={toCall}
              canAct={isHumanTurn}
              onStageChange={(next) => {
                setSliderPreviewActive(false);
                handleStageChange(next);
              }}
              onCommitStaged={handleCommitStaged}
              onClearStaged={() => setStagedBet(0)}
            />

            {/* Fold Drag Hint */}
            {isFoldDragIntent && (
              <div className="absolute -top-9 px-3 py-1 rounded-full bg-rose-600 text-white font-display font-extrabold text-xs uppercase tracking-wider shadow-lg whitespace-nowrap z-40">
                Suelta para retirarte
              </div>
            )}

            {/* Viewer Action Toast */}
            {toasts
              .filter((t) => t.playerIndex === viewerIndex)
              .map((t) => (
                <div
                  key={t.id}
                  className={`animate-action-toast absolute left-1/2 -translate-x-1/2 -top-10 px-3 py-1 rounded-lg font-display font-extrabold text-sm tracking-wide uppercase shadow-lg whitespace-nowrap z-40 ${
                    t.tone === 'fold'
                      ? 'bg-rose-600 text-white'
                      : t.tone === 'raise' || t.tone === 'bluff'
                      ? 'bg-amber-400 text-slate-950'
                      : t.tone === 'allin'
                      ? 'bg-rose-500 text-white border border-amber-300'
                      : t.tone === 'good'
                      ? 'bg-emerald-500 text-slate-950'
                      : 'bg-slate-900 text-white border border-white/20'
                  }`}
                >
                  {t.text}
                </div>
              ))}

            <div className="relative z-20 flex items-end gap-2">
              {/* DEALER / BB puck */}
              <span
                style={{
                  boxShadow:
                    handState.buttonIndex === viewerIndex
                      ? '0 3px 0 #9b8861, 0 6px 12px rgba(0,0,0,0.72)'
                      : '0 3px 0 #090b0b, 0 6px 12px rgba(0,0,0,0.72)',
                }}
                className={`mb-2 w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center font-display font-extrabold text-[10px] sm:text-[11px] border shrink-0 ${
                  handState.buttonIndex === viewerIndex
                    ? 'bg-[#e6decb] text-[#1c1812] border-[#b8a57e]'
                    : 'bg-[#171c1b] text-stone-300 border-white/18'
                }`}
              >
                {handState.buttonIndex === viewerIndex ? 'D' : 'BB'}
              </span>

              {/* Player's 2 Own Hole Cards: balanced 74×104px inside lower felt (draggable to fold) */}
              <div
                data-card-drag="true"
                onPointerDown={handleCardPointerDown}
                onPointerMove={handleCardPointerMove}
                onPointerUp={handleCardPointerUp}
                onPointerCancel={handleCardPointerUp}
                style={{
                  transform: cardDrag.active
                    ? `translate3d(${cardDrag.dx * 0.65}px, ${cardDrag.dy * 0.65}px, 0) rotate(${Math.max(-18, Math.min(18, cardDrag.dx * 0.08))}deg)`
                    : isHumanTurn
                    ? 'translate3d(0, -2px, 0)'
                    : 'translate3d(0, 0, 0)',
                  transition: cardDrag.active ? 'none' : 'transform 260ms cubic-bezier(0.22, 1, 0.36, 1)',
                  opacity: isFoldDragIntent ? 0.65 : 1,
                }}
                className={`flex items-center gap-2 touch-none ${
                  isHumanTurn ? 'cursor-grab active:cursor-grabbing' : ''
                }`}
                title={isHumanTurn ? 'Arrastra tus cartas para retirarte' : undefined}
              >
                {handState.players[viewerIndex].holeCards.map((c, idx) => {
                  const showFace = !(mode === 'local2p' && !privacyReady && handState.phase === 'BETTING');
                  return (
                    <PlayingCard
                      key={`${handState.handNumber}-me-${c.id}`}
                      card={c}
                      faceUp={showFace}
                      size="xl"
                      fourColor={profile.fourColorDeck}
                      backAccent={room.theme.feltEdge}
                      dealDelayMs={idx * 90}
                      dealFromY={-160}
                      dealFromX={-180}
                      interactive={isHumanTurn}
                      isLifted={cardDrag.active}
                      highlighted={isShowdownHighlight && winningIds.has(c.id)}
                      dimmed={isShowdownHighlight && !winningIds.has(c.id)}
                    />
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* LAYER 3 (z-30): Compact Bottom Bar Outside the Rail — Player Avatar (left) + Action Buttons (center) */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[84px] z-30 flex items-end justify-center px-3 sm:px-6 pb-3 sm:pb-4">
        {/* Player Avatar ("Jugador") + Live Hand Readout */}
        <div className="pointer-events-auto hidden sm:flex items-center gap-3 absolute left-4 lg:left-7 bottom-3 z-30">
          <PlayerFigure
            name={handState.players[viewerIndex].name}
            level={handState.players[viewerIndex].level}
            chipsText={formatChips(handState.players[viewerIndex].chips)}
            variant={viewerIndex === 1 ? 'local2' : 'player'}
            mood={getMood(viewerIndex)}
            isActive={handState.phase === 'BETTING' && handState.activePlayer === viewerIndex}
            timeLeft={timeLeft}
            totalTime={profile.turnSeconds}
            position="bottom"
            accentColor={room.theme.accent}
          />
          <div
            className="text-xs font-semibold text-[#e6c786] whitespace-nowrap"
            style={{ textShadow: '0 1px 4px rgba(0,0,0,0.85)' }}
          >
            {liveHandInfo.label}
          </div>
        </div>

        {/* Sober matte action buttons cleanly centered beneath the front rail */}
        <div className="pointer-events-auto flex flex-col items-center gap-1.5 z-30">
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={!isHumanTurn}
              onClick={() => applyAction(activePlayer.index, { type: 'fold' })}
              className="px-4 py-1.5 rounded-full bg-[#6e242c] hover:bg-[#822c35] disabled:bg-black/45 disabled:text-white/30 text-[#efe8df] text-xs font-bold uppercase tracking-wide border border-white/12 transition-colors whitespace-nowrap shadow-md"
            >
              Retirarse
            </button>
            <button
              type="button"
              disabled={!isHumanTurn}
              onClick={() => applyAction(activePlayer.index, { type: toCall === 0 ? 'check' : 'call' })}
              className="px-5 py-1.5 rounded-full bg-[#1f5e45] hover:bg-[#277053] disabled:bg-black/45 disabled:text-white/30 text-[#f0ece1] disabled:font-medium text-xs font-bold uppercase tracking-wide border border-white/15 transition-colors whitespace-nowrap shadow-md"
            >
              {toCall === 0 ? 'Pasar' : `Igualar ${formatShortChips(Math.min(toCall, activePlayer.chips))}`}
            </button>
            <button
              type="button"
              disabled={!isHumanTurn || activePlayer.chips <= 0}
              onClick={() => applyAction(activePlayer.index, { type: 'allin' })}
              className="px-4 py-1.5 rounded-full bg-[#b8893c] hover:bg-[#c89646] disabled:bg-black/45 disabled:text-white/30 text-[#14110c] text-xs font-extrabold uppercase tracking-wide border border-white/18 transition-colors whitespace-nowrap shadow-md"
            >
              All-In
            </button>
          </div>
          <div className="sm:hidden text-[11px] font-semibold text-[#e2c280] leading-none">
            {liveHandInfo.label} · {formatChips(handState.players[viewerIndex].chips)} fichas
          </div>
        </div>
      </div>

      {/* LAYER 4 (z-[35]): Unclipped Flying Clay Chips Arcs */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-[35]">
        {flyingChips.map((chip) => (
          <div
            key={chip.id}
            style={
              {
                '--from-x': `${chip.fromX}px`,
                '--from-y': `${chip.fromY}px`,
                '--to-x': `${chip.toX}px`,
                '--to-y': `${chip.toY}px`,
                '--arc-x': `${chip.arcX ?? 16}px`,
                '--arc-y': `${chip.arcY ?? 38}px`,
                '--land-rot': `${chip.landRot ?? 4}deg`,
                animationDelay: `${chip.delay}ms`,
              } as React.CSSProperties
            }
            className="absolute animate-chip-fly-3d"
          >
            {chip.denom ? (
              <FlyingClayChip denom={chip.denom} radius={16} />
            ) : (
              <Chip3D color={chip.color} width={34} />
            )}
          </div>
        ))}
      </div>

      {/* Pass-and-Play Privacy Curtain for 2P Local Mode (unclipped full viewport) */}
      {mode === 'local2p' && handState.phase === 'BETTING' && !privacyReady && (
        <div className="absolute inset-0 z-50 bg-[#0B1220]/94 flex flex-col items-center justify-center p-6 text-center gap-4">
          <PlayerAvatar avatarId={activePlayer.avatarId} size={64} />
          <div>
            <div className="text-xs uppercase tracking-wider text-slate-400 font-semibold">
              Modo 2 Jugadores
            </div>
            <h2 className="font-display font-extrabold text-3xl text-white uppercase mt-1">
              Turno de {activePlayer.name}
            </h2>
            <p className="text-sm text-slate-400 mt-1">
              Pasa el dispositivo sin que tu rival vea las cartas.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setPrivacyReady(true);
              setTimeLeft(profile.turnSeconds || 25);
              lastTickSecRef.current = null;
            }}
            className="flex items-center gap-2 px-6 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-display font-extrabold text-lg uppercase tracking-wider transition-colors shadow-lg"
          >
            <Eye className="w-5 h-5" />
            Ver mis cartas
          </button>
        </div>
      )}

      {/* FLOATING RIGHT-EDGE VERTICAL RAISE SLIDER (8 Ball Pool cue power bar) */}
      <div
        className={`hidden md:flex fixed right-3 lg:right-5 top-1/2 -translate-y-1/2 z-40 transition-all duration-300 ${
          canRaise ? 'opacity-100 translate-x-0' : 'opacity-25 translate-x-2 pointer-events-none'
        }`}
      >
        <RaiseSlider
          min={minRaiseTo}
          max={maxRaiseTo}
          pot={handState.pot}
          value={safeRaiseValue}
          step={raiseStep}
          disabled={!canRaise}
          onChange={(val) => {
            setStagedBet(0);
            setSliderPreviewActive(true);
            setRaiseValue(val);
          }}
          onConfirmRaise={() => applyAction(activePlayer.index, { type: 'raise', amount: safeRaiseValue })}
        />
      </div>

      {/* QUIET DIEGETIC GESTURE HINT (bottom-left corner over arena background) */}
      <div className="hidden lg:block absolute bottom-2 left-5 z-30 text-[10px] font-medium text-white/35 pointer-events-none select-none">
        Doble clic en paño: Pasar · Arrastra cartas: Retirarse · Arrastra fichas: Mover o apostar
      </div>

      {/* MATCH END TROPHY OVERLAY */}
      {matchSummary && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="animate-modal-in w-full max-w-md rounded-2xl bg-[#101A2C] border border-white/15 p-6 text-center shadow-2xl">
            <div
              className={`mx-auto w-16 h-16 rounded-full flex items-center justify-center mb-3 ${
                matchSummary.winnerIndex === 0
                  ? 'bg-amber-400/20 text-amber-300 border border-amber-400/50'
                  : 'bg-rose-500/20 text-rose-300 border border-rose-400/40'
              }`}
            >
              <Award className="w-8 h-8" />
            </div>

            <div className="text-xs font-semibold uppercase tracking-widest text-slate-400">
              {room.city} · {matchSummary.handsPlayed} manos jugadas
            </div>
            <h2 className="font-display font-extrabold text-4xl uppercase tracking-wide text-white mt-1">
              {matchSummary.winnerIndex === 0 ? '¡Victoria!' : `Gana ${matchSummary.winnerName}`}
            </h2>

            <div className="mt-5 grid grid-cols-2 gap-3 text-center">
              <div className="rounded-xl bg-black/25 border border-white/10 p-3">
                <div className="text-[11px] uppercase tracking-wider text-slate-400">Monedas</div>
                <div
                  className={`font-display font-extrabold text-2xl tabular-nums mt-0.5 ${
                    matchSummary.coinsDelta >= 0 ? 'text-amber-300' : 'text-rose-400'
                  }`}
                >
                  {matchSummary.coinsDelta >= 0 ? '+' : ''}
                  {formatChips(matchSummary.coinsDelta)}
                </div>
              </div>
              <div className="rounded-xl bg-black/25 border border-white/10 p-3">
                <div className="text-[11px] uppercase tracking-wider text-slate-400">Experiencia</div>
                <div className="font-display font-extrabold text-2xl text-emerald-400 tabular-nums mt-0.5">
                  +{matchSummary.xpEarned} XP
                </div>
              </div>
            </div>

            {matchSummary.leveledUp && (
              <div className="mt-3 py-2 px-3 rounded-lg bg-amber-400/15 border border-amber-400/40 text-amber-200 text-sm font-semibold">
                ¡Subiste al Nivel {matchSummary.newLevel}!
              </div>
            )}

            <div className="mt-6 flex items-center gap-3">
              <button
                type="button"
                onClick={() => onLeave(false)}
                className="flex-1 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-display font-bold text-lg uppercase tracking-wide transition-colors"
              >
                Lobby
              </button>
              <button
                type="button"
                onClick={handleRematch}
                disabled={profile.coins < room.buyIn}
                className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-display font-extrabold text-lg uppercase tracking-wide transition-colors"
              >
                <RotateCcw className="w-4 h-4" />
                Revancha
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CONFIRM LEAVE MODAL */}
      {confirmLeave && (
        <div
          className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
          onClick={() => setConfirmLeave(false)}
        >
          <div
            className="animate-modal-in w-full max-w-sm rounded-2xl bg-[#101A2C] border border-white/15 p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="font-display font-extrabold text-2xl uppercase text-white">
              ¿Salir de la mesa?
            </h3>
            <p className="text-sm text-slate-300 mt-2">
              Si abandonas el duelo en curso perderás la entrada de{' '}
              <strong className="text-amber-300 tabular-nums">{formatChips(room.buyIn)}</strong> monedas.
            </p>
            <div className="flex items-center gap-3 mt-5">
              <button
                type="button"
                onClick={() => setConfirmLeave(false)}
                className="flex-1 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-semibold text-sm transition-colors"
              >
                Seguir jugando
              </button>
              <button
                type="button"
                onClick={handleConfirmForfeit}
                className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-semibold text-sm transition-colors"
              >
                Abandonar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
