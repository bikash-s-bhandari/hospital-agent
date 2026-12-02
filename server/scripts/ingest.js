// =============================================================
// scripts/ingest.js — add all files in data/hospital-docs/ to RAG
// Run: npm run ingest                (all files)
//      npm run ingest -- myfile.md   (one file)
// -------------------------------------------------------------
// Same pipeline as the admin upload: extract → chunk → embed → save.
// Re-running is safe: a file with the same name is replaced.
// =============================================================
import { requireEnv } from '../lib/env.js';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { connectDB, disconnectDB } from '../lib/db.js';
import { ingestDocument } from '../lib/ingest.js';
import { ALLOWED_EXTENSIONS } from '../lib/extract.js';

requireEnv(['MONGODB_URI', 'GEMINI_API_KEY']);

const DOCS_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '../data/hospital-docs');

const onlyFile = process.argv[2];
const files = (await fs.readdir(DOCS_DIR)).filter(
  (f) => ALLOWED_EXTENSIONS.includes(path.extname(f).toLowerCase()) && (!onlyFile || f === onlyFile)
);

if (files.length === 0) {
  console.log('No files to ingest in', DOCS_DIR);
  process.exit(0);
}

await connectDB();
for (const filename of files) {
  const buffer = await fs.readFile(path.join(DOCS_DIR, filename));
  const doc = await ingestDocument({ buffer, filename });
  console.log(`📄 ${filename} → ${doc.chunkCount} chunks`);
}
console.log('\n✅ Ingest done. (Atlas may need a few seconds to index new chunks.)');
await disconnectDB();
