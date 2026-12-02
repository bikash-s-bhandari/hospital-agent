// =============================================================
// routes/assistant.js — MODE 3: Assistant (multi-agent + tools + approval)
//   POST /api/assistant              { messages }  → { reply, approvals, triage?, trace }
//        ?mode=single                → Phase 4 single-agent version
//   POST /api/assistant/approve/:id  → runs the pending action (book/cancel)
//   POST /api/assistant/reject/:id   → discards it
// =============================================================
import { Router } from 'express';
import mongoose from 'mongoose';
import PendingAction from '../models/PendingAction.js';
import { createTrace } from '../lib/trace.js';
import { messagesSchema } from '../lib/schemas.js';
import { runAssistant } from '../agents/orchestrator.js';
import { runApprovedAction } from '../tools/index.js';
import { requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { sendErrorWithTrace } from '../middleware/errorHandler.js';

const router = Router();
router.use(requireAuth);

router.post('/', validateBody(messagesSchema), async (req, res) => {
  const trace = createTrace();
  const mode = req.query.mode === 'single' ? 'single' : 'multi';

  try {
    const result = await runAssistant({
      messages: req.body.messages.slice(-20),
      user: req.user,
      trace,
      mode,
    });
    res.json({ ...result, mode, trace: trace.toJSON() });
  } catch (err) {
    sendErrorWithTrace(res, err, trace);
  }
});

// Human-in-the-loop: the user clicked "Approve"
router.post('/approve/:id', async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ error: 'Approval not found.' });

  // findOneAndDelete = find + delete in ONE step, so double-clicking
  // "Approve" can never run the same action twice.
  // Filtering by user = you can only approve YOUR OWN actions.
  const pending = await PendingAction.findOneAndDelete({ _id: req.params.id, user: req.user._id });
  if (!pending) return res.status(404).json({ error: 'This request was not found or has already expired.' });
  if (pending.expiresAt < new Date()) {
    return res.status(410).json({ error: 'This request expired (10 minutes). Please ask the assistant again.' });
  }

  // Run the real tool. It re-checks everything (the slot may be taken now).
  const result = await runApprovedAction(pending, req.user);
  if (result.error) return res.status(409).json({ error: result.error });

  res.json({ ...result, tool: pending.tool, summary: pending.summary });
});

// The user clicked "Reject"
router.post('/reject/:id', async (req, res) => {
  if (mongoose.isValidObjectId(req.params.id)) {
    await PendingAction.deleteOne({ _id: req.params.id, user: req.user._id });
  }
  res.json({ ok: true, message: 'Cancelled by you' });
});

export default router;
