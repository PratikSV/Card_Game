import {
  SEATS,
  SUITS,
  RANKS,
  TEAMS,
  createCard,
  parseCardId,
  getNextSeat,
  getTeamForSeat,
  getSeatsForCount,
  getHandSizeForCount,
  getTotalTricksForCount,
  getTeamMapForCount,
} from './constants.js';

export function createDeck(playerCount = 4) {
  const deck = [];
  for (const suit of SUITS) {
    for (const rank of RANKS) {
      if (playerCount === 6 && rank === '2') continue;
      deck.push(createCard(suit, rank));
    }
  }
  return deck;
}

/**
 * Fisher-Yates shuffle. Accepts an optional RNG returning [0, 1).
 */
export function shuffleDeck(deck, rng = Math.random) {
  const copy = [...deck];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function sortHand(cards) {
  const suitOrder = { spades: 0, hearts: 1, clubs: 2, diamonds: 3 };
  return [...cards].sort((a, b) => {
    if (suitOrder[a.suit] !== suitOrder[b.suit]) {
      return suitOrder[a.suit] - suitOrder[b.suit];
    }
    return b.value - a.value;
  });
}

/**
 * Deal cards evenly to 4 seats (52 cards, 13 each) or 6 seats (48 cards, 2s removed, 8 each).
 */
export function dealCards(rngOrOptions = Math.random, maybePlayerCount = 4) {
  let rng = Math.random;
  let playerCount = 4;
  if (typeof rngOrOptions === 'function') {
    rng = rngOrOptions;
    playerCount = maybePlayerCount === 6 ? 6 : 4;
  } else if (rngOrOptions && typeof rngOrOptions === 'object') {
    rng = typeof rngOrOptions.rng === 'function' ? rngOrOptions.rng : Math.random;
    playerCount = rngOrOptions.playerCount === 6 ? 6 : 4;
  }

  const seats = getSeatsForCount(playerCount);
  const shuffled = shuffleDeck(createDeck(playerCount), rng);
  const hands = {};
  for (const seat of seats) {
    hands[seat] = [];
  }
  for (let i = 0; i < shuffled.length; i += 1) {
    hands[seats[i % seats.length]].push(shuffled[i]);
  }
  for (const seat of seats) {
    hands[seat] = sortHand(hands[seat]);
  }
  const startingLeader = seats[Math.floor(rng() * seats.length)];
  return { hands, startingLeader, playerCount };
}

/**
 * Convert hands object into compact card-id arrays for serialization/replay.
 */
export function serializeHands(hands, playerCount = 4) {
  const seats = getSeatsForCount(playerCount);
  const result = {};
  for (const seat of seats) {
    result[seat] = (hands[seat] || []).map((c) => c.id);
  }
  return result;
}

/**
 * Validate a serialized deal (4x13 = 52 cards, or 6x8 = 48 cards with no 2s).
 */
export function validateDeal(deal, playerCount = 4) {
  if (!deal || typeof deal !== 'object') {
    return { valid: false, error: 'Deal must be an object' };
  }
  const seats = getSeatsForCount(playerCount);
  const expectedHandSize = getHandSizeForCount(playerCount);
  const expectedTotal = seats.length * expectedHandSize;
  const seen = new Set();
  const hands = {};
  for (const seat of seats) {
    const rawHand = deal[seat];
    if (!Array.isArray(rawHand) || rawHand.length !== expectedHandSize) {
      return {
        valid: false,
        error: `Hand for ${seat} must have exactly ${expectedHandSize} cards`,
      };
    }
    const parsedHand = [];
    for (const cardId of rawHand) {
      const card = parseCardId(cardId);
      if (!card) {
        return { valid: false, error: `Invalid card id: ${String(cardId)}` };
      }
      if (playerCount === 6 && card.rank === '2') {
        return { valid: false, error: `2s are removed in 6-player mode: ${card.id}` };
      }
      if (seen.has(card.id)) {
        return { valid: false, error: `Duplicate card in deal: ${card.id}` };
      }
      seen.add(card.id);
      parsedHand.push(card);
    }
    hands[seat] = sortHand(parsedHand);
  }
  if (seen.size !== expectedTotal) {
    return { valid: false, error: `Deal must contain all ${expectedTotal} unique cards` };
  }
  return { valid: true, hands };
}

/**
 * Returns the legal cards a player may play from their hand given the current trick.
 */
export function getLegalMoves(hand, currentTrick = []) {
  if (!Array.isArray(hand) || hand.length === 0) return [];
  if (!currentTrick || currentTrick.length === 0) return [...hand];

  const ledSuit = currentTrick[0].card.suit;
  const matching = hand.filter((card) => card.suit === ledSuit);
  return matching.length > 0 ? matching : [...hand];
}

/**
 * Determine whether playing `card` sets the trump suit (Hukum).
 * Trump is set the first time a player cannot follow the led suit and plays another suit.
 */
export function determineTrumpAfterPlay(card, currentTrick, currentTrumpSuit) {
  if (currentTrumpSuit) {
    return { trumpSuit: currentTrumpSuit, trumpJustSet: false };
  }
  if (!currentTrick || currentTrick.length === 0) {
    return { trumpSuit: null, trumpJustSet: false };
  }
  const ledSuit = currentTrick[0].card.suit;
  if (card.suit !== ledSuit) {
    return { trumpSuit: card.suit, trumpJustSet: true };
  }
  return { trumpSuit: null, trumpJustSet: false };
}

/**
 * Determine the winning play of a trick (partial or complete).
 * Returns { seat, card, index } or null if trick is empty.
 */
export function getTrickWinner(trick, trumpSuit) {
  if (!Array.isArray(trick) || trick.length === 0) return null;

  const ledSuit = trick[0].card.suit;
  let winner = { ...trick[0], index: 0 };

  for (let i = 1; i < trick.length; i += 1) {
    const play = trick[i];
    const winnerIsTrump = trumpSuit !== null && winner.card.suit === trumpSuit;
    const playIsTrump = trumpSuit !== null && play.card.suit === trumpSuit;

    if (playIsTrump && !winnerIsTrump) {
      winner = { ...play, index: i };
    } else if (playIsTrump && winnerIsTrump) {
      if (play.card.value > winner.card.value) {
        winner = { ...play, index: i };
      }
    } else if (!winnerIsTrump && play.card.suit === ledSuit) {
      if (play.card.value > winner.card.value) {
        winner = { ...play, index: i };
      }
    }
  }

  return winner;
}

/**
 * Count the Tens (Mendis) inside a trick.
 */
export function countTensInTrick(trick) {
  return trick.reduce((sum, play) => sum + (play.card.isTen ? 1 : 0), 0);
}

/**
 * Extract all Ten cards from a trick (supports multiple 10s in one trick).
 */
export function extractTensFromTrick(trick) {
  return trick.filter((play) => play.card && play.card.isTen).map((play) => play.card);
}

/**
 * Derive per-team captured tricks and extracted 10s from completedTricks.
 */
export function deriveCapturedByTeam(completedTricks = []) {
  const captured = {
    A: { tricks: 0, normalCards: 0, tens: [] },
    B: { tricks: 0, normalCards: 0, tens: [] },
  };
  for (const trick of completedTricks) {
    const team = trick.winningTeam;
    if (team !== 'A' && team !== 'B') continue;
    const plays = Array.isArray(trick.plays) ? trick.plays : [];
    const tens = extractTensFromTrick(plays);
    captured[team].tricks += 1;
    captured[team].tens.push(...tens);
    captured[team].normalCards += Math.max(0, plays.length - tens.length);
  }
  return captured;
}

/**
 * Determine the match winner after all tricks.
 * - 3 or 4 Tens wins.
 * - At 2-2, the team with more tricks wins (7+ in 4P, 5+ in 6P).
 * - 4 Tens = Mendicot (Coat).
 */
export function determineMatchWinner(scores, playerCount = 4) {
  const { tensA, tensB, tricksA, tricksB } = scores;
  let winner = null;
  let isMendicot = false;
  let reason = '';

  if (tensA === 4) {
    winner = 'A';
    isMendicot = true;
    reason = 'Mendicot (Coat)! Team A captured all 4 Tens.';
  } else if (tensB === 4) {
    winner = 'B';
    isMendicot = true;
    reason = 'Mendicot (Coat)! Team B captured all 4 Tens.';
  } else if (tensA >= 3) {
    winner = 'A';
    reason = `Team A won with ${tensA} Tens to ${tensB}.`;
  } else if (tensB >= 3) {
    winner = 'B';
    reason = `Team B won with ${tensB} Tens to ${tensA}.`;
  } else if (tricksA > tricksB) {
    winner = 'A';
    reason = `Tens tied 2-2. Team A won with ${tricksA} tricks to ${tricksB}.`;
  } else if (tricksB > tricksA) {
    winner = 'B';
    reason = `Tens tied 2-2. Team B won with ${tricksB} tricks to ${tricksA}.`;
  } else if (playerCount === 6) {
    winner = 'draw';
    reason = `Match tied! Both teams captured 2 Tens and ${tricksA} tricks.`;
  } else {
    winner = 'B';
    reason = `Tens tied 2-2. Team B won with ${tricksB} tricks to ${tricksA}.`;
  }

  return {
    winner,
    isMendicot,
    isCoat: isMendicot,
    reason,
    tensA,
    tensB,
    tricksA,
    tricksB,
  };
}

/**
 * Create a fresh initial game state for a match (4 or 6 players).
 */
export function createInitialGameState({
  hands,
  startingLeader,
  mode = 'solo',
  playerCount = 4,
  playerNames = null,
}) {
  const count = playerCount === 6 ? 6 : 4;
  const seats = getSeatsForCount(count);
  const sortedHands = {};
  const defaultNames = {};
  for (const seat of seats) {
    sortedHands[seat] = sortHand(hands[seat] || []);
    defaultNames[seat] = seat.toUpperCase();
  }

  return {
    phase: 'playing', // 'playing' | 'trick_end' | 'finished'
    mode,
    playerCount: count,
    playerNames: playerNames || defaultNames,
    initialDeal: serializeHands(hands, count),
    startingLeader,
    hands: sortedHands,
    currentTurn: startingLeader,
    currentTrick: [],
    lastTrick: null,
    trumpSuit: null,
    trumpSetter: null,
    trumpJustSetInTrick: false,
    trickNumber: 1,
    completedTricks: [],
    capturedByTeam: {
      A: { tricks: 0, normalCards: 0, tens: [] },
      B: { tricks: 0, normalCards: 0, tens: [] },
    },
    scores: {
      tensA: 0,
      tensB: 0,
      tricksA: 0,
      tricksB: 0,
    },
    moves: [],
    result: null,
  };
}

/**
 * Validate and apply a single move purely, returning a new state (or throwing on invalid move).
 */
export function applyMove(state, seat, cardId) {
  if (state.phase !== 'playing') {
    throw new Error(`Cannot play card during phase: ${state.phase}`);
  }
  if (seat !== state.currentTurn) {
    throw new Error(`Out of turn: expected ${state.currentTurn}, got ${seat}`);
  }

  const playerCount = state.playerCount === 6 ? 6 : 4;
  const totalTricks = getTotalTricksForCount(playerCount);
  const hand = state.hands[seat];
  const card = hand.find((c) => c.id === cardId);
  if (!card) {
    throw new Error(`Player ${seat} does not hold card ${cardId}`);
  }

  const legalMoves = getLegalMoves(hand, state.currentTrick);
  if (!legalMoves.some((c) => c.id === cardId)) {
    throw new Error(`Illegal move: ${seat} must follow suit (${state.currentTrick[0].card.suit})`);
  }

  const { trumpSuit, trumpJustSet } = determineTrumpAfterPlay(
    card,
    state.currentTrick,
    state.trumpSuit
  );

  const nextHand = hand.filter((c) => c.id !== cardId);
  const nextTrick = [...state.currentTrick, { seat, card }];
  const nextMoves = [...state.moves, { seat, cardId }];
  const nextHands = { ...state.hands, [seat]: nextHand };

  if (nextTrick.length < playerCount) {
    return {
      ...state,
      hands: nextHands,
      currentTrick: nextTrick,
      trumpSuit,
      trumpSetter: trumpJustSet ? seat : state.trumpSetter,
      trumpJustSetInTrick: trumpJustSet || state.trumpJustSetInTrick,
      currentTurn: getNextSeat(seat, playerCount),
      moves: nextMoves,
    };
  }

  // Trick complete (4 or 6 cards played)
  const winner = getTrickWinner(nextTrick, trumpSuit);
  const winningTeam = getTeamForSeat(winner.seat, playerCount);
  const capturedTens = extractTensFromTrick(nextTrick);
  const tensWon = capturedTens.length;
  const normalCount = nextTrick.length - tensWon;

  const nextScores = {
    tensA: state.scores.tensA + (winningTeam === 'A' ? tensWon : 0),
    tensB: state.scores.tensB + (winningTeam === 'B' ? tensWon : 0),
    tricksA: state.scores.tricksA + (winningTeam === 'A' ? 1 : 0),
    tricksB: state.scores.tricksB + (winningTeam === 'B' ? 1 : 0),
  };

  const prevCaptured = state.capturedByTeam || deriveCapturedByTeam(state.completedTricks);
  const nextCapturedByTeam = {
    A: {
      tricks: prevCaptured.A.tricks + (winningTeam === 'A' ? 1 : 0),
      normalCards: prevCaptured.A.normalCards + (winningTeam === 'A' ? normalCount : 0),
      tens: winningTeam === 'A' ? [...prevCaptured.A.tens, ...capturedTens] : [...prevCaptured.A.tens],
    },
    B: {
      tricks: prevCaptured.B.tricks + (winningTeam === 'B' ? 1 : 0),
      normalCards: prevCaptured.B.normalCards + (winningTeam === 'B' ? normalCount : 0),
      tens: winningTeam === 'B' ? [...prevCaptured.B.tens, ...capturedTens] : [...prevCaptured.B.tens],
    },
  };

  const completedTrick = {
    trickNumber: state.trickNumber,
    plays: nextTrick,
    winner: winner.seat,
    winningTeam,
    tensWon,
    capturedTens,
    trumpSuitAtEnd: trumpSuit,
    trumpSetHere: trumpJustSet || state.trumpJustSetInTrick,
  };

  const nextCompletedTricks = [...state.completedTricks, completedTrick];
  const isMatchOver = nextCompletedTricks.length === totalTricks;

  return {
    ...state,
    phase: 'trick_end',
    hands: nextHands,
    currentTrick: nextTrick,
    lastTrick: completedTrick,
    trumpSuit,
    trumpSetter: trumpJustSet ? seat : state.trumpSetter,
    trumpJustSetInTrick: trumpJustSet || state.trumpJustSetInTrick,
    currentTurn: winner.seat,
    completedTricks: nextCompletedTricks,
    capturedByTeam: nextCapturedByTeam,
    scores: nextScores,
    moves: nextMoves,
    result: isMatchOver ? determineMatchWinner(nextScores, playerCount) : null,
  };
}

/**
 * Advance from `trick_end` phase to either the next trick or `finished`.
 */
export function advanceAfterTrick(state) {
  if (state.phase !== 'trick_end') return state;
  const playerCount = state.playerCount === 6 ? 6 : 4;
  const totalTricks = getTotalTricksForCount(playerCount);
  if (state.completedTricks.length >= totalTricks) {
    return {
      ...state,
      phase: 'finished',
      currentTrick: [],
      trumpJustSetInTrick: false,
      result: state.result || determineMatchWinner(state.scores, playerCount),
    };
  }
  return {
    ...state,
    phase: 'playing',
    currentTrick: [],
    trumpJustSetInTrick: false,
    trickNumber: state.completedTricks.length + 1,
    currentTurn: state.lastTrick.winner,
  };
}

/**
 * Replay an entire match from deal + startingLeader + moves list.
 * Used by the server to verify every single move and compute the authoritative result.
 */
export function replayMatch({ deal, startingLeader, moves, playerCount = 4 }) {
  const count = playerCount === 6 ? 6 : 4;
  const seats = getSeatsForCount(count);
  const expectedMoves = count * getHandSizeForCount(count);

  const validated = validateDeal(deal, count);
  if (!validated.valid) {
    return { valid: false, error: validated.error };
  }
  if (!seats.includes(startingLeader)) {
    return { valid: false, error: `Invalid startingLeader: ${String(startingLeader)}` };
  }
  if (!Array.isArray(moves) || moves.length !== expectedMoves) {
    return {
      valid: false,
      error: `A completed match must contain exactly ${expectedMoves} moves`,
    };
  }

  let state = createInitialGameState({
    hands: validated.hands,
    startingLeader,
    playerCount: count,
  });

  try {
    for (let i = 0; i < moves.length; i += 1) {
      const move = moves[i];
      if (!move || typeof move.seat !== 'string' || typeof move.cardId !== 'string') {
        return { valid: false, error: `Invalid move format at index ${i}` };
      }
      state = applyMove(state, move.seat, move.cardId);
      if (state.phase === 'trick_end') {
        state = advanceAfterTrick(state);
      }
    }
  } catch (err) {
    return { valid: false, error: err.message };
  }

  if (state.phase !== 'finished' || !state.result) {
    return { valid: false, error: 'Match did not complete cleanly' };
  }

  return {
    valid: true,
    result: state.result,
    scores: state.scores,
    trumpSuit: state.trumpSuit,
    completedTricks: state.completedTricks.length,
    teams: getTeamMapForCount(count),
  };
}
