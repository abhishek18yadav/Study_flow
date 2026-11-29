import mongoose from 'mongoose';

/**
 * Connects to MongoDB. Returns true on success.
 * The server keeps running without a database so /api/health still responds,
 * but data routes answer 503 until a connection exists (see requireDb).
 */
export async function connectDB(uri) {
  if (!uri) {
    console.warn('[db] MONGODB_URI is not set. Data routes will return 503 until it is configured.');
    return false;
  }

  console.log('[db] Connecting to MongoDB...');
  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
    console.log(`[db] Connected to MongoDB (${mongoose.connection.name})`);
    return true;
  } catch (error) {
    console.error('[db] MongoDB connection failed:', error.message);
    return false;
  }
}

export function isDbConnected() {
  return mongoose.connection.readyState === 1;
}

/** Express middleware: fail fast instead of letting Mongoose buffer queries forever. */
export function requireDb(_req, res, next) {
  if (isDbConnected()) return next();
  return res.status(503).json({
    message: 'Database is not connected. Set MONGODB_URI in backend/.env and restart the server.',
  });
}
