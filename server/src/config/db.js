import mongoose from 'mongoose';

const READY_STATES = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
};

export function getDBStatus() {
  return READY_STATES[mongoose.connection.readyState] || 'disconnected';
}

export async function connectDB(uri) {
  if (!uri) {
    throw new Error('MONGODB_URI (or MONGO_URI) is not set in environment variables');
  }

  mongoose.connection.on('error', (err) => {
    console.error('[MongoDB] Connection error:', err.message);
  });

  mongoose.connection.on('disconnected', () => {
    console.warn('[MongoDB] Disconnected from database');
  });

  try {
    const conn = await mongoose.connect(uri);
    console.log(
      `[MongoDB] Connected successfully — host: ${conn.connection.host}, database: ${conn.connection.name}`
    );
    return conn;
  } catch (err) {
    console.error(`[MongoDB] Failed to connect: ${err.message}`);
    throw err;
  }
}
