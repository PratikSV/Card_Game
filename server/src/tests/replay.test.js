import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { SEATS } from '../game/constants.js';
import {
  createDeck,
  shuffleDeck,
  serializeHands,
  createInitialGameState,
  getLegalMoves,
  applyMove,
  advanceAfterTrick,
  replayMatch,
} from '../game/engine.js';

function dealSample() {
  const deck = shuffleDeck(createDeck());
  const hands = { south: [], east: [], north: [], west: [] };
  for (let i = 0; i < deck.length; i += 1) {
    hands[SEATS[i % 4]].push(deck[i]);
  }
  return { hands, startingLeader: 'south' };
}

describe('Server Replay Verification', () => {
  it('accepts a valid 52-move match and computes authoritative result', () => {
    const { hands, startingLeader } = dealSample();
    let state = createInitialGameState({ hands, startingLeader });

    for (let t = 0; t < 13; t += 1) {
      for (let p = 0; p < 4; p += 1) {
        const seat = state.currentTurn;
        const legal = getLegalMoves(state.hands[seat], state.currentTrick);
        state = applyMove(state, seat, legal[0].id);
      }
      state = advanceAfterTrick(state);
    }

    const replay = replayMatch({
      deal: serializeHands(hands),
      startingLeader,
      moves: state.moves,
    });

    assert.equal(replay.valid, true);
    assert.equal(replay.completedTricks, 13);
    assert.equal(replay.scores.tensA + replay.scores.tensB, 4);
    assert.equal(replay.scores.tricksA + replay.scores.tricksB, 13);
    assert.equal(replay.result.winner, state.result.winner);
  });

  it('rejects tampered move lists', () => {
    const { hands, startingLeader } = dealSample();
    const deal = serializeHands(hands);
    const replay = replayMatch({
      deal,
      startingLeader,
      moves: [{ seat: 'east', cardId: deal.east[0] }],
    });
    assert.equal(replay.valid, false);
  });

  it('rejects deals with duplicate cards', () => {
    const { hands, startingLeader } = dealSample();
    const deal = serializeHands(hands);
    deal.south[0] = deal.east[0];
    const replay = replayMatch({
      deal,
      startingLeader,
      moves: [],
    });
    assert.equal(replay.valid, false);
  });
});
