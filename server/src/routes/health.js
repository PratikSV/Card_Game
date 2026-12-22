import { Router } from 'express';
import mongoose from 'mongoose';
import { getDBStatus } from '../config/db.js';

const router = Router();

router.get('/', (_req, res) => {
  const dbStatus = getDBStatus();
  const isConnected = mongoose.connection.readyState === 1;

  res.status(isConnected ? 200 : 503).json({
    ok: isConnected,
    service: 'mendicot-server',
    database: {
      status: dbStatus,
      readyState: mongoose.connection.readyState,
      name: isConnected ? mongoose.connection.name : null,
      host: isConnected ? mongoose.connection.host : null,
    },
    timestamp: new Date().toISOString(),
  });
});

export default router;
