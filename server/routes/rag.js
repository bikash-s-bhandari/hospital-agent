// =============================================================
// routes/rag.js — MODE 2: Ask Hospital (RAG)
//   POST /api/rag/ask  { question } → { answer, sources, trace }
// -------------------------------------------------------------
//   question → embed → vector search (top 4) → numbered context
//            → the AI answers ONLY from context with [1], [2] citations
// =============================================================
import { Router } from 'express';
import { llm, CHAT_MODEL } from '../lib/ai.js';
import { withRetry } from '../lib/retry.js';
import { createTrace } from '../lib/trace.js';
import { checkEmergency, EMERGENCY_MESSAGE } from '../lib/safety.js';
import { ragSchema } from '../lib/schemas.js';
import {
  searchHospitalDocs,
  buildContext,
  chunksForTrace,
  searchMethod,
  toEnglishQuery,
  isNepali,
  TOP_K,
} from '../tools/hospitalDocs.js';
import { RAG_SYSTEM_PROMPT, buildRagUserPrompt, NOT_FOUND_EN, NOT_FOUND_NE } from '../agents/prompts.js';
import { requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { sendErrorWithTrace } from '../middleware/errorHandler.js';

const router = Router();

router.post('/ask', requireAuth, validateBody(ragSchema), async (req, res) => {
  const trace = createTrace();
  const { question } = req.body;

  try {
    // Step 1: safety check
    const safety = checkEmergency(question);
    if (safety.isEmergency) {
      trace.add('safety', 'Safety Check → EMERGENCY', `matched "${safety.matched}" → AI skipped`);
      return res.json({ emergency: true, answer: EMERGENCY_MESSAGE, sources: [], trace: trace.toJSON() });
    }
    trace.add('safety', 'Safety Check → OK', 'no emergency keywords');

    // Step 2a: Nepali question? Translate it — the documents are in English
    const { query: searchQuery, usage: translateUsage } = await toEnglishQuery(question);
    if (searchQuery !== question) {
      trace.addUsage(translateUsage);
      trace.add('llm', 'Query translated → English', `"${searchQuery}"`);
    }

    // Step 2b: Retrieve — embed the question and find the most similar chunks
    const chunks = await searchHospitalDocs(searchQuery);
    trace.add('rag', `Vector search → ${chunks.length} chunks`, `question embedded (RETRIEVAL_QUERY) · top ${TOP_K} · ${searchMethod()}`, {
      chunks: chunksForTrace(chunks),
    });

    if (chunks.length === 0) {
      const answer = isNepali(question) ? NOT_FOUND_NE : NOT_FOUND_EN;
      return res.json({ answer, sources: [], trace: trace.toJSON() });
    }

    // Step 3: Augment — put the chunks into the prompt as numbered context
    // For a Nepali question, also give its English meaning — the context is in English,
    // so this helps the model match "भेट्ने समय" with "Visiting Hours".
    const promptQuestion =
      searchQuery !== question
        ? `${question}\n(English meaning: "${searchQuery}". The context is in English — find the answer there, then reply in Nepali.)`
        : question;
    const userPrompt = buildRagUserPrompt(buildContext(chunks), promptQuestion);
    trace.add('llm', `LLM call → ${CHAT_MODEL}`, 'temperature 0.1 · answer only from context', {
      systemPrompt: RAG_SYSTEM_PROMPT,
      userPrompt,
    });

    // Step 4: Generate — the answer with citations
    const response = await withRetry(() =>
      llm.generate({
        system: RAG_SYSTEM_PROMPT,
        conversation: llm.toNative([{ role: 'user', content: userPrompt }]),
        temperature: 0.1,
      })
    );
    trace.addUsage(response.usage);
    const answer = response.text || NOT_FOUND_EN;
    trace.add('llm', 'Answer generated', `${answer.length} characters`);

    // Mark which sources the AI actually cited
    const sources = chunksForTrace(chunks).map((s) => ({ ...s, cited: answer.includes(`[${s.ref}]`) }));
    res.json({ answer, sources, trace: trace.toJSON() });
  } catch (err) {
    sendErrorWithTrace(res, err, trace);
  }
});

export default router;
