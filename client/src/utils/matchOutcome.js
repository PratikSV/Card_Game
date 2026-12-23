export const COAT_LOSER_HEADLINE = 'Thandi lagatay ka!';
export const COAT_LOSER_PUNCHLINE = 'lagel kashi, coat chadla na!';
export const NORMAL_LOSS_NOTE = 'Loss recorded cleanly — no cold penalty applied.';

/**
 * Coat (Mendicot) is either explicitly flagged by the server/result or derived
 * defensively from the numeric score (winner took all 4 Tens, loser took 0).
 */
export function computeIsCoat({ isCoat = false, isMendicot = false, winnerTens = 0, loserTens = 0 } = {}) {
  return Boolean(isCoat || isMendicot) || (Number(winnerTens) === 4 && Number(loserTens) === 0);
}

/**
 * Normalize winner/score payloads from solo gameplay, server match:over events,
 * and replayed multiplayer game state into one consistent outcome.
 */
export function isViewerOnLosingTeam({ viewerTeam = null, winningTeam = null } = {}) {
  if (!viewerTeam || !winningTeam) return false;
  return viewerTeam !== winningTeam;
}

export function resolveMatchOutcome({
  winner = null,
  scores = null,
  isCoat = false,
  isMendicot = false,
  coldPenalty = 0,
  winnerTens: payloadWinnerTens,
  loserTens: payloadLoserTens,
} = {}) {
  const tensA = Number(scores?.tensA);
  const tensB = Number(scores?.tensB);
  const tricksA = Number(scores?.tricksA);
  const tricksB = Number(scores?.tricksB);
  const hasTensScores = Number.isFinite(tensA) && Number.isFinite(tensB);

  const winnerTens = winner === 'A'
    ? (hasTensScores ? tensA : Number(payloadWinnerTens) || 0)
    : winner === 'B'
      ? (hasTensScores ? tensB : Number(payloadWinnerTens) || 0)
      : Number(payloadWinnerTens) || 0;

  const loserTens = winner === 'A'
    ? (hasTensScores ? tensB : Number(payloadLoserTens) || 0)
    : winner === 'B'
      ? (hasTensScores ? tensA : Number(payloadLoserTens) || 0)
      : Number(payloadLoserTens) || 0;

  const winnerTricks = winner === 'A'
    ? (Number.isFinite(tricksA) ? tricksA : 0)
    : winner === 'B'
      ? (Number.isFinite(tricksB) ? tricksB : 0)
      : 0;

  const coat = computeIsCoat({ isCoat, isMendicot, winnerTens, loserTens });
  const parsedColdPenalty = Number(coldPenalty);

  return {
    winner: winner || null,
    winnerTens,
    loserTens,
    winnerTricks,
    isCoat: coat,
    isMendicot: coat,
    coldPenalty: Number.isFinite(parsedColdPenalty) ? parsedColdPenalty : 0,
  };
}
