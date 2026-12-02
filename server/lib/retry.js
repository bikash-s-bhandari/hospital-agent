// =============================================================
// lib/retry.js — withRetry(): try an AI call again if Google is busy
// -------------------------------------------------------------
// 429 = rate limit, 500/503 = temporary server problem.
// Other errors (e.g. 400 bad request) will not fix themselves,
// so we throw them immediately.
// Wait time doubles each try: 1s → 2s → 4s ("exponential backoff").
// =============================================================
const RETRY_STATUS = [429, 500, 503];

export async function withRetry(fn, { retries = 3, baseDelayMs = 1000 } = {}) {
  for (let attempt = 0; ; attempt++) {
    try {
      return await fn();
    } catch (err) {
      const status = err?.status;
      const canRetry = RETRY_STATUS.includes(status) && attempt < retries;
      if (!canRetry) throw err;

      const wait = baseDelayMs * 2 ** attempt;
      console.warn(`⚠️  AI call failed with ${status}. Retrying in ${wait}ms...`);
      await new Promise((resolve) => setTimeout(resolve, wait));
    }
  }
}
