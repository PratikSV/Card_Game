import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
} from 'react';
import { chooseBotMove } from '../game/bot.js';
import { ACTION_TYPES, createIdleState, matchReducer } from '../game/reducer.js';
import { useAuth } from './AuthContext.jsx';
import { api } from '../services/api.js';
import { playSound } from '../utils/soundManager.js';

const STORAGE_KEY = 'mendicot_active_game_v1';
const BOT_DELAY_MS = 600;
const TRICK_END_DELAY_MS = 950;

const GameContext = createContext(null);

function generateClientMatchId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `m-${Date.now()}-${Math.random().toString(36).slice(2, 11)}`;
}

function loadPersistedState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || !parsed.game) return null;
    const game = parsed.game;
    if (!['idle', 'playing', 'trick_end', 'finished'].includes(game.phase)) {
      return null;
    }
    if (!game.hands || typeof game.hands !== 'object') return null;
    return {
      game: {
        ...createIdleState(),
        ...game,
        error: null,
      },
      selectedMode: parsed.selectedMode || game.mode || 'solo',
      clientMatchId: parsed.clientMatchId || null,
      savedMatchIds: Array.isArray(parsed.savedMatchIds) ? parsed.savedMatchIds : [],
    };
  } catch {
    return null;
  }
}

function savePersistedState(payload) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

function clearPersistedState() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function GameProvider({ children }) {
  const { user, refreshUser } = useAuth();
  const persistedRef = useRef(undefined);
  if (persistedRef.current === undefined) {
    persistedRef.current = loadPersistedState();
  }

  const [state, dispatch] = useReducer(
    matchReducer,
    undefined,
    () => persistedRef.current?.game || createIdleState()
  );
  const [selectedMode, setSelectedMode] = useState(
    () => persistedRef.current?.selectedMode || 'solo'
  );
  const [clientMatchId, setClientMatchId] = useState(
    () => persistedRef.current?.clientMatchId || null
  );
  const [saveStatus, setSaveStatus] = useState({ state: 'idle', message: '' });
  const [saveAttempt, setSaveAttempt] = useState(0);

  const botTimerRef = useRef(null);
  const trickTimerRef = useRef(null);
  const savedIdsRef = useRef(new Set(persistedRef.current?.savedMatchIds || []));
  const inFlightSaveIdsRef = useRef(new Set());
  const botScheduledForRef = useRef(null);
  const trickScheduledForRef = useRef(null);
  const stateRef = useRef(state);
  stateRef.current = state;

  const clearTimers = useCallback(() => {
    if (botTimerRef.current) {
      clearTimeout(botTimerRef.current);
      botTimerRef.current = null;
    }
    if (trickTimerRef.current) {
      clearTimeout(trickTimerRef.current);
      trickTimerRef.current = null;
    }
    botScheduledForRef.current = null;
    trickScheduledForRef.current = null;
  }, []);

  // Sync game state to localStorage on every change
  useEffect(() => {
    if (state.phase === 'idle') {
      savePersistedState({
        game: state,
        selectedMode,
        clientMatchId: null,
        savedMatchIds: Array.from(savedIdsRef.current),
      });
      return;
    }
    savePersistedState({
      game: state,
      selectedMode,
      clientMatchId,
      savedMatchIds: Array.from(savedIdsRef.current),
    });
  }, [state, selectedMode, clientMatchId]);

  // Clear timers only when GameProvider unmounts
  useEffect(() => clearTimers, [clearTimers]);

  const scheduleBotMoveIfNeeded = useCallback(() => {
    const s = stateRef.current;
    if (s.phase !== 'playing' || s.mode !== 'solo' || s.currentTurn === 'south') {
      return;
    }

    const turnToken = `${s.matchKey}:${s.moves.length}:${s.currentTurn}`;
    if (botScheduledForRef.current === turnToken && botTimerRef.current) {
      return;
    }

    if (botTimerRef.current) {
      clearTimeout(botTimerRef.current);
      botTimerRef.current = null;
    }

    botScheduledForRef.current = turnToken;
    botTimerRef.current = setTimeout(() => {
      botTimerRef.current = null;
      botScheduledForRef.current = null;
      const latest = stateRef.current;
      if (latest.phase !== 'playing' || latest.mode !== 'solo') return;
      const latestToken = `${latest.matchKey}:${latest.moves.length}:${latest.currentTurn}`;
      if (latestToken !== turnToken) return;

      const seat = latest.currentTurn;
      const card = chooseBotMove({
        seat,
        hand: latest.hands[seat],
        currentTrick: latest.currentTrick,
        trumpSuit: latest.trumpSuit,
        completedTricks: latest.completedTricks,
      });
      dispatch({
        type: ACTION_TYPES.PLAY_CARD,
        payload: { seat, cardId: card.id },
      });
    }, BOT_DELAY_MS);
  }, []);

  const scheduleTrickAdvanceIfNeeded = useCallback(() => {
    const s = stateRef.current;
    if (s.phase !== 'trick_end') return;

    const trickToken = `${s.matchKey}:${s.completedTricks.length}`;
    if (trickScheduledForRef.current === trickToken && trickTimerRef.current) {
      return;
    }

    if (trickTimerRef.current) {
      clearTimeout(trickTimerRef.current);
      trickTimerRef.current = null;
    }

    trickScheduledForRef.current = trickToken;
    trickTimerRef.current = setTimeout(() => {
      trickTimerRef.current = null;
      trickScheduledForRef.current = null;
      const latest = stateRef.current;
      if (latest.phase !== 'trick_end') return;
      const latestToken = `${latest.matchKey}:${latest.completedTricks.length}`;
      if (latestToken !== trickToken) return;

      dispatch({ type: ACTION_TYPES.ADVANCE_TRICK });
    }, TRICK_END_DELAY_MS);
  }, []);

  // Bot turn scheduler (Solo mode, any seat except South)
  useEffect(() => {
    if (state.phase !== 'playing' || state.mode !== 'solo' || state.currentTurn === 'south') {
      if (botTimerRef.current) {
        clearTimeout(botTimerRef.current);
        botTimerRef.current = null;
        botScheduledForRef.current = null;
      }
      return;
    }
    scheduleBotMoveIfNeeded();
  }, [
    state.phase,
    state.mode,
    state.currentTurn,
    state.moves.length,
    state.matchKey,
    scheduleBotMoveIfNeeded,
  ]);

  // Trick end advance scheduler
  useEffect(() => {
    if (state.phase !== 'trick_end') {
      if (trickTimerRef.current) {
        clearTimeout(trickTimerRef.current);
        trickTimerRef.current = null;
        trickScheduledForRef.current = null;
      }
      return;
    }
    scheduleTrickAdvanceIfNeeded();
  }, [state.phase, state.completedTricks.length, state.matchKey, scheduleTrickAdvanceIfNeeded]);

  // Gracefully resume timers if tab was backgrounded/throttled without resetting or duplicating plays
  useEffect(() => {
    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'hidden') return;
      scheduleBotMoveIfNeeded();
      scheduleTrickAdvanceIfNeeded();
    };

    document.addEventListener('visibilitychange', handleVisibilityOrFocus);
    window.addEventListener('focus', handleVisibilityOrFocus);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
      window.removeEventListener('focus', handleVisibilityOrFocus);
    };
  }, [scheduleBotMoveIfNeeded, scheduleTrickAdvanceIfNeeded]);

  // Save completed Solo match for authenticated users only
  useEffect(() => {
    if (state.phase !== 'finished') return;
    if (state.mode !== 'solo') return;
    if (!user) return;
    if (!clientMatchId) return;
    if (savedIdsRef.current.has(clientMatchId)) return;
    if (inFlightSaveIdsRef.current.has(clientMatchId)) return;

    inFlightSaveIdsRef.current.add(clientMatchId);
    setSaveStatus({ state: 'saving', message: 'Verifying and saving match...' });

    api
      .saveMatch({
        clientMatchId,
        mode: 'solo',
        deal: state.initialDeal,
        startingLeader: state.startingLeader,
        moves: state.moves,
      })
      .then(() => {
        savedIdsRef.current.add(clientMatchId);
        setSaveStatus({ state: 'saved', message: 'Match verified and saved to your stats!' });
        clearPersistedState();
        refreshUser();
      })
      .catch((err) => {
        // A 409 means a previous request (e.g. a retried timeout) already saved
        // this match. Treat it as success and refresh stats.
        if (err?.status === 409) {
          savedIdsRef.current.add(clientMatchId);
          setSaveStatus({ state: 'saved', message: 'Match already saved to your stats!' });
          clearPersistedState();
          refreshUser();
          return;
        }

        console.error('[Match] Failed to save match:', err);
        setSaveStatus({
          state: 'error',
          message: err.message || 'Could not save match (offline or server unavailable).',
        });
      })
      .finally(() => {
        inFlightSaveIdsRef.current.delete(clientMatchId);
      });
  }, [
    state.phase,
    state.mode,
    state.initialDeal,
    state.startingLeader,
    state.moves,
    clientMatchId,
    user,
    refreshUser,
    saveAttempt,
  ]);

  const retrySaveMatch = useCallback(() => {
    setSaveStatus({ state: 'idle', message: '' });
    setSaveAttempt((n) => n + 1);
  }, []);

  const startMatch = useCallback(
    (mode) => {
      clearTimers();
      clearPersistedState();
      const newId = generateClientMatchId();
      setClientMatchId(newId);
      setSelectedMode(mode);
      setSaveStatus({ state: 'idle', message: '' });
      playSound('cardShuffle');

      dispatch({
        type: ACTION_TYPES.START_MATCH,
        payload: {
          mode,
          humanName: user?.username || 'You',
        },
      });
    },
    [clearTimers, user?.username]
  );

  // Trigger audio cues on gameplay state transitions
  const prevAudioSnapRef = useRef({
    moves: state.moves.length,
    trump: state.trumpSuit,
    tricks: state.completedTricks.length,
    tens: state.scores.tensA + state.scores.tensB,
    phase: state.phase,
    matchKey: state.matchKey,
  });

  useEffect(() => {
    const prev = prevAudioSnapRef.current;
    const totalTens = state.scores.tensA + state.scores.tensB;
    const isSameMatch = prev.matchKey === state.matchKey;

    if (isSameMatch) {
      if (state.moves.length > prev.moves) {
        playSound('cardPlay');
      }
      if (!prev.trump && state.trumpSuit) {
        playSound('trumpSet');
      }
      if (state.completedTricks.length > prev.tricks) {
        if (totalTens > prev.tens) {
          playSound('tenCaptured');
        } else {
          playSound('trickWin');
        }
      }
      if (prev.phase !== 'finished' && state.phase === 'finished' && state.result) {
        if (state.mode === 'solo' && state.result.winner !== 'A') {
          playSound('gameLose');
        } else if (state.result.isMendicot) {
          playSound('mendicot');
        } else {
          playSound('gameWin');
        }
      }
    }

    prevAudioSnapRef.current = {
      moves: state.moves.length,
      trump: state.trumpSuit,
      tricks: state.completedTricks.length,
      tens: totalTens,
      phase: state.phase,
      matchKey: state.matchKey,
    };
  }, [
    state.moves.length,
    state.trumpSuit,
    state.completedTricks.length,
    state.scores.tensA,
    state.scores.tensB,
    state.phase,
    state.result,
    state.mode,
    state.matchKey,
  ]);

  const playCard = useCallback((seat, cardId) => {
    dispatch({
      type: ACTION_TYPES.PLAY_CARD,
      payload: { seat, cardId },
    });
  }, []);

  const setPassReady = useCallback(() => {
    dispatch({ type: ACTION_TYPES.SET_READY });
  }, []);

  const resetToIdle = useCallback(() => {
    clearTimers();
    clearPersistedState();
    setClientMatchId(null);
    setSaveStatus({ state: 'idle', message: '' });
    dispatch({ type: ACTION_TYPES.RESET_TO_IDLE });
  }, [clearTimers]);

  const value = useMemo(
    () => ({
      state,
      selectedMode,
      setSelectedMode,
      saveStatus,
      retrySaveMatch,
      startMatch,
      playCard,
      setPassReady,
      resetToIdle,
      clearTimers,
      hasActiveMatch: state.phase === 'playing' || state.phase === 'trick_end',
    }),
    [
      state,
      selectedMode,
      saveStatus,
      retrySaveMatch,
      startMatch,
      playCard,
      setPassReady,
      resetToIdle,
      clearTimers,
    ]
  );

  return <GameContext.Provider value={value}>{children}</GameContext.Provider>;
}

export function useGame() {
  const ctx = useContext(GameContext);
  if (!ctx) throw new Error('useGame must be used inside GameProvider');
  return ctx;
}
