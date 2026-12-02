// =============================================================
// lib/providers/openai.js — OpenAI adapter
// -------------------------------------------------------------
// Implements the SAME small interface as providers/gemini.js
// (see lib/ai.js for the interface). Only this file knows OpenAI's format.
// =============================================================
import OpenAI from 'openai';

export const OPENAI_DEFAULTS = {
  chatModel: 'gpt-4o-mini',
  embedModel: 'text-embedding-3-small',
};

// Reasoning models (o1, o3, gpt-5…) only accept the default temperature.
const supportsTemperature = (model) => !/^(o\d|gpt-5)/i.test(model);

// OpenAI "strict" JSON output needs: every object has additionalProperties:false
// and lists ALL its properties in `required`. Our schemas already do this
// except for the flag, so add it recursively.
function toStrictSchema(schema) {
  if (Array.isArray(schema)) return schema.map(toStrictSchema);
  if (!schema || typeof schema !== 'object') return schema;
  const out = { ...schema };
  if (out.properties) {
    out.properties = Object.fromEntries(Object.entries(out.properties).map(([k, v]) => [k, toStrictSchema(v)]));
    out.required = Object.keys(out.properties);
    out.additionalProperties = false;
  }
  if (out.items) out.items = toStrictSchema(out.items);
  return out;
}

const normalizeUsage = (u) =>
  u ? { promptTokens: u.prompt_tokens || 0, outputTokens: u.completion_tokens || 0, totalTokens: u.total_tokens || 0 } : null;

export function createOpenAIProvider({ apiKey, chatModel, embedModel, timeoutMs, dimensions }) {
  // maxRetries: 0 → our own withRetry() (lib/retry.js) handles retries
  const client = new OpenAI({ apiKey, timeout: timeoutMs, maxRetries: 0 });
  const withTemp = (temperature) => (supportsTemperature(chatModel) ? { temperature } : {});

  return {
    name: 'openai',
    chatModel,
    embedModel,

    // our { role: 'user'|'assistant', content } is already OpenAI's format
    toNative(messages) {
      return messages.map((m) => ({ role: m.role === 'user' ? 'user' : 'assistant', content: m.content }));
    },

    async stream({ system, conversation, temperature }) {
      const stream = await client.chat.completions.create({
        model: chatModel,
        messages: [{ role: 'system', content: system }, ...conversation],
        stream: true,
        stream_options: { include_usage: true },
        ...withTemp(temperature),
      });
      return (async function* () {
        let usage = null;
        for await (const chunk of stream) {
          const text = chunk.choices?.[0]?.delta?.content;
          if (text) yield { text };
          if (chunk.usage) usage = chunk.usage;
        }
        yield { usage: normalizeUsage(usage) };
      })();
    },

    async generate({ system, conversation, temperature, tools, schema }) {
      const params = {
        model: chatModel,
        messages: [{ role: 'system', content: system }, ...conversation],
        ...withTemp(temperature),
      };
      if (tools?.length) {
        params.tools = tools.map((t) => ({
          type: 'function',
          function: {
            name: t.name,
            description: t.description,
            parameters: t.parameters || { type: 'object', properties: {} },
          },
        }));
      }
      if (schema) {
        params.response_format = {
          type: 'json_schema',
          json_schema: { name: 'response', strict: true, schema: toStrictSchema(schema) },
        };
      }

      const response = await client.chat.completions.create(params);
      const message = response.choices[0].message;
      const toolCalls = (message.tool_calls || []).map((c) => {
        let args = {};
        try {
          args = JSON.parse(c.function.arguments || '{}');
        } catch {
          /* bad JSON from the AI → empty args → our zod validation reports it */
        }
        return { id: c.id, name: c.function.name, args };
      });
      return { text: message.content || '', toolCalls, usage: normalizeUsage(response.usage), turn: message };
    },

    appendToolTurn(conversation, response, results) {
      conversation.push(response.turn); // the assistant message that contains tool_calls
      for (const r of results) {
        conversation.push({ role: 'tool', tool_call_id: r.id, content: JSON.stringify(r.result) });
      }
    },

    async embed(texts) {
      // OpenAI has no "taskType" (document vs query), so it is ignored here.
      const response = await client.embeddings.create({ model: embedModel, input: texts, dimensions });
      return response.data.map((d) => d.embedding);
    },
  };
}
