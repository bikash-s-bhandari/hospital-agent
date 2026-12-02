// =============================================================
// routes/chat.js — MODE 1: plain LLM chat with STREAMING
//   POST /api/chat/stream  { messages } → text stream
// -------------------------------------------------------------
// Streaming = we send words to the browser as soon as the AI produces them.
// At the very end we append TRACE_MARKER + the trace JSON, which the
// frontend cuts off and shows in the Behind the Scenes panel.
// =============================================================
import { Router } from 'express';
import { llm, CHAT_MODEL } from '../lib/ai.js';
import { withRetry } from '../lib/retry.js';
import { createTrace } from '../lib/trace.js';
import { checkEmergency, EMERGENCY_MESSAGE } from '../lib/safety.js';
import { messagesSchema } from '../lib/schemas.js';
import { CHAT_SYSTEM_PROMPT } from '../agents/prompts.js';
import { requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { toFriendlyError, sendErrorWithTrace } from '../middleware/errorHandler.js';

export const TRACE_MARKER = '\n@@TRACE@@';
const router = Router();

router.post('/stream', requireAuth, validateBody(messagesSchema), async (req, res) => {
  const trace = createTrace();
  const messages = req.body.messages.slice(-20); // only the last 20 messages

  // Step 1: safety check (no AI). Emergency → normal JSON response, not a stream.
  const safety = checkEmergency(messages[messages.length - 1].content);
  if (safety.isEmergency) {
    trace.add('safety', 'Safety Check → EMERGENCY', `matched "${safety.matched}" → AI skipped`);
    return res.json({ emergency: true, reply: EMERGENCY_MESSAGE, trace: trace.toJSON() });
  }
  trace.add('safety', 'Safety Check → OK', 'no emergency keywords');

  // Step 2: start the AI stream
  trace.add('llm', `LLM call → ${CHAT_MODEL}`, `streaming · ${messages.length} message(s) of history · no hospital data`, {
    systemPrompt: CHAT_SYSTEM_PROMPT,
  });

  let stream;
  try {
    stream = await withRetry(() =>
      llm.stream({
        system: CHAT_SYSTEM_PROMPT,
        conversation: llm.toNative(messages),
        temperature: 0.7,
      })
    );
  } catch (err) {
    return sendErrorWithTrace(res, err, trace);
  }

  // Step 3: forward each piece of text to the browser immediately
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache');

  let characters = 0;
  let usage = null; // token usage arrives at the END of the stream
  try {
    for await (const part of stream) {
      if (part.text) {
        res.write(part.text);
        characters += part.text.length;
      }
      if (part.usage) usage = part.usage;
    }
    trace.addUsage(usage);
    trace.add('llm', 'Stream finished', `${characters} characters sent`);
  } catch (err) {
    const { message } = toFriendlyError(err);
    trace.add('error', 'Stream stopped', message);
    res.write(`\n\n⚠️ ${message}`);
  }

  // Step 4: append the trace and close the response
  res.write(TRACE_MARKER + JSON.stringify(trace.toJSON()));
  res.end();
});

export default router;
