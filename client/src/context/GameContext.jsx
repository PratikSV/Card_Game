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
import { getLegalMoves } from '../game/engine.js';
import { ACTION_TYPES, createIdleState, matchReducer } from '../game/reducer.js';
import { useAuth } from './AuthContext.jsx';
import { api } from '../services/api.js';
import { playSound } from '../utils/soundManager.js';

const STORAGE_KEY = 'mendicot_active_game_v1';
const SETTINGS_KEY = 'mendicot_game_settings_v1';

const DEFAULT_SETTINGS = {
  botDifficulty: 'normal', // 'easy' | 'normal' | 'smart'
  gameSpeed: 'normal', // 'slow' | 'normal' | 'fast'
  turnTimerSeconds: 0, // 0 (off) | 15 | 30
};

const SPEED_TIMINGS = {
  slow: { botDelay: 1450, trickEndDelay: 2600, shuffleDuration: 1100, dealDuration: 2200 },
  normal: { botDelay: 1000, trickEndDelay: 2050, shuffleDuration: 800, dealDuration: 1650 },
  fast: { botDelay: 480, trickEndDelay: 1150, shuffleDuration: 400, dealDuration: 900 },
};

function loadSettings() {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw);
    return {
      botDifficulty: ['easy', 'normal', 'smart'].includes(parsed?.botDifficulty)
        ? parsed.botDifficulty
        : 'normal',
      gameSpeed: ['slow', 'normal', 'fast'].includes(parsed?.gameSpeed)
        ? parsed.gameSpeed
        : 'normal',
      turnTimerSeconds: [0, 15, 30].includes(Number(parsed?.turnTimerSeconds))
        ? Number(parsed.turnTimerSeconds)
        : 0,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

function saveSettings(settings) {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage errors
  }
}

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
      selectedPlayerCount: parsed.selectedPlayerCount === 6 ? 6 : game.playerCount === 6 ? 6 : 4,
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
  const [selectedPlayerCount, setSelectedPlayerCount] = useState(
    () => persistedRef.current?.selectedPlayerCount || 4
  );
  const [settings, setSettings] = useState(() => loadSettings());
  const [dealPhase, setDealPhase] = useState('idle'); // 'idle' | 'shuffling' | 'dealing'
  const isDealing = dealPhase !== 'idle';
  const [turnSecondsLeft, setTurnSecondsLeft] = useState(null);
  const [clientMatchId, setClientMatchId] = useState(
    () => persistedRef.current?.clientMatchId || null
  );
  const [saveStatus, setSaveStatus] = useState({ state: 'idle', message: '' });
  const [saveAttempt, setSaveAttempt] = useState(0);

  const botTimerRef = useRef(null);
  const trickTimerRef = useRef(null);
  const shuffleTimerRef = useRef(null);
  const dealTimerRef = useRef(null);
  const turnIntervalRef = useRef(null);
  const savedIdsRef = useRef(new Set(persistedRef.current?.savedMatchIds || []));
  const inFlightSaveIdsRef = useRef(new Set());
  const botScheduledForRef = useRef(null);
  const trickScheduledForRef = useRef(null);
  const stateRef = useRef(state);
  const settingsRef = useRef(settings);
  stateRef.current = state;
  settingsRef.current = settings;

  const updateSettings = useCallback((patch) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      saveSettings(next);
      return next;
    });
  }, []);

  const clearTimers = useCallback(() => {
    if (botTimerRef.current) {
      clearTimeout(botTimerRef.current);
      botTimerRef.current = null;
    }
    if (trickTimerRef.current) {
      clearTimeout(trickTimerRef.current);
      trickTimerRef.current = null;
    }
    if (shuffleTimerRef.current) {
      clearTimeout(shuffleTimerRef.current);
      shuffleTimerRef.current = null;
    }
    if (dealTimerRef.current) {
      clearTimeout(dealTimerRef.current);
      dealTimerRef.current = null;
    }
    if (turnIntervalRef.current) {
      clearInterval(turnIntervalRef.current);
      turnIntervalRef.current = null;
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
        selectedPlayerCount,
        clientMatchId: null,
        savedMatchIds: Array.from(savedIdsRef.current),
      });
      return;
    }
    savePersistedState({
      game: state,
      selectedMode,
      selectedPlayerCount,
      clientMatchId,
      savedMatchIds: Array.from(savedIdsRef.current),
    });
  }, [state, selectedMode, selectedPlayerCount, clientMatchId]);

  // Clear timers only when GameProvider unmounts
  useEffect(() => clearTimers, [clearTimers]);

  const scheduleBotMoveIfNeeded = useCallback(() => {
    const s = stateRef.current;
    if (isDealing) return;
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

    const timing = SPEED_TIMINGS[settingsRef.current.gameSpeed] || SPEED_TIMINGS.normal;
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
        playerCount: latest.playerCount || 4,
        difficulty: settingsRef.current.botDifficulty || 'normal',
      });
      dispatch({
        type: ACTION_TYPES.PLAY_CARD,
        payload: { seat, cardId: card.id },
      });
    }, timing.botDelay);
  }, [isDealing]);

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

    const timing = SPEED_TIMINGS[settingsRef.current.gameSpeed] || SPEED_TIMINGS.normal;
    trickScheduledForRef.current = trickToken;
    trickTimerRef.current = setTimeout(() => {
      trickTimerRef.current = null;
      trickScheduledForRef.current = null;
      const latest = stateRef.current;
      if (latest.phase !== 'trick_end') return;
      const latestToken = `${latest.matchKey}:${latest.completedTricks.length}`;
      if (latestToken !== trickToken) return;

      dispatch({ type: ACTION_TYPES.ADVANCE_TRICK });
    }, timing.trickEndDelay);
  }, []);

  // Bot turn scheduler (Solo mode, any seat except South)
  useEffect(() => {
    if (isDealing || state.phase !== 'playing' || state.mode !== 'solo' || state.currentTurn === 'south') {
      if (botTimerRef.current) {
        clearTimeout(botTimerRef.current);
        botTimerRef.current = null;
        botScheduledForRef.current = null;
      }
      return;
    }
    scheduleBotMoveIfNeeded();
  }, [
    isDealing,
    state.phase,
    state.mode,
    state.currentTurn,
    state.moves.length,
    state.matchKey,
    scheduleBotMoveIfNeeded,
  ]);

  // Optional circular turn countdown timer for active human turn
  useEffect(() => {
    if (turnIntervalRef.current) {
      clearInterval(turnIntervalRef.current);
      turnIntervalRef.current = null;
    }

    const limit = Number(settings.turnTimerSeconds) || 0;
    const isHumanWaiting =
      !isDealing &&
      state.phase === 'playing' &&
      !state.awaitingPassReady &&
      (state.mode === 'pass_and_play' || state.currentTurn === 'south');

    if (limit <= 0 || !isHumanWaiting) {
      setTurnSecondsLeft(null);
      return undefined;
    }

    const deadline = Date.now() + limit * 1000;
    setTurnSecondsLeft(limit);

    turnIntervalRef.current = setInterval(() => {
      const remaining = Math.max(0, (deadline - Date.now()) / 1000);
      setTurnSecondsLeft(remaining);
      if (remaining <= 0) {
        clearInterval(turnIntervalRef.current);
        turnIntervalRef.current = null;
        const latest = stateRef.current;
        if (latest.phase === 'playing' && !latest.awaitingPassReady) {
          const seat = latest.currentTurn;
          const hand = latest.hands[seat] || [];
          const legal = getLegalMoves(hand, latest.currentTrick);
          if (legal.length > 0) {
            const nonTen = legal.find((c) => !c.isTen) || legal[0];
            dispatch({
              type: ACTION_TYPES.PLAY_CARD,
              payload: { seat, cardId: nonTen.id },
            });
          }
        }
      }
    }, 100);

    return () => {
      if (turnIntervalRef.current) {
        clearInterval(turnIntervalRef.current);
        turnIntervalRef.current = null;
      }
    };
  }, [
    isDealing,
    settings.turnTimerSeconds,
    state.phase,
    state.mode,
    state.awaitingPassReady,
    state.currentTurn,
    state.moves.length,
    state.matchKey,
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

  // Save completed 4-player Solo match for authenticated users only
  useEffect(() => {
    if (state.phase !== 'finished') return;
    if (state.mode !== 'solo') return;
    if ((state.playerCount || 4) !== 4) return;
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
    (mode, playerCountArg) => {
      const playerCount =
        playerCountArg === 6 ? 6 : playerCountArg === 4 ? 4 : selectedPlayerCount === 6 ? 6 : 4;
      clearTimers();
      clearPersistedState();
      const newId = generateClientMatchId();
      setClientMatchId(newId);
      setSelectedMode(mode);
      setSelectedPlayerCount(playerCount);
      setSaveStatus({ state: 'idle', message: '' });
      const timing = SPEED_TIMINGS[settingsRef.current.gameSpeed] || SPEED_TIMINGS.normal;
      setDealPhase('shuffling');
      playSound('cardShuffle');

      dispatch({
        type: ACTION_TYPES.START_MATCH,
        payload: {
          mode,
          playerCount,
          humanName: user?.username || 'You',
        },
      });

      shuffleTimerRef.current = setTimeout(() => {
        shuffleTimerRef.current = null;
        setDealPhase('dealing');
        dealTimerRef.current = setTimeout(() => {
          dealTimerRef.current = null;
          setDealPhase('idle');
        }, timing.dealDuration);
      }, timing.shuffleDuration);
    },
    [clearTimers, user?.username, selectedPlayerCount]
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
    setDealPhase('idle');
    setClientMatchId(null);
    setSaveStatus({ state: 'idle', message: '' });
    dispatch({ type: ACTION_TYPES.RESET_TO_IDLE });
  }, [clearTimers]);

  const value = useMemo(
    () => ({
      state,
      selectedMode,
      setSelectedMode,
      selectedPlayerCount,
      setSelectedPlayerCount,
      settings,
      updateSettings,
      dealPhase,
      isDealing,
      turnSecondsLeft,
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
      selectedPlayerCount,
      settings,
      updateSettings,
      dealPhase,
      isDealing,
      turnSecondsLeft,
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
