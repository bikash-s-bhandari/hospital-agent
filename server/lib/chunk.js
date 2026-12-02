// =============================================================
// lib/chunk.js — split a long document into small overlapping pieces
// -------------------------------------------------------------
// Why chunks? We search for the few most relevant pieces instead of
// sending the whole document to the AI (cheaper + more accurate).
// Why overlap? So a sentence cut at the edge is still found in the next chunk.
// Used by: lib/ingest.js
// =============================================================
export function chunkText(text, { chunkSize = 800, overlap = 150 } = {}) {
  // Step 1: clean up extra spaces / blank lines
  const clean = text.replace(/\r/g, '').replace(/\n{3,}/g, '\n\n').trim();
  if (!clean) return [];

  // Step 2: split by paragraphs first (keeps meaning together)
  const paragraphs = clean.split(/\n\s*\n/);
  const chunks = [];
  let current = '';

  for (const para of paragraphs) {
    // If adding this paragraph makes the chunk too big, save the current chunk
    if (current && (current + '\n\n' + para).length > chunkSize) {
      chunks.push(current.trim());
      // Start the next chunk with the tail of the previous one (overlap)
      current = current.slice(-overlap) + '\n\n' + para;
    } else {
      current = current ? current + '\n\n' + para : para;
    }

    // Step 3: a single very long paragraph → cut it by characters
    while (current.length > chunkSize * 1.5) {
      chunks.push(current.slice(0, chunkSize).trim());
      current = current.slice(chunkSize - overlap);
    }
  }

  if (current.trim()) chunks.push(current.trim());
  return chunks;
}
