import { describe, it, expect } from 'vitest';
import {
  COAT_LOSER_HEADLINE,
  COAT_LOSER_PUNCHLINE,
  NORMAL_LOSS_NOTE,
  computeIsCoat,
  isViewerOnLosingTeam,
  resolveMatchOutcome,
} from './matchOutcome.js';

describe('Coat (Mendicot) loser outcome normalization', () => {
  it('detects a Coat defeat from 4-0 scores even without explicit flags', () => {
    const outcome = resolveMatchOutcome({
      winner: 'B',
      scores: { tensA: 0, tensB: 4, tricksA: 5, tricksB: 8 },
    });

    expect(outcome.isCoat).toBe(true);
    expect(outcome.isMendicot).toBe(true);
    expect(outcome.winnerTens).toBe(4);
    expect(outcome.loserTens).toBe(0);
    expect(outcome.coldPenalty).toBe(0);
  });

  it('treats numeric string scores as numbers for Coat detection', () => {
    const outcome = resolveMatchOutcome({
      winner: 'A',
      scores: { tensA: '4', tensB: '0', tricksA: '8', tricksB: '5' },
    });

    expect(outcome.isCoat).toBe(true);
    expect(outcome.winnerTens).toBe(4);
    expect(outcome.loserTens).toBe(0);
  });

  it('keeps a 3-1 loss as a standard non-Coat loss', () => {
    const outcome = resolveMatchOutcome({
      winner: 'B',
      scores: { tensA: 1, tensB: 3, tricksA: 5, tricksB: 8 },
    });

    expect(outcome.isCoat).toBe(false);
    expect(outcome.winnerTens).toBe(3);
    expect(outcome.loserTens).toBe(1);
    expect(outcome.coldPenalty).toBe(0);
    expect(NORMAL_LOSS_NOTE).toBe('Loss recorded cleanly — no cold penalty applied.');
  });

  it('honors explicit server isCoat/coldPenalty fields and payload score fallback', () => {
    const outcome = resolveMatchOutcome({
      winner: 'A',
      isCoat: true,
      coldPenalty: 0,
      winnerTens: '4',
      loserTens: '0',
    });

    expect(outcome.isCoat).toBe(true);
    expect(outcome.winnerTens).toBe(4);
    expect(outcome.loserTens).toBe(0);
    expect(outcome.coldPenalty).toBe(0);
  });

  it('does not mark a 3-1 payload as Coat just because a stale flag is false', () => {
    expect(
      computeIsCoat({ isCoat: false, isMendicot: false, winnerTens: 3, loserTens: 1 })
    ).toBe(false);
  });

  it('keeps the Coat winner celebration for the winning team after a team switch', () => {
    const winningTeam = 'A';
    expect(isViewerOnLosingTeam({ viewerTeam: 'A', winningTeam })).toBe(false);
    expect(isViewerOnLosingTeam({ viewerTeam: 'B', winningTeam })).toBe(true);
    expect(isViewerOnLosingTeam({ viewerTeam: null, winningTeam })).toBe(false);
    expect(isViewerOnLosingTeam({ viewerTeam: 'B', winningTeam: null })).toBe(false);
  });

  it('uses the exact Coat banter copy', () => {
    expect(COAT_LOSER_HEADLINE).toBe('Thandi lagatay ka!');
    expect(COAT_LOSER_PUNCHLINE).toBe('lagel kashi, coat chadla na!');
  });
});
