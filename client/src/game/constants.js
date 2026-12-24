export const SEATS = ['south', 'east', 'north', 'west'];
export const SEATS_6 = ['south', 'se', 'ne', 'north', 'nw', 'sw'];

export const SEAT_LABELS = {
  south: 'South',
  east: 'East',
  north: 'North',
  west: 'West',
  se: 'South-East',
  ne: 'North-East',
  nw: 'North-West',
  sw: 'South-West',
};

export const TEAMS = {
  south: 'A',
  north: 'A',
  east: 'B',
  west: 'B',
};

export const TEAMS_6 = {
  south: 'A',
  se: 'B',
  ne: 'A',
  north: 'B',
  nw: 'A',
  sw: 'B',
};

export const TEAM_LEADERS = {
  4: { A: 'south', B: 'east' },
  6: { A: 'south', B: 'se' },
};

export const BOT_PROFILES = {
  south: { name: 'You', initials: 'YO', color: '#0891b2', accent: '#67e8f9', title: 'Captain' },
  east: { name: 'Vikram', initials: 'VK', color: '#be123c', accent: '#fda4af', title: 'Strategist' },
  north: { name: 'Ananya', initials: 'AN', color: '#0e7490', accent: '#22d3ee', title: 'Partner' },
  west: { name: 'Rohan', initials: 'RH', color: '#9f1239', accent: '#fb7185', title: 'Card Shark' },
  se: { name: 'Kabir', initials: 'KB', color: '#be123c', accent: '#fda4af', title: 'Tactician' },
  ne: { name: 'Meera', initials: 'MR', color: '#0e7490', accent: '#22d3ee', title: 'All-Rounder' },
  nw: { name: 'Priya', initials: 'PR', color: '#0284c7', accent: '#7dd3fc', title: 'Trick Master' },
  sw: { name: 'Dev', initials: 'DV', color: '#9f1239', accent: '#fb7185', title: 'Closer' },
};

export const DEALER_PROFILE = {
  name: 'Aria',
  role: 'Dealer',
  initials: 'AR',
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

export function getSeatsForCount(playerCount = 4) {
  return playerCount === 6 ? SEATS_6 : SEATS;
}

export function getTeamMapForCount(playerCount = 4) {
  return playerCount === 6 ? TEAMS_6 : TEAMS;
}

export function getTeamLeader(team, playerCount = 4) {
  const leaders = TEAM_LEADERS[playerCount === 6 ? 6 : 4];
  return leaders[team] || (team === 'A' ? 'south' : 'east');
}

export function getTotalTricksForCount(playerCount = 4) {
  return playerCount === 6 ? 8 : 13;
}

export function getHandSizeForCount(playerCount = 4) {
  return playerCount === 6 ? 8 : 13;
}

export function getRotatedSeats(viewerSeat = 'south', playerCount = 4) {
  const seats = getSeatsForCount(playerCount);
  const idx = seats.indexOf(viewerSeat);
  if (idx === -1) return [...seats];
  return [...seats.slice(idx), ...seats.slice(0, idx)];
}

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

export function getNextSeat(seat, playerCount = 4) {
  const seats = getSeatsForCount(playerCount);
  const idx = seats.indexOf(seat);
  if (idx === -1) throw new Error(`Invalid seat: ${seat}`);
  return seats[(idx + 1) % seats.length];
}

export function getTeamForSeat(seat, playerCount = 4) {
  const teamMap = getTeamMapForCount(playerCount);
  return teamMap[seat];
}

export function isRedSuit(suit) {
  return RED_SUITS.has(suit);
}
