// =============================================================
// lib/ingest.js — the full "add a document to RAG" pipeline
// -------------------------------------------------------------
//   file → extract text → split into chunks → embed chunks → save in MongoDB
//
// Used by: routes/admin.js (upload) and scripts/ingest.js (bulk)
// =============================================================
import { extractText } from './extract.js';
import { chunkText } from './chunk.js';
import { embedTexts } from './embed.js';
import Document from '../models/Document.js';
import Chunk from '../models/Chunk.js';
import { httpError } from '../middleware/errorHandler.js';

export async function ingestDocument({ buffer, filename, title, uploadedBy = null }) {
  // Step 1: file → plain text
  const text = await extractText(buffer, filename);

  // Step 2: text → chunks
  const chunks = chunkText(text);
  if (chunks.length === 0) throw httpError(400, 'No text found in this file.');

  // Step 3: chunks → vectors (768 numbers each)
  const vectors = await embedTexts(chunks, 'RETRIEVAL_DOCUMENT');

  // Step 4: if a file with the same name exists, replace it (no duplicates)
  await deleteDocumentByFilename(filename);

  // Step 5: save the document info + every chunk with its vector
  const document = await Document.create({
    filename,
    title: title || filename,
    uploadedBy,
    chunkCount: chunks.length,
  });

  await Chunk.insertMany(
    chunks.map((chunkText, i) => ({
      document: document._id,
      source: filename,
      chunkIndex: i,
      text: chunkText,
      embedding: vectors[i],
    }))
  );

  return document;
}

export async function deleteDocumentByFilename(filename) {
  const old = await Document.findOne({ filename });
  if (old) await deleteDocument(old._id);
}

export async function deleteDocument(documentId) {
  await Chunk.deleteMany({ document: documentId });
  await Document.deleteOne({ _id: documentId });
}
