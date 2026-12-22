import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { User } from '../models/User.js';
import { Match } from '../models/Match.js';
import { requireAuth, signToken } from '../middleware/auth.js';
import { authLimiter } from '../middleware/rateLimiters.js';

const router = Router();

const registerSchema = z.object({
  username: z
    .string()
    .trim()
    .min(3, 'Username must be at least 3 characters')
    .max(24, 'Username must be at most 24 characters')
    .regex(/^[a-zA-Z0-9_ -]+$/, 'Username can only contain letters, numbers, spaces, _ and -'),
  email: z.string().trim().email('Please provide a valid email').toLowerCase(),
  password: z.string().min(8, 'Password must be at least 8 characters').max(128),
  termsAccepted: z.literal(true, {
    errorMap: () => ({ message: 'You must accept the Terms and Conditions' }),
  }),
  termsVersion: z.string().trim().min(1).max(20).optional(),
});

const loginSchema = z.object({
  email: z.string().trim().email('Please provide a valid email').toLowerCase(),
  password: z.string().min(1, 'Password is required'),
});

router.post('/register', authLimiter, async (req, res, next) => {
  try {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Invalid registration data',
      });
    }

    const { username, email, password, termsVersion } = parsed.data;

    const existing = await User.findOne({
      $or: [{ email }, { username }],
    });
    if (existing) {
      const conflictField = existing.email === email ? 'Email' : 'Username';
      return res.status(409).json({ error: `${conflictField} is already registered` });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const acceptedVersion = termsVersion || process.env.TERMS_VERSION || '1.0';

    const user = await User.create({
      username,
      email,
      passwordHash,
      termsAcceptedVersion: acceptedVersion,
      termsAcceptedAt: new Date(),
    });

    const token = signToken(user._id);
    return res.status(201).json({ token, user: user.toPublicJSON() });
  } catch (err) {
    return next(err);
  }
});

router.post('/login', authLimiter, async (req, res, next) => {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Invalid login credentials',
      });
    }

    const { email, password } = parsed.data;
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const match = await bcrypt.compare(password, user.passwordHash);
    if (!match) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const token = signToken(user._id);
    return res.json({ token, user: user.toPublicJSON() });
  } catch (err) {
    return next(err);
  }
});

router.get('/me', requireAuth, async (req, res) => {
  res.set({
    'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
    Pragma: 'no-cache',
    Expires: '0',
  });
  res.json({ user: req.user.toPublicJSON() });
});

router.delete('/me', requireAuth, async (req, res, next) => {
  try {
    const userId = req.user._id;
    await Match.deleteMany({
      $or: [{ userId }, { 'players.userId': String(userId) }],
    });
    await User.deleteOne({ _id: userId });
    return res.json({ ok: true, message: 'Account and all associated data deleted.' });
  } catch (err) {
    return next(err);
  }
});

export default router;
