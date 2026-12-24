import { BOT_PROFILES } from './constants.js';
import {
  dealCards,
  createInitialGameState,
  applyMove,
  advanceAfterTrick,
} from './engine.js';

export const ACTION_TYPES = {
  START_MATCH: 'START_MATCH',
  PLAY_CARD: 'PLAY_CARD',
  ADVANCE_TRICK: 'ADVANCE_TRICK',
  SET_READY: 'SET_READY',
  RESET_TO_IDLE: 'RESET_TO_IDLE',
};

export function createIdleState() {
  return {
    phase: 'idle', // 'idle' | 'playing' | 'trick_end' | 'finished'
    mode: 'solo', // 'solo' | 'pass_and_play'
    playerCount: 4, // 4 | 6
    awaitingPassReady: false,
    playerNames: {
      south: 'You',
      east: 'East Bot',
      north: 'North Bot',
      west: 'West Bot',
    },
    initialDeal: null,
    startingLeader: null,
    hands: { south: [], east: [], north: [], west: [] },
    currentTurn: 'south',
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
    scores: { tensA: 0, tensB: 0, tricksA: 0, tricksB: 0 },
    moves: [],
    result: null,
    error: null,
    matchKey: 0,
  };
}

function buildDefaultPlayerNames(mode, playerCount, humanName = 'You') {
  if (playerCount === 6) {
    if (mode === 'solo') {
      return {
        south: humanName,
        se: BOT_PROFILES.se.name,
        ne: BOT_PROFILES.ne.name,
        north: BOT_PROFILES.north.name,
        nw: BOT_PROFILES.nw.name,
        sw: BOT_PROFILES.sw.name,
      };
    }
    return {
      south: 'Player 1 (S)',
      se: 'Player 2 (SE)',
      ne: 'Player 3 (NE)',
      north: 'Player 4 (N)',
      nw: 'Player 5 (NW)',
      sw: 'Player 6 (SW)',
    };
  }
  if (mode === 'solo') {
    return {
      south: humanName,
      east: BOT_PROFILES.east.name,
      north: BOT_PROFILES.north.name,
      west: BOT_PROFILES.west.name,
    };
  }
  return {
    south: 'Player 1 (S)',
    east: 'Player 2 (E)',
    north: 'Player 3 (N)',
    west: 'Player 4 (W)',
  };
}

export function matchReducer(state, action) {
  switch (action.type) {
    case ACTION_TYPES.START_MATCH: {
      const mode = action.payload?.mode || 'solo';
      const playerCount = action.payload?.playerCount === 6 ? 6 : 4;
      const playerNames =
        action.payload?.playerNames ||
        buildDefaultPlayerNames(mode, playerCount, action.payload?.humanName || 'You');

      const { hands, startingLeader } = action.payload?.deal
        ? { hands: action.payload.deal, startingLeader: action.payload.startingLeader }
        : dealCards({ rng: action.payload?.rng, playerCount });

      const fresh = createInitialGameState({
        hands,
        startingLeader,
        mode,
        playerCount,
        playerNames,
      });

      return {
        ...fresh,
        awaitingPassReady: mode === 'pass_and_play',
        error: null,
        matchKey: state.matchKey + 1,
      };
    }

    case ACTION_TYPES.PLAY_CARD: {
      if (state.phase !== 'playing') return state;
      if (state.mode === 'pass_and_play' && state.awaitingPassReady) return state;

      const { seat, cardId } = action.payload || {};
      try {
        const next = applyMove(state, seat, cardId);
        return {
          ...next,
          awaitingPassReady:
            state.mode === 'pass_and_play' && next.phase === 'playing',
          error: null,
        };
      } catch (err) {
        return {
          ...state,
          error: err.message,
        };
      }
    }

    case ACTION_TYPES.ADVANCE_TRICK: {
      if (state.phase !== 'trick_end') return state;
      const next = advanceAfterTrick(state);
      return {
        ...next,
        awaitingPassReady:
          state.mode === 'pass_and_play' && next.phase === 'playing',
        error: null,
      };
    }

    case ACTION_TYPES.SET_READY: {
      return {
        ...state,
        awaitingPassReady: false,
      };
    }

    case ACTION_TYPES.RESET_TO_IDLE: {
      return {
        ...createIdleState(),
        matchKey: state.matchKey + 1,
      };
    }

    default:
      return state;
  }
}
