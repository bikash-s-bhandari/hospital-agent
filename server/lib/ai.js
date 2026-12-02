// =============================================================
// lib/ai.js — ONE shared AI entry point for the whole backend
// -------------------------------------------------------------
// The provider is chosen ONLY in .env:
//
//     AI_PROVIDER=gemini   (default)   or   AI_PROVIDER=openai
//
// Every AI call in the app (chat, RAG, agents, embeddings) goes through `llm`.
// Nothing outside lib/providers/ knows if it is Gemini or OpenAI.
//
// A provider is an object with this interface:
//   toNative(messages)                       our messages → provider format
//   stream({system, conversation, temperature})   → async iterable of {text} … {usage}
//   generate({system, conversation, temperature, tools?, schema?})
//                                            → { text, toolCalls:[{id,name,args}], usage, turn }
//   appendToolTurn(conversation, response, results)   add tool request + results
//   embed(texts, taskType)                   → number[][]
//
// Tools and schemas are written once, as plain JSON Schema (see `Type` below).
// =============================================================
import { requireEnv } from './env.js';
import { createGeminiProvider, GEMINI_DEFAULTS } from './providers/gemini.js';
import { createOpenAIProvider, OPENAI_DEFAULTS } from './providers/openai.js';

// If the AI does not answer in 60 seconds, give up with a clear error.
export const AI_TIMEOUT_MS = 60_000;
export const EMBED_DIMENSIONS = 768; // must match the Atlas vector index (both providers support 768)

// Neutral JSON-Schema type names used by tools/ and agents/ (adapters convert them).
export const Type = { OBJECT: 'object', STRING: 'string' };

export const AI_PROVIDER = (process.env.AI_PROVIDER || 'gemini').trim().toLowerCase();

const PROVIDERS = {
  gemini: {
    create: createGeminiProvider,
    keyVar: 'GEMINI_API_KEY',
    chatVar: 'GEMINI_MODEL',
    embedVar: 'GEMINI_EMBED_MODEL',
    defaults: GEMINI_DEFAULTS,
  },
  openai: {
    create: createOpenAIProvider,
    keyVar: 'OPENAI_API_KEY',
    chatVar: 'OPENAI_MODEL',
    embedVar: 'OPENAI_EMBED_MODEL',
    defaults: OPENAI_DEFAULTS,
  },
};

const entry = PROVIDERS[AI_PROVIDER];
if (!entry) {
  console.error(`\n❌ Unknown AI_PROVIDER "${AI_PROVIDER}" in server/.env. Use "gemini" or "openai".\n`);
  process.exit(1);
}
requireEnv([entry.keyVar]); // only the chosen provider's key is required

export const llm = entry.create({
  apiKey: process.env[entry.keyVar],
  chatModel: process.env[entry.chatVar] || entry.defaults.chatModel,
  embedModel: process.env[entry.embedVar] || entry.defaults.embedModel,
  timeoutMs: AI_TIMEOUT_MS,
  dimensions: EMBED_DIMENSIONS,
});

export const CHAT_MODEL = llm.chatModel;
export const EMBED_MODEL = llm.embedModel;

// Add up token usage from many AI calls (shown in the Behind the Scenes panel).
// `usage` is already normalized by the provider: { promptTokens, outputTokens, totalTokens }
export function addUsage(total, usage) {
  if (!usage) return total;
  total.promptTokens += usage.promptTokens || 0;
  total.outputTokens += usage.outputTokens || 0;
  total.totalTokens += usage.totalTokens || 0;
  total.aiCalls += 1;
  return total;
}

export function emptyUsage() {
  return { promptTokens: 0, outputTokens: 0, totalTokens: 0, aiCalls: 0 };
}
