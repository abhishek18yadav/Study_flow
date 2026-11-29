import { Router } from 'express';
import { getQuiz, submitAttempt, getAttempt } from '../controllers/quizController.js';
import { protect } from '../middleware/auth.js';
import { requireDb } from '../config/db.js';

export const quizRouter = Router();
quizRouter.use(protect, requireDb);
quizRouter.get('/:id', getQuiz);
quizRouter.post('/:id/attempt', submitAttempt);

export const attemptRouter = Router();
attemptRouter.use(protect, requireDb);
attemptRouter.get('/:id', getAttempt);
