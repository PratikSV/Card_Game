import {
  SEATS,
  SUITS,
  RANKS,
  TEAMS,
  createCard,
  parseCardId,
  getNextSeat,
  getTeamForSeat,
} from './constants.js';

export function createDeck() {
  const deck = [];
  for (const suit of SUITS) {
    for (const rank of RANKS) {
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
 * Deal 52 cards evenly to the 4 seats (13 cards each) and pick a random leader.
 */
export function dealCards(rng = Math.random) {
  const shuffled = shuffleDeck(createDeck(), rng);
  const hands = {
    south: [],
    east: [],
    north: [],
    west: [],
  };
  for (let i = 0; i < shuffled.length; i += 1) {
    hands[SEATS[i % SEATS.length]].push(shuffled[i]);
  }
  for (const seat of SEATS) {
    hands[seat] = sortHand(hands[seat]);
  }
  const startingLeader = SEATS[Math.floor(rng() * SEATS.length)];
  return { hands, startingLeader };
}

/**
 * Convert hands object into compact card-id arrays for serialization/replay.
 */
export function serializeHands(hands) {
  const result = {};
  for (const seat of SEATS) {
    result[seat] = hands[seat].map((c) => c.id);
  }
  return result;
}

/**
 * Validate a serialized deal (4 hands x 13 unique valid cards = 52 cards total).
 */
export function validateDeal(deal) {
  if (!deal || typeof deal !== 'object') {
    return { valid: false, error: 'Deal must be an object' };
  }
  const seen = new Set();
  const hands = {};
  for (const seat of SEATS) {
    const rawHand = deal[seat];
    if (!Array.isArray(rawHand) || rawHand.length !== 13) {
      return { valid: false, error: `Hand for ${seat} must have exactly 13 cards` };
    }
    const parsedHand = [];
    for (const cardId of rawHand) {
      const card = parseCardId(cardId);
      if (!card) {
        return { valid: false, error: `Invalid card id: ${String(cardId)}` };
      }
      if (seen.has(card.id)) {
        return { valid: false, error: `Duplicate card in deal: ${card.id}` };
      }
      seen.add(card.id);
      parsedHand.push(card);
    }
    hands[seat] = sortHand(parsedHand);
  }
  if (seen.size !== 52) {
    return { valid: false, error: 'Deal must contain all 52 unique cards' };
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
 * Determine the match winner after all 13 tricks.
 * - 3 or 4 Tens wins.
 * - At 2-2, the team with 7 or more tricks wins.
 * - 4 Tens = Mendicot (Coat).
 */
export function determineMatchWinner(scores) {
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
  } else if (tricksA >= 7) {
    winner = 'A';
    reason = `Tens tied 2-2. Team A won with ${tricksA} tricks to ${tricksB}.`;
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
 * Create a fresh initial game state for a match.
 */
export function createInitialGameState({ hands, startingLeader, mode = 'solo', playerNames = null }) {
  return {
    phase: 'playing', // 'playing' | 'trick_end' | 'finished'
    mode,
    playerNames: playerNames || {
      south: 'South',
      east: 'East',
      north: 'North',
      west: 'West',
    },
    initialDeal: serializeHands(hands),
    startingLeader,
    hands: {
      south: sortHand(hands.south),
      east: sortHand(hands.east),
      north: sortHand(hands.north),
      west: sortHand(hands.west),
    },
    currentTurn: startingLeader,
    currentTrick: [],
    lastTrick: null,
    trumpSuit: null,
    trumpSetter: null,
    trumpJustSetInTrick: false,
    trickNumber: 1,
    completedTricks: [],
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

  if (nextTrick.length < 4) {
    return {
      ...state,
      hands: nextHands,
      currentTrick: nextTrick,
      trumpSuit,
      trumpSetter: trumpJustSet ? seat : state.trumpSetter,
      trumpJustSetInTrick: trumpJustSet || state.trumpJustSetInTrick,
      currentTurn: getNextSeat(seat),
      moves: nextMoves,
    };
  }

  // Trick complete (4 cards played)
  const winner = getTrickWinner(nextTrick, trumpSuit);
  const winningTeam = getTeamForSeat(winner.seat);
  const tensWon = countTensInTrick(nextTrick);

  const nextScores = {
    tensA: state.scores.tensA + (winningTeam === 'A' ? tensWon : 0),
    tensB: state.scores.tensB + (winningTeam === 'B' ? tensWon : 0),
    tricksA: state.scores.tricksA + (winningTeam === 'A' ? 1 : 0),
    tricksB: state.scores.tricksB + (winningTeam === 'B' ? 1 : 0),
  };

  const completedTrick = {
    trickNumber: state.trickNumber,
    plays: nextTrick,
    winner: winner.seat,
    winningTeam,
    tensWon,
    trumpSuitAtEnd: trumpSuit,
    trumpSetHere: trumpJustSet || state.trumpJustSetInTrick,
  };

  const nextCompletedTricks = [...state.completedTricks, completedTrick];
  const isMatchOver = nextCompletedTricks.length === 13;

  return {
    ...state,
    phase: isMatchOver ? 'trick_end' : 'trick_end',
    hands: nextHands,
    currentTrick: nextTrick,
    lastTrick: completedTrick,
    trumpSuit,
    trumpSetter: trumpJustSet ? seat : state.trumpSetter,
    trumpJustSetInTrick: trumpJustSet || state.trumpJustSetInTrick,
    currentTurn: winner.seat,
    completedTricks: nextCompletedTricks,
    scores: nextScores,
    moves: nextMoves,
    result: isMatchOver ? determineMatchWinner(nextScores) : null,
  };
}

/**
 * Advance from `trick_end` phase to either the next trick or `finished`.
 */
export function advanceAfterTrick(state) {
  if (state.phase !== 'trick_end') return state;
  if (state.completedTricks.length >= 13) {
    return {
      ...state,
      phase: 'finished',
      currentTrick: [],
      trumpJustSetInTrick: false,
      result: state.result || determineMatchWinner(state.scores),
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
export function replayMatch({ deal, startingLeader, moves }) {
  const validated = validateDeal(deal);
  if (!validated.valid) {
    return { valid: false, error: validated.error };
  }
  if (!SEATS.includes(startingLeader)) {
    return { valid: false, error: `Invalid startingLeader: ${String(startingLeader)}` };
  }
  if (!Array.isArray(moves) || moves.length !== 52) {
    return { valid: false, error: 'A completed match must contain exactly 52 moves' };
  }

  let state = createInitialGameState({
    hands: validated.hands,
    startingLeader,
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
    teams: TEAMS,
  };
}
