// =============================================================
// tools/hospitalDocs.js — vector search over hospital documents (the "R" in RAG)
// -------------------------------------------------------------
// question → embedding → find the 4 most similar chunks
//
// Two ways to find "most similar":
//   1. Atlas $vectorSearch  → fast, uses the "vector_index" (MongoDB Atlas)
//   2. Local cosine search  → automatic fallback for a local MongoDB that has
//      no vector search. Loads all chunks and compares in JavaScript.
//      Fine for a few hundred chunks — and shows students what (1) does inside!
// Used by: routes/rag.js (Ask Hospital mode) and the Info Agent (as a tool)
// =============================================================
import Chunk from '../models/Chunk.js';
import { embedQuery } from '../lib/embed.js';
import { llm } from '../lib/ai.js';
import { withRetry } from '../lib/retry.js';

export const TOP_K = 4;

// -------------------------------------------------------------
// Cross-language search: our documents are in ENGLISH.
// A Nepali question embeds far away from English chunks
// (text-embedding-3-small is weak at Nepali), so the right chunk may be
// missed — and even when found, the model may not connect "भेट्ने समय" to
// "Visiting Hours". Fix: translate the question to English before searching.
// -------------------------------------------------------------
export const isNepali = (text) => /[ऀ-ॿ]/.test(text); // Devanagari letters?

// Returns { query, usage }. English questions pass through unchanged (no AI call).
export async function toEnglishQuery(question) {
  if (!isNepali(question)) return { query: question, usage: null };
  const response = await withRetry(() =>
    llm.generate({
      system:
        'Translate the user question into clear English for searching hospital documents. ' +
        'Hospital words: "भेट्ने समय" / "भेटघाट" = visiting hours, "ओपीडी" = OPD, "ल्याब" = laboratory. ' +
        'Output only the English question.',
      conversation: llm.toNative([{ role: 'user', content: question }]),
      temperature: 0,
    })
  );
  return { query: response.text.trim() || question, usage: response.usage };
}

let atlasAvailable = true; // becomes false if this MongoDB has no $vectorSearch

// Which method was used? (shown in the Behind the Scenes panel)
export const searchMethod = () => (atlasAvailable ? 'Atlas $vectorSearch' : 'local cosine similarity (no Atlas)');

export async function searchHospitalDocs(query, limit = TOP_K) {
  // Step 1: turn the question into a vector
  const queryVector = await embedQuery(query);

  // Step 2: find the chunks whose vectors are closest to it
  let results;
  if (atlasAvailable) {
    try {
      results = await atlasVectorSearch(queryVector, limit);
    } catch (err) {
      if (err?.codeName !== 'SearchNotEnabled') throw err; // a real error → report it
      atlasAvailable = false;
      console.warn('ℹ️  This MongoDB has no $vectorSearch (not Atlas). Using local cosine similarity instead.');
    }
  }
  if (!atlasAvailable) results = await localVectorSearch(queryVector, limit);

  // Step 3: give each chunk a reference number for citations [1], [2], ...
  return results.map((r, i) => ({
    ref: i + 1,
    source: r.source,
    part: r.chunkIndex + 1,
    score: Number(r.score.toFixed(3)),
    text: r.text,
    preview: r.text.slice(0, 160).replace(/\s+/g, ' ') + (r.text.length > 160 ? '…' : ''),
  }));
}

// ---- Method 1: MongoDB Atlas Vector Search ----
function atlasVectorSearch(queryVector, limit) {
  return Chunk.aggregate([
    {
      $vectorSearch: {
        index: 'vector_index', // name of the Atlas Vector Search index
        path: 'embedding',
        queryVector,
        numCandidates: 100, // look at 100 candidates, return the best `limit`
        limit,
      },
    },
    {
      $project: {
        _id: 0,
        source: 1,
        chunkIndex: 1,
        text: 1,
        score: { $meta: 'vectorSearchScore' }, // similarity: closer to 1 = more similar
      },
    },
  ]);
}

// ---- Method 2: the same idea, done by hand ----
// cosine similarity = how much two vectors point in the same direction (1 = same meaning)
function cosineSimilarity(a, b) {
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

async function localVectorSearch(queryVector, limit) {
  const chunks = await Chunk.find().select('source chunkIndex text embedding').lean();
  return chunks
    .map((c) => ({ ...c, score: cosineSimilarity(queryVector, c.embedding) }))
    .sort((a, b) => b.score - a.score) // most similar first
    .slice(0, limit);
}

// Build the numbered context block that we put inside the prompt.
export function buildContext(chunks) {
  return chunks.map((c) => `[${c.ref}] (source: ${c.source}, part ${c.part})\n${c.text}`).join('\n\n---\n\n');
}

// Short version of chunks for the trace panel (without the long text).
export function chunksForTrace(chunks) {
  return chunks.map(({ ref, source, part, score, preview }) => ({ ref, source, part, score, preview }));
}
