import {
  SUITS,
  RANKS,
  createCard,
  getSeatsForCount,
  getTeamForSeat,
} from './constants.js';
import { getLegalMoves, getTrickWinner } from './engine.js';

function getLowestNonTen(cards) {
  const nonTens = cards.filter((c) => !c.isTen);
  const pool = nonTens.length > 0 ? nonTens : cards;
  return [...pool].sort((a, b) => a.value - b.value)[0];
}

function getHighestCard(cards) {
  return [...cards].sort((a, b) => b.value - a.value)[0];
}

function getSeenCardIds(completedTricks, currentTrick, hand) {
  const seen = new Set();
  for (const trick of completedTricks || []) {
    for (const play of trick.plays) {
      seen.add(play.card.id);
    }
  }
  for (const play of currentTrick || []) {
    seen.add(play.card.id);
  }
  for (const card of hand || []) {
    seen.add(card.id);
  }
  return seen;
}

/**
 * Determine if the current trick winner is guaranteed to remain the winner
 * given only public information and the bot's own hand.
 */
function isWinCertain(currentTrick, winner, trumpSuit, unseenCards, playerCount = 4) {
  if (currentTrick.length === playerCount - 1) {
    // Bot is playing the final card of the trick.
    // As long as the bot doesn't overtake a teammate, the team wins with certainty!
    return true;
  }

  const ledSuit = currentTrick[0].card.suit;
  const winnerIsTrump = trumpSuit !== null && winner.card.suit === trumpSuit;

  if (winnerIsTrump) {
    // Only a higher trump still unseen can beat partner.
    const higherUnseenTrump = unseenCards.some(
      (c) => c.suit === trumpSuit && c.value > winner.card.value
    );
    return !higherUnseenTrump;
  }

  // No trump has been played yet.
  const higherUnseenLed = unseenCards.some(
    (c) => c.suit === ledSuit && c.value > winner.card.value
  );
  if (higherUnseenLed) return false;

  // If trump is already set and any trump card is still unseen, an opponent could trump.
  if (trumpSuit !== null) {
    const anyUnseenTrump = unseenCards.some((c) => c.suit === trumpSuit);
    if (anyUnseenTrump) return false;
  }

  return true;
}

function buildUnseenDeck(seenIds, playerCount = 4) {
  const unseen = [];
  for (const suit of SUITS) {
    for (const rank of RANKS) {
      if (playerCount === 6 && rank === '2') continue;
      const card = createCard(suit, rank);
      if (!seenIds.has(card.id)) {
        unseen.push(card);
      }
    }
  }
  return unseen;
}

function cardBeats(candidate, target, ledSuit, trumpSuit) {
  const candidateTrump = trumpSuit !== null && candidate.suit === trumpSuit;
  const targetTrump = trumpSuit !== null && target.suit === trumpSuit;

  if (candidateTrump && !targetTrump) return true;
  if (!candidateTrump && targetTrump) return false;
  if (candidateTrump && targetTrump) return candidate.value > target.value;

  if (candidate.suit === ledSuit && target.suit === ledSuit) {
    return candidate.value > target.value;
  }
  return false;
}

/**
 * Pick a card for a bot using ONLY its own hand and public table info.
 *
 * Strategy:
 * - Leading: prefer a strong non-Ten (like A or K) or a low non-Ten to keep Tens safe.
 * - Partner is winning: don't overtake without need. Add a Ten only when the win
 *   is certain; otherwise play a low non-Ten.
 * - Can follow suit & opponent is winning: play the highest card that wins,
 *   else the lowest non-Ten.
 * - Void: trump when the trick holds a Ten OR to set the Hukum; otherwise
 *   discard the lowest non-Ten.
 * - If only Tens are legal, play one.
 */
export function chooseBotMove({
  seat,
  hand,
  currentTrick,
  trumpSuit,
  completedTricks = [],
  playerCount = 4,
  difficulty = 'normal',
}) {
  const count = playerCount === 6 ? 6 : 4;
  const seats = getSeatsForCount(count);
  if (!seats.includes(seat)) {
    throw new Error(`Invalid bot seat: ${seat}`);
  }
  const legalMoves = getLegalMoves(hand, currentTrick);
  if (legalMoves.length === 0) {
    throw new Error(`Bot ${seat} has no legal moves`);
  }
  if (legalMoves.length === 1) {
    return legalMoves[0];
  }

  // Easy difficulty: mostly low non-Tens with occasional casual plays
  if (difficulty === 'easy') {
    const nonTensEasy = legalMoves.filter((c) => !c.isTen);
    const pool = nonTensEasy.length > 0 ? nonTensEasy : legalMoves;
    const sorted = [...pool].sort((a, b) => a.value - b.value);
    return sorted[0];
  }

  const nonTens = legalMoves.filter((c) => !c.isTen);
  if (nonTens.length === 0) {
    // Only Tens are legal — play one (lowest value, all Tens are 10).
    return legalMoves[0];
  }

  // Leading a trick
  if (currentTrick.length === 0) {
    const aces = nonTens.filter((c) => c.rank === 'A');
    if (aces.length > 0) return aces[0];
    if (difficulty === 'smart') {
      const kings = nonTens.filter((c) => c.rank === 'K');
      if (kings.length > 0) return kings[0];
    }
    return getLowestNonTen(nonTens);
  }

  const ledSuit = currentTrick[0].card.suit;
  const canFollow = legalMoves[0].suit === ledSuit;
  const currentWinner = getTrickWinner(currentTrick, trumpSuit);
  const myTeam = getTeamForSeat(seat, count);
  const winnerTeam = getTeamForSeat(currentWinner.seat, count);
  const partnerWinning = myTeam === winnerTeam;
  const trickHasTen = currentTrick.some((play) => play.card.isTen);

  const seenIds = getSeenCardIds(completedTricks, currentTrick, hand);
  const unseenCards = buildUnseenDeck(seenIds, count);

  // Teammate is currently winning the trick
  if (partnerWinning) {
    const tensInLegal = legalMoves.filter((c) => c.isTen);
    if (
      tensInLegal.length > 0 &&
      isWinCertain(currentTrick, currentWinner, trumpSuit, unseenCards, count)
    ) {
      return tensInLegal[0];
    }
    return getLowestNonTen(nonTens);
  }

  // Opponent is currently winning & bot can follow suit
  if (canFollow) {
    const winningCards = legalMoves.filter((c) =>
      cardBeats(c, currentWinner.card, ledSuit, trumpSuit)
    );
    if (winningCards.length > 0) {
      if (difficulty === 'smart') {
        const nonTenWinners = winningCards.filter((c) => !c.isTen);
        // Save high trumps/aces if trick is not holding a Ten and a cheaper card still wins
        if (!trickHasTen && nonTenWinners.length > 0) {
          return [...nonTenWinners].sort((a, b) => a.value - b.value)[0];
        }
      }
      return getHighestCard(winningCards);
    }
    return getLowestNonTen(nonTens);
  }

  // Void in led suit & opponent is winning
  if (trumpSuit === null) {
    // Setting Hukum (trump): pick the suit where the bot has the most cards (excluding Tens if possible).
    const suitCounts = {};
    for (const c of nonTens) {
      suitCounts[c.suit] = (suitCounts[c.suit] || 0) + 1;
    }
    const bestSuit = Object.entries(suitCounts).sort((a, b) => b[1] - a[1])[0][0];
    const bestSuitNonTens = nonTens.filter((c) => c.suit === bestSuit);
    // Use a low non-Ten from the chosen trump suit to keep high trumps for later
    return getLowestNonTen(bestSuitNonTens);
  }

  const trumpsInHand = legalMoves.filter((c) => c.suit === trumpSuit);
  if (trickHasTen && trumpsInHand.length > 0) {
    const winningTrumps = trumpsInHand.filter((c) =>
      cardBeats(c, currentWinner.card, ledSuit, trumpSuit)
    );
    if (winningTrumps.length > 0) {
      // Save Tens if a non-Ten trump can win
      const nonTenWinningTrumps = winningTrumps.filter((c) => !c.isTen);
      const pool = nonTenWinningTrumps.length > 0 ? nonTenWinningTrumps : winningTrumps;
      return [...pool].sort((a, b) => a.value - b.value)[0];
    }
  }

  // Otherwise discard lowest non-Ten
  return getLowestNonTen(nonTens);
}
