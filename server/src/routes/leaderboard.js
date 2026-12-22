import { Router } from 'express';
import { User } from '../models/User.js';

const router = Router();

router.get('/', async (_req, res, next) => {
  res.set({
    'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
    Pragma: 'no-cache',
    Expires: '0',
  });

  try {
    const users = await User.find({ 'stats.played': { $gt: 0 } })
      .sort({
        'stats.wins': -1,
        'stats.mendicots': -1,
        'stats.score': -1,
        'stats.tensCaptured': -1,
      })
      .limit(25)
      .select('username stats createdAt');

    const leaderboard = users.map((u) => ({
      id: u._id,
      username: u.username,
      stats: {
        played: u.stats?.played ?? 0,
        wins: u.stats?.wins ?? 0,
        losses: u.stats?.losses ?? 0,
        mendicots: u.stats?.mendicots ?? 0,
        tensCaptured: u.stats?.tensCaptured ?? 0,
        score: u.stats?.score ?? 0,
      },
    }));

    return res.json({
      note: 'Leaderboard is for casual play only. Deals originate on the client.',
      leaderboard,
    });
  } catch (err) {
    console.error('[Leaderboard] Failed to fetch leaderboard:', err.message);
    return next(err);
  }
});

export default router;
