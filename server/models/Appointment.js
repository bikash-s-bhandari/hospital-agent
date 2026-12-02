// Appointment — one patient, one doctor, one date + time.
import mongoose from 'mongoose';

const appointmentSchema = new mongoose.Schema(
  {
    patient: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    doctor: { type: mongoose.Schema.Types.ObjectId, ref: 'Doctor', required: true },
    date: { type: String, required: true }, // "YYYY-MM-DD"
    time: { type: String, required: true }, // "HH:mm"
    reason: String,
    status: { type: String, enum: ['booked', 'cancelled', 'completed'], default: 'booked' },
    createdBy: { type: String, enum: ['ai', 'manual'], default: 'manual' },
  },
  { timestamps: true }
);

// Database-level protection against double booking:
// only ONE "booked" appointment per doctor + date + time.
// (Cancelled ones are ignored thanks to the partial filter.)
appointmentSchema.index(
  { doctor: 1, date: 1, time: 1 },
  { unique: true, partialFilterExpression: { status: 'booked' } }
);

export default mongoose.model('Appointment', appointmentSchema);
