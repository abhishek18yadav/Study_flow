import mongoose from 'mongoose';

const materialSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 140 },
    cloudinaryUrl: { type: String, required: true },
    publicId: { type: String, required: true },
    // Cloudinary resource type ("image" | "raw") — needed to delete the asset later.
    resourceType: { type: String, default: 'raw' },
    fileType: { type: String, enum: ['pdf', 'docx', 'image'], required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

export default mongoose.model('Material', materialSchema);
