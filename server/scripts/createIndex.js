// =============================================================
// scripts/createIndex.js — create the Atlas Vector Search index
// Run: npm run create-index   (only once)
// -------------------------------------------------------------
// $vectorSearch needs a special "vectorSearch" index on chunks.embedding.
// If this script fails (old cluster / permissions), create it by hand in
// the Atlas UI — see README.md, section "Vector Search index".
// =============================================================
import { requireEnv } from '../lib/env.js';
import mongoose from 'mongoose';
import { connectDB, disconnectDB } from '../lib/db.js';
import { EMBED_DIMENSIONS } from '../lib/ai.js';

requireEnv(['MONGODB_URI']);

const INDEX_NAME = 'vector_index';
const definition = {
  fields: [
    { type: 'vector', path: 'embedding', numDimensions: EMBED_DIMENSIONS, similarity: 'cosine' },
    { type: 'filter', path: 'source' },
  ],
};

await connectDB();
const db = mongoose.connection.db;

// The collection must exist before we can add a search index to it
const exists = await db.listCollections({ name: 'chunks' }).hasNext();
if (!exists) await db.createCollection('chunks');
const chunks = db.collection('chunks');

// A local (non-Atlas) MongoDB has no search indexes → the app uses its local fallback
let existing;
try {
  existing = await chunks.listSearchIndexes(INDEX_NAME).toArray();
} catch (err) {
  if (err?.codeName !== 'SearchNotEnabled') throw err;
  console.log('ℹ️  This MongoDB is not Atlas, so it has no Vector Search.');
  console.log('   That is OK: the app automatically uses local cosine similarity (tools/hospitalDocs.js).');
  console.log('   Next: npm run ingest');
  await disconnectDB();
  process.exit(0);
}
if (existing.length > 0) {
  console.log(`ℹ️  "${INDEX_NAME}" already exists (status: ${existing[0].status}).`);
} else {
  await chunks.createSearchIndex({ name: INDEX_NAME, type: 'vectorSearch', definition });
  console.log(`🛠️  Creating "${INDEX_NAME}"... waiting until it is ready (about 1 minute).`);

  // Poll every 5 seconds until Atlas says the index can be queried
  for (let i = 0; i < 36; i++) {
    await new Promise((r) => setTimeout(r, 5000));
    const [index] = await chunks.listSearchIndexes(INDEX_NAME).toArray();
    process.stdout.write(`   status: ${index?.status}\n`);
    if (index?.queryable) break;
  }
}

console.log('✅ Done. Next: npm run ingest');
await disconnectDB();
