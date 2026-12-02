// PendingAction — an AI action waiting for the user's "Approve" click.
// The AI can REQUEST a booking/cancel, but only the human can confirm it.
import mongoose from 'mongoose';

const pendingActionSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  tool: { type: String, required: true }, // "bookAppointment" | "cancelAppointment"
  args: mongoose.Schema.Types.Mixed, // validated tool arguments
  summary: String, // human readable, e.g. "Book Dr. X — Sun 2026-11-29, 10:30"
  expiresAt: { type: Date, required: true },
});

// TTL index: MongoDB deletes the document automatically after expiresAt.
// (MongoDB checks about once a minute, so we ALSO check expiry in code.)
pendingActionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export default mongoose.model('PendingAction', pendingActionSchema);
