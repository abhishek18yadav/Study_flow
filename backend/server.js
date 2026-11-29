import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';

import { connectDB, isDbConnected } from './config/db.js';
import { configureCloudinary, isCloudinaryConfigured } from './config/cloudinary.js';
import { isAIConfigured } from './services/aiService.js';
import { LOCAL_UPLOAD_DIR } from './services/storageService.js';
import authRoutes from './routes/authRoutes.js';
import materialRoutes from './routes/materialRoutes.js';
import { quizRouter, attemptRouter } from './routes/quizRoutes.js';
import { notFound, errorHandler } from './middleware/error.js';

const app = express();
const PORT = Number(process.env.PORT) || 5000;

// CLIENT_URL may hold a comma-separated list of allowed frontend origins.
const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

app.set('trust proxy', 1);
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(
  cors({
    origin: (origin, cb) => cb(null, !origin || allowedOrigins.includes(origin)),
    credentials: true,
  }),
);
app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());

app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    database: isDbConnected() ? 'connected' : 'disconnected',
    storage: isCloudinaryConfigured() ? 'cloudinary' : 'local',
    ai: isAIConfigured() ? 'llm' : 'rule-based',
  });
});

// Local-storage fallback for uploads when Cloudinary is not configured.
app.use('/api/uploads', express.static(LOCAL_UPLOAD_DIR, { maxAge: '1d' }));

app.use('/api/auth', authRoutes);
app.use('/api/materials', materialRoutes);
app.use('/api/quizzes', quizRouter);
app.use('/api/attempts', attemptRouter);

app.use(notFound);
app.use(errorHandler);

configureCloudinary();


app.listen(PORT, async () => {
  console.log(`[server] Connecting to MongoDB at ${process.env.MONGODB_URI}...`);
  await connectDB(process.env.MONGODB_URI);
  console.log(`[server] StudyFlow API listening on http://localhost:${PORT}`);
  console.log(`[server] AI mode: ${isAIConfigured() ? 'LLM' : 'rule-based fallback (set AI_API_KEY to enable)'}`);
});
