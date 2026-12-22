export const SEATS = ['south', 'east', 'north', 'west'];

export const SEAT_LABELS = {
  south: 'South',
  east: 'East',
  north: 'North',
  west: 'West',
};

export const TEAMS = {
  south: 'A',
  north: 'A',
  east: 'B',
  west: 'B',
};

export const TEAM_LABELS = {
  A: 'Team A (N/S)',
  B: 'Team B (E/W)',
};

export const PARTNERS = {
  south: 'north',
  north: 'south',
  east: 'west',
  west: 'east',
};

export const SUITS = ['spades', 'hearts', 'diamonds', 'clubs'];

export const SUIT_SYMBOLS = {
  spades: '♠',
  hearts: '♥',
  diamonds: '♦',
  clubs: '♣',
};

export const SUIT_LABELS = {
  spades: 'Spades',
  hearts: 'Hearts',
  diamonds: 'Diamonds',
  clubs: 'Clubs',
};

export const RED_SUITS = new Set(['hearts', 'diamonds']);

export const RANKS = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];

export const RANK_VALUES = {
  '2': 2,
  '3': 3,
  '4': 4,
  '5': 5,
  '6': 6,
  '7': 7,
  '8': 8,
  '9': 9,
  '10': 10,
  J: 11,
  Q: 12,
  K: 13,
  A: 14,
};

const SUIT_CODES = {
  spades: 'S',
  hearts: 'H',
  diamonds: 'D',
  clubs: 'C',
};

const CODE_TO_SUIT = {
  S: 'spades',
  H: 'hearts',
  D: 'diamonds',
  C: 'clubs',
};

export function createCard(suit, rank) {
  return {
    id: `${rank}${SUIT_CODES[suit]}`,
    suit,
    rank,
    value: RANK_VALUES[rank],
    isTen: rank === '10',
  };
}

export function parseCardId(cardId) {
  if (typeof cardId !== 'string' || cardId.length < 2 || cardId.length > 3) {
    return null;
  }
  const suitCode = cardId.slice(-1);
  const rank = cardId.slice(0, -1);
  const suit = CODE_TO_SUIT[suitCode];
  if (!suit || !(rank in RANK_VALUES)) {
    return null;
  }
  return createCard(suit, rank);
}

export function getNextSeat(seat) {
  const idx = SEATS.indexOf(seat);
  if (idx === -1) throw new Error(`Invalid seat: ${seat}`);
  return SEATS[(idx + 1) % SEATS.length];
}

export function getTeamForSeat(seat) {
  return TEAMS[seat];
}

export function isRedSuit(suit) {
  return RED_SUITS.has(suit);
}
