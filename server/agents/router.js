// =============================================================
// agents/router.js — the ROUTER: "which agent should answer?"
// -------------------------------------------------------------
// One AI call, no tools, JSON output, temperature 0 (same input → same choice).
// Output: { agent: "info" | "triage" | "appointment", reason: "..." }
// Used by: agents/orchestrator.js
// =============================================================
import { llm, Type } from '../lib/ai.js';
import { withRetry } from '../lib/retry.js';
import { ROUTER_PROMPT } from './prompts.js';

export const AGENT_NAMES = ['info', 'triage', 'appointment'];

const ROUTER_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    agent: { type: Type.STRING, enum: AGENT_NAMES },
    reason: { type: Type.STRING },
  },
  required: ['agent', 'reason'],
};

export async function routeMessage(history, trace) {
  const response = await withRetry(() =>
    llm.generate({
      system: ROUTER_PROMPT,
      conversation: llm.toNative(history),
      temperature: 0,
      schema: ROUTER_SCHEMA,
    })
  );
  trace.addUsage(response.usage);

  // Parse the JSON. If anything is wrong, fall back to the safe default: "info".
  let decision;
  try {
    decision = JSON.parse(response.text);
  } catch {
    decision = null;
  }
  if (!decision || !AGENT_NAMES.includes(decision.agent)) {
    decision = { agent: 'info', reason: 'Router output was unclear, using default.' };
  }

  trace.add('router', `Router → ${decision.agent}`, decision.reason, decision);
  return decision;
}
