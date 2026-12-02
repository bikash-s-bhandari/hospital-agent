// Single Agent (Build Phase 4) — ONE agent with ALL tools.
// 👩‍🎓 Compare with the multi-agent version: one big prompt + many tools
// works, but it gets harder to control as the app grows. That is why we split.
import { singleAgentPrompt } from './prompts.js';

export function singleAgent() {
  return {
    name: 'Single Agent',
    systemPrompt: singleAgentPrompt(),
    tools: [
      'searchHospitalDocs',
      'searchDoctors',
      'checkAvailability',
      'getMyAppointments',
      'bookAppointment',
      'cancelAppointment',
    ],
    temperature: 0.2,
  };
}
