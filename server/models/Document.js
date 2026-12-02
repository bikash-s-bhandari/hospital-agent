// Document — one uploaded hospital file (its text lives in Chunk documents).
import mongoose from 'mongoose';

const documentSchema = new mongoose.Schema(
  {
    filename: { type: String, required: true },
    title: String,
    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    chunkCount: Number,
  },
  { timestamps: true }
);

export default mongoose.model('Document', documentSchema);
