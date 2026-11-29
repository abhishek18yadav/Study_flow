import mongoose from 'mongoose';
import Material from '../models/Material.js';
import Flashcard from '../models/Flashcard.js';
import Quiz from '../models/Quiz.js';
import QuizAttempt from '../models/QuizAttempt.js';
import { ALLOWED_MIME_TYPES } from '../middleware/upload.js';
import { httpError } from '../middleware/error.js';
import { uploadFile, deleteFile } from '../services/storageService.js';
import { extractLines } from '../services/extractor.js';
import { segmentTopics } from '../services/topicParser.js';
import { extractKeywords } from '../services/fallbackGenerator.js';
import { generateStudySet, extractTopicsFromImage } from '../services/aiService.js';

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Loads a material and verifies it belongs to the signed-in user. */
async function findOwnedMaterial(id, userId) {
  if (!mongoose.isValidObjectId(id)) throw httpError(404, 'Material not found.');
  const material = await Material.findOne({ _id: id, userId });
  if (!material) throw httpError(404, 'Material not found.');
  return material;
}

/** Runs async work over items with limited parallelism (keeps AI rate limits happy). */
async function mapWithConcurrency(items, limit, worker) {
  const results = new Array(items.length);
  let next = 0;
  const runners = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (next < items.length) {
      const index = next;
      next += 1;
      results[index] = await worker(items[index], index);
    }
  });
  await Promise.all(runners);
  return results;
}

/** POST /api/materials/upload  (multipart: file, optional title) */
export async function uploadMaterial(req, res) {
  const file = req.file;
  if (!file) throw httpError(400, 'Please choose a file to upload.');

  const fileType = ALLOWED_MIME_TYPES[file.mimetype];
  const baseName = file.originalname.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim();
  const title = String(req.body?.title ?? '').trim().slice(0, 140) || baseName || 'Untitled material';

  // 1. Extract text (with font sizes) and split into topics.
  let topics = [];
  try {
    const lines = await extractLines(file.buffer, fileType);
    topics = segmentTopics(lines, title);
  } catch (error) {
    console.warn('[upload] Text extraction failed:', error.message);
  }
  if (!topics.length && fileType === 'image') topics = await extractTopicsFromImage(file.buffer, file.mimetype);
  if (!topics.length) {
    throw httpError(422, 'We could not read any text in this file. Try a clearer image or a text-based PDF/DOCX.');
  }

  // 2. Store the original file.
  const stored = await uploadFile(file.buffer, file);
  const material = await Material.create({
    userId: req.userId,
    title,
    cloudinaryUrl: stored.url,
    publicId: stored.publicId,
    resourceType: stored.resourceType,
    fileType,
  });

  try {
    // 3. Generate a flashcard + a 10-question quiz per topic.
    const keywordPool = extractKeywords(topics.map((t) => t.content).join(' ')).slice(0, 40);
    const studySets = await mapWithConcurrency(topics, 3, (topic) => generateStudySet(topic, { keywordPool }));

    const flashcards = await Flashcard.insertMany(
      topics.map((topic, index) => ({
        materialId: material._id,
        topicTitle: topic.title,
        keyPoints: studySets[index].keyPoints,
        example: studySets[index].example,
        order: index,
      })),
    );

    await Quiz.insertMany(
      flashcards.map((card, index) => ({
        materialId: material._id,
        topicId: card._id,
        topicTitle: card.topicTitle,
        questions: studySets[index].questions,
      })),
    );

    res.status(201).json({ material, topicCount: flashcards.length });
  } catch (error) {
    // Roll back so a failed generation does not leave a half-built material behind.
    await Promise.all([
      Flashcard.deleteMany({ materialId: material._id }),
      Quiz.deleteMany({ materialId: material._id }),
      material.deleteOne(),
      deleteFile(stored.publicId, stored.resourceType),
    ]);
    throw error;
  }
}

/** GET /api/materials?search=  — newest first, with topic counts. */
export async function listMaterials(req, res) {
  const search = String(req.query.search ?? '').trim().slice(0, 100);
  const userId = new mongoose.Types.ObjectId(req.userId);

  let filter = { userId };
  if (search) {
    const regex = new RegExp(escapeRegex(search), 'i');
    const matchingTopics = await Flashcard.distinct('materialId', { topicTitle: regex });
    filter = { userId, $or: [{ title: regex }, { _id: { $in: matchingTopics } }] };
  }

  const materials = await Material.find(filter).sort({ createdAt: -1 }).lean();
  const ids = materials.map((m) => m._id);

  const [cards, quizzes] = await Promise.all([
    Flashcard.find({ materialId: { $in: ids } }, { materialId: 1, topicTitle: 1, order: 1 }).sort({ order: 1 }).lean(),
    Quiz.find({ materialId: { $in: ids } }, { materialId: 1, topicId: 1 }).lean(),
  ]);

  const topicsByMaterial = new Map();
  for (const card of cards) {
    const key = String(card.materialId);
    if (!topicsByMaterial.has(key)) topicsByMaterial.set(key, []);
    topicsByMaterial.get(key).push(card.topicTitle);
  }
  const firstQuizByMaterial = new Map();
  const quizCountByMaterial = new Map();
  for (const quiz of quizzes) {
    const key = String(quiz.materialId);
    quizCountByMaterial.set(key, (quizCountByMaterial.get(key) ?? 0) + 1);
    if (!firstQuizByMaterial.has(key)) firstQuizByMaterial.set(key, quiz._id);
  }

  res.json({
    materials: materials.map((m) => {
      const key = String(m._id);
      return {
        ...m,
        topics: topicsByMaterial.get(key) ?? [],
        quizCount: quizCountByMaterial.get(key) ?? 0,
      };
    }),
  });
}

/** GET /api/materials/:id */
export async function getMaterial(req, res) {
  const material = await findOwnedMaterial(req.params.id, req.userId);
  res.json({ material });
}

/** DELETE /api/materials/:id — removes the file, cards, quizzes and attempts. */
export async function deleteMaterial(req, res) {
  const material = await findOwnedMaterial(req.params.id, req.userId);
  const quizIds = await Quiz.distinct('_id', { materialId: material._id });

  await Promise.all([
    QuizAttempt.deleteMany({ quizId: { $in: quizIds }, userId: req.userId }),
    Quiz.deleteMany({ materialId: material._id }),
    Flashcard.deleteMany({ materialId: material._id }),
    deleteFile(material.publicId, material.resourceType),
  ]);
  await material.deleteOne();

  res.json({ message: 'Material deleted' });
}

/** GET /api/materials/:id/flashcards */
export async function getFlashcards(req, res) {
  const material = await findOwnedMaterial(req.params.id, req.userId);
  const flashcards = await Flashcard.find({ materialId: material._id }).sort({ order: 1 }).lean();
  res.json({ material, flashcards });
}

/** GET /api/materials/:id/quizzes — quiz list without answers, plus the user's best score. */
export async function getQuizzes(req, res) {
  const material = await findOwnedMaterial(req.params.id, req.userId);
  const quizzes = await Quiz.find({ materialId: material._id }, { questions: 0 }).lean();
  const cards = await Flashcard.find({ materialId: material._id }, { order: 1 }).lean();
  const order = new Map(cards.map((c) => [String(c._id), c.order]));

  const attempts = await QuizAttempt.aggregate([
    { $match: { userId: new mongoose.Types.ObjectId(req.userId), quizId: { $in: quizzes.map((q) => q._id) } } },
    { $group: { _id: '$quizId', best: { $max: '$score' }, count: { $sum: 1 } } },
  ]);
  const stats = new Map(attempts.map((a) => [String(a._id), a]));

  res.json({
    material,
    quizzes: quizzes
      .sort((a, b) => (order.get(String(a.topicId)) ?? 0) - (order.get(String(b.topicId)) ?? 0))
      .map((q) => ({
        ...q,
        questionCount: 10,
        bestScore: stats.get(String(q._id))?.best ?? null,
        attemptCount: stats.get(String(q._id))?.count ?? 0,
      })),
  });
}
