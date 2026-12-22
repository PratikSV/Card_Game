import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Bot,
  Check,
  CheckCircle2,
  Copy,
  Crown,
  Globe,
  LogOut,
  Play,
  Shield,
  ShieldOff,
  Sparkles,
  Trophy,
  Users,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { getRoomSocket, emitWithAck } from '../services/socket.js';
import { getLegalMoves } from '../game/engine.js';
import { SEAT_LABELS, TEAMS, TEAM_LABELS } from '../game/constants.js';
import { playSound } from '../utils/soundManager.js';
import ScoreBoard from './ScoreBoard.jsx';
import TrickTable from './TrickTable.jsx';
import Hand from './Hand.jsx';
import Celebration from './Celebration.jsx';

const ROOM_STORAGE_KEY = 'mendicot_friends_room_code';

export default function FriendsLobby({ onBack }) {
  const { user, refreshUser } = useAuth();
  const [room, setRoom] = useState(null);
  const [gameState, setGameState] = useState(null);
  const [matchOverData, setMatchOverData] = useState(null);
  const [allowBots, setAllowBots] = useState(false);
  const [joinCode, setJoinCode] = useState('');
  const [createError, setCreateError] = useState('');
  const [joinError, setJoinError] = useState('');
  const [loungeError, setLoungeError] = useState('');
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [connected, setConnected] = useState(false);
  const clickLockRef = useRef(false);

  const userId = user?.id || user?._id || '';

  // Initialize Socket.IO connection and listeners
  useEffect(() => {
    if (!user) return undefined;
    const socket = getRoomSocket();
    if (!socket) return undefined;

    const handleConnect = () => {
      setConnected(true);
      // Try to rejoin saved room code if page refreshed
      try {
        const savedCode = sessionStorage.getItem(ROOM_STORAGE_KEY);
        if (savedCode) {
          emitWithAck(socket, 'room:join', { roomCode: savedCode })
            .then((res) => {
              if (res.room) setRoom(res.room);
              if (res.gameState) setGameState(res.gameState);
            })
            .catch(() => {
              sessionStorage.removeItem(ROOM_STORAGE_KEY);
            });
        }
      } catch {
        // Ignore storage errors
      }
    };

    const handleDisconnect = () => setConnected(false);

    const handleRoomUpdated = (updatedRoom) => {
      setRoom(updatedRoom);
      if (updatedRoom?.roomCode) {
        try {
          sessionStorage.setItem(ROOM_STORAGE_KEY, updatedRoom.roomCode);
        } catch {
          // Ignore storage errors
        }
      }
    };

    const handleRoomStarted = ({ room: startedRoom }) => {
      setRoom(startedRoom);
      setLoungeError('');
      playSound('cardShuffle');
    };

    const prevOnlineRef = { trickLen: 0, trump: null, phase: 'idle', tens: 0, tricks: 0 };

    const handleGameState = (nextGame) => {
      clickLockRef.current = false;
      const trickLen = nextGame?.currentTrick?.length || 0;
      const tens = (nextGame?.scores?.tensA || 0) + (nextGame?.scores?.tensB || 0);
      const tricks = (nextGame?.scores?.tricksA || 0) + (nextGame?.scores?.tricksB || 0);

      if (trickLen > prevOnlineRef.trickLen) {
        playSound('cardPlay');
      }
      if (!prevOnlineRef.trump && nextGame?.trumpSuit) {
        playSound('trumpSet');
      }
      if (tricks > prevOnlineRef.tricks) {
        playSound(tens > prevOnlineRef.tens ? 'tenCaptured' : 'trickWin');
      }
      prevOnlineRef.trickLen = trickLen;
      prevOnlineRef.trump = nextGame?.trumpSuit || null;
      prevOnlineRef.phase = nextGame?.phase || 'idle';
      prevOnlineRef.tens = tens;
      prevOnlineRef.tricks = tricks;

      setGameState(nextGame);
      if (nextGame?.phase === 'finished') {
        refreshUser();
      }
    };

    const handleMatchOver = (payload) => {
      if (payload?.statsSaved === false) {
        console.error('[Match] Server could not save multiplayer stats:', payload.error || payload);
      }
      setMatchOverData(payload);
      refreshUser();
      if (payload?.winningTeam) {
        setGameState((curr) => {
          const myTeam = curr?.viewerTeam || (curr?.viewerSeat ? TEAMS[curr.viewerSeat] : null);
          if (myTeam && myTeam !== payload.winningTeam) {
            playSound('gameLose');
          } else if (payload.isMendicot) {
            playSound('mendicot');
          } else {
            playSound('gameWin');
          }
          return curr;
        });
      }
    };

    const handleConnectError = () => {
      setConnected(false);
    };

    setConnected(socket.connected);
    socket.on('connect', handleConnect);
    socket.on('disconnect', handleDisconnect);
    socket.on('connect_error', handleConnectError);
    socket.on('room:updated', handleRoomUpdated);
    socket.on('room:started', handleRoomStarted);
    socket.on('game:state', handleGameState);
    socket.on('match:over', handleMatchOver);

    if (socket.connected) {
      handleConnect();
    }

    return () => {
      socket.off('connect', handleConnect);
      socket.off('disconnect', handleDisconnect);
      socket.off('connect_error', handleConnectError);
      socket.off('room:updated', handleRoomUpdated);
      socket.off('room:started', handleRoomStarted);
      socket.off('game:state', handleGameState);
      socket.off('match:over', handleMatchOver);
    };
  }, [user, refreshUser]);

  const handleCreateRoom = async () => {
    setCreateError('');
    setJoinError('');
    setBusy(true);
    try {
      const socket = getRoomSocket();
      const res = await emitWithAck(socket, 'room:create', { allowBots });
      setRoom(res.room);
      setGameState(null);
      try {
        sessionStorage.setItem(ROOM_STORAGE_KEY, res.room.roomCode);
      } catch {
        // Ignore storage errors
      }
    } catch (err) {
      setCreateError(err.message || 'Could not create room.');
    } finally {
      setBusy(false);
    }
  };

  const handleJoinRoom = async (e) => {
    if (e) e.preventDefault();
    const cleaned = joinCode.trim().toUpperCase();
    if (cleaned.length !== 6) {
      setJoinError('Please enter a 6-character room code.');
      return;
    }
    setJoinError('');
    setCreateError('');
    setBusy(true);
    try {
      const socket = getRoomSocket();
      const res = await emitWithAck(socket, 'room:join', { roomCode: cleaned });
      setRoom(res.room);
      if (res.gameState) setGameState(res.gameState);
      try {
        sessionStorage.setItem(ROOM_STORAGE_KEY, res.room.roomCode);
      } catch {
        // Ignore storage errors
      }
    } catch (err) {
      setJoinError(err.message || 'Could not join room.');
    } finally {
      setBusy(false);
    }
  };

  const handleLeaveRoom = async () => {
    setLoungeError('');
    try {
      const socket = getRoomSocket();
      if (room?.roomCode && socket) {
        await emitWithAck(socket, 'room:leave', { roomCode: room.roomCode });
      }
    } catch {
      // Leave cleanly even if server already dropped room
    } finally {
      try {
        sessionStorage.removeItem(ROOM_STORAGE_KEY);
      } catch {
        // Ignore storage errors
      }
      setRoom(null);
      setGameState(null);
      setMatchOverData(null);
      setJoinCode('');
      refreshUser();
    }
  };

  const handleToggleReady = async () => {
    setLoungeError('');
    try {
      const socket = getRoomSocket();
      await emitWithAck(socket, 'room:toggle-ready', { roomCode: room.roomCode });
    } catch (err) {
      setLoungeError(err.message || 'Could not update ready state.');
    }
  };

  const handleToggleBots = async () => {
    setLoungeError('');
    try {
      const socket = getRoomSocket();
      await emitWithAck(socket, 'room:toggle-bots', {
        roomCode: room.roomCode,
        allowBots: !room.gameConfig?.allowBots,
      });
    } catch (err) {
      setLoungeError(err.message || 'Could not update bot setting.');
    }
  };

  const handleStartMatch = async () => {
    setLoungeError('');
    setBusy(true);
    try {
      const socket = getRoomSocket();
      await emitWithAck(socket, 'room:start', { roomCode: room.roomCode });
    } catch (err) {
      setLoungeError(err.message || 'Could not start match.');
    } finally {
      setBusy(false);
    }
  };

  const handleSwitchTeam = async (targetSeatIndex) => {
    setLoungeError('');
    try {
      const socket = getRoomSocket();
      await emitWithAck(socket, 'room:switch-team', {
        roomCode: room.roomCode,
        targetSeatIndex,
      });
    } catch (err) {
      setLoungeError(err.message || 'Could not switch teams.');
    }
  };

  const handleNextRound = async () => {
    setLoungeError('');
    setBusy(true);
    try {
      const socket = getRoomSocket();
      setMatchOverData(null);
      await emitWithAck(socket, 'room:next-round', { roomCode: room.roomCode });
    } catch (err) {
      setLoungeError(err.message || 'Could not start next round.');
    } finally {
      setBusy(false);
    }
  };

  const handleCopyCode = async () => {
    if (!room?.roomCode) return;
    try {
      await navigator.clipboard.writeText(room.roomCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const handlePlayOnlineCard = useCallback(
    (cardId) => {
      if (clickLockRef.current || !room?.roomCode || !gameState) return;
      if (gameState.phase !== 'playing' || gameState.currentTurn !== gameState.viewerSeat) return;
      clickLockRef.current = true;
      const socket = getRoomSocket();
      emitWithAck(socket, 'game:play-card', {
        roomCode: room.roomCode,
        cardId,
      }).catch((err) => {
        clickLockRef.current = false;
        setLoungeError(err.message || 'Invalid play.');
      });
    },
    [room?.roomCode, gameState]
  );

  const onlineLegalCardIds = useMemo(() => {
    if (!gameState || gameState.phase !== 'playing') return [];
    if (gameState.currentTurn !== gameState.viewerSeat) return [];
    const hand = gameState.hands?.[gameState.viewerSeat] || [];
    return getLegalMoves(hand, gameState.currentTrick).map((c) => c.id);
  }, [gameState]);

  // 1) LIVE MULTIPLAYER GAME TABLE
  if (room && gameState && (room.status === 'playing' || room.status === 'finished')) {
    const viewerSeat = gameState.viewerSeat || 'south';
    const isMyTurn =
      gameState.phase === 'playing' && gameState.currentTurn === viewerSeat;

    const handsWithPlaceholders = {
      south: gameState.hands?.south?.length
        ? gameState.hands.south
        : Array.from({ length: gameState.handCounts?.south ?? 0 }, (_, i) => ({ id: `s-${i}` })),
      east: gameState.hands?.east?.length
        ? gameState.hands.east
        : Array.from({ length: gameState.handCounts?.east ?? 0 }, (_, i) => ({ id: `e-${i}` })),
      north: gameState.hands?.north?.length
        ? gameState.hands.north
        : Array.from({ length: gameState.handCounts?.north ?? 0 }, (_, i) => ({ id: `n-${i}` })),
      west: gameState.hands?.west?.length
        ? gameState.hands.west
        : Array.from({ length: gameState.handCounts?.west ?? 0 }, (_, i) => ({ id: `w-${i}` })),
    };

    const teamAName = (gameState.teamAPlayers || [gameState.playerNames?.south, gameState.playerNames?.north])
      .filter(Boolean)
      .join(' & ');
    const teamBName = (gameState.teamBPlayers || [gameState.playerNames?.east, gameState.playerNames?.west])
      .filter(Boolean)
      .join(' & ');

    const finalResult = gameState.result || null;
    const winningTeam = matchOverData?.winningTeam || finalResult?.winner || null;
    const winningPlayers =
      matchOverData?.winningPlayers ||
      finalResult?.winningPlayers ||
      (winningTeam === 'A' ? gameState.teamAPlayers : gameState.teamBPlayers) ||
      [];
    const winnersText = winningPlayers.filter(Boolean).join(' & ') || (winningTeam === 'A' ? teamAName : teamBName);
    const isMendicot = Boolean(matchOverData?.isMendicot ?? finalResult?.isMendicot);
    const myTeam = gameState.viewerTeam || TEAMS[viewerSeat];
    const isWinner = winningTeam ? myTeam === winningTeam : false;
    const winnerTens = winningTeam === 'A' ? gameState.scores.tensA : gameState.scores.tensB;
    const winnerTricks = winningTeam === 'A' ? gameState.scores.tricksA : gameState.scores.tricksB;

    return (
      <div className="mx-auto max-w-4xl space-y-3 sm:space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs sm:text-sm font-semibold">
            <span className="rounded-full border border-[#D4AF37]/40 bg-[#121A2B] px-3 py-1 text-[#F8FAFC]">
              Room <span className="font-mono text-[#F59E0B]">{room.roomCode}</span>
              <span className="ml-2 text-[#94A3B8]">• Round {gameState.roundNumber || room.roundNumber || 1}</span>
            </span>
            {gameState.phase === 'playing' && (
              <span className="text-[#F59E0B]">
                Turn: {gameState.playerNames[gameState.currentTurn]}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={handleLeaveRoom}
            className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl border border-[#1E293B] bg-[#121A2B] px-3.5 py-1.5 text-xs font-bold text-[#F8FAFC] hover:border-[#F43F5E]/60 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            Leave Room
          </button>
        </div>

        <ScoreBoard
          scores={gameState.scores}
          trumpSuit={gameState.trumpSuit}
          trickNumber={gameState.trickNumber}
          mode="friends"
          teamALabel={teamAName}
          teamBLabel={teamBName}
        />

        {gameState.phase === 'finished' && finalResult ? (
          <div
            className={`rounded-3xl border p-6 sm:p-8 text-center shadow-2xl ${isWinner
                ? 'border-[#D99B26] bg-[#081F1A]'
                : 'border-[#EF4444]/60 bg-[#0F172A]'
              }`}
          >
            {isWinner ? (
              <>
                <Celebration
                  isMendicot={isMendicot}
                  winnerLabel={winnersText}
                  showConfetti
                />
                <div className="mx-auto mb-3 w-16 h-16 rounded-full bg-[#F59E0B] flex items-center justify-center text-[#0B1120] shadow-lg">
                  <Trophy className="w-9 h-9" aria-hidden="true" />
                </div>
                <div className="inline-flex items-center gap-1.5 rounded-full bg-[#F59E0B]/15 border border-[#D99B26]/50 px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#F59E0B]">
                  {isMendicot ? '🎉 MENDICOT (COAT)!' : '🏆 VICTORY!'}
                </div>
                <h2 className="mt-2 text-3xl sm:text-4xl font-black text-[#F8FAFC]">
                  YOU WIN!
                </h2>
                <p className="mt-2 text-sm sm:text-base text-[#94A3B8]">
                  Winners: <strong className="text-[#F8FAFC]">{winnersText}</strong> — Captured{' '}
                  <strong className="text-[#F59E0B]">{winnerTens} Tens</strong>,{' '}
                  <strong className="text-[#F8FAFC]">{winnerTricks} Tricks</strong>
                </p>
              </>
            ) : (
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
            )}

            {matchOverData?.statsSaved === false && (
              <div
                role="alert"
                className="mt-4 mx-auto max-w-md rounded-xl border border-[#F43F5E]/60 bg-rose-950/70 px-4 py-2 text-xs sm:text-sm text-rose-100"
              >
                This round finished, but the server could not save the stats. Please refresh your
                profile in a moment or try the next round.
              </div>
            )}

            <div className="mt-5 grid grid-cols-2 gap-3 max-w-md mx-auto">
              <div className="rounded-xl border border-[#22D3EE]/50 bg-[#131C2E] p-3">
                <div className="text-xs font-bold text-[#22D3EE] truncate">{teamAName}</div>
                <div className="mt-1 text-lg font-black text-[#F8FAFC]">
                  {gameState.scores.tensA} Tens
                </div>
                <div className="text-xs text-[#94A3B8]">{gameState.scores.tricksA} tricks</div>
                <div className="mt-1 text-[11px] font-semibold text-[#F59E0B]">
                  Session Wins: {room.sessionScores?.winsA ?? gameState.sessionScores?.winsA ?? 0}
                </div>
              </div>
              <div className="rounded-xl border border-[#F43F5E]/50 bg-[#131C2E] p-3">
                <div className="text-xs font-bold text-[#F43F5E] truncate">{teamBName}</div>
                <div className="mt-1 text-lg font-black text-[#F8FAFC]">
                  {gameState.scores.tensB} Tens
                </div>
                <div className="text-xs text-[#94A3B8]">{gameState.scores.tricksB} tricks</div>
                <div className="mt-1 text-[11px] font-semibold text-[#F59E0B]">
                  Session Wins: {room.sessionScores?.winsB ?? gameState.sessionScores?.winsB ?? 0}
                </div>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap justify-center gap-3">
              {room.hostId === userId ? (
                <button
                  type="button"
                  onClick={handleNextRound}
                  disabled={busy}
                  className="min-h-[48px] rounded-xl bg-[#F59E0B] px-7 py-2.5 text-base font-extrabold text-[#0B1120] hover:brightness-110 disabled:opacity-60 cursor-pointer transition-all"
                >
                  {busy ? 'Dealing...' : `Play Next Round (Round ${(room.roundNumber || 1) + 1})`}
                </button>
              ) : (
                <span className="inline-flex min-h-[48px] items-center rounded-xl border border-[#D4AF37]/40 bg-[#131C2E] px-5 py-2 text-sm font-semibold text-[#94A3B8]">
                  Waiting for host to start next round...
                </span>
              )}
              <button
                type="button"
                onClick={handleLeaveRoom}
                className="min-h-[48px] rounded-xl border border-[#1E293B] bg-[#131C2E] px-6 py-2.5 text-base font-bold text-[#F8FAFC] hover:border-[#D4AF37]/50 cursor-pointer transition-all"
              >
                Back to Lobby
              </button>
            </div>
          </div>
        ) : (
          <>
            <TrickTable
              playerNames={gameState.playerNames}
              hands={handsWithPlaceholders}
              currentTurn={gameState.currentTurn}
              currentTrick={gameState.currentTrick}
              phase={gameState.phase}
              lastTrick={gameState.lastTrick}
              trumpSuit={gameState.trumpSuit}
              trumpJustSetInTrick={gameState.trumpJustSetInTrick}
            />
            <Hand
              cards={gameState.hands?.[viewerSeat] || []}
              legalCardIds={onlineLegalCardIds}
              onPlayCard={handlePlayOnlineCard}
              disabled={!isMyTurn}
              label={`Your Hand — ${gameState.playerNames[viewerSeat]}`}
            />
          </>
        )}

        {loungeError && (
          <div
            role="alert"
            className="rounded-xl border border-[#F43F5E]/60 bg-rose-950/70 px-4 py-2 text-sm text-rose-100"
          >
            {loungeError}
          </div>
        )}
      </div>
    );
  }

  // 2) PRIVATE ROOM WAITING LOUNGE
  if (room) {
    const isHost = room.hostId === userId;
    const me = room.players.find((p) => p.userId === userId);
    const humanPlayers = room.players.filter((p) => !p.isBot);
    const allHumansReady = humanPlayers.every((p) => p.isReady || p.userId === room.hostId);
    const canStart =
      isHost && allHumansReady && (room.gameConfig?.allowBots || humanPlayers.length === 4);

    const teamASeats = [0, 2]; // Seat 1 (South) & Seat 3 (North)
    const teamBSeats = [1, 3]; // Seat 2 (East) & Seat 4 (West)

    const renderSeatCard = (seatIdx) => {
      const player = room.players.find((p) => p.seatIndex === seatIdx);
      const isTeamA = seatIdx === 0 || seatIdx === 2;
      const borderClass = isTeamA ? 'border-[#22D3EE]/50' : 'border-[#F43F5E]/50';
      const accentText = isTeamA ? 'text-[#22D3EE]' : 'text-[#F43F5E]';

      if (!player) {
        return (
          <div
            key={seatIdx}
            className="rounded-2xl border border-dashed border-[#1E293B] bg-[#0B141A]/70 p-4 flex items-center justify-between"
          >
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-[#94A3B8]">
                Seat {seatIdx + 1} • {SEAT_LABELS[seatIdx === 0 ? 'south' : seatIdx === 1 ? 'east' : seatIdx === 2 ? 'north' : 'west']}
              </div>
              <div className="mt-1 text-sm text-[#94A3B8]/80 flex items-center gap-1.5">
                {room.gameConfig?.allowBots ? (
                  <>
                    <Bot className="w-4 h-4 text-[#F59E0B]" aria-hidden="true" />
                    <span>Bot will fill on start</span>
                  </>
                ) : (
                  <span>Waiting for player...</span>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={() => handleSwitchTeam(seatIdx)}
              className="rounded-full bg-[#121A2B] border border-[#D4AF37]/40 px-3 py-1 text-[11px] font-bold text-[#F59E0B] hover:bg-[#F59E0B] hover:text-[#0B1120] cursor-pointer transition-colors"
            >
              Move Here
            </button>
          </div>
        );
      }

      const seatIsHost = player.userId === room.hostId;
      return (
        <div
          key={seatIdx}
          className={`rounded-2xl border ${borderClass} bg-[#121A2B] p-4 flex items-center justify-between gap-3`}
        >
          <div className="min-w-0">
            <div className="text-xs font-bold uppercase tracking-wider text-[#94A3B8]">
              Seat {seatIdx + 1} • {SEAT_LABELS[player.seat]}
            </div>
            <div className={`mt-1 text-base font-bold flex items-center gap-1.5 truncate ${accentText}`}>
              {seatIsHost && (
                <Crown className="w-4 h-4 text-[#F59E0B] shrink-0" aria-label="Host" />
              )}
              <span className="truncate text-[#F8FAFC]">{player.username}</span>
              {player.userId === userId && (
                <span className="text-xs font-normal text-[#94A3B8]">(You)</span>
              )}
            </div>
          </div>

          <span
            className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold ${player.isReady || seatIsHost
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40'
                : 'bg-[#0B141A] text-[#94A3B8] border border-[#1E293B]'
              }`}
          >
            {seatIsHost ? 'Host • Ready' : player.isReady ? 'Ready' : 'Waiting...'}
          </span>
        </div>
      );
    };

    return (
      <div className="mx-auto max-w-3xl py-4 sm:py-8">
        <div className="rounded-3xl border border-[#D4AF37] bg-[#081F1A] p-6 sm:p-8 shadow-2xl space-y-6">
          {/* Header & Room Code */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#1E293B] pb-5">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-[#F59E0B]">
                <Users className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Private Room Waiting Lounge</span>
              </div>
              <h1 className="mt-1 text-2xl sm:text-3xl font-black text-[#F8FAFC]">
                {humanPlayers.length}/4 Players Seated
              </h1>
              <p className="mt-0.5 text-xs text-[#94A3B8]">
                Share this code with your friends so they can join your table.
              </p>
            </div>

            <div className="flex items-center gap-2 rounded-2xl border border-[#D4AF37]/60 bg-[#121A2B] px-4 py-2.5">
              <div>
                <div className="text-[10px] font-bold uppercase tracking-widest text-[#94A3B8]">
                  Room Code
                </div>
                <div className="font-mono text-2xl font-black tracking-[0.2em] text-[#F59E0B]">
                  {room.roomCode}
                </div>
              </div>
              <button
                type="button"
                onClick={handleCopyCode}
                className="ml-2 min-h-[38px] inline-flex items-center gap-1.5 rounded-xl bg-[#F59E0B] px-3 py-1.5 text-xs font-extrabold text-[#0B1120] hover:brightness-110 cursor-pointer transition-all"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5" aria-hidden="true" />
                    Copied!
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    Copy Code
                  </>
                )}
              </button>
            </div>
          </div>

          {/* 4-Seat Team Layout */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="space-y-2.5">
              <div className="flex items-center gap-1.5 text-sm font-bold text-[#22D3EE]">
                <Sparkles className="w-4 h-4" aria-hidden="true" />
                <span>Team A (Seats 1 &amp; 3)</span>
              </div>
              {teamASeats.map(renderSeatCard)}
            </div>

            <div className="space-y-2.5">
              <div className="flex items-center gap-1.5 text-sm font-bold text-[#F43F5E]">
                <Shield className="w-4 h-4" aria-hidden="true" />
                <span>Team B (Seats 2 &amp; 4)</span>
              </div>
              {teamBSeats.map(renderSeatCard)}
            </div>
          </div>

          {/* Host Bot Toggle */}
          {isHost && (
            <label className="flex items-center justify-between gap-3 rounded-2xl border border-[#1E293B] bg-[#121A2B] px-4 py-3 cursor-pointer">
              <div className="flex items-center gap-2.5">
                <Bot className="w-5 h-5 text-[#F59E0B]" aria-hidden="true" />
                <div>
                  <div className="text-sm font-bold text-[#F8FAFC]">Fill Empty Seats with Bots</div>
                  <div className="text-xs text-[#94A3B8]">
                    Allows starting immediately with 1–3 human players.
                  </div>
                </div>
              </div>
              <input
                type="checkbox"
                checked={Boolean(room.gameConfig?.allowBots)}
                onChange={handleToggleBots}
                className="w-4 h-4 accent-[#F59E0B]"
              />
            </label>
          )}

          {loungeError && (
            <div
              role="alert"
              className="rounded-xl border border-[#F43F5E]/60 bg-rose-950/70 px-4 py-2 text-sm text-rose-100"
            >
              {loungeError}
            </div>
          )}

          {/* Bottom Action Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#1E293B]">
            <button
              type="button"
              onClick={handleLeaveRoom}
              className="min-h-[44px] inline-flex items-center gap-2 rounded-xl border border-[#1E293B] bg-[#121A2B] px-5 py-2 text-sm font-bold text-[#F8FAFC] hover:border-[#F43F5E]/60 cursor-pointer transition-colors"
            >
              <LogOut className="w-4 h-4" aria-hidden="true" />
              Leave Room
            </button>

            <div className="flex flex-wrap items-center gap-2">
              {!isHost && me && (
                <button
                  type="button"
                  onClick={handleToggleReady}
                  className={`min-h-[44px] inline-flex items-center gap-2 rounded-xl px-6 py-2 text-sm font-extrabold cursor-pointer transition-all ${me.isReady
                      ? 'border border-[#22D3EE] bg-[#22D3EE]/15 text-[#22D3EE]'
                      : 'bg-[#22D3EE] text-[#0B1120] hover:brightness-110'
                    }`}
                >
                  <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                  {me.isReady ? 'Unready' : 'Ready'}
                </button>
              )}

              {isHost && (
                <button
                  type="button"
                  onClick={handleStartMatch}
                  disabled={!canStart || busy}
                  className="min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-[#F59E0B] px-7 py-2 text-sm font-extrabold text-[#0B1120] shadow-lg hover:brightness-110 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer transition-all"
                >
                  <Play className="w-4 h-4 fill-current" aria-hidden="true" />
                  {busy ? 'Starting...' : 'Start Match'}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 3) CREATE / JOIN ROOM LOBBY
  return (
    <div className="mx-auto max-w-3xl py-6 sm:py-10">
      <div className="rounded-3xl border border-[#D4AF37] bg-[#081F1A] p-6 sm:p-8 shadow-2xl text-center">
        <div className="mx-auto mb-4 w-14 h-14 rounded-2xl bg-[#F59E0B]/15 border border-[#D4AF37]/40 flex items-center justify-center text-[#F59E0B]">
          <Globe className="w-7 h-7" aria-hidden="true" />
        </div>
        <h1 className="text-2xl sm:text-3xl font-black text-[#F8FAFC]">
          Play with Friends Lobby
        </h1>
        <p className="mt-2 text-sm sm:text-base text-[#94A3B8]">
          Signed in as <strong className="text-[#F8FAFC]">{user?.username}</strong>. Create a
          private 4-player table or join a friend using a 6-character code.
        </p>

        {!connected && (
          <p className="mt-2 text-xs text-[#F59E0B]">Connecting to real-time game server...</p>
        )}

        <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4 text-left">
          {/* Left Card: Create Room (Gold) */}
          <div className="rounded-2xl border border-[#1E293B] bg-[#121A2B] p-5 flex flex-col justify-between shadow-lg">
            <div>
              <div className="font-bold text-[#F59E0B] text-base">Create Room</div>
              <p className="mt-1.5 text-xs text-[#94A3B8] leading-relaxed">
                Start a private 4-player table and share a 6-character code with friends.
              </p>

              <label className="mt-4 flex items-center gap-2.5 rounded-xl border border-[#1E293B] bg-[#0B141A] px-3 py-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={allowBots}
                  onChange={(e) => setAllowBots(e.target.checked)}
                  className="w-4 h-4 accent-[#F59E0B]"
                />
                <span className="text-xs font-medium text-[#F8FAFC]">
                  Allow Bots for Empty Seats
                </span>
              </label>

              {createError && (
                <p role="alert" className="mt-3 text-xs font-semibold text-rose-300">
                  {createError}
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={handleCreateRoom}
              disabled={busy}
              className="mt-4 w-full min-h-[44px] rounded-xl bg-[#D99B26] hover:bg-[#F59E0B] text-[#0B1120] text-sm font-extrabold shadow-md disabled:opacity-60 cursor-pointer transition-colors"
            >
              {busy ? 'Creating...' : 'Create Room'}
            </button>
          </div>

          {/* Right Card: Join Room (Cyan) */}
          <form
            onSubmit={handleJoinRoom}
            className="rounded-2xl border border-[#1E293B] bg-[#121A2B] p-5 flex flex-col justify-between shadow-lg"
          >
            <div>
              <div className="font-bold text-[#22D3EE] text-base">Join Room</div>
              <p className="mt-1.5 text-xs text-[#94A3B8] leading-relaxed">
                Enter a friend&apos;s room code to take your seat at the table.
              </p>

              <input
                type="text"
                value={joinCode}
                onChange={(e) => {
                  const cleaned = e.target.value
                    .toUpperCase()
                    .replace(/[^A-Z0-9]/g, '')
                    .slice(0, 6);
                  setJoinCode(cleaned);
                  if (joinError) setJoinError('');
                }}
                placeholder="ENTER CODE"
                maxLength={6}
                aria-label="6-character room code"
                className="mt-4 w-full min-h-[44px] rounded-xl border border-[#1E293B] bg-[#0B141A] px-3.5 py-2 text-center font-mono text-base font-bold tracking-[0.25em] text-[#F8FAFC] placeholder-[#94A3B8]/50 uppercase focus:outline-none focus:ring-2 focus:ring-[#22D3EE] focus:border-[#22D3EE]"
              />

              {joinError && (
                <p role="alert" className="mt-2.5 text-xs font-semibold text-rose-300">
                  {joinError}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={busy || joinCode.trim().length !== 6}
              className="mt-4 w-full min-h-[44px] rounded-xl bg-[#22D3EE] text-[#0B1120] text-sm font-extrabold shadow-md hover:brightness-110 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-all"
            >
              Join Room
            </button>
          </form>
        </div>

        <div className="mt-6 flex justify-center">
          <button
            type="button"
            onClick={onBack}
            className="min-h-[44px] inline-flex items-center gap-2 rounded-xl border border-[#D4AF37]/50 bg-[#061A15] px-5 py-2 text-sm font-bold text-[#F8FAFC] hover:bg-[#121A2B] cursor-pointer transition-colors"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            Back to Mode Selection
          </button>
        </div>
      </div>
    </div>
  );
}