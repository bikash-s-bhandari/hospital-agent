// =============================================================
// middleware/errorHandler.js — ONE place that turns errors into responses
// -------------------------------------------------------------
// Express 5 automatically sends errors from async routes here.
// Rule: log the full error on the server, but send only a SAFE,
// friendly message to the browser (never stack traces or secrets).
// =============================================================

// Create an error whose message is SAFE to show to users.
// Example: throw httpError(400, 'No text found in this file.')
export function httpError(status, message) {
  return Object.assign(new Error(message), { status, expose: true });
}

// Error class names thrown by the Gemini SDK ("ApiError") and the OpenAI SDK ("APIError", ...).
const AI_ERROR_NAMES = new Set([
  'ApiError',
  'APIError',
  'AuthenticationError',
  'PermissionDeniedError',
  'NotFoundError',
  'BadRequestError',
  'RateLimitError',
  'InternalServerError',
  'UnprocessableEntityError',
  'ConflictError',
  'APIConnectionError',
  'APIConnectionTimeoutError',
]);

// Is this error from the AI provider (Gemini or OpenAI)?
export function isAiApiError(err) {
  return AI_ERROR_NAMES.has(err?.name);
}

// Turn any error into { status, message } that is safe to show users.
export function toFriendlyError(err) {
  const status = err?.status || err?.statusCode || 500;
  const text = err?.message || '';
  const provider = (process.env.AI_PROVIDER || 'gemini').toLowerCase();
  const keyVar = provider === 'openai' ? 'OPENAI_API_KEY' : 'GEMINI_API_KEY';
  const modelVar = provider === 'openai' ? 'OPENAI_MODEL' : 'GEMINI_MODEL';

  // --- Errors from the AI provider (raw messages are JSON: never show them) ---
  if (/insufficient_quota|exceeded your current quota|billing/i.test(text)) {
    return { status: 429, message: 'The AI quota is used up (free-tier daily limit or no credit). Wait, or check your plan/billing, or try another AI_PROVIDER.' };
  }
  if (status === 429 || /RESOURCE_EXHAUSTED/i.test(text)) {
    return { status: 429, message: 'The AI is busy right now (rate limit). Please wait a few seconds and try again.' };
  }
  if (/timed out|timeout|DEADLINE_EXCEEDED/i.test(text) || err?.name === 'AbortError') {
    return { status: 504, message: `The AI took too long to answer. Try again, or use a faster ${modelVar} in server/.env.` };
  }
  if (isAiApiError(err)) {
    if (status === 401 || /API_KEY_INVALID|API key not valid|Incorrect API key/i.test(text)) {
      return { status: 500, message: `The ${provider} API key is not valid. Check ${keyVar} in server/.env.` };
    }
    if (status === 404) {
      return { status: 500, message: `AI model not found. Check ${modelVar} (and the embedding model) in server/.env.` };
    }
    return { status: 502, message: `The AI service returned an error (${status}). Please try again.` };
  }

  // --- Errors from MongoDB ---
  if (err?.code === 11000) {
    return { status: 409, message: 'This item already exists (for example, the slot was just booked).' };
  }
  if (/vectorSearch|vector_index|\$vectorSearch/i.test(text)) {
    return { status: 500, message: 'Vector search is not ready. Run `npm run create-index` (see README).' };
  }

  // --- Upload errors ---
  if (err?.name === 'MulterError') {
    return { status: 400, message: `Upload error: ${text}` };
  }

  // --- Our own errors created with httpError() are safe to show ---
  if (err?.expose) return { status, message: text };

  return { status: 500, message: 'Something went wrong on the server. Please try again.' };
}

export function notFound(req, res) {
  res.status(404).json({ error: `Route not found: ${req.method} ${req.originalUrl}` });
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  console.error('❌', err);
  const { status, message } = toFriendlyError(err);
  res.status(status).json({ error: message });
}

// For AI routes: send the error AND the trace collected so far,
// so the Behind the Scenes panel can show WHERE it failed.
export function sendErrorWithTrace(res, err, trace) {
  console.error('❌', err);
  const { status, message } = toFriendlyError(err);
  trace.add('error', 'Request failed', message);
  res.status(status).json({ error: message, trace: trace.toJSON() });
}
