// Chunk — a small piece of a document + its embedding (vector).
// Atlas Vector Search index "vector_index" is created on the `embedding` field
// (run: npm run create-index).
import mongoose from 'mongoose';

const chunkSchema = new mongoose.Schema({
  document: { type: mongoose.Schema.Types.ObjectId, ref: 'Document', required: true },
  source: { type: String, required: true }, // filename, used for citations
  chunkIndex: Number, // "part" number inside the file
  text: { type: String, required: true },
  embedding: { type: [Number], required: true }, // 768 numbers
});

export default mongoose.model('Chunk', chunkSchema);
