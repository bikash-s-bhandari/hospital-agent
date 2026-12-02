// =============================================================
// agents/orchestrator.js — the MULTI-AGENT flow for Assistant mode
// -------------------------------------------------------------
//   Safety Check ──(emergency)──► stop
//        │
//     Router ──► Info Agent        (tool: searchHospitalDocs)
//            ├─► Triage Agent      (JSON) ──handoff──► Appointment Agent
//            └─► Appointment Agent (tools: doctors + appointments)
//
// Max 1 handoff per message: only Triage can hand off, and the
// Appointment Agent cannot hand off again → no loops possible.
// Used by: routes/assistant.js
// =============================================================
import { checkEmergency, EMERGENCY_MESSAGE } from '../lib/safety.js';
import { runAgent } from './runAgent.js';
import { routeMessage } from './router.js';
import { infoAgent } from './infoAgent.js';
import { triageAgent } from './triageAgent.js';
import { appointmentAgent } from './appointmentAgent.js';
import { singleAgent } from './singleAgent.js';

// mode: "multi" (default) or "single" (Phase 4 teaching version)
export async function runAssistant({ messages, user, trace, mode = 'multi' }) {
  const ctx = { user, trace, approvals: [], sources: [] };
  const lastMessage = messages[messages.length - 1].content;

  // Small helper to build the API response
  const respond = (extra) => ({ approvals: ctx.approvals, sources: ctx.sources, ...extra });

  // ---- Step 1: Safety check (no AI) ----
  const safety = checkEmergency(lastMessage);
  if (safety.isEmergency) {
    trace.add('safety', 'Safety Check → EMERGENCY', `matched "${safety.matched}" → AI skipped`);
    return respond({ emergency: true, reply: EMERGENCY_MESSAGE, agent: null });
  }
  trace.add('safety', 'Safety Check → OK', 'no emergency keywords');

  // ---- Phase 4 version: one agent does everything ----
  if (mode === 'single') {
    const result = await runAgent(singleAgent(), messages, ctx);
    return respond({ reply: result.text, agent: 'single' });
  }

  // ---- Step 2: Router picks an agent ----
  const { agent } = await routeMessage(messages, trace);

  // ---- Step 3: Run the chosen agent ----
  if (agent === 'appointment') {
    const result = await runAgent(appointmentAgent(), messages, ctx);
    return respond({ reply: result.text, agent });
  }

  if (agent === 'triage') {
    const result = await runAgent(triageAgent, messages, ctx);
    const triage = result.json;
    if (!triage) return respond({ reply: result.text || 'Sorry, please describe your symptoms again.', agent });

    // Triage says emergency → show the emergency card, no handoff
    if (triage.urgency === 'emergency') {
      trace.add('safety', 'Triage → EMERGENCY urgency', 'emergency card shown, no handoff');
      return respond({ emergency: true, reply: EMERGENCY_MESSAGE, triage, agent });
    }

    // ---- Step 4 (optional): Handoff to the Appointment Agent (max 1) ----
    if (triage.handoff === 'appointment') {
      const note = `The patient should see ${triage.department} (urgency: ${triage.urgency}). Reason: ${triage.reason}. Find ${triage.department} doctors and offer the earliest free slots.`;
      trace.add('handoff', 'Handoff: Triage → Appointment Agent', `department: ${triage.department}`, { note });

      const booking = await runAgent(appointmentAgent(note), messages, ctx);
      return respond({ reply: `${triage.message}\n\n${booking.text}`, triage, agent: 'triage → appointment' });
    }

    return respond({ reply: triage.message, triage, agent });
  }

  // Default: info
  const result = await runAgent(infoAgent, messages, ctx);
  return respond({ reply: result.text, agent: 'info' });
}
