import { Router } from 'express';
import { User } from '../models/User.js';

const router = Router();

router.get('/', async (_req, res, next) => {
  try {
    const users = await User.find({ 'stats.played': { $gt: 0 } })
      .sort({ 'stats.wins': -1, 'stats.mendicots': -1, 'stats.tensCaptured': -1 })
      .limit(25)
      .select('username stats createdAt');

    const leaderboard = users.map((u) => ({
      id: u._id,
      username: u.username,
      stats: u.stats,
    }));

    res.json({
      note: 'Leaderboard is for casual play only. Deals originate on the client.',
      leaderboard,
    });
  } catch (err) {
    next(err);
  }
});

export default router;
