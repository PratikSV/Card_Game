import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  RotateCcw,
  LogOut,
  Users,
  Bot,
  Trophy,
  CheckCircle2,
  AlertCircle,
  Lock,
  Globe,
  ShieldOff,
} from 'lucide-react';
import { getLegalMoves } from '../game/engine.js';
import { SEAT_LABELS, TEAMS, TEAM_LABELS } from '../game/constants.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useGame } from '../context/GameContext.jsx';
import { playSound } from '../utils/soundManager.js';
import ScoreBoard from './ScoreBoard.jsx';
import TrickTable from './TrickTable.jsx';
import Hand from './Hand.jsx';
import PassScreen from './PassScreen.jsx';
import Celebration from './Celebration.jsx';
import FriendsLobby from './FriendsLobby.jsx';

export default function GameBoard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const {
    state,
    selectedMode,
    setSelectedMode,
    saveStatus,
    retrySaveMatch,
    startMatch,
    playCard,
    setPassReady,
    resetToIdle,
    hasActiveMatch,
  } = useGame();

  const [showFriendsLobby, setShowFriendsLobby] = useState(false);
  const [confirmNewMatch, setConfirmNewMatch] = useState(false);
  const [confirmLeaveMatch, setConfirmLeaveMatch] = useState(false);
  const clickLockRef = useRef(false);

  // Release click lock whenever turn/phase changes
  useEffect(() => {
    clickLockRef.current = false;
  }, [state.phase, state.currentTurn, state.moves.length]);

  // If a logged-out user had selected 'friends', revert cleanly to 'solo'
  useEffect(() => {
    if (!user && selectedMode === 'friends') {
      setSelectedMode('solo');
    }
    if (!user && showFriendsLobby) {
      setShowFriendsLobby(false);
    }
  }, [user, selectedMode, setSelectedMode, showFriendsLobby]);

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
      playCard(activeSeat, cardId);
    },
    [isHumanTurn, activeSeat, playCard]
  );

  const handleStartCTA = () => {
    playSound('uiClick');
    if (selectedMode === 'friends') {
      if (!user) {
        navigate('/login');
        return;
      }
      setShowFriendsLobby(true);
      return;
    }
    setShowFriendsLobby(false);
    startMatch(selectedMode);
  };

  const handleNewMatchClick = () => {
    playSound('uiClick');
    if (hasActiveMatch) {
      setConfirmNewMatch(true);
    } else {
      startMatch(state.mode);
    }
  };

  // Play with Friends live lobby & waiting lounge (authenticated only)
  if (state.phase === 'idle' && showFriendsLobby && user) {
    return <FriendsLobby onBack={() => setShowFriendsLobby(false)} />;
  }

  // Mode selection screen
  if (state.phase === 'idle') {
    const friendsLocked = !user;

    return (
      <div className="mx-auto max-w-4xl py-6 sm:py-10">
        <div className="rounded-3xl border border-[#D4AF37] bg-[#0F2922] p-6 sm:p-8 shadow-2xl text-center">
          <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-[#F8FAFC]">
            Play Mendicot
          </h1>
          <p className="mt-2 text-sm sm:text-base text-[#94A3B8]">
            Choose a mode to deal a fresh 52-card match. Capture Tens (Mendis) with your partner!
          </p>

          <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-3 text-left">
            {/* Solo vs 3 Bots */}
            <button
              type="button"
              onClick={() => {
                playSound('uiClick');
                setSelectedMode('solo');
              }}
              className={`min-h-[120px] rounded-2xl border p-4 transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B] ${selectedMode === 'solo'
                  ? 'border-[#D4AF37] bg-[#131C2E] shadow-[0_0_20px_rgba(245,158,11,0.2)] ring-1 ring-[#F59E0B]'
                  : 'border-[#1E293B] bg-[#0C1F1A] hover:border-[#D4AF37]/40'
                }`}
            >
              <div className="flex items-center gap-2 text-[#22D3EE] font-bold">
                <Bot className="w-5 h-5" aria-hidden="true" />
                <span>Solo vs 3 Bots</span>
              </div>
              <p className="mt-2 text-xs text-[#94A3B8] leading-relaxed">
                You play South (Team A) with North Bot as partner against East &amp; West Bots.
                {user ? ' Stats are saved!' : ' Sign in to save stats.'}
              </p>
            </button>

            {/* Pass-and-Play (4P) */}
            <button
              type="button"
              onClick={() => {
                playSound('uiClick');
                setSelectedMode('pass_and_play');
              }}
              className={`min-h-[120px] rounded-2xl border p-4 transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B] ${selectedMode === 'pass_and_play'
                  ? 'border-[#D4AF37] bg-[#131C2E] shadow-[0_0_20px_rgba(245,158,11,0.2)] ring-1 ring-[#F59E0B]'
                  : 'border-[#1E293B] bg-[#0C1F1A] hover:border-[#D4AF37]/40'
                }`}
            >
              <div className="flex items-center gap-2 text-[#F43F5E] font-bold">
                <Users className="w-5 h-5" aria-hidden="true" />
                <span>Pass-and-Play (4P)</span>
              </div>
              <p className="mt-2 text-xs text-[#94A3B8] leading-relaxed">
                4 friends on one device with a privacy screen between turns. Not saved to stats.
              </p>
            </button>

            {/* Play with Friends (Login-Gated) */}
            {friendsLocked ? (
              <div
                aria-disabled="true"
                className="relative min-h-[120px] rounded-2xl border border-[#1E293B] bg-[#0C1F1A]/75 p-4 opacity-80 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-[#F59E0B]/80 font-bold">
                      <Globe className="w-5 h-5" aria-hidden="true" />
                      <span>Play with Friends</span>
                    </div>
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#131C2E] border border-[#D4AF37]/30 px-2 py-0.5 text-[10px] font-bold text-[#F59E0B]">
                      <Lock className="w-3 h-3" aria-hidden="true" />
                      Locked
                    </span>
                  </div>
                  <p className="mt-2 text-xs text-[#94A3B8] leading-relaxed">
                    Log in to unlock Play with Friends
                  </p>
                </div>
                <Link
                  to="/login"
                  className="mt-3 inline-flex min-h-[34px] items-center justify-center rounded-lg border border-[#F59E0B]/60 bg-[#131C2E] px-3 py-1.5 text-xs font-bold text-[#F59E0B] hover:bg-[#F59E0B] hover:text-[#0B1120] transition-colors"
                >
                  Log in to unlock
                </Link>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  playSound('uiClick');
                  setSelectedMode('friends');
                }}
                className={`min-h-[120px] rounded-2xl border p-4 transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B] ${selectedMode === 'friends'
                    ? 'border-[#D4AF37] bg-[#131C2E] shadow-[0_0_20px_rgba(245,158,11,0.2)] ring-1 ring-[#F59E0B]'
                    : 'border-[#1E293B] bg-[#0C1F1A] hover:border-[#D4AF37]/40'
                  }`}
              >
                <div className="flex items-center gap-2 text-[#F59E0B] font-bold">
                  <Globe className="w-5 h-5" aria-hidden="true" />
                  <span>Play with Friends</span>
                </div>
                <p className="mt-2 text-xs text-[#94A3B8] leading-relaxed">
                  Create or join a private room to play Mendicot online with friends.
                </p>
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={handleStartCTA}
            className="mt-6 w-full sm:w-auto min-h-[52px] rounded-xl bg-[#F59E0B] px-8 py-3 text-lg font-extrabold text-[#0B1120] shadow-lg hover:brightness-110 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#F59E0B]/50 cursor-pointer transition-all"
          >
            {selectedMode === 'friends' && user ? 'Create or Join Room' : 'Deal Cards & Start'}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-3 sm:space-y-4">
      {/* Top toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-[#F8FAFC]">
          <span className="rounded-full border border-[#D4AF37]/40 bg-[#131C2E] px-3 py-1">
            {state.mode === 'pass_and_play' ? 'Pass-and-Play' : 'Solo vs Bots'}
          </span>
          {state.phase === 'playing' && (
            <span className="text-[#F59E0B]" aria-live="polite">
              Turn: {state.playerNames[state.currentTurn]} ({SEAT_LABELS[state.currentTurn]})
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              playSound('uiClick');
              setConfirmNewMatch(false);
              if (hasActiveMatch) {
                setConfirmLeaveMatch(true);
              } else {
                resetToIdle();
              }
            }}
            className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border border-[#F43F5E]/50 bg-[#131C2E] px-3.5 py-1.5 text-xs sm:text-sm font-bold text-[#F8FAFC] hover:border-[#F43F5E] hover:bg-[#F43F5E]/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F43F5E] cursor-pointer transition-all"
          >
            <LogOut className="w-4 h-4 text-[#F43F5E]" aria-hidden="true" />
            Leave Match
          </button>

          <button
            type="button"
            onClick={() => {
              setConfirmLeaveMatch(false);
              handleNewMatchClick();
            }}
            className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl bg-[#F59E0B] px-3.5 py-1.5 text-xs sm:text-sm font-bold text-[#0B1120] shadow hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B] cursor-pointer transition-all"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            New Match
          </button>
        </div>
      </div>

      {/* Confirmation bar for Leave Match while game is in progress */}
      {confirmLeaveMatch && (
        <div
          role="alertdialog"
          aria-label="Confirm leave match"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#F43F5E]/60 bg-[#131C2E] px-4 py-3 text-sm shadow-lg"
        >
          <span className="text-[#F8FAFC] font-medium">
            Leave the current match and return to mode selection? Your progress will be cleared.
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                playSound('uiClick');
                setConfirmLeaveMatch(false);
                resetToIdle();
              }}
              className="min-h-[36px] rounded-lg bg-[#F43F5E] px-3.5 py-1 text-xs font-bold text-white hover:brightness-110 cursor-pointer"
            >
              Yes, Leave Match
            </button>
            <button
              type="button"
              onClick={() => setConfirmLeaveMatch(false)}
              className="min-h-[36px] rounded-lg border border-[#1E293B] bg-[#0B141A] px-3.5 py-1 text-xs font-semibold text-[#94A3B8] hover:text-[#F8FAFC] cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Confirmation bar for New Match while game is in progress */}
      {confirmNewMatch && (
        <div
          role="alertdialog"
          aria-label="Confirm new match"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#D4AF37] bg-[#131C2E] px-4 py-3 text-sm shadow-lg"
        >
          <span className="text-[#F8FAFC] font-medium">
            A match is in progress. Start a new match and clear your current progress?
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setConfirmNewMatch(false);
                startMatch(state.mode);
              }}
              className="min-h-[36px] rounded-lg bg-[#F59E0B] px-3.5 py-1 text-xs font-bold text-[#0B1120] hover:brightness-110 cursor-pointer"
            >
              Yes, New Match
            </button>
            <button
              type="button"
              onClick={() => setConfirmNewMatch(false)}
              className="min-h-[36px] rounded-lg border border-[#1E293B] bg-[#0B141A] px-3.5 py-1 text-xs font-semibold text-[#94A3B8] hover:text-[#F8FAFC] cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Scoreboard */}
      <ScoreBoard
        scores={state.scores}
        trumpSuit={state.trumpSuit}
        trickNumber={state.trickNumber}
        mode={state.mode}
        teamALabel={`${state.playerNames.south} & ${state.playerNames.north}`}
        teamBLabel={`${state.playerNames.east} & ${state.playerNames.west}`}
      />

      {/* Match finished panel */}
      {state.phase === 'finished' && state.result && (() => {
        const teamAName = `${state.playerNames.south} & ${state.playerNames.north}`;
        const teamBName = `${state.playerNames.east} & ${state.playerNames.west}`;
        const winnersText = state.result.winner === 'A' ? teamAName : teamBName;
        const winnerTens = state.result.winner === 'A' ? state.scores.tensA : state.scores.tensB;
        const winnerTricks = state.result.winner === 'A' ? state.scores.tricksA : state.scores.tricksB;
        const isSoloLoss = state.mode === 'solo' && state.result.winner !== 'A';

        return (
          <div
            className={`rounded-3xl border p-6 sm:p-8 text-center shadow-2xl ${isSoloLoss
                ? 'border-[#EF4444]/60 bg-[#0F172A]'
                : 'border-[#D99B26] bg-[#081F1A]'
              }`}
          >
            {isSoloLoss ? (
              <>
                <div className="mx-auto mb-3 w-16 h-16 rounded-full bg-[#EF4444]/20 border border-[#EF4444]/50 flex items-center justify-center text-[#F43F5E] shadow-lg">
                  <ShieldOff className="w-9 h-9" aria-hidden="true" />
                </div>
                <div className="inline-flex items-center gap-1.5 rounded-full bg-[#EF4444]/15 border border-[#EF4444]/40 px-3 py-1 text-xs font-bold uppercase tracking-wider text-rose-300">
                  MATCH OVER
                </div>
                <h2 className="mt-2 text-3xl sm:text-4xl font-black text-[#F8FAFC]">
                  YOU LOSE
                </h2>
                <p className="mt-2 text-sm sm:text-base text-[#94A3B8]">
                  Winners: <strong className="text-[#F8FAFC]">{winnersText}</strong> won this match
                  (captured <strong className="text-[#F59E0B]">{winnerTens} Tens</strong>,{' '}
                  <strong className="text-[#F8FAFC]">{winnerTricks} Tricks</strong>).
                </p>
                <p className="mt-1.5 text-xs font-semibold text-emerald-300/90">
                  Loss recorded cleanly — no cold penalty applied.
                </p>
              </>
            ) : (
              <>
                <Celebration
                  isMendicot={state.result.isMendicot}
                  winnerLabel={winnersText}
                />
                <div className="mx-auto mb-3 w-16 h-16 rounded-full bg-[#F59E0B] flex items-center justify-center text-[#0B1120] shadow-lg">
                  <Trophy className="w-9 h-9" aria-hidden="true" />
                </div>
                <div className="inline-flex items-center gap-1.5 rounded-full bg-[#F59E0B]/15 border border-[#D99B26]/50 px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#F59E0B]">
                  {state.result.isMendicot ? '🎉 MENDICOT (COAT)!' : '🏆 VICTORY!'}
                </div>
                <h2 className="mt-2 text-3xl sm:text-4xl font-black text-[#F8FAFC]">
                  {state.mode === 'solo' ? 'YOU WIN!' : `${winnersText} Win!`}
                </h2>
                <p className="mt-2 text-sm sm:text-base text-[#94A3B8]">
                  Winners: <strong className="text-[#F8FAFC]">{winnersText}</strong> — Captured{' '}
                  <strong className="text-[#F59E0B]">{winnerTens} Tens</strong>,{' '}
                  <strong className="text-[#F8FAFC]">{winnerTricks} Tricks</strong>
                </p>
              </>
            )}

            <div className="mt-5 grid grid-cols-2 gap-3 max-w-md mx-auto">
              <div className="rounded-xl border border-[#22D3EE]/60 bg-[#131C2E] p-3">
                <div className="text-xs font-bold text-[#22D3EE] truncate">{teamAName}</div>
                <div className="mt-1 text-lg font-black text-[#F8FAFC]">{state.scores.tensA} Tens</div>
                <div className="text-xs text-[#94A3B8]">{state.scores.tricksA} tricks</div>
              </div>
              <div className="rounded-xl border border-[#F43F5E]/60 bg-[#131C2E] p-3">
                <div className="text-xs font-bold text-[#F43F5E] truncate">{teamBName}</div>
                <div className="mt-1 text-lg font-black text-[#F8FAFC]">{state.scores.tensB} Tens</div>
                <div className="text-xs text-[#94A3B8]">{state.scores.tricksB} tricks</div>
              </div>
            </div>

            {state.mode === 'solo' && user && saveStatus.state !== 'idle' && (
              <div
                className={`mt-4 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${saveStatus.state === 'saved'
                    ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-400/40'
                    : saveStatus.state === 'error'
                      ? 'bg-rose-500/15 text-rose-200 border border-[#F43F5E]/40'
                      : 'bg-[#131C2E] text-[#F8FAFC] border border-[#1E293B]'
                  }`}
              >
                {saveStatus.state === 'saved' && <CheckCircle2 className="w-4 h-4" />}
                {saveStatus.state === 'error' && <AlertCircle className="w-4 h-4" />}
                <span>{saveStatus.message}</span>
              </div>
            )}

            {state.mode === 'solo' && user && saveStatus.state === 'error' && (
              <div className="mt-3">
                <button
                  type="button"
                  onClick={retrySaveMatch}
                  className="rounded-lg bg-[#F59E0B] px-4 py-1.5 text-xs font-bold text-[#0B1120] hover:brightness-110 cursor-pointer"
                >
                  Retry Saving Match
                </button>
              </div>
            )}

            {state.mode === 'pass_and_play' && (
              <p className="mt-3 text-xs text-[#94A3B8]">
                Pass-and-play matches are not saved to stats or the leaderboard.
              </p>
            )}
            {state.mode === 'solo' && !user && (
              <p className="mt-3 text-xs text-[#94A3B8]">
                Playing as Guest — create an account to save Solo match stats.
              </p>
            )}

            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={() => startMatch(state.mode)}
                className="min-h-[48px] rounded-xl bg-[#F59E0B] px-6 py-2.5 text-base font-extrabold text-[#0B1120] shadow-lg hover:brightness-110 cursor-pointer transition-all"
              >
                Play Again
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmNewMatch(false);
                  resetToIdle();
                }}
                className="min-h-[48px] rounded-xl border border-[#D4AF37]/50 bg-[#0C1F1A] px-6 py-2.5 text-base font-bold text-[#F8FAFC] hover:bg-[#131C2E] cursor-pointer transition-colors"
              >
                Change Mode
              </button>
            </div>
          </div>
        );
      })()}

      {/* Active match table & hand */}
      {state.phase !== 'finished' && (
        <>
          {state.mode === 'pass_and_play' && state.awaitingPassReady ? (
            <PassScreen
              seat={state.currentTurn}
              playerName={state.playerNames[state.currentTurn]}
              onReady={setPassReady}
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
        <div
          role="alert"
          className="rounded-xl border border-[#F43F5E]/60 bg-rose-950/70 px-4 py-2 text-sm text-rose-100"
        >
          {state.error}
        </div>
      )}
    </div>
  );
}