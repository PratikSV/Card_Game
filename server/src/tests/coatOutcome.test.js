import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeCoatOutcome } from '../socket/roomManager.js';

describe('Multiplayer Coat payload normalization', () => {
  it('emits Coat fields for a 4-0 sweep', () => {
    const outcome = normalizeCoatOutcome(
      { isMendicot: false },
      { tensA: 4, tensB: 0, tricksA: 8, tricksB: 5 },
      'A'
    );

    assert.equal(outcome.isCoat, true);
    assert.equal(outcome.isMendicot, true);
    assert.equal(outcome.winnerTens, 4);
    assert.equal(outcome.loserTens, 0);
    assert.equal(outcome.coldPenalty, 0);
  });

  it('does not flag a 3-1 result as Coat', () => {
    const outcome = normalizeCoatOutcome(
      { isMendicot: false },
      { tensA: 3, tensB: 1, tricksA: 8, tricksB: 5 },
      'A'
    );

    assert.equal(outcome.isCoat, false);
    assert.equal(outcome.winnerTens, 3);
    assert.equal(outcome.loserTens, 1);
    assert.equal(outcome.coldPenalty, 0);
  });

  it('keeps an explicit Coat flag and derives Team B winner totals correctly', () => {
    const outcome = normalizeCoatOutcome(
      { isMendicot: true },
      { tensA: 0, tensB: 4, tricksA: 5, tricksB: 8 },
      'B'
    );

    assert.equal(outcome.isCoat, true);
    assert.equal(outcome.winnerTens, 4);
    assert.equal(outcome.loserTens, 0);
    assert.equal(outcome.coldPenalty, 0);
  });
});
