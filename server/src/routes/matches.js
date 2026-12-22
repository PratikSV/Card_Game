import { Router } from 'express';
import { z } from 'zod';
import { Match } from '../models/Match.js';
import { User } from '../models/User.js';
import { requireAuth } from '../middleware/auth.js';
import { replayMatch } from '../game/engine.js';

const router = Router();

const seatEnum = z.enum(['south', 'east', 'north', 'west']);

const saveMatchSchema = z.object({
  clientMatchId: z.string().trim().min(6).max(128),
  mode: z.literal('solo'),
  startingLeader: seatEnum,
  deal: z.object({
    south: z.array(z.string()).length(13),
    east: z.array(z.string()).length(13),
    north: z.array(z.string()).length(13),
    west: z.array(z.string()).length(13),
  }),
  moves: z
    .array(
      z.object({
        seat: seatEnum,
        cardId: z.string().trim().min(2).max(3),
      })
    )
    .length(52),
});

router.post('/', requireAuth, async (req, res, next) => {
  try {
    const parsed = saveMatchSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Invalid match payload',
      });
    }

    const { clientMatchId, mode, deal, startingLeader, moves } = parsed.data;

    // Duplicate save check (also guarded by the unique index below)
    const existing = await Match.findOne({ userId: req.user._id, clientMatchId });
    if (existing) {
      return res.status(409).json({
        error: 'This match has already been saved.',
        match: existing,
        updatedStats: req.user.stats || null,
        user: req.user.toPublicJSON(),
      });
    }

    // Never trust client result — replay every move on the server
    const replay = replayMatch({ deal, startingLeader, moves });
    if (!replay.valid) {
      console.warn(
        `[Match] Rejected solo match for user=${req.user.username} (${req.user._id}): ${replay.error}`
      );
      return res.status(400).json({
        error: `Match verification failed: ${replay.error}`,
      });
    }

    const winReason = replay.result.isMendicot
      ? 'MENDICOT (COAT)'
      : replay.scores.tensA >= 3 || replay.scores.tensB >= 3
      ? 'TENS'
      : 'TRICKS';

    const match = await Match.create({
      userId: req.user._id,
      clientMatchId,
      mode,
      startingLeader,
      deal,
      moves,
      players: [
        { userId: String(req.user._id), username: req.user.username, seat: 'south', team: 'A', isBot: false },
        { userId: null, username: 'Bot 1', seat: 'east', team: 'B', isBot: true },
        { userId: null, username: 'Bot 2', seat: 'north', team: 'A', isBot: true },
        { userId: null, username: 'Bot 3', seat: 'west', team: 'B', isBot: true },
      ],
      winner: replay.result.winner,
      winReason,
      isMendicot: replay.result.isMendicot,
      trumpSuit: replay.trumpSuit,
      scores: replay.scores,
      completedAt: new Date(),
    });

    // Update authenticated user's stats (Solo player is always South -> Team A; NO cold penalty on loss!)
    const userWon = replay.result.winner === 'A';
    const userMendicot = userWon && replay.result.isMendicot;
    const scoreDelta = userMendicot ? 25 : userWon ? 10 : 0;

    // Update stats atomically in one $inc operation. If the user update fails,
    // remove the just-created Match so a retry is not blocked by the duplicate
    // guard and stats/history cannot get out of sync.
    let updatedUser;
    try {
      updatedUser = await User.findByIdAndUpdate(
        req.user._id,
        {
          $inc: {
            'stats.played': 1,
            'stats.wins': userWon ? 1 : 0,
            'stats.losses': userWon ? 0 : 1,
            'stats.mendicots': userMendicot ? 1 : 0,
            'stats.tensCaptured': replay.scores.tensA,
            'stats.score': scoreDelta,
          },
        },
        { new: true }
      );
    } catch (err) {
      await Match.deleteOne({ _id: match._id }).catch(() => {});
      throw err;
    }

    if (!updatedUser) {
      await Match.deleteOne({ _id: match._id }).catch(() => {});
      const err = new Error('User account not found while saving match stats');
      err.status = 404;
      throw err;
    }

    console.log(
      `[Match] Saved solo match for user=${req.user.username} (${req.user._id}) — winner=Team ${replay.result.winner}, mendicot=${userMendicot}, wins=${updatedUser?.stats?.wins ?? 0}, score=${updatedUser?.stats?.score ?? 0}`
    );

    return res.status(201).json({
      match,
      verifiedResult: replay.result,
      updatedStats: updatedUser?.stats || null,
      user: updatedUser ? updatedUser.toPublicJSON() : null,
    });
  } catch (err) {
    if (err?.code === 11000) {
      return res.status(409).json({ error: 'This match has already been saved.' });
    }
    console.error(`[Match] Failed to save solo match for user=${req.user?._id}:`, err);
    return next(err);
  }
});

router.get('/', requireAuth, async (req, res, next) => {
  res.set({
    'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
    Pragma: 'no-cache',
    Expires: '0',
  });
  try {
    const uidStr = String(req.user._id);
    const docs = await Match.find({
      $or: [{ userId: req.user._id }, { 'players.userId': uidStr }],
    })
      .sort({ completedAt: -1, createdAt: -1 })
      .limit(25)
      .select('-deal -moves')
      .lean();

    const matches = docs.map((m) => {
      let userTeam = 'A';
      if (m.mode === 'multiplayer' && Array.isArray(m.players)) {
        const me = m.players.find((p) => p.userId === uidStr);
        if (me) userTeam = me.team;
      }
      return {
        ...m,
        userTeam,
        didWin: m.winner === userTeam,
      };
    });

    return res.json({ matches });
  } catch (err) {
    return next(err);
  }
});

export default router;
