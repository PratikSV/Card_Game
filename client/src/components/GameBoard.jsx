import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  RotateCcw,
  LogOut,
  Users,
  Bot,
  CheckCircle2,
  AlertCircle,
  Lock,
  Globe,
  Settings,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { getLegalMoves } from '../game/engine.js';
import {
  SEAT_LABELS,
  getTeamForSeat,
  getTotalTricksForCount,
} from '../game/constants.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useGame } from '../context/GameContext.jsx';
import {
  playSound,
  isMuted,
  subscribeMute,
  toggleMute,
} from '../utils/soundManager.js';
import {
  isViewerOnLosingTeam,
  resolveMatchOutcome,
} from '../utils/matchOutcome.js';
import ScoreBoard from './ScoreBoard.jsx';
import TrickTable from './TrickTable.jsx';
import Hand from './Hand.jsx';
import PassScreen from './PassScreen.jsx';
import MatchOverBanner from './MatchOverBanner.jsx';
import FriendsLobby from './FriendsLobby.jsx';

export default function GameBoard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const {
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
    hasActiveMatch,
  } = useGame();

  const [showFriendsLobby, setShowFriendsLobby] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [selectedHukumSuit, setSelectedHukumSuit] = useState(null);
  const [muted, setMuted] = useState(() => isMuted());
  const [confirmNewMatch, setConfirmNewMatch] = useState(false);
  const [confirmLeaveMatch, setConfirmLeaveMatch] = useState(false);
  const clickLockRef = useRef(false);

  useEffect(() => subscribeMute(setMuted), []);

  // Reset Hukumi suit selection highlight whenever the turn/trick/trump changes
  useEffect(() => {
    setSelectedHukumSuit(null);
  }, [state.currentTurn, state.trickNumber, state.trumpSuit]);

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
    !isDealing &&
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
      if (!legalCardIds.includes(cardId)) return;

      clickLockRef.current = true;
      playCard(activeSeat, cardId);
    },
    [isHumanTurn, activeSeat, playCard, legalCardIds]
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
    startMatch(selectedMode, selectedMode === 'friends' ? 4 : selectedPlayerCount);
  };

  const handleNewMatchClick = () => {
    playSound('uiClick');
    if (hasActiveMatch) {
      setConfirmNewMatch(true);
    } else {
      startMatch(state.mode, state.playerCount || 4);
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
            {selectedPlayerCount === 6
              ? '6-player mode removes all four 2s (48 cards, 8 each, two alternating teams of 3).'
              : 'Choose a mode to deal a fresh 52-card match. Capture Tens (Mendis) with your partner!'}
          </p>

          {/* Player count selector (4-Player / 6-Player) */}
          <div
            role="group"
            aria-label="Player count"
            className="mt-5 inline-flex items-center rounded-2xl border border-[#D4AF37]/40 bg-[#0B141A] p-1 gap-1 shadow-inner"
          >
            <button
              type="button"
              onClick={() => {
                playSound('uiClick');
                setSelectedPlayerCount(4);
              }}
              aria-pressed={selectedPlayerCount === 4}
              className={`min-h-[40px] rounded-xl px-4 py-1.5 text-xs sm:text-sm font-bold transition cursor-pointer ${
                selectedPlayerCount === 4
                  ? 'bg-[#F59E0B] text-[#0B1120] shadow'
                  : 'text-[#CBD5E1] hover:text-white'
              }`}
            >
              4 Players (52 cards)
            </button>
            <button
              type="button"
              onClick={() => {
                playSound('uiClick');
                setSelectedPlayerCount(6);
                if (selectedMode === 'friends') setSelectedMode('solo');
              }}
              aria-pressed={selectedPlayerCount === 6}
              className={`min-h-[40px] rounded-xl px-4 py-1.5 text-xs sm:text-sm font-bold transition cursor-pointer ${
                selectedPlayerCount === 6
                  ? 'bg-[#F59E0B] text-[#0B1120] shadow'
                  : 'text-[#CBD5E1] hover:text-white'
              }`}
            >
              6 Players (48 cards)
            </button>
          </div>

          <div className="mt-5 grid grid-cols-1 md:grid-cols-3 gap-3 text-left">
            {/* Solo vs Bots */}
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
                <span>Solo vs {selectedPlayerCount === 6 ? '5' : '3'} Bots</span>
              </div>
              <p className="mt-2 text-xs text-[#94A3B8] leading-relaxed">
                {selectedPlayerCount === 6
                  ? 'You play South (Team A) with NE & NW Bots against SE, North & SW Bots. No backend required!'
                  : `You play South (Team A) with North Bot as partner against East & West Bots.${user ? ' Stats are saved!' : ' Sign in to save stats.'}`}
              </p>
            </button>

            {/* Pass-and-Play */}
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
                <span>Pass-and-Play ({selectedPlayerCount}P)</span>
              </div>
              <p className="mt-2 text-xs text-[#94A3B8] leading-relaxed">
                {selectedPlayerCount} friends on one device with a privacy screen &amp; auto-rotated table. Not saved to stats.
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

  const playerCount = state.playerCount === 6 ? 6 : 4;
  const totalTricks = getTotalTricksForCount(playerCount);
  const teamAName =
    playerCount === 6
      ? 'Team A (S/NE/NW)'
      : `${state.playerNames.south} & ${state.playerNames.north}`;
  const teamBName =
    playerCount === 6
      ? 'Team B (SE/N/SW)'
      : `${state.playerNames.east} & ${state.playerNames.west}`;

  return (
    <div className="mx-auto w-full max-w-6xl space-y-2 sm:space-y-2.5 px-1 sm:px-2">
      {/* Top toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#D4AF37]/30 bg-[#101827]/90 px-3 py-1.5 sm:px-4 sm:py-2 shadow-xl">
        <div className="flex items-center gap-2 text-xs font-semibold text-[#F8FAFC]">
          <span className="rounded-full border border-[#D4AF37]/40 bg-[#131C2E] px-2.5 py-0.5">
            {state.mode === 'pass_and_play' ? 'Pass-and-Play' : 'Solo vs Bots'} • {playerCount}P
          </span>
          {state.phase === 'playing' && (
            <span className="text-[#F59E0B]" aria-live="polite">
              Turn: {state.playerNames[state.currentTurn]} ({SEAT_LABELS[state.currentTurn]})
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => {
              playSound('uiClick');
              setShowSettings((prev) => !prev);
            }}
            aria-expanded={showSettings}
            aria-label="Game settings"
            className={`min-h-[34px] inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-bold cursor-pointer transition-all ${
              showSettings
                ? 'border-[#f3d678] bg-[#f3d678]/15 text-[#f3d678]'
                : 'border-[#334155] bg-[#131C2E] text-[#e2e8f0] hover:border-[#d4af37]/60'
            }`}
          >
            <Settings className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Settings</span>
          </button>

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
            className="min-h-[34px] inline-flex items-center gap-1.5 rounded-lg border border-[#F43F5E]/50 bg-[#131C2E] px-3 py-1 text-xs font-bold text-[#F8FAFC] hover:border-[#F43F5E] hover:bg-[#F43F5E]/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F43F5E] cursor-pointer transition-all"
          >
            <LogOut className="w-3.5 h-3.5 text-[#F43F5E]" aria-hidden="true" />
            Leave Match
          </button>

          <button
            type="button"
            onClick={() => {
              setConfirmLeaveMatch(false);
              handleNewMatchClick();
            }}
            className="min-h-[34px] inline-flex items-center gap-1.5 rounded-lg bg-[#F59E0B] px-3 py-1 text-xs font-bold text-[#0B1120] shadow hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B] cursor-pointer transition-all"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            New Match
          </button>
        </div>
      </div>

      {/* Compact inline game settings bar */}
      {showSettings && (
        <div
          role="region"
          aria-label="Game settings panel"
          className="grid grid-cols-2 md:grid-cols-4 gap-2 rounded-2xl border border-[#d4af37]/40 bg-[#0d1624]/95 px-3 py-2 shadow-xl text-xs"
        >
          {/* Bot Difficulty */}
          <div className="flex flex-col gap-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#94a3b8]">
              Bot Difficulty
            </span>
            <div className="flex rounded-lg bg-[#080f1a] p-0.5 border border-[#1e293b]">
              {['easy', 'normal', 'smart'].map((level) => (
                <button
                  key={level}
                  type="button"
                  onClick={() => updateSettings({ botDifficulty: level })}
                  className={`flex-1 rounded-md py-1 text-[10px] font-bold capitalize cursor-pointer transition ${
                    settings.botDifficulty === level
                      ? 'bg-[#f59e0b] text-[#0b1120]'
                      : 'text-[#cbd5e1] hover:text-white'
                  }`}
                >
                  {level}
                </button>
              ))}
            </div>
          </div>

          {/* Game Speed */}
          <div className="flex flex-col gap-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#94a3b8]">
              Game Speed
            </span>
            <div className="flex rounded-lg bg-[#080f1a] p-0.5 border border-[#1e293b]">
              {['slow', 'normal', 'fast'].map((spd) => (
                <button
                  key={spd}
                  type="button"
                  onClick={() => updateSettings({ gameSpeed: spd })}
                  className={`flex-1 rounded-md py-1 text-[10px] font-bold capitalize cursor-pointer transition ${
                    settings.gameSpeed === spd
                      ? 'bg-[#22d3ee] text-[#0b1120]'
                      : 'text-[#cbd5e1] hover:text-white'
                  }`}
                >
                  {spd}
                </button>
              ))}
            </div>
          </div>

          {/* Turn Timer */}
          <div className="flex flex-col gap-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#94a3b8]">
              Turn Timer
            </span>
            <div className="flex rounded-lg bg-[#080f1a] p-0.5 border border-[#1e293b]">
              {[0, 15, 30].map((sec) => (
                <button
                  key={sec}
                  type="button"
                  onClick={() => updateSettings({ turnTimerSeconds: sec })}
                  className={`flex-1 rounded-md py-1 text-[10px] font-bold cursor-pointer transition ${
                    Number(settings.turnTimerSeconds) === sec
                      ? 'bg-[#f3d678] text-[#0b1120]'
                      : 'text-[#cbd5e1] hover:text-white'
                  }`}
                >
                  {sec === 0 ? 'Off' : `${sec}s`}
                </button>
              ))}
            </div>
          </div>

          {/* Sound Toggle */}
          <div className="flex flex-col gap-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#94a3b8]">
              Sound
            </span>
            <button
              type="button"
              onClick={() => toggleMute()}
              className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg border py-1 text-[11px] font-bold cursor-pointer transition ${
                muted
                  ? 'border-[#334155] bg-[#080f1a] text-[#94a3b8]'
                  : 'border-emerald-400/50 bg-emerald-500/15 text-emerald-300'
              }`}
            >
              {muted ? (
                <>
                  <VolumeX className="w-3.5 h-3.5" aria-hidden="true" />
                  Muted
                </>
              ) : (
                <>
                  <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                  On
                </>
              )}
            </button>
          </div>
        </div>
      )}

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
                startMatch(state.mode, playerCount);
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
      <div className="rounded-2xl border border-[#D4AF37]/30 bg-[#101827]/80 p-1.5 sm:p-2 shadow-xl transition-all duration-300">
        <ScoreBoard
          scores={state.scores}
          trumpSuit={state.trumpSuit}
          trickNumber={state.trickNumber}
          totalTricks={totalTricks}
          mode={state.mode}
          teamALabel={teamAName}
          teamBLabel={teamBName}
        />
      </div>

      {/* Match finished panel */}
      {state.phase === 'finished' && state.result && (() => {
        const winningTeam = state.result.winner;
        const isDraw = winningTeam === 'draw';
        const winnersText = isDraw ? 'Match Tied' : winningTeam === 'A' ? teamAName : teamBName;
        // Solo and pass-and-play treat Team A as the local side.
        const isLoserView = !isDraw && isViewerOnLosingTeam({ viewerTeam: 'A', winningTeam });
        const outcome = resolveMatchOutcome({
          winner: winningTeam,
          scores: state.scores,
          isCoat: state.result.isCoat,
          isMendicot: state.result.isMendicot,
          coldPenalty: state.result.coldPenalty,
        });
        const isCoatDefeat = isLoserView && outcome.isCoat;
        const coatCardStyle = isCoatDefeat
          ? {
            background:
              'linear-gradient(180deg, rgba(69, 10, 10, 0.92) 0%, rgba(28, 10, 14, 0.96) 100%)',
            border: '1.5px solid #F43F5E',
            boxShadow: '0 0 32px rgba(239, 68, 68, 0.25)',
          }
          : undefined;

        return (
          <div
            data-testid="match-over-card"
            data-outcome={isLoserView ? 'loser' : 'winner'}
            data-coat={String(isCoatDefeat)}
            data-cold-penalty={outcome.coldPenalty}
            style={coatCardStyle}
            className={`mendicot-result-enter rounded-3xl border p-6 sm:p-8 text-center shadow-2xl ${isCoatDefeat
              ? 'border-[#F43F5E]'
              : isLoserView
                ? 'border-[#EF4444]/60 bg-[#0F172A]'
                : 'border-[#D99B26] bg-[#081F1A]'
              }`}
          >
            <MatchOverBanner
              isLoserView={isLoserView}
              isCoat={outcome.isCoat}
              winnersText={winnersText}
              winnerTens={outcome.winnerTens}
              loserTens={outcome.loserTens}
              winnerTricks={outcome.winnerTricks}
              coldPenalty={outcome.coldPenalty}
              winnerHeading={state.mode === 'solo' ? 'YOU WIN!' : `${winnersText} Win!`}
            />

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
                onClick={() => startMatch(state.mode, playerCount)}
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
              playerCount={playerCount}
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
                playerCount={playerCount}
                viewerSeat={activeSeat}
                capturedByTeam={state.capturedByTeam}
                completedTricks={state.completedTricks}
                mode={state.mode}
                dealPhase={dealPhase}
                isDealing={isDealing}
                turnTimerSeconds={settings.turnTimerSeconds}
                turnSecondsLeft={turnSecondsLeft}
              />

              <Hand
                cards={state.hands[activeSeat] || []}
                legalCardIds={legalCardIds}
                onPlayCard={handlePlayCard}
                disabled={!isHumanTurn}
                dealPhase={dealPhase}
                isDealing={isDealing}
                ledSuit={state.currentTrick[0]?.card?.suit || null}
                trumpSuit={state.trumpSuit}
                selectedHukumSuit={selectedHukumSuit}
                onSelectHukumSuit={setSelectedHukumSuit}
                label={`${state.playerNames[activeSeat]} — ${SEAT_LABELS[activeSeat]} (Team ${getTeamForSeat(activeSeat, playerCount)})`}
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