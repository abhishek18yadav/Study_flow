import { Router } from 'express';
import {
  uploadMaterial,
  listMaterials,
  getMaterial,
  deleteMaterial,
  getFlashcards,
  getQuizzes,
} from '../controllers/materialController.js';
import { protect } from '../middleware/auth.js';
import { uploadSingle } from '../middleware/upload.js';
import { requireDb } from '../config/db.js';

const router = Router();
router.use(protect, requireDb);

router.post('/upload', uploadSingle, uploadMaterial);
router.get('/', listMaterials);
router.get('/:id', getMaterial);
router.delete('/:id', deleteMaterial);
router.get('/:id/flashcards', getFlashcards);
router.get('/:id/quizzes', getQuizzes);

export default router;
