// =============================================================
// tools/index.js — the TOOL REGISTRY (what the AI is allowed to do)
// -------------------------------------------------------------
// Each tool has:
//   declaration   → name + description + parameters, sent to the AI
//                   (the AI reads this to decide WHEN and HOW to call it)
//   schema        → zod schema: we NEVER trust AI arguments blindly
//   needsApproval → true = changes data → must wait for a human click
//   run           → the real code that runs
//   prepare       → (approval tools only) check + build a summary, change nothing
//
// executeTool() is called by agents/runAgent.js for every function call.
// =============================================================
import { z } from 'zod';
import { Type } from '../lib/ai.js';
import PendingAction from '../models/PendingAction.js';
import { formatZodError } from '../middleware/validate.js';
import { searchHospitalDocs, chunksForTrace, searchMethod, toEnglishQuery } from './hospitalDocs.js';
import { searchDoctors, checkAvailability } from './doctors.js';
import {
  getMyAppointments,
  prepareBooking,
  runBooking,
  prepareCancel,
  runCancel,
} from './appointments.js';

const APPROVAL_MINUTES = 10;

// Reusable zod pieces
const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'must be a valid id from a previous tool result');
const dateStr = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'must be YYYY-MM-DD');
const timeStr = z.string().regex(/^\d{2}:\d{2}$/, 'must be HH:mm');

export const TOOLS = {
  // ---------------------------------------------------------
  searchHospitalDocs: {
    needsApproval: false,
    declaration: {
      name: 'searchHospitalDocs',
      description:
        'Search the official Sudur Care hospital documents (services, OPD hours, doctor schedules, test preparation, policies, fees). Use this before answering any hospital-specific question.',
      parameters: {
        type: Type.OBJECT,
        properties: { query: { type: Type.STRING, description: 'What to search for, e.g. "MRI preparation"' } },
        required: ['query'],
      },
    },
    schema: z.object({ query: z.string().min(2) }),
    run: async ({ query }, ctx) => {
      // Documents are in English → translate a Nepali query before searching
      const { query: englishQuery } = await toEnglishQuery(query);
      const chunks = await searchHospitalDocs(englishQuery);
      // Number refs continuously if the agent searches more than once: [1]..[4], [5]..[8]
      const offset = ctx.sources.length;
      const numbered = chunks.map((c, i) => ({ ...c, ref: offset + i + 1 }));
      ctx.sources.push(...numbered);
      ctx.trace.add('rag', `Retrieved ${numbered.length} chunks`, `query: "${englishQuery}" · ${searchMethod()}`, { chunks: chunksForTrace(numbered) });

      if (numbered.length === 0) return { results: [], note: 'Nothing found in the hospital documents.' };
      return { results: numbered.map(({ ref, source, part, text }) => ({ ref, source, part, text })) };
    },
  },

  // ---------------------------------------------------------
  searchDoctors: {
    needsApproval: false,
    declaration: {
      name: 'searchDoctors',
      description:
        'Find hospital doctors. Filter by department (Cardiology, General Medicine, Orthopedics, Pediatrics, Gynecology, ENT, Dermatology), doctor name, and/or working day. Returns doctorId, schedule, fee and room.',
      parameters: {
        type: Type.OBJECT,
        properties: {
          department: { type: Type.STRING, description: 'Department name, e.g. "Cardiology"' },
          name: { type: Type.STRING, description: 'Part of the doctor name' },
          day: { type: Type.STRING, description: 'Day of week: Sun, Mon, Tue, Wed, Thu, Fri' },
        },
      },
    },
    schema: z.object({
      department: z.string().optional(),
      name: z.string().optional(),
      day: z.string().optional(),
    }),
    run: (args) => searchDoctors(args),
  },

  // ---------------------------------------------------------
  checkAvailability: {
    needsApproval: false,
    declaration: {
      name: 'checkAvailability',
      description: 'Get the free appointment time slots of one doctor on one date.',
      parameters: {
        type: Type.OBJECT,
        properties: {
          doctorId: { type: Type.STRING, description: 'doctorId from searchDoctors' },
          date: { type: Type.STRING, description: 'Date in YYYY-MM-DD format' },
        },
        required: ['doctorId', 'date'],
      },
    },
    schema: z.object({ doctorId: objectId, date: dateStr }),
    run: (args) => checkAvailability(args),
  },

  // ---------------------------------------------------------
  getMyAppointments: {
    needsApproval: false,
    declaration: {
      name: 'getMyAppointments',
      description: "List the logged-in patient's upcoming booked appointments (with appointmentId).",
    },
    schema: z.object({}),
    run: (args, ctx) => getMyAppointments(args, ctx.user),
  },

  // ---------------------------------------------------------
  bookAppointment: {
    needsApproval: true, // ⚠️ changes data
    declaration: {
      name: 'bookAppointment',
      description:
        'Request to book an appointment for the logged-in patient. The booking is NOT done immediately: the patient must click Approve in the app.',
      parameters: {
        type: Type.OBJECT,
        properties: {
          doctorId: { type: Type.STRING, description: 'doctorId from searchDoctors' },
          date: { type: Type.STRING, description: 'YYYY-MM-DD' },
          time: { type: Type.STRING, description: 'HH:mm, must be one of the free slots' },
          reason: { type: Type.STRING, description: 'Short reason for the visit' },
        },
        required: ['doctorId', 'date', 'time'],
      },
    },
    schema: z.object({ doctorId: objectId, date: dateStr, time: timeStr, reason: z.string().max(200).optional() }),
    prepare: (args, ctx) => prepareBooking(args, ctx.user),
    run: (args, ctx) => runBooking(args, ctx.user),
  },

  // ---------------------------------------------------------
  cancelAppointment: {
    needsApproval: true, // ⚠️ changes data
    declaration: {
      name: 'cancelAppointment',
      description:
        "Request to cancel one of the patient's own appointments. NOT done immediately: the patient must click Approve.",
      parameters: {
        type: Type.OBJECT,
        properties: { appointmentId: { type: Type.STRING, description: 'appointmentId from getMyAppointments' } },
        required: ['appointmentId'],
      },
    },
    schema: z.object({ appointmentId: objectId }),
    prepare: (args, ctx) => prepareCancel(args, ctx.user),
    run: (args, ctx) => runCancel(args, ctx.user),
  },
};

// Neutral tool declarations for a list of tool names (the provider adapter converts the format).
export function toolDeclarations(names) {
  if (!names?.length) return undefined;
  return names.map((n) => TOOLS[n].declaration);
}

// Run ONE tool call requested by the AI.
// ctx = { user, trace, approvals, sources }
export async function executeTool(name, rawArgs, ctx) {
  const tool = TOOLS[name];
  if (!tool) return { error: `Unknown tool "${name}".` };

  // Step 1: validate the AI's arguments
  const parsed = tool.schema.safeParse(rawArgs || {});
  if (!parsed.success) return { error: `Invalid arguments: ${formatZodError(parsed.error)}` };
  const args = parsed.data;

  // Step 2: safe tools run immediately
  if (!tool.needsApproval) return tool.run(args, ctx);

  // Step 3: data-changing tools → check, save as PendingAction, wait for the human
  const prepared = await tool.prepare(args, ctx);
  if (prepared.error) return { error: prepared.error };

  const pending = await PendingAction.create({
    user: ctx.user._id,
    tool: name,
    args,
    summary: prepared.summary,
    expiresAt: new Date(Date.now() + APPROVAL_MINUTES * 60 * 1000),
  });

  const approval = { approvalId: String(pending._id), tool: name, summary: prepared.summary };
  ctx.approvals.push(approval);
  ctx.trace.add('approval', `${name} → PENDING APPROVAL`, prepared.summary, approval);

  return {
    status: 'pending_approval',
    approvalId: approval.approvalId,
    summary: prepared.summary,
    note: 'NOT done yet. Ask the patient to click the Approve button to confirm.',
  };
}

// Called by routes/assistant.js when the user clicks "Approve".
export async function runApprovedAction(pending, user) {
  const tool = TOOLS[pending.tool];
  return tool.run(pending.args, { user });
}
