// =============================================================
// lib/trace.js — collect "what did the AI do?" steps
// -------------------------------------------------------------
// Every route creates a trace, adds steps while working, and sends
// trace.toJSON() to the frontend → shown in the "AI Behind the Scenes" panel.
//
// Step types: safety | router | agent | tool | rag | handoff | approval | llm | error
// =============================================================
import { emptyUsage, addUsage } from './ai.js';

export function createTrace() {
  const startedAt = Date.now();

  return {
    steps: [],
    usage: emptyUsage(),

    // Add one timeline step. `data` is optional raw JSON (expandable in the UI).
    // Returns the step, so the caller can fill in more detail later.
    add(type, label, detail = '', data = undefined) {
      const step = {
        step: this.steps.length + 1,
        type,
        label,
        detail,
        data,
        ms: Date.now() - startedAt, // time since the request started
      };
      this.steps.push(step);
      return step;
    },

    // Add token usage from one AI response ({ promptTokens, outputTokens, totalTokens })
    addUsage(usage) {
      addUsage(this.usage, usage);
    },

    toJSON() {
      return { steps: this.steps, usage: this.usage, totalMs: Date.now() - startedAt };
    },
  };
}
