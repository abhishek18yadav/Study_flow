import { Router } from 'express';
import { signup, signin, logout, me } from '../controllers/authController.js';
import { protect } from '../middleware/auth.js';
import { requireDb } from '../config/db.js';

const router = Router();

router.post('/signup', requireDb, signup);
router.post('/signin', requireDb, signin);
router.post('/logout', logout);
router.get('/me', protect, requireDb, me);

export default router;
