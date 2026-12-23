import mongoose from 'mongoose';
import { Room } from '../models/Room.js';
import { Match } from '../models/Match.js';
import { User } from '../models/User.js';
import {
  createDeck,
  shuffleDeck,
  sortHand,
  createInitialGameState,
  applyMove,
  advanceAfterTrick,
  getLegalMoves,
} from '../game/engine.js';
import { SEATS, TEAMS, getTeamForSeat } from '../game/constants.js';

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function computeWinReason(result) {
  if (!result) return 'TENS';
  if (result.isMendicot || result.isCoat) return 'MENDICOT (COAT)';
  if (result.tensA >= 3 || result.tensB >= 3) return 'TENS';
  return 'TRICKS';
}

export function normalizeCoatOutcome(result, scores, winningTeam) {
  const tensA = Number(scores?.tensA) || 0;
  const tensB = Number(scores?.tensB) || 0;
  const winnerTens = winningTeam === 'A' ? tensA : winningTeam === 'B' ? tensB : 0;
  const loserTens = winningTeam === 'A' ? tensB : winningTeam === 'B' ? tensA : 0;
  // Coat (Mendicot) wins are always 4 Tens to 0; accept an explicit flag too.
  const isCoat =
    Boolean(result?.isCoat) ||
    Boolean(result?.isMendicot) ||
    (Number(winnerTens) === 4 && Number(loserTens) === 0);
  return {
    isCoat,
    isMendicot: isCoat,
    winnerTens,
    loserTens,
    coldPenalty: 0,
  };
}

function buildMatchOverPayload({
  room,
  gameState,
  result,
  winningTeam,
  winningPlayers,
  losingPlayers,
  winReason,
  statsSaved,
  error,
}) {
  const coat = normalizeCoatOutcome(result, gameState.scores, winningTeam);
  return {
    roomCode: room.roomCode,
    roundNumber: room.roundNumber || 1,
    sessionScores: room.sessionScores,
    winningTeam,
    winningPlayers,
    losingPlayers,
    winReason,
    ...coat,
    coldPenaltyApplied: false,
    scores: gameState.scores,
    trumpSuit: gameState.trumpSuit,
    statsSaved,
    ...(error ? { error } : {}),
  };
}

function getTeamPlayerNames(room) {
  const sorted = [...(room?.players || [])].sort((a, b) => a.seatIndex - b.seatIndex);
  const teamAPlayers = sorted.filter((p) => p.team === 'A').map((p) => p.username);
  const teamBPlayers = sorted.filter((p) => p.team === 'B').map((p) => p.username);
  return { teamAPlayers, teamBPlayers };
}

// In-memory live game states keyed by roomCode (synced with MongoDB Room docs)
const activeGames = new Map();
const botTimers = new Map();
const trickTimers = new Map();

export function normalizeRoomCode(raw) {
  return String(raw || '').trim().toUpperCase();
}

export function seatForIndex(idx) {
  return SEATS[idx];
}

export function teamForIndex(idx) {
  return TEAMS[SEATS[idx]];
}

export async function generateUniqueRoomCode() {
  for (let attempt = 0; attempt < 25; attempt += 1) {
    let code = '';
    for (let i = 0; i < 6; i += 1) {
      code += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
    }
    const exists = await Room.exists({ roomCode: code });
    if (!exists) return code;
  }
  throw new Error('Could not generate a unique room code. Please try again.');
}

export function serializeRoom(roomDoc) {
  if (!roomDoc) return null;
  const obj = typeof roomDoc.toObject === 'function' ? roomDoc.toObject() : roomDoc;
  return {
    roomCode: obj.roomCode,
    hostId: obj.hostId,
    status: obj.status,
    roundNumber: obj.roundNumber || 1,
    sessionScores: {
      winsA: obj.sessionScores?.winsA || 0,
      winsB: obj.sessionScores?.winsB || 0,
      mendicotsA: obj.sessionScores?.mendicotsA || 0,
      mendicotsB: obj.sessionScores?.mendicotsB || 0,
      tensA: obj.sessionScores?.tensA || 0,
      tensB: obj.sessionScores?.tensB || 0,
    },
    gameConfig: {
      allowBots: Boolean(obj.gameConfig?.allowBots),
      trumpRule: obj.gameConfig?.trumpRule || 'cut_hukum',
      scoring: obj.gameConfig?.scoring || '3_tens_7_tricks',
    },
    players: [...(obj.players || [])]
      .sort((a, b) => a.seatIndex - b.seatIndex)
      .map((p) => ({
        userId: p.userId,
        username: p.username,
        seatIndex: p.seatIndex,
        seat: p.seat,
        team: p.team,
        isReady: Boolean(p.isReady),
        isBot: Boolean(p.isBot),
      })),
    createdAt: obj.createdAt,
  };
}

export function buildGameViewForSeat(room, gameState, viewerUserId) {
  const playerBySeat = {};
  for (const p of room.players) {
    playerBySeat[p.seat] = p;
  }
  const viewerPlayer = room.players.find((p) => p.userId === String(viewerUserId));
  const viewerSeat = viewerPlayer ? viewerPlayer.seat : null;
  const { teamAPlayers, teamBPlayers } = getTeamPlayerNames(room);
  const winningTeam = gameState.result?.winner || null;
  const winningPlayers =
    winningTeam === 'A' ? teamAPlayers : winningTeam === 'B' ? teamBPlayers : [];
  const losingPlayers =
    winningTeam === 'A' ? teamBPlayers : winningTeam === 'B' ? teamAPlayers : [];
  const coatOutcome = gameState.result
    ? normalizeCoatOutcome(gameState.result, gameState.scores, winningTeam)
    : null;

  const hands = {};
  const handCounts = {};
  for (const seat of SEATS) {
    handCounts[seat] = gameState.hands[seat].length;
    hands[seat] = seat === viewerSeat ? gameState.hands[seat] : [];
  }

  return {
    roomCode: room.roomCode,
    roundNumber: room.roundNumber || 1,
    sessionScores: room.sessionScores || {
      winsA: 0,
      winsB: 0,
      mendicotsA: 0,
      mendicotsB: 0,
      tensA: 0,
      tensB: 0,
    },
    phase: gameState.phase,
    viewerSeat,
    viewerTeam: viewerPlayer ? viewerPlayer.team : null,
    playerNames: {
      south: playerBySeat.south?.username || 'Player 1',
      east: playerBySeat.east?.username || 'Player 2',
      north: playerBySeat.north?.username || 'Player 3',
      west: playerBySeat.west?.username || 'Player 4',
    },
    teamAPlayers,
    teamBPlayers,
    winningPlayers,
    losingPlayers,
    hands,
    handCounts,
    currentTurn: gameState.currentTurn,
    currentTrick: gameState.currentTrick,
    lastTrick: gameState.lastTrick,
    trumpSuit: gameState.trumpSuit,
    trumpSetter: gameState.trumpSetter,
    trumpJustSetInTrick: gameState.trumpJustSetInTrick,
    trickNumber: gameState.trickNumber,
    scores: gameState.scores,
    result: gameState.result
      ? {
          ...gameState.result,
          ...coatOutcome,
          coldPenaltyApplied: false,
          winReason: computeWinReason(gameState.result),
          winningPlayers,
          losingPlayers,
        }
      : null,
  };
}

function chooseSimpleBotCard(hand, currentTrick, trumpSuit) {
  const legal = getLegalMoves(hand, currentTrick);
  if (legal.length === 1) return legal[0];
  // Prefer safe low card or highest winning trump/lead card without exposing a Ten unnecessarily
  if (currentTrick.length === 0) {
    const nonTens = legal.filter((c) => !c.isTen);
    const pool = nonTens.length > 0 ? nonTens : legal;
    return pool.reduce((best, c) => (c.value > best.value ? c : best), pool[0]);
  }
  const ledSuit = currentTrick[0].card.suit;
  const tens = legal.filter((c) => c.isTen);
  if (tens.length > 0 && currentTrick.some((p) => p.card.suit === trumpSuit)) {
    const nonTens = legal.filter((c) => !c.isTen);
    if (nonTens.length > 0) {
      return nonTens.reduce((low, c) => (c.value < low.value ? c : low), nonTens[0]);
    }
  }
  const sameSuit = legal.filter((c) => c.suit === ledSuit);
  const pool = sameSuit.length > 0 ? sameSuit : legal;
  return pool.reduce((low, c) => (c.value < low.value ? c : low), pool[0]);
}

export function clearRoomTimers(roomCode) {
  const bt = botTimers.get(roomCode);
  if (bt) {
    clearTimeout(bt);
    botTimers.delete(roomCode);
  }
  const tt = trickTimers.get(roomCode);
  if (tt) {
    clearTimeout(tt);
    trickTimers.delete(roomCode);
  }
}

export function broadcastGameState(io, room, gameState) {
  for (const p of room.players) {
    if (p.isBot || !p.socketId) continue;
    const view = buildGameViewForSeat(room, gameState, p.userId);
    io.to(p.socketId).emit('game:state', view);
  }
}

async function finalizeAndPersistMultiplayerMatch(io, roomCode, entry) {
  if (entry.matchSaved) return;

  const { room, gameState } = entry;
  const result = gameState.result;
  if (!result) return;

  const winReason = computeWinReason(result);
  const { teamAPlayers, teamBPlayers } = getTeamPlayerNames(room);
  const winningTeam = result.winner;
  const winningPlayers = winningTeam === 'A' ? teamAPlayers : teamBPlayers;
  const losingPlayers = winningTeam === 'A' ? teamBPlayers : teamAPlayers;

  try {
    const roundNumber = room.roundNumber || 1;
    // Atomic guard in MongoDB so stats & Match record are never double-saved for this round
    const lockedRoom = await Room.findOneAndUpdate(
      { roomCode, roundNumber, matchSaved: { $ne: true } },
      {
        $set: { matchSaved: true, status: 'finished' },
        $inc: {
          'sessionScores.winsA': winningTeam === 'A' ? 1 : 0,
          'sessionScores.winsB': winningTeam === 'B' ? 1 : 0,
          'sessionScores.mendicotsA': winningTeam === 'A' && result.isMendicot ? 1 : 0,
          'sessionScores.mendicotsB': winningTeam === 'B' && result.isMendicot ? 1 : 0,
          'sessionScores.tensA': gameState.scores.tensA,
          'sessionScores.tensB': gameState.scores.tensB,
        },
      },
      { new: true }
    );

    room.status = 'finished';

    if (lockedRoom) {
      room.sessionScores = {
        winsA: lockedRoom.sessionScores?.winsA || 0,
        winsB: lockedRoom.sessionScores?.winsB || 0,
        mendicotsA: lockedRoom.sessionScores?.mendicotsA || 0,
        mendicotsB: lockedRoom.sessionScores?.mendicotsB || 0,
        tensA: lockedRoom.sessionScores?.tensA || 0,
        tensB: lockedRoom.sessionScores?.tensB || 0,
      };

      const playersSnapshot = room.players.map((p) => ({
        userId: p.isBot ? null : String(p.userId),
        username: p.username,
        seat: p.seat,
        team: p.team,
        isBot: Boolean(p.isBot),
      }));

      await Match.create({
        roomCode,
        roundNumber,
        mode: 'multiplayer',
        startingLeader: gameState.startingLeader,
        players: playersSnapshot,
        winner: winningTeam,
        winReason,
        isMendicot: Boolean(result.isMendicot),
        trumpSuit: gameState.trumpSuit,
        scores: {
          tensA: gameState.scores.tensA,
          tensB: gameState.scores.tensB,
          tricksA: gameState.scores.tricksA,
          tricksB: gameState.scores.tricksB,
        },
        completedAt: new Date(),
      });

      // Update stats for every real logged-in human player (NO cold penalty on loss!)
      const humanPlayers = room.players.filter(
        (p) => !p.isBot && p.userId && mongoose.Types.ObjectId.isValid(p.userId)
      );

      await Promise.all(
        humanPlayers.map((p) => {
          const didWin = p.team === winningTeam;
          const isMendicotWin = didWin && Boolean(result.isMendicot);
          const teamTens = p.team === 'A' ? gameState.scores.tensA : gameState.scores.tensB;
          const scoreDelta = isMendicotWin ? 25 : didWin ? 10 : 0;

          return User.updateOne(
            { _id: p.userId },
            {
              $inc: {
                'stats.played': 1,
                'stats.wins': didWin ? 1 : 0,
                'stats.losses': didWin ? 0 : 1,
                'stats.mendicots': isMendicotWin ? 1 : 0,
                'stats.tensCaptured': teamTens,
                'stats.score': scoreDelta,
              },
            }
          );
        })
      );

      console.log(
        `[Match] Saved multiplayer room ${roomCode} round ${roundNumber} — Winner: Team ${winningTeam} (${winningPlayers.join(' & ')}), reason: ${winReason}`
      );
    }

    entry.matchSaved = true;
    io.to(roomCode).emit('room:updated', serializeRoom(room));
    io.to(roomCode).emit(
      'match:over',
      buildMatchOverPayload({
        room,
        gameState,
        result,
        winningTeam,
        winningPlayers,
        losingPlayers,
        winReason,
        statsSaved: true,
      })
    );
  } catch (err) {
    const roundNumber = room.roundNumber || 1;
    console.error(
      `[Match] Failed to save multiplayer room ${roomCode} round ${roundNumber}:`,
      err
    );

    // Roll back the room lock/score increment if the Match record was never created,
    // so a later round or manual retry is not permanently blocked.
    try {
      const matchExists = await Match.exists({
        roomCode,
        mode: 'multiplayer',
        roundNumber,
      });
      if (!matchExists) {
        await Room.updateOne(
          { roomCode, roundNumber, matchSaved: true },
          {
            $set: { matchSaved: false, status: 'finished' },
            $inc: {
              'sessionScores.winsA': winningTeam === 'A' ? -1 : 0,
              'sessionScores.winsB': winningTeam === 'B' ? -1 : 0,
              'sessionScores.mendicotsA':
                winningTeam === 'A' && result.isMendicot ? -1 : 0,
              'sessionScores.mendicotsB':
                winningTeam === 'B' && result.isMendicot ? -1 : 0,
              'sessionScores.tensA': -gameState.scores.tensA,
              'sessionScores.tensB': -gameState.scores.tensB,
            },
          }
        );
      }
    } catch (rollbackErr) {
      console.error(
        `[Match] Failed to roll back multiplayer room ${roomCode} round ${roundNumber}:`,
        rollbackErr
      );
    }

    io.to(roomCode).emit(
      'match:over',
      buildMatchOverPayload({
        room,
        gameState,
        result,
        winningTeam,
        winningPlayers,
        losingPlayers,
        winReason,
        statsSaved: false,
        error: err.message || 'Could not save match stats.',
      })
    );
  }
}

function scheduleServerAutomation(io, roomCode) {
  clearRoomTimers(roomCode);
  const entry = activeGames.get(roomCode);
  if (!entry) return;
  const { room, gameState } = entry;

  if (gameState.phase === 'trick_end') {
    const timer = setTimeout(async () => {
      trickTimers.delete(roomCode);
      const current = activeGames.get(roomCode);
      if (!current || current.gameState.phase !== 'trick_end') return;
      current.gameState = advanceAfterTrick(current.gameState);
      broadcastGameState(io, current.room, current.gameState);
      if (current.gameState.phase === 'finished') {
        await finalizeAndPersistMultiplayerMatch(io, roomCode, current);
      } else {
        scheduleServerAutomation(io, roomCode);
      }
    }, 950);
    trickTimers.set(roomCode, timer);
    return;
  }

  if (gameState.phase === 'playing') {
    const activePlayer = room.players.find((p) => p.seat === gameState.currentTurn);
    if (activePlayer?.isBot) {
      const timer = setTimeout(() => {
        botTimers.delete(roomCode);
        const current = activeGames.get(roomCode);
        if (!current || current.gameState.phase !== 'playing') return;
        const bot = current.room.players.find((p) => p.seat === current.gameState.currentTurn);
        if (!bot?.isBot) return;
        const card = chooseSimpleBotCard(
          current.gameState.hands[bot.seat],
          current.gameState.currentTrick,
          current.gameState.trumpSuit
        );
        try {
          current.gameState = applyMove(current.gameState, bot.seat, card.id);
          broadcastGameState(io, current.room, current.gameState);
          scheduleServerAutomation(io, roomCode);
        } catch {
          // Ignore invalid bot play if state shifted
        }
      }, 650);
      botTimers.set(roomCode, timer);
    }
  }
}

export async function createPrivateRoom({ user, allowBots = false, socketId = null }) {
  const roomCode = await generateUniqueRoomCode();
  const hostId = String(user._id);

  const room = await Room.create({
    roomCode,
    hostId,
    status: 'waiting',
    gameConfig: {
      allowBots: Boolean(allowBots),
      trumpRule: 'cut_hukum',
      scoring: '3_tens_7_tricks',
    },
    players: [
      {
        userId: hostId,
        username: user.username,
        seatIndex: 0,
        seat: seatForIndex(0),
        team: teamForIndex(0),
        isReady: true,
        isBot: false,
        socketId,
      },
    ],
  });

  return serializeRoom(room);
}

export async function joinPrivateRoom({ user, rawCode, socketId = null }) {
  const roomCode = normalizeRoomCode(rawCode);
  if (!/^[A-Z0-9]{6}$/.test(roomCode)) {
    const err = new Error('Please enter a valid 6-character room code.');
    err.status = 400;
    throw err;
  }

  const room = await Room.findOne({ roomCode });
  if (!room) {
    const err = new Error('Room not found');
    err.status = 404;
    throw err;
  }

  const userId = String(user._id);
  const existingPlayer = room.players.find((p) => p.userId === userId);
  if (existingPlayer) {
    existingPlayer.socketId = socketId;
    existingPlayer.username = user.username;
    await room.save();
    return serializeRoom(room);
  }

  if (room.status !== 'waiting') {
    const err = new Error('Game already started');
    err.status = 409;
    throw err;
  }

  const takenSeats = new Set(room.players.map((p) => p.seatIndex));
  if (takenSeats.size >= 4) {
    const err = new Error('Room is full (4/4)');
    err.status = 409;
    throw err;
  }

  let seatIndex = 0;
  for (let i = 0; i < 4; i += 1) {
    if (!takenSeats.has(i)) {
      seatIndex = i;
      break;
    }
  }

  room.players.push({
    userId,
    username: user.username,
    seatIndex,
    seat: seatForIndex(seatIndex),
    team: teamForIndex(seatIndex),
    isReady: false,
    isBot: false,
    socketId,
  });

  await room.save();
  return serializeRoom(room);
}

export function startRoomMatch(io, roomDoc) {
  const takenSeats = new Set(roomDoc.players.map((p) => p.seatIndex));
  let botNum = 1;
  for (let i = 0; i < 4; i += 1) {
    if (!takenSeats.has(i)) {
      const seat = seatForIndex(i);
      roomDoc.players.push({
        userId: `bot-${roomDoc.roomCode}-${seat}`,
        username: `Bot ${botNum}`,
        seatIndex: i,
        seat,
        team: getTeamForSeat(seat),
        isReady: true,
        isBot: true,
        socketId: null,
      });
      botNum += 1;
    }
  }

  const deck = shuffleDeck(createDeck());
  const hands = {
    south: sortHand(deck.slice(0, 13)),
    east: sortHand(deck.slice(13, 26)),
    north: sortHand(deck.slice(26, 39)),
    west: sortHand(deck.slice(39, 52)),
  };
  const startingLeader = SEATS[Math.floor(Math.random() * 4)];
  const gameState = createInitialGameState({ hands, startingLeader });

  activeGames.set(roomDoc.roomCode, {
    room: serializeRoom(roomDoc),
    gameState,
    matchSaved: false,
  });

  // Preserve socketIds in the live cache
  const live = activeGames.get(roomDoc.roomCode);
  live.room.players = roomDoc.players.map((p) => ({
    userId: p.userId,
    username: p.username,
    seatIndex: p.seatIndex,
    seat: p.seat,
    team: p.team,
    isReady: Boolean(p.isReady),
    isBot: Boolean(p.isBot),
    socketId: p.socketId || null,
  }));

  return live;
}

export function handlePlayerCardPlay(io, roomCode, userId, cardId) {
  const entry = activeGames.get(roomCode);
  if (!entry) {
    throw new Error('Active match not found for this room.');
  }
  const player = entry.room.players.find((p) => p.userId === String(userId));
  if (!player) {
    throw new Error('You are not seated in this room.');
  }
  entry.gameState = applyMove(entry.gameState, player.seat, cardId);
  broadcastGameState(io, entry.room, entry.gameState);
  scheduleServerAutomation(io, roomCode);
}

export function getActiveGameForUser(roomCode, userId) {
  const entry = activeGames.get(normalizeRoomCode(roomCode));
  if (!entry) return null;
  return buildGameViewForSeat(entry.room, entry.gameState, userId);
}

export function updatePlayerSocketId(roomCode, userId, socketId) {
  const entry = activeGames.get(roomCode);
  if (!entry) return;
  const p = entry.room.players.find((pl) => pl.userId === String(userId));
  if (p) p.socketId = socketId;
}

export function beginAutomation(io, roomCode) {
  scheduleServerAutomation(io, roomCode);
}

export async function switchPlayerSeat({ roomCode, userId, targetSeatIndex }) {
  const code = normalizeRoomCode(roomCode);
  const room = await Room.findOne({ roomCode: code });
  if (!room) throw new Error('Room not found');
  if (room.status !== 'waiting') throw new Error('Cannot switch teams after the match has started.');

  const player = room.players.find((p) => p.userId === String(userId) && !p.isBot);
  if (!player) throw new Error('You are not seated in this room.');

  let chosenSeat = null;
  if (typeof targetSeatIndex === 'number' && targetSeatIndex >= 0 && targetSeatIndex <= 3) {
    const taken = room.players.some((p) => p.seatIndex === targetSeatIndex);
    if (taken) throw new Error('That seat is already taken.');
    chosenSeat = targetSeatIndex;
  } else {
    const desiredTeam = player.team === 'A' ? 'B' : 'A';
    const candidateSeats = desiredTeam === 'A' ? [0, 2] : [1, 3];
    const takenSet = new Set(room.players.map((p) => p.seatIndex));
    chosenSeat = candidateSeats.find((idx) => !takenSet.has(idx)) ?? null;
    if (chosenSeat === null) {
      throw new Error(`Team ${desiredTeam} is full.`);
    }
  }

  player.seatIndex = chosenSeat;
  player.seat = seatForIndex(chosenSeat);
  player.team = teamForIndex(chosenSeat);
  await room.save();
  return serializeRoom(room);
}

export function deleteActiveGame(roomCode) {
  clearRoomTimers(roomCode);
  activeGames.delete(roomCode);
}
