// Doctor — weekly schedule is used to generate appointment slots (see lib/slots.js).
import mongoose from 'mongoose';

const doctorSchema = new mongoose.Schema({
  name: { type: String, required: true },
  department: { type: String, required: true }, // simple string, e.g. "Cardiology"
  specialty: String,
  qualification: String,
  days: [String], // e.g. ["Sun", "Tue", "Thu"]
  startTime: { type: String, required: true }, // "HH:mm"
  endTime: { type: String, required: true }, // "HH:mm"
  slotMinutes: { type: Number, default: 15 },
  fee: Number, // NPR
  roomNo: String,
  isActive: { type: Boolean, default: true },
});

export default mongoose.model('Doctor', doctorSchema);
