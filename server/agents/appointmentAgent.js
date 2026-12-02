// Appointment Agent — doctors, slots, booking, cancelling.
// It is a function (not a constant) because the prompt contains TODAY's date
// and, after a handoff, a note from the Triage Agent.
import { appointmentAgentPrompt } from './prompts.js';

export function appointmentAgent(handoffNote = '') {
  return {
    name: 'Appointment Agent',
    systemPrompt: appointmentAgentPrompt(handoffNote),
    tools: ['searchDoctors', 'checkAvailability', 'getMyAppointments', 'bookAppointment', 'cancelAppointment'],
    temperature: 0.2,
  };
}
