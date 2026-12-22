import 'dotenv/config';
import { connectDB } from './config/db.js';
import { createApp } from './app.js';

const PORT = Number(process.env.PORT) || 5000;

async function start() {
  if (!process.env.JWT_SECRET) {
    console.warn('Warning: JWT_SECRET is not set. Set it in server/.env before running in production.');
  }

  const mongoUri = process.env.MONGODB_URI || process.env.MONGO_URI;
  await connectDB(mongoUri);

  const app = createApp();
  app.listen(PORT, () => {
    console.log(`Mendicot server listening on http://localhost:${PORT}`);
  });
}

start().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
