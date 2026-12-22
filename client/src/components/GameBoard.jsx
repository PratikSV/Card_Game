import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { RotateCcw, Users, Bot, Trophy, CheckCircle2, AlertCircle } from 'lucide-react';
import { getLegalMoves } from '../game/engine.js';
import { chooseBotMove } from '../game/bot.js';
import { ACTION_TYPES, createIdleState, matchReducer } from '../game/reducer.js';
import { SEAT_LABELS, TEAMS, TEAM_LABELS } from '../game/constants.js';
import { useAuth } from '../context/AuthContext.jsx';
import { api } from '../services/api.js';
import ScoreBoard from './ScoreBoard.jsx';
import TrickTable from './TrickTable.jsx';
import Hand from './Hand.jsx';
import PassScreen from './PassScreen.jsx';
import Celebration from './Celebration.jsx';

const BOT_DELAY_MS = 600;
const TRICK_END_DELAY_MS = 950;

function generateClientMatchId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `m-${Date.now()}-${Math.random().toString(36).slice(2, 11)}`;
}

export default function GameBoard() {
  const { user, refreshUser } = useAuth();
  const [state, dispatch] = useReducer(matchReducer, undefined, createIdleState);
  const [selectedMode, setSelectedMode] = useState('solo');
  const [saveStatus, setSaveStatus] = useState({ state: 'idle', message: '' });

  // Refs to prevent double-clicks and duplicate saves
  const clickLockRef = useRef(false);
  const botTimerRef = useRef(null);
  const trickTimerRef = useRef(null);
  const clientMatchIdRef = useRef(null);
  const savedIdsRef = useRef(new Set());

  const clearTimers = useCallback(() => {
    if (botTimerRef.current) {
      clearTimeout(botTimerRef.current);
      botTimerRef.current = null;
    }
    if (trickTimerRef.current) {
      clearTimeout(trickTimerRef.current);
      trickTimerRef.current = null;
    }
  }, []);

  // Clear timers on unmount
  useEffect(() => clearTimers, [clearTimers]);

  // Release click lock whenever turn/phase changes
  useEffect(() => {
    clickLockRef.current = false;
  }, [state.phase, state.currentTurn, state.moves.length]);

  const startMatch = useCallback(
    (mode) => {
      clearTimers();
      clickLockRef.current = false;
      clientMatchIdRef.current = generateClientMatchId();
      setSaveStatus({ state: 'idle', message: '' });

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

  // Bot turn scheduler (Solo mode, any seat except South)
  useEffect(() => {
    if (state.phase !== 'playing') return undefined;
    if (state.mode !== 'solo') return undefined;
    if (state.currentTurn === 'south') return undefined;

    const seat = state.currentTurn;
    const hand = state.hands[seat];
    const currentTrick = state.currentTrick;
    const trumpSuit = state.trumpSuit;
    const completedTricks = state.completedTricks;

    botTimerRef.current = setTimeout(() => {
      botTimerRef.current = null;
      const card = chooseBotMove({
        seat,
        hand,
        currentTrick,
        trumpSuit,
        completedTricks,
      });
      dispatch({
        type: ACTION_TYPES.PLAY_CARD,
        payload: { seat, cardId: card.id },
      });
    }, BOT_DELAY_MS);

    return () => {
      if (botTimerRef.current) {
        clearTimeout(botTimerRef.current);
        botTimerRef.current = null;
      }
    };
  }, [
    state.phase,
    state.mode,
    state.currentTurn,
    state.hands,
    state.currentTrick,
    state.trumpSuit,
    state.completedTricks,
    state.matchKey,
  ]);

  // Advance after completed trick
  useEffect(() => {
    if (state.phase !== 'trick_end') return undefined;

    trickTimerRef.current = setTimeout(() => {
      trickTimerRef.current = null;
      dispatch({ type: ACTION_TYPES.ADVANCE_TRICK });
    }, TRICK_END_DELAY_MS);

    return () => {
      if (trickTimerRef.current) {
        clearTimeout(trickTimerRef.current);
        trickTimerRef.current = null;
      }
    };
  }, [state.phase, state.completedTricks.length, state.matchKey]);

  // Save completed Solo match for authenticated users only
  useEffect(() => {
    if (state.phase !== 'finished') return;
    if (state.mode !== 'solo') return;
    if (!user) return;
    const matchId = clientMatchIdRef.current;
    if (!matchId || savedIdsRef.current.has(matchId)) return;

    savedIdsRef.current.add(matchId);
    setSaveStatus({ state: 'saving', message: 'Verifying and saving match...' });

    api
      .saveMatch({
        clientMatchId: matchId,
        mode: 'solo',
        deal: state.initialDeal,
        startingLeader: state.startingLeader,
        moves: state.moves,
      })
      .then(() => {
        setSaveStatus({ state: 'saved', message: 'Match verified and saved to your stats!' });
        refreshUser();
      })
      .catch((err) => {
        setSaveStatus({
          state: 'error',
          message: err.message || 'Could not save match (offline or server unavailable).',
        });
      });
  }, [
    state.phase,
    state.mode,
    state.initialDeal,
    state.startingLeader,
    state.moves,
    user,
    refreshUser,
  ]);

  const activeSeat = state.mode === 'solo' ? 'south' : state.currentTurn;
  const isHumanTurn =
    state.phase === 'playing' &&
    !state.awaitingPassReady &&
    (state.mode === 'pass_and_play' || state.currentTurn === 'south');

  const legalCardIds = useMemo(() => {
    if (!isHumanTurn) return [];
    const hand = state.hands[activeSeat] || [];
    return getLegalMoves(hand, state.currentTrick).map((c) => c.id);
  }, [isHumanTurn, state.hands, activeSeat, state.currentTrick]);

  const handlePlayCard = useCallback(
    (cardId) => {
      if (clickLockRef.current) return;
      if (!isHumanTurn) return;
      clickLockRef.current = true;
      dispatch({
        type: ACTION_TYPES.PLAY_CARD,
        payload: { seat: activeSeat, cardId },
      });
    },
    [isHumanTurn, activeSeat]
  );

  const handleReady = useCallback(() => {
    dispatch({ type: ACTION_TYPES.SET_READY });
  }, []);

  if (state.phase === 'idle') {
    return (
      <div className="mx-auto max-w-2xl py-6 sm:py-10">
        <div className="rounded-3xl border-4 border-[#FFC531] bg-[#0F766E] p-6 sm:p-8 shadow-2xl text-center">
          <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-[#FFF8E7]">
            Play Mendicot
          </h1>
          <p className="mt-2 text-sm sm:text-base text-[#FFF8E7]/90">
            Choose a mode to deal a fresh 52-card match. Capture Tens (Mendis) with your partner!
          </p>

          <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-3 text-left">
            <button
              type="button"
              onClick={() => setSelectedMode('solo')}
              className={`min-h-[88px] rounded-2xl border-2 p-4 transition cursor-pointer focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FFC531] ${
                selectedMode === 'solo'
                  ? 'border-[#FFC531] bg-[#111827]/75 shadow-lg'
                  : 'border-white/25 bg-[#111827]/40 hover:bg-[#111827]/60'
              }`}
            >
              <div className="flex items-center gap-2 text-[#22D3EE] font-extrabold">
                <Bot className="w-5 h-5" aria-hidden="true" />
                <span>Solo vs 3 Bots</span>
              </div>
              <p className="mt-1 text-xs text-[#FFF8E7]/85">
                You play South (Team A) with North Bot as partner against East &amp; West Bots.
                {user ? ' Stats are saved!' : ' Sign in to save stats.'}
              </p>
            </button>

            <button
              type="button"
              onClick={() => setSelectedMode('pass_and_play')}
              className={`min-h-[88px] rounded-2xl border-2 p-4 transition cursor-pointer focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FFC531] ${
                selectedMode === 'pass_and_play'
                  ? 'border-[#FFC531] bg-[#111827]/75 shadow-lg'
                  : 'border-white/25 bg-[#111827]/40 hover:bg-[#111827]/60'
              }`}
            >
              <div className="flex items-center gap-2 text-[#FF4D8D] font-extrabold">
                <Users className="w-5 h-5" aria-hidden="true" />
                <span>Pass-and-Play (4P)</span>
              </div>
              <p className="mt-1 text-xs text-[#FFF8E7]/85">
                4 friends on one device with a privacy screen between turns. Not saved to stats.
              </p>
            </button>
          </div>

          <button
            type="button"
            onClick={() => startMatch(selectedMode)}
            className="mt-6 w-full sm:w-auto min-h-[52px] rounded-xl bg-[#FF9F1C] px-8 py-3 text-lg font-black text-[#111827] shadow-lg hover:brightness-110 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FFC531] cursor-pointer"
          >
            Deal Cards &amp; Start
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-3 sm:space-y-4">
      {/* Top toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs sm:text-sm font-bold text-[#FFF8E7]/90">
          <span className="rounded-full border border-[#FFC531]/60 bg-[#111827]/60 px-3 py-1">
            {state.mode === 'pass_and_play' ? 'Pass-and-Play' : 'Solo vs Bots'}
          </span>
          {state.phase === 'playing' && (
            <span className="text-[#FFC531]" aria-live="polite">
              Turn: {state.playerNames[state.currentTurn]} ({SEAT_LABELS[state.currentTurn]})
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => startMatch(state.mode)}
          className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl bg-[#FF9F1C] px-3.5 py-1.5 text-xs sm:text-sm font-extrabold text-[#111827] shadow hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC531] cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" aria-hidden="true" />
          New Match
        </button>
      </div>

      {/* Scoreboard */}
      <ScoreBoard
        scores={state.scores}
        trumpSuit={state.trumpSuit}
        trickNumber={state.trickNumber}
        mode={state.mode}
      />

      {/* Match finished panel */}
      {state.phase === 'finished' && state.result && (
        <div className="rounded-3xl border-4 border-[#FFC531] bg-[#0F766E] p-6 sm:p-8 text-center shadow-2xl">
          <Celebration
            isMendicot={state.result.isMendicot}
            winnerLabel={TEAM_LABELS[state.result.winner]}
          />
          <div className="mx-auto mb-3 w-14 h-14 rounded-full bg-[#FFC531] flex items-center justify-center text-[#111827] shadow-lg">
            <Trophy className="w-8 h-8" aria-hidden="true" />
          </div>
          <h2 className="text-2xl sm:text-3xl font-black text-[#FFF8E7]">
            {state.result.isMendicot
              ? `MENDICOT! ${TEAM_LABELS[state.result.winner]} Wins!`
              : `${TEAM_LABELS[state.result.winner]} Wins!`}
          </h2>
          <p className="mt-2 text-sm sm:text-base text-[#FFF8E7]/90">
            {state.result.reason}
          </p>

          <div className="mt-5 grid grid-cols-2 gap-3 max-w-md mx-auto">
            <div className="rounded-xl border-2 border-[#22D3EE] bg-[#111827]/70 p-3">
              <div className="text-xs font-extrabold text-[#22D3EE]">Team A (N/S)</div>
              <div className="mt-1 text-lg font-black">{state.scores.tensA} Tens</div>
              <div className="text-xs text-[#FFF8E7]/80">{state.scores.tricksA} tricks</div>
            </div>
            <div className="rounded-xl border-2 border-[#FF4D8D] bg-[#111827]/70 p-3">
              <div className="text-xs font-extrabold text-[#FF4D8D]">Team B (E/W)</div>
              <div className="mt-1 text-lg font-black">{state.scores.tensB} Tens</div>
              <div className="text-xs text-[#FFF8E7]/80">{state.scores.tricksB} tricks</div>
            </div>
          </div>

          {state.mode === 'solo' && user && saveStatus.state !== 'idle' && (
            <div
              className={`mt-4 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
                saveStatus.state === 'saved'
                  ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/50'
                  : saveStatus.state === 'error'
                  ? 'bg-rose-500/20 text-rose-200 border border-rose-400/50'
                  : 'bg-black/30 text-[#FFF8E7]'
              }`}
            >
              {saveStatus.state === 'saved' && <CheckCircle2 className="w-4 h-4" />}
              {saveStatus.state === 'error' && <AlertCircle className="w-4 h-4" />}
              <span>{saveStatus.message}</span>
            </div>
          )}

          {state.mode === 'pass_and_play' && (
            <p className="mt-3 text-xs text-[#FFF8E7]/75">
              Pass-and-play matches are not saved to stats or the leaderboard.
            </p>
          )}
          {state.mode === 'solo' && !user && (
            <p className="mt-3 text-xs text-[#FFF8E7]/75">
              Playing as Guest — create an account to save Solo match stats.
            </p>
          )}

          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => startMatch(state.mode)}
              className="min-h-[48px] rounded-xl bg-[#FF9F1C] px-6 py-2.5 text-base font-black text-[#111827] shadow-lg hover:brightness-110 cursor-pointer"
            >
              Play Again
            </button>
            <button
              type="button"
              onClick={() => {
                clearTimers();
                dispatch({ type: ACTION_TYPES.RESET_TO_IDLE });
              }}
              className="min-h-[48px] rounded-xl border-2 border-[#FFF8E7]/50 px-6 py-2.5 text-base font-bold text-[#FFF8E7] hover:bg-white/10 cursor-pointer"
            >
              Change Mode
            </button>
          </div>
        </div>
      )}

      {/* Active match table & hand */}
      {state.phase !== 'finished' && (
        <>
          {state.mode === 'pass_and_play' && state.awaitingPassReady ? (
            <PassScreen
              seat={state.currentTurn}
              playerName={state.playerNames[state.currentTurn]}
              onReady={handleReady}
            />
          ) : (
            <>
              <TrickTable
                playerNames={state.playerNames}
                hands={state.hands}
                currentTurn={state.currentTurn}
                currentTrick={state.currentTrick}
                phase={state.phase}
                lastTrick={state.lastTrick}
                trumpSuit={state.trumpSuit}
                trumpJustSetInTrick={state.trumpJustSetInTrick}
              />

              <Hand
                cards={state.hands[activeSeat]}
                legalCardIds={legalCardIds}
                onPlayCard={handlePlayCard}
                disabled={!isHumanTurn}
                label={`${state.playerNames[activeSeat]} — ${SEAT_LABELS[activeSeat]} (Team ${TEAMS[activeSeat]})`}
              />
            </>
          )}
        </>
      )}

      {state.error && (
        <div role="alert" className="rounded-xl border border-rose-400 bg-rose-950/70 px-4 py-2 text-sm text-rose-100">
          {state.error}
        </div>
      )}
    </div>
  );
}
