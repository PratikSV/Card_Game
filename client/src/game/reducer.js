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
    scores: { tensA: 0, tensB: 0, tricksA: 0, tricksB: 0 },
    moves: [],
    result: null,
    error: null,
    matchKey: 0,
  };
}

export function matchReducer(state, action) {
  switch (action.type) {
    case ACTION_TYPES.START_MATCH: {
      const mode = action.payload?.mode || 'solo';
      const playerNames = action.payload?.playerNames || (
        mode === 'solo'
          ? {
              south: action.payload?.humanName || 'You',
              east: 'East Bot',
              north: 'North Bot',
              west: 'West Bot',
            }
          : {
              south: 'Player 1 (S)',
              east: 'Player 2 (E)',
              north: 'Player 3 (N)',
              west: 'Player 4 (W)',
            }
      );

      const { hands, startingLeader } = action.payload?.deal
        ? { hands: action.payload.deal, startingLeader: action.payload.startingLeader }
        : dealCards(action.payload?.rng);

      const fresh = createInitialGameState({
        hands,
        startingLeader,
        mode,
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
