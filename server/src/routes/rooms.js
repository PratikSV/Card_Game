import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

// Protected placeholder endpoint for Play with Friends lobbies
router.post('/', requireAuth, (req, res) => {
  return res.status(501).json({
    ok: false,
    error: 'Play with Friends lobbies are coming soon.',
    user: req.user.username,
  });
});

router.get('/', requireAuth, (_req, res) => {
  return res.json({
    ok: true,
    rooms: [],
    message: 'Play with Friends lobbies are coming soon.',
  });
});

export default router;
