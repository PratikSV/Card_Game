import jwt from 'jsonwebtoken';
import { User } from '../models/User.js';
import { Room } from '../models/Room.js';
import {
  createPrivateRoom,
  joinPrivateRoom,
  normalizeRoomCode,
  serializeRoom,
  startRoomMatch,
  broadcastGameState,
  handlePlayerCardPlay,
  getActiveGameForUser,
  updatePlayerSocketId,
  beginAutomation,
  deleteActiveGame,
  switchPlayerSeat,
} from './roomManager.js';

export function attachRoomSocket(io) {
  // Authenticate every Socket.IO connection via JWT token
  io.use(async (socket, next) => {
    try {
      const token =
        socket.handshake.auth?.token ||
        (socket.handshake.headers?.authorization || '').replace(/^Bearer\s+/i, '').trim();

      if (!token) {
        return next(new Error('Authentication required'));
      }
      const payload = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(payload.sub);
      if (!user) {
        return next(new Error('Invalid authentication token'));
      }
      socket.user = user;
      return next();
    } catch {
      return next(new Error('Invalid or expired token'));
    }
  });

  io.on('connection', (socket) => {
    const userId = String(socket.user._id);
    const username = socket.user.username;

    socket.on('room:create', async (payload = {}, ack) => {
      try {
        const room = await createPrivateRoom({
          user: socket.user,
          allowBots: Boolean(payload.allowBots),
          socketId: socket.id,
        });
        socket.join(room.roomCode);
        socket.data.roomCode = room.roomCode;
        if (typeof ack === 'function') ack({ ok: true, room });
      } catch (err) {
        console.error('[Socket] room:create failed:', err);
        if (typeof ack === 'function') {
          ack({ ok: false, error: err.message || 'Could not create room.' });
        }
      }
    });

    socket.on('room:join', async (payload = {}, ack) => {
      try {
        const room = await joinPrivateRoom({
          user: socket.user,
          rawCode: payload.roomCode || payload.code,
          socketId: socket.id,
        });
        socket.join(room.roomCode);
        socket.data.roomCode = room.roomCode;
        updatePlayerSocketId(room.roomCode, userId, socket.id);

        io.to(room.roomCode).emit('room:updated', room);
        const gameView = room.status === 'playing' ? getActiveGameForUser(room.roomCode, userId) : null;
        if (gameView) {
          socket.emit('game:state', gameView);
        }
        if (typeof ack === 'function') ack({ ok: true, room, gameState: gameView });
      } catch (err) {
        console.error('[Socket] room:join failed:', err);
        if (typeof ack === 'function') {
          ack({ ok: false, error: err.message || 'Could not join room.' });
        }
      }
    });

    socket.on('room:toggle-ready', async (payload = {}, ack) => {
      try {
        const roomCode = normalizeRoomCode(payload.roomCode || socket.data.roomCode);
        const room = await Room.findOne({ roomCode });
        if (!room) throw new Error('Room not found');
        if (room.status !== 'waiting') throw new Error('Game already started');

        const player = room.players.find((p) => p.userId === userId);
        if (!player) throw new Error('You are not in this room.');

        player.isReady = !player.isReady;
        await room.save();

        const serialized = serializeRoom(room);
        io.to(roomCode).emit('room:updated', serialized);
        if (typeof ack === 'function') ack({ ok: true, room: serialized });
      } catch (err) {
        if (typeof ack === 'function') ack({ ok: false, error: err.message });
      }
    });

    socket.on('room:toggle-bots', async (payload = {}, ack) => {
      try {
        const roomCode = normalizeRoomCode(payload.roomCode || socket.data.roomCode);
        const room = await Room.findOne({ roomCode });
        if (!room) throw new Error('Room not found');
        if (room.hostId !== userId) throw new Error('Only the host can change room settings.');
        if (room.status !== 'waiting') throw new Error('Game already started');

        room.gameConfig.allowBots =
          typeof payload.allowBots === 'boolean'
            ? payload.allowBots
            : !room.gameConfig.allowBots;
        await room.save();

        const serialized = serializeRoom(room);
        io.to(roomCode).emit('room:updated', serialized);
        if (typeof ack === 'function') ack({ ok: true, room: serialized });
      } catch (err) {
        if (typeof ack === 'function') ack({ ok: false, error: err.message });
      }
    });

    socket.on('room:switch-team', async (payload = {}, ack) => {
      try {
        const roomCode = normalizeRoomCode(payload.roomCode || socket.data.roomCode);
        const updated = await switchPlayerSeat({
          roomCode,
          userId,
          targetSeatIndex: payload.targetSeatIndex,
        });
        io.to(roomCode).emit('room:updated', updated);
        if (typeof ack === 'function') ack({ ok: true, room: updated });
      } catch (err) {
        if (typeof ack === 'function') ack({ ok: false, error: err.message });
      }
    });

    socket.on('room:next-round', async (payload = {}, ack) => {
      try {
        const roomCode = normalizeRoomCode(payload.roomCode || socket.data.roomCode);
        const room = await Room.findOne({ roomCode });
        if (!room) throw new Error('Room not found');
        if (room.hostId !== userId) throw new Error('Only the host can start the next round.');
        if (room.status !== 'finished') throw new Error('Current round is still in progress.');

        room.roundNumber = (room.roundNumber || 1) + 1;
        room.matchSaved = false;
        room.status = 'playing';

        // Re-deal fresh round preserving roomCode, players, teams, and sessionScores
        const live = startRoomMatch(io, room);
        await room.save();

        const serialized = serializeRoom(room);
        io.to(roomCode).emit('room:updated', serialized);
        io.to(roomCode).emit('room:started', { room: serialized });
        broadcastGameState(io, live.room, live.gameState);
        beginAutomation(io, roomCode);

        if (typeof ack === 'function') ack({ ok: true, room: serialized });
      } catch (err) {
        if (typeof ack === 'function') ack({ ok: false, error: err.message });
      }
    });

    socket.on('room:start', async (payload = {}, ack) => {
      try {
        const roomCode = normalizeRoomCode(payload.roomCode || socket.data.roomCode);
        const room = await Room.findOne({ roomCode });
        if (!room) throw new Error('Room not found');
        if (room.hostId !== userId) throw new Error('Only the host can start the match.');
        if (room.status !== 'waiting') throw new Error('Game already started');

        const allowBots = Boolean(room.gameConfig?.allowBots);
        const humanPlayers = room.players.filter((p) => !p.isBot);

        if (!allowBots && humanPlayers.length < 4) {
          throw new Error('Wait for 4/4 players or enable "Fill Empty Seats with Bots".');
        }
        const allHumansReady = humanPlayers.every((p) => p.isReady || p.userId === room.hostId);
        if (!allHumansReady) {
          throw new Error('All players must be ready before starting.');
        }

        room.status = 'playing';
        const live = startRoomMatch(io, room);
        await room.save();

        const serialized = serializeRoom(room);
        io.to(roomCode).emit('room:updated', serialized);
        io.to(roomCode).emit('room:started', { room: serialized });
        broadcastGameState(io, live.room, live.gameState);
        beginAutomation(io, roomCode);

        if (typeof ack === 'function') ack({ ok: true, room: serialized });
      } catch (err) {
        if (typeof ack === 'function') ack({ ok: false, error: err.message });
      }
    });

    socket.on('game:play-card', (payload = {}, ack) => {
      try {
        const roomCode = normalizeRoomCode(payload.roomCode || socket.data.roomCode);
        handlePlayerCardPlay(io, roomCode, userId, payload.cardId);
        if (typeof ack === 'function') ack({ ok: true });
      } catch (err) {
        if (typeof ack === 'function') ack({ ok: false, error: err.message });
      }
    });

    socket.on('room:leave', async (payload = {}, ack) => {
      try {
        const roomCode = normalizeRoomCode(payload.roomCode || socket.data.roomCode);
        if (roomCode) {
          await leaveRoomAndNotify(io, socket, roomCode, userId, username);
        }
        if (typeof ack === 'function') ack({ ok: true });
      } catch (err) {
        if (typeof ack === 'function') ack({ ok: false, error: err.message });
      }
    });

    socket.on('disconnect', async () => {
      const roomCode = socket.data.roomCode;
      if (!roomCode) return;
      try {
        const room = await Room.findOne({ roomCode });
        if (!room) return;
        const player = room.players.find((p) => p.userId === userId);
        if (!player) return;
        // Clear socketId on disconnect; only auto-remove if still waiting
        if (room.status === 'waiting') {
          await leaveRoomAndNotify(io, socket, roomCode, userId, username);
        } else {
          player.socketId = null;
          await room.save();
          updatePlayerSocketId(roomCode, userId, null);
        }
      } catch {
        // Ignore cleanup errors on disconnect
      }
    });
  });
}

async function leaveRoomAndNotify(io, socket, roomCode, userId) {
  socket.leave(roomCode);
  socket.data.roomCode = null;

  const room = await Room.findOne({ roomCode });
  if (!room) return;

  const remaining = room.players.filter((p) => p.userId !== userId && !p.isBot);
  if (remaining.length === 0) {
    await Room.deleteOne({ roomCode });
    deleteActiveGame(roomCode);
    return;
  }

  room.players = room.players.filter((p) => p.userId !== userId);
  if (room.hostId === userId) {
    const nextHost = room.players.find((p) => !p.isBot);
    if (nextHost) {
      room.hostId = nextHost.userId;
      nextHost.isReady = true;
    }
  }
  await room.save();
  io.to(roomCode).emit('room:updated', serializeRoom(room));
}
