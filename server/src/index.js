import 'dotenv/config';
import http from 'http';
import { Server } from 'socket.io';
import { connectDB } from './config/db.js';
import { createApp } from './app.js';
import { attachRoomSocket } from './socket/roomSocket.js';

const PORT = Number(process.env.PORT) || 5000;

async function start() {
  if (!process.env.JWT_SECRET) {
    console.warn('Warning: JWT_SECRET is not set. Set it in server/.env before running in production.');
  }

  const mongoUri = process.env.MONGODB_URI || process.env.MONGO_URI;
  await connectDB(mongoUri);

  const app = createApp();
  const server = http.createServer(app);

  const allowedOrigins = process.env.CLIENT_ORIGIN
    ? process.env.CLIENT_ORIGIN.split(',').map((o) => o.trim())
    : true;

  const io = new Server(server, {
    cors: {
      origin: allowedOrigins,
      credentials: true,
    },
  });

  attachRoomSocket(io);

  server.listen(PORT, () => {
    console.log(`Mendicot server listening on http://localhost:${PORT} (Socket.IO enabled)`);
  });
}

start().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
