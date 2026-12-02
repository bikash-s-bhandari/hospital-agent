// =============================================================
// lib/providers/gemini.js — Google Gemini adapter
// -------------------------------------------------------------
// Implements the SAME small interface as providers/openai.js
// (see lib/ai.js for the interface). Only this file knows Gemini's format.
// =============================================================
import { GoogleGenAI } from '@google/genai';

export const GEMINI_DEFAULTS = {
  chatModel: 'gemini-3.1-flash-lite',
  embedModel: 'gemini-embedding-001',
};

// Our neutral schemas use lowercase JSON-Schema types ("object", "string").
// Gemini wants uppercase ("OBJECT", "STRING"), so convert recursively.
function toGeminiSchema(schema) {
  if (Array.isArray(schema)) return schema.map(toGeminiSchema);
  if (!schema || typeof schema !== 'object') return schema;
  const out = {};
  for (const [key, value] of Object.entries(schema)) {
    if (key === 'type' && typeof value === 'string') out[key] = value.toUpperCase();
    else if (key === 'properties') out[key] = Object.fromEntries(Object.entries(value).map(([k, v]) => [k, toGeminiSchema(v)]));
    else if (key === 'items') out[key] = toGeminiSchema(value);
    else out[key] = value;
  }
  return out;
}

const normalizeUsage = (u) =>
  u ? { promptTokens: u.promptTokenCount || 0, outputTokens: u.candidatesTokenCount || 0, totalTokens: u.totalTokenCount || 0 } : null;

export function createGeminiProvider({ apiKey, chatModel, embedModel, timeoutMs, dimensions }) {
  const client = new GoogleGenAI({ apiKey, httpOptions: { timeout: timeoutMs } });

  return {
    name: 'gemini',
    chatModel,
    embedModel,

    // our { role: 'user'|'assistant', content } → Gemini { role: 'user'|'model', parts }
    toNative(messages) {
      return messages.map((m) => ({ role: m.role === 'user' ? 'user' : 'model', parts: [{ text: m.content }] }));
    },

    // Streaming: resolves once the request is accepted, then yields { text } pieces and one { usage }.
    async stream({ system, conversation, temperature }) {
      const stream = await client.models.generateContentStream({
        model: chatModel,
        contents: conversation,
        config: { systemInstruction: system, temperature },
      });
      return (async function* () {
        let usage = null;
        for await (const chunk of stream) {
          if (chunk.text) yield { text: chunk.text };
          if (chunk.usageMetadata) usage = chunk.usageMetadata;
        }
        yield { usage: normalizeUsage(usage) };
      })();
    },

    // One request. Returns { text, toolCalls: [{ id, name, args }], usage, turn }
    async generate({ system, conversation, temperature, tools, schema }) {
      const config = { systemInstruction: system, temperature };
      if (tools?.length) {
        config.tools = [
          { functionDeclarations: tools.map((t) => ({ ...t, parameters: t.parameters ? toGeminiSchema(t.parameters) : undefined })) },
        ];
      }
      if (schema) {
        config.responseMimeType = 'application/json';
        config.responseSchema = toGeminiSchema(schema);
      }
      const response = await client.models.generateContent({ model: chatModel, contents: conversation, config });
      const calls = response.functionCalls || [];
      return {
        text: calls.length ? '' : response.text || '',
        toolCalls: calls.map((c) => ({ id: c.id, name: c.name, args: c.args })),
        usage: normalizeUsage(response.usageMetadata),
        turn: response.candidates?.[0]?.content, // keep original (it holds hidden "thought signatures")
      };
    },

    // Add the AI's tool request + our tool results to the conversation.
    appendToolTurn(conversation, response, results) {
      conversation.push(response.turn);
      conversation.push({
        role: 'user',
        parts: results.map((r) => ({ functionResponse: { id: r.id, name: r.name, response: r.result } })),
      });
    },

    async embed(texts, taskType) {
      const response = await client.models.embedContent({
        model: embedModel,
        contents: texts,
        config: { taskType, outputDimensionality: dimensions },
      });
      return response.embeddings.map((e) => e.values);
    },
  };
}
