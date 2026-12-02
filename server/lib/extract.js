// =============================================================
// lib/extract.js — get plain text out of an uploaded file
// -------------------------------------------------------------
// Supports: .pdf, .txt, .md
// Note: we import pdf-parse from its inner file because the package's
// main index.js tries to read a test PDF when imported (known bug).
// Used by: lib/ingest.js
// =============================================================
import path from 'node:path';
import pdfParse from 'pdf-parse/lib/pdf-parse.js';
import { httpError } from '../middleware/errorHandler.js';

export const ALLOWED_EXTENSIONS = ['.pdf', '.txt', '.md'];

export async function extractText(buffer, filename) {
  const ext = path.extname(filename).toLowerCase();

  if (ext === '.pdf') {
    const result = await pdfParse(buffer);
    return result.text;
  }

  if (ext === '.txt' || ext === '.md') {
    return buffer.toString('utf-8');
  }

  throw httpError(400, `Unsupported file type "${ext}". Use PDF, TXT or MD.`);
}
