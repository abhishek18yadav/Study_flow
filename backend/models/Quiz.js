import mongoose from 'mongoose';

const questionSchema = new mongoose.Schema(
  {
    question: { type: String, required: true },
    options: {
      type: [String],
      validate: { validator: (v) => Array.isArray(v) && v.length === 4, message: 'Each question needs exactly 4 options' },
    },
    correctIndex: { type: Number, required: true, min: 0, max: 3 },
  },
  { _id: false },
);

const quizSchema = new mongoose.Schema(
  {
    materialId: { type: mongoose.Schema.Types.ObjectId, ref: 'Material', required: true, index: true },
    // topicId references the Flashcard that represents this topic.
    topicId: { type: mongoose.Schema.Types.ObjectId, ref: 'Flashcard', required: true },
    topicTitle: { type: String, required: true },
    questions: {
      type: [questionSchema],
      validate: { validator: (v) => v.length === 10, message: 'A quiz must have exactly 10 questions' },
    },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

export default mongoose.model('Quiz', quizSchema);
