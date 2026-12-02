// Info Agent — hospital information, uses the RAG tool. (Config only; the loop is in runAgent.js)
import { INFO_AGENT_PROMPT } from './prompts.js';

export const infoAgent = {
  name: 'Info Agent',
  systemPrompt: INFO_AGENT_PROMPT,
  tools: ['searchHospitalDocs'],
  temperature: 0.2,
};
