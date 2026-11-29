import mongoose from 'mongoose';

/** One flashcard per detected topic. The flashcard doubles as the "topic" record. */
const flashcardSchema = new mongoose.Schema(
  {
    materialId: { type: mongoose.Schema.Types.ObjectId, ref: 'Material', required: true, index: true },
    topicTitle: { type: String, required: true, trim: true },
    keyPoints: { type: [String], default: [] },
    example: { type: String, default: '' },
    order: { type: Number, default: 0 },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

export default mongoose.model('Flashcard', flashcardSchema);
