// =============================================================
// lib/embed.js — turn text into vectors (embeddings)
// -------------------------------------------------------------
// (Gemini uses taskType; OpenAI ignores it.) taskType matters:
//   'RETRIEVAL_DOCUMENT' → when saving document chunks
//   'RETRIEVAL_QUERY'    → when embedding the user's question
// Used by: lib/ingest.js, tools/hospitalDocs.js
// =============================================================
import { llm } from './ai.js';
import { withRetry } from './retry.js';

const BATCH_SIZE = 50; // send many chunks in one request, but not too many

export async function embedTexts(texts, taskType = 'RETRIEVAL_DOCUMENT') {
  const vectors = [];

  for (let i = 0; i < texts.length; i += BATCH_SIZE) {
    const batch = texts.slice(i, i + BATCH_SIZE);

    const batchVectors = await withRetry(() => llm.embed(batch, taskType));
    vectors.push(...batchVectors);
  }

  return vectors;
}

// Small helper for a single text (the user's question).
export async function embedQuery(text) {
  const [vector] = await embedTexts([text], 'RETRIEVAL_QUERY');
  return vector;
}
