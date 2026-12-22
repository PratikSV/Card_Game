import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import healthRouter from './routes/health.js';
import authRouter from './routes/auth.js';
import matchesRouter from './routes/matches.js';
import leaderboardRouter from './routes/leaderboard.js';
import roomsRouter from './routes/rooms.js';
import { apiLimiter } from './middleware/rateLimiters.js';
import { errorHandler } from './middleware/errorHandler.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const CANDIDATE_DISTS = [
  ...new Set([
    path.resolve(__dirname, '../../client/dist'),
    path.resolve(process.cwd(), '../client/dist'),
    path.resolve(process.cwd(), 'client/dist'),
  ]),
];
const CLIENT_DIST = CANDIDATE_DISTS.find((dir) => fs.existsSync(path.join(dir, 'index.html'))) || CANDIDATE_DISTS[0];
const HAS_CLIENT_BUILD = fs.existsSync(path.join(CLIENT_DIST, 'index.html'));

export function createApp() {
  const app = express();

  app.use(
    helmet({
      contentSecurityPolicy: false,
    })
  );
  app.use(
    cors({
      origin: process.env.CLIENT_ORIGIN
        ? process.env.CLIENT_ORIGIN.split(',').map((o) => o.trim())
        : true,
      credentials: true,
    })
  );
  app.use(express.json({ limit: '256kb' }));
  app.use('/api', apiLimiter);

  app.use('/api/health', healthRouter);
  app.use('/api/auth', authRouter);
  app.use('/api/matches', matchesRouter);
  app.use('/api/leaderboard', leaderboardRouter);
  app.use('/api/rooms', roomsRouter);

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found' });
  });

  // Serve built React frontend in production / Render single-service deployment
  if (HAS_CLIENT_BUILD) {
    console.log(`[Static] Serving React frontend from ${CLIENT_DIST}`);
    app.use(express.static(CLIENT_DIST));

    // Express 4 & 5 safe SPA fallback for React Router routes
    app.use((req, res, next) => {
      if (req.method !== 'GET') return next();
      if (req.path.startsWith('/api') || req.path.startsWith('/socket.io')) return next();
      return res.sendFile(path.join(CLIENT_DIST, 'index.html'));
    });
  } else {
    console.warn(
      `[Static] client/dist/index.html not found (checked: ${CANDIDATE_DISTS.join(', ')}). Run the client build before starting.`
    );
    app.get('/', (_req, res) => {
      res.json({
        ok: true,
        service: 'mendicot-server',
        message: 'API is running. Build client/dist to serve the frontend here.',
      });
    });
  }

  app.use(errorHandler);
  return app;
}
