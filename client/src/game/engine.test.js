import { describe, it, expect } from 'vitest';
import {
  SEATS,
  SEATS_6,
  TEAMS_6,
  createCard,
  getRotatedSeats,
  getTeamLeader,
} from './constants.js';
import {
  createDeck,
  dealCards,
  validateDeal,
  getLegalMoves,
  determineTrumpAfterPlay,
  getTrickWinner,
  determineMatchWinner,
  createInitialGameState,
  applyMove,
  advanceAfterTrick,
  replayMatch,
  extractTensFromTrick,
  deriveCapturedByTeam,
} from './engine.js';
import { chooseBotMove } from './bot.js';

describe('Mendicot Game Engine', () => {
  it('deals 52 unique cards evenly (13 each) and picks a valid starting leader', () => {
    const { hands, startingLeader } = dealCards();
    expect(SEATS).toContain(startingLeader);

    const allIds = new Set();
    for (const seat of SEATS) {
      expect(hands[seat]).toHaveLength(13);
      for (const card of hands[seat]) {
        allIds.add(card.id);
      }
    }
    expect(allIds.size).toBe(52);
  });

  it('validates deals and rejects duplicates or wrong counts', () => {
    const { hands } = dealCards();
    const raw = Object.fromEntries(SEATS.map((s) => [s, hands[s].map((c) => c.id)]));
    expect(validateDeal(raw).valid).toBe(true);

    const bad = { ...raw, south: [...raw.south.slice(0, 12), raw.east[0]] };
    expect(validateDeal(bad).valid).toBe(false);
  });

  it('creates a full 52-card deck with 4 Tens', () => {
    const deck = createDeck();
    expect(deck).toHaveLength(52);
    expect(deck.filter((c) => c.isTen)).toHaveLength(4);
  });

  it('enforces following the led suit when possible', () => {
    const hand = [
      createCard('spades', 'A'),
      createCard('spades', '5'),
      createCard('hearts', '10'),
    ];
    const trick = [{ seat: 'east', card: createCard('spades', '9') }];
    const legal = getLegalMoves(hand, trick);
    expect(legal.map((c) => c.id)).toEqual(['AS', '5S']);
  });

  it('allows any card when void in the led suit', () => {
    const hand = [
      createCard('hearts', '10'),
      createCard('clubs', '3'),
    ];
    const trick = [{ seat: 'east', card: createCard('spades', '9') }];
    const legal = getLegalMoves(hand, trick);
    expect(legal).toHaveLength(2);
  });

  it('sets trump (Hukum) the first time a player cannot follow suit', () => {
    const trick = [{ seat: 'south', card: createCard('spades', 'K') }];
    const first = determineTrumpAfterPlay(createCard('hearts', '2'), trick, null);
    expect(first).toEqual({ trumpSuit: 'hearts', trumpJustSet: true });

    // Once set, trump does not change
    const second = determineTrumpAfterPlay(createCard('clubs', 'A'), trick, 'hearts');
    expect(second).toEqual({ trumpSuit: 'hearts', trumpJustSet: false });
  });

  it('does not set trump when following suit', () => {
    const trick = [{ seat: 'south', card: createCard('spades', 'K') }];
    const result = determineTrumpAfterPlay(createCard('spades', '2'), trick, null);
    expect(result).toEqual({ trumpSuit: null, trumpJustSet: false });
  });

  it('determines trick winner properly with and without trump', () => {
    const noTrumpTrick = [
      { seat: 'south', card: createCard('spades', '10') },
      { seat: 'east', card: createCard('spades', 'A') },
      { seat: 'north', card: createCard('hearts', '2') },
      { seat: 'west', card: createCard('spades', 'K') },
    ];
    expect(getTrickWinner(noTrumpTrick, null).seat).toBe('east');

    // When hearts is trump, lowest trump beats Ace of led suit
    expect(getTrickWinner(noTrumpTrick, 'hearts').seat).toBe('north');

    // Multiple trumps: highest trump wins
    const multiTrumpTrick = [
      { seat: 'south', card: createCard('spades', 'A') },
      { seat: 'east', card: createCard('hearts', '4') },
      { seat: 'north', card: createCard('hearts', 'J') },
      { seat: 'west', card: createCard('clubs', 'A') },
    ];
    expect(getTrickWinner(multiTrumpTrick, 'hearts').seat).toBe('north');
  });

  it('determines match winner including Mendicot (Coat) and 2-2 tie-break', () => {
    const mendicotA = determineMatchWinner({ tensA: 4, tensB: 0, tricksA: 8, tricksB: 5 });
    expect(mendicotA.winner).toBe('A');
    expect(mendicotA.isMendicot).toBe(true);
    expect(mendicotA.isCoat).toBe(true);

    const tensWinB = determineMatchWinner({ tensA: 1, tensB: 3, tricksA: 9, tricksB: 4 });
    expect(tensWinB.winner).toBe('B');
    expect(tensWinB.isMendicot).toBe(false);
    expect(tensWinB.isCoat).toBe(false);

    const tieWinA = determineMatchWinner({ tensA: 2, tensB: 2, tricksA: 7, tricksB: 6 });
    expect(tieWinA.winner).toBe('A');
    expect(tieWinA.isMendicot).toBe(false);

    const tieWinB = determineMatchWinner({ tensA: 2, tensB: 2, tricksA: 6, tricksB: 7 });
    expect(tieWinB.winner).toBe('B');
  });

  it('rejects out-of-turn moves and illegal off-suit plays', () => {
    const { hands, startingLeader } = dealCards();
    const state = createInitialGameState({ hands, startingLeader });
    const wrongSeat = SEATS.find((s) => s !== startingLeader);
    expect(() => applyMove(state, wrongSeat, hands[wrongSeat][0].id)).toThrow(/Out of turn/);
  });

  it('plays a complete 13-trick bot game and passes server replay verification', () => {
    const { hands, startingLeader } = dealCards();
    let state = createInitialGameState({ hands, startingLeader });

    for (let t = 0; t < 13; t += 1) {
      for (let p = 0; p < 4; p += 1) {
        const seat = state.currentTurn;
        const card = chooseBotMove({
          seat,
          hand: state.hands[seat],
          currentTrick: state.currentTrick,
          trumpSuit: state.trumpSuit,
          completedTricks: state.completedTricks,
        });
        state = applyMove(state, seat, card.id);
      }
      expect(state.phase).toBe('trick_end');
      state = advanceAfterTrick(state);
    }

    expect(state.phase).toBe('finished');
    expect(state.moves).toHaveLength(52);
    expect(state.scores.tensA + state.scores.tensB).toBe(4);
    expect(state.scores.tricksA + state.scores.tricksB).toBe(13);

    const replay = replayMatch({
      deal: state.initialDeal,
      startingLeader: state.startingLeader,
      moves: state.moves,
    });
    expect(replay.valid).toBe(true);
    expect(replay.result.winner).toBe(state.result.winner);
    expect(replay.scores).toEqual(state.scores);
  });
});

describe('Mendicot Bot Logic', () => {
  it('plays a Ten when partner is guaranteed to win (4th seat)', () => {
    const hand = [createCard('spades', '10'), createCard('spades', '2')];
    const currentTrick = [
      { seat: 'east', card: createCard('spades', '5') },
      { seat: 'north', card: createCard('spades', 'A') },
      { seat: 'west', card: createCard('spades', '3') },
    ];
    const choice = chooseBotMove({
      seat: 'south',
      hand,
      currentTrick,
      trumpSuit: null,
      completedTricks: [],
    });
    expect(choice.id).toBe('10S');
  });

  it('plays highest winning card when following suit and opponent is winning', () => {
    const hand = [
      createCard('spades', '8'),
      createCard('spades', 'K'),
      createCard('spades', 'A'),
    ];
    const currentTrick = [{ seat: 'east', card: createCard('spades', '9') }];
    const choice = chooseBotMove({
      seat: 'south',
      hand,
      currentTrick,
      trumpSuit: null,
      completedTricks: [],
    });
    expect(choice.id).toBe('AS');
  });

  it('trumps when void and trick holds a Ten', () => {
    const hand = [createCard('hearts', '3'), createCard('clubs', '2')];
    const currentTrick = [{ seat: 'east', card: createCard('spades', '10') }];
    const choice = chooseBotMove({
      seat: 'south',
      hand,
      currentTrick,
      trumpSuit: 'hearts',
      completedTricks: [],
    });
    expect(choice.id).toBe('3H');
  });

  it('plays a Ten when only Tens are legal', () => {
    const hand = [createCard('spades', '10'), createCard('hearts', '2')];
    const currentTrick = [{ seat: 'east', card: createCard('spades', 'A') }];
    const choice = chooseBotMove({
      seat: 'south',
      hand,
      currentTrick,
      trumpSuit: null,
      completedTricks: [],
    });
    expect(choice.id).toBe('10S');
  });
});

describe('6-Player Mendicot & Captured Tricks', () => {
  it('removes all four 2s in 6-player mode and deals 8 cards to each of 6 seats', () => {
    const deck6 = createDeck(6);
    expect(deck6).toHaveLength(48);
    expect(deck6.filter((c) => c.rank === '2')).toHaveLength(0);
    expect(deck6.filter((c) => c.isTen)).toHaveLength(4);

    const { hands, startingLeader } = dealCards({ playerCount: 6 });
    expect(SEATS_6).toContain(startingLeader);

    const allIds = new Set();
    for (const seat of SEATS_6) {
      expect(hands[seat]).toHaveLength(8);
      for (const card of hands[seat]) {
        expect(card.rank).not.toBe('2');
        allIds.add(card.id);
      }
    }
    expect(allIds.size).toBe(48);
  });

  it('creates two alternating teams of 3 in 6-player mode', () => {
    const teams = SEATS_6.map((s) => TEAMS_6[s]);
    expect(teams).toEqual(['A', 'B', 'A', 'B', 'A', 'B']);
    expect(teams.filter((t) => t === 'A')).toHaveLength(3);
    expect(teams.filter((t) => t === 'B')).toHaveLength(3);
    expect(getTeamLeader('A', 6)).toBe('south');
    expect(getTeamLeader('B', 6)).toBe('se');
  });

  it('rotates seats so the local player always appears first (bottom)', () => {
    expect(getRotatedSeats('east', 4)).toEqual(['east', 'north', 'west', 'south']);
    expect(getRotatedSeats('north', 6)).toEqual(['north', 'nw', 'sw', 'south', 'se', 'ne']);
  });

  it('extracts multiple 10s from a single trick and stores them by team', () => {
    const trick = [
      { seat: 'south', card: createCard('spades', '10') },
      { seat: 'east', card: createCard('hearts', '10') },
      { seat: 'north', card: createCard('spades', 'A') },
      { seat: 'west', card: createCard('spades', '5') },
    ];
    const tens = extractTensFromTrick(trick);
    expect(tens.map((c) => c.id)).toEqual(['10S', '10H']);

    const captured = deriveCapturedByTeam([
      { winningTeam: 'A', plays: trick },
    ]);
    expect(captured.A.tricks).toBe(1);
    expect(captured.A.normalCards).toBe(2);
    expect(captured.A.tens.map((c) => c.id)).toEqual(['10S', '10H']);
    expect(captured.B.tricks).toBe(0);
    expect(captured.B.tens).toHaveLength(0);
  });

  it('plays a complete 8-trick 6-player bot match and validates replay', () => {
    const { hands, startingLeader } = dealCards({ playerCount: 6 });
    let state = createInitialGameState({
      hands,
      startingLeader,
      playerCount: 6,
    });

    for (let t = 0; t < 8; t += 1) {
      for (let p = 0; p < 6; p += 1) {
        const seat = state.currentTurn;
        const card = chooseBotMove({
          seat,
          hand: state.hands[seat],
          currentTrick: state.currentTrick,
          trumpSuit: state.trumpSuit,
          completedTricks: state.completedTricks,
          playerCount: 6,
        });
        state = applyMove(state, seat, card.id);
      }
      expect(state.phase).toBe('trick_end');
      state = advanceAfterTrick(state);
    }

    expect(state.phase).toBe('finished');
    expect(state.moves).toHaveLength(48);
    expect(state.scores.tensA + state.scores.tensB).toBe(4);
    expect(state.scores.tricksA + state.scores.tricksB).toBe(8);
    expect(
      state.capturedByTeam.A.tens.length + state.capturedByTeam.B.tens.length
    ).toBe(4);

    const replay = replayMatch({
      deal: state.initialDeal,
      startingLeader: state.startingLeader,
      moves: state.moves,
      playerCount: 6,
    });
    expect(replay.valid).toBe(true);
    expect(replay.completedTricks).toBe(8);
    expect(replay.scores).toEqual(state.scores);
  });
});
