import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { getCorsOptions } from './config/cors.js';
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
    // server/src -> repo/client/dist (works regardless of process.cwd())
    path.resolve(__dirname, '../../client/dist'),
    path.resolve(process.cwd(), '../client/dist'),
    path.resolve(process.cwd(), 'client/dist'),
  ]),
];

const FOUND_CLIENT_DIST = CANDIDATE_DISTS.find((dir) =>
  fs.existsSync(path.join(dir, 'index.html'))
);
const CLIENT_DIST = FOUND_CLIENT_DIST || CANDIDATE_DISTS[0];
const HAS_CLIENT_BUILD = Boolean(FOUND_CLIENT_DIST);
const INDEX_HTML_PATH = path.join(CLIENT_DIST, 'index.html');

function setNoStore(res) {
  res.set({
    'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
    Pragma: 'no-cache',
    Expires: '0',
  });
}

function isReservedPath(reqPath) {
  return (
    reqPath === '/api' ||
    reqPath.startsWith('/api/') ||
    reqPath === '/socket.io' ||
    reqPath.startsWith('/socket.io/')
  );
}

function isAssetPath(reqPath) {
  return reqPath === '/assets' || reqPath.startsWith('/assets/');
}

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  // Render terminates HTTPS at its reverse proxy; trust one proxy hop so
  // req.protocol / req.ip / secure cookies work correctly.
  app.set('trust proxy', 1);

  app.use(
    helmet({
      contentSecurityPolicy: false,
    })
  );
  app.use(cors(getCorsOptions()));
  app.use(express.json({ limit: '256kb' }));

  // API responses must never be cached by browsers or intermediate proxies.
  app.use('/api', (_req, res, next) => {
    setNoStore(res);
    next();
  });
  app.use('/api', apiLimiter);

  app.use('/api/health', healthRouter);
  app.use('/api/auth', authRouter);
  app.use('/api/matches', matchesRouter);
  app.use('/api/leaderboard', leaderboardRouter);
  app.use('/api/rooms', roomsRouter);

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found' });
  });

  // Serve the built React frontend in production / Render single-service deploys.
  if (HAS_CLIENT_BUILD) {
    console.log(`[Static] Serving React frontend from ${CLIENT_DIST}`);

    // 1) Serve real files (hashed /assets/*, etc.) first.
    app.use(
      express.static(CLIENT_DIST, {
        index: false,
        etag: true,
        setHeaders(res, filePath) {
          const relative = path
            .relative(CLIENT_DIST, filePath)
            .split(path.sep)
            .join('/');

          if (relative === 'index.html' || relative.endsWith('.html')) {
            setNoStore(res);
          } else if (relative.startsWith('assets/')) {
            // Vite output filenames contain content hashes.
            res.set('Cache-Control', 'public, max-age=31536000, immutable');
          } else {
            res.set('Cache-Control', 'public, max-age=3600');
          }
        },
      })
    );

    // 2) SPA fallback only for browser navigation routes.
    //    Never return index.html for /api, /socket.io, /assets/*, or any
    //    request that looks like a static file (contains an extension).
    app.use((req, res, next) => {
      if (req.method !== 'GET' && req.method !== 'HEAD') return next();

      const reqPath = req.path;
      if (
        isReservedPath(reqPath) ||
        isAssetPath(reqPath) ||
        path.extname(reqPath)
      ) {
        return res.status(404).type('text/plain').send('Not found');
      }

      const accept = req.headers.accept || '';
      if (accept && !accept.includes('text/html') && !accept.includes('*/*')) {
        return res.status(404).type('text/plain').send('Not found');
      }

      setNoStore(res);
      return res.sendFile(INDEX_HTML_PATH, (err) => {
        if (err) next(err);
      });
    });

    // Any request that was not a file or SPA navigation is a 404.
    app.use((_req, res) => {
      res.status(404).type('text/plain').send('Not found');
    });
  } else {
    console.warn(
      `[Static] client/dist/index.html not found (checked: ${CANDIDATE_DISTS.join(', ')}). Run the client build before starting.`
    );
    app.get('/', (_req, res) => {
      setNoStore(res);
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
