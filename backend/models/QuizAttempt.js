import mongoose from 'mongoose';

const quizAttemptSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    quizId: { type: mongoose.Schema.Types.ObjectId, ref: 'Quiz', required: true, index: true },
    score: { type: Number, required: true, min: 0 },
    total: { type: Number, default: 10 },
    answers: { type: [Number], default: [] },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

export default mongoose.model('QuizAttempt', quizAttemptSchema);
