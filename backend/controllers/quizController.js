import mongoose from 'mongoose';
import Material from '../models/Material.js';
import Quiz from '../models/Quiz.js';
import QuizAttempt from '../models/QuizAttempt.js';
import { httpError } from '../middleware/error.js';

/** Loads a quiz and checks the parent material belongs to the user. */
async function findOwnedQuiz(id, userId) {
  if (!mongoose.isValidObjectId(id)) throw httpError(404, 'Quiz not found.');
  const quiz = await Quiz.findById(id);
  if (!quiz) throw httpError(404, 'Quiz not found.');
  const owns = await Material.exists({ _id: quiz.materialId, userId });
  if (!owns) throw httpError(404, 'Quiz not found.');
  return quiz;
}

/** GET /api/quizzes/:id — questions WITHOUT the correct answers (graded on the server). */
export async function getQuiz(req, res) {
  const quiz = await findOwnedQuiz(req.params.id, req.userId);
  const material = await Material.findById(quiz.materialId, { title: 1 }).lean();
  res.json({
    quiz: {
      _id: quiz._id,
      materialId: quiz.materialId,
      materialTitle: material?.title ?? '',
      topicTitle: quiz.topicTitle,
      questions: quiz.questions.map((q) => ({ question: q.question, options: q.options })),
    },
  });
}

/** POST /api/quizzes/:id/attempt  body: { answers: number[10] } */
export async function submitAttempt(req, res) {
  const quiz = await findOwnedQuiz(req.params.id, req.userId);
  const answers = req.body?.answers;

  if (!Array.isArray(answers) || answers.length !== quiz.questions.length) {
    throw httpError(400, `Please answer all ${quiz.questions.length} questions.`);
  }
  const normalized = answers.map((a) => (Number.isInteger(a) && a >= 0 && a <= 3 ? a : -1));
  const score = quiz.questions.reduce((sum, q, i) => sum + (q.correctIndex === normalized[i] ? 1 : 0), 0);

  const attempt = await QuizAttempt.create({
    userId: req.userId,
    quizId: quiz._id,
    score,
    total: quiz.questions.length,
    answers: normalized,
  });

  res.status(201).json({ attempt: { _id: attempt._id, score, total: attempt.total } });
}

/** GET /api/attempts/:id — result with a per-question review. */
export async function getAttempt(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) throw httpError(404, 'Result not found.');
  const attempt = await QuizAttempt.findOne({ _id: req.params.id, userId: req.userId }).lean();
  if (!attempt) throw httpError(404, 'Result not found.');

  const quiz = await Quiz.findById(attempt.quizId).lean();
  const material = quiz ? await Material.findById(quiz.materialId, { title: 1 }).lean() : null;

  res.json({
    attempt: {
      ...attempt,
      topicTitle: quiz?.topicTitle ?? 'Quiz',
      materialId: quiz?.materialId ?? null,
      materialTitle: material?.title ?? '',
      review:
        quiz?.questions.map((q, i) => ({
          question: q.question,
          options: q.options,
          correctIndex: q.correctIndex,
          selectedIndex: attempt.answers[i] ?? -1,
        })) ?? [],
    },
  });
}
