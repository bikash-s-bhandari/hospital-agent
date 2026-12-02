// Triage Agent — symptoms → department + urgency. No tools, JSON output.
import { Type } from '../lib/ai.js';
import { TRIAGE_AGENT_PROMPT } from './prompts.js';

export const DEPARTMENTS = [
  'Cardiology',
  'General Medicine',
  'Orthopedics',
  'Pediatrics',
  'Gynecology',
  'ENT',
  'Dermatology',
];

// The exact JSON shape the AI must return
const TRIAGE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    department: { type: Type.STRING, enum: DEPARTMENTS },
    urgency: { type: Type.STRING, enum: ['routine', 'soon', 'emergency'] },
    reason: { type: Type.STRING },
    message: { type: Type.STRING },
    handoff: { type: Type.STRING, enum: ['appointment', 'none'] }, // "none" = no handoff
  },
  required: ['department', 'urgency', 'reason', 'message', 'handoff'],
};

export const triageAgent = {
  name: 'Triage Agent',
  systemPrompt: TRIAGE_AGENT_PROMPT,
  tools: [], // no tools: it only thinks and returns JSON
  outputSchema: TRIAGE_SCHEMA,
  temperature: 0.2,
};
