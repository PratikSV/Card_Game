import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { Room } from '../models/Room.js';
import {
  createPrivateRoom,
  joinPrivateRoom,
  normalizeRoomCode,
  serializeRoom,
} from '../socket/roomManager.js';

const router = Router();

router.post('/', requireAuth, async (req, res, next) => {
  try {
    const allowBots = Boolean(req.body?.allowBots);
    const room = await createPrivateRoom({
      user: req.user,
      allowBots,
      socketId: null,
    });
    return res.status(201).json({ ok: true, room });
  } catch (err) {
    return next(err);
  }
});

router.post('/:code/join', requireAuth, async (req, res, next) => {
  try {
    const room = await joinPrivateRoom({
      user: req.user,
      rawCode: req.params.code,
      socketId: null,
    });
    return res.json({ ok: true, room });
  } catch (err) {
    if (err.status) {
      return res.status(err.status).json({ ok: false, error: err.message });
    }
    return next(err);
  }
});

router.get('/:code', requireAuth, async (req, res, next) => {
  try {
    const roomCode = normalizeRoomCode(req.params.code);
    const room = await Room.findOne({ roomCode });
    if (!room) {
      return res.status(404).json({ ok: false, error: 'Room not found' });
    }
    return res.json({ ok: true, room: serializeRoom(room) });
  } catch (err) {
    return next(err);
  }
});

export default router;
