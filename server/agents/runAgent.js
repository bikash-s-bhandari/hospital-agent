// =============================================================
// agents/runAgent.js — THE AGENT LOOP (shared by every agent)
// -------------------------------------------------------------
// An "agent" is just: a system prompt + a list of tools + this loop.
//
//   ┌──────────────────────────────────────────────┐
//   │ 1. Send conversation + tools to the AI       │
//   │ 2. AI answers with text?      → DONE         │
//   │    AI asks for tool(s)?       → run them     │
//   │ 3. Add tool results to the conversation      │
//   │ 4. Go back to step 1 (max MAX_STEPS times)   │
//   └──────────────────────────────────────────────┘
//
// agentConfig = { name, systemPrompt, tools: ['toolName', ...], outputSchema?, temperature? }
// ctx         = { user, trace, approvals, sources }
// Used by: agents/orchestrator.js
// =============================================================
import { llm } from '../lib/ai.js';
import { withRetry } from '../lib/retry.js';
import { toolDeclarations, executeTool } from '../tools/index.js';
import { toFriendlyError, isAiApiError } from '../middleware/errorHandler.js';

export const MAX_STEPS = 5; // safety limit: an agent can never loop forever

export async function runAgent(agentConfig, history, ctx) {
  const { name, systemPrompt, tools, outputSchema, temperature = 0.3 } = agentConfig;
  ctx.trace.add('agent', `${name} → started`, tools?.length ? `tools: ${tools.join(', ')}` : 'no tools');

  // The conversation we keep adding to (user messages, AI replies, tool results)
  // (in the provider's own format: Gemini and OpenAI store tool calls differently)
  const conversation = llm.toNative(history);
  const toolList = toolDeclarations(tools);

  for (let step = 1; step <= MAX_STEPS; step++) {
    // Step 1: ask the AI (outputSchema = structured output: force JSON that matches our schema)
    const response = await withRetry(() =>
      llm.generate({ system: systemPrompt, conversation, temperature, tools: toolList, schema: outputSchema })
    );
    ctx.trace.addUsage(response.usage);

    const calls = response.toolCalls;

    // Step 2a: no tool calls → this is the final answer
    if (!calls || calls.length === 0) {
      const text = response.text || '';
      if (outputSchema) {
        const json = safeJsonParse(text);
        ctx.trace.add('agent', `${name} → answered (JSON)`, '', json);
        return { text, json };
      }
      ctx.trace.add('agent', `${name} → answered`, `after ${step} AI call(s)`);
      return { text };
    }

    // Step 2b: the AI wants tools. Run each one and collect the results.
    // Step 3: run every requested tool and collect the results
    const results = [];
    for (const call of calls) {
      const traceStep = ctx.trace.add('tool', `Tool: ${call.name}`, 'running…', { args: call.args });
      const result = await safeExecute(call, ctx);
      traceStep.detail = summarizeResult(result);
      traceStep.data.result = result;

      results.push({ id: call.id, name: call.name, result });
    }

    // Step 4: add the AI's request + our results to the conversation, then loop again
    llm.appendToolTurn(conversation, response, results);
  }

  ctx.trace.add('error', `${name} → stopped`, `Reached MAX_STEPS (${MAX_STEPS})`);
  return { text: 'Sorry, I could not finish this request. Please try asking in a simpler way.' };
}

// Run a tool, but never let one broken tool crash the whole request.
async function safeExecute(call, ctx) {
  try {
    return await executeTool(call.name, call.args, ctx);
  } catch (err) {
    // AI problems (rate limit, bad API key) → stop and let the route show a friendly message
    if (isAiApiError(err)) throw err;
    console.error(`Tool ${call.name} failed:`, err);
    const { message } = toFriendlyError(err);
    ctx.trace.add('error', `Tool ${call.name} failed`, message);
    return { error: message };
  }
}

// One-line summary of a tool result for the Behind the Scenes timeline.
function summarizeResult(r) {
  if (r.error) return `❌ ${r.error}`;
  if (r.status === 'pending_approval') return '⏳ PENDING APPROVAL';
  if (r.totalFree !== undefined) return `${r.totalFree} free slots on ${r.day} ${r.date}`;
  if (r.results) return `${r.results.length} chunks found`;
  if (r.doctors) return `${r.doctors.length} doctor(s)`;
  if (r.appointments) return `${r.appointments.length} appointment(s)`;
  if (r.message) return r.message;
  return 'done';
}

function safeJsonParse(text) {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}
