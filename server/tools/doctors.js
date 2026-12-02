// =============================================================
// tools/doctors.js — searchDoctors + checkAvailability
// -------------------------------------------------------------
// Tools return plain objects. If something is wrong we return
// { error: "..." } instead of throwing, so the AI can read the problem
// and explain it to the patient (or try again with better arguments).
// =============================================================
import Doctor from '../models/Doctor.js';
import Appointment from '../models/Appointment.js';
import { normalizeDay, dayOfWeek } from '../lib/dates.js';
import { checkDateRules, freeSlots } from '../lib/slots.js';

// Make user text safe to use inside a RegExp (e.g. "Dr." has a dot)
const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Short doctor info that we show to the AI / frontend
export function doctorInfo(d) {
  return {
    doctorId: String(d._id),
    name: d.name,
    department: d.department,
    specialty: d.specialty,
    qualification: d.qualification,
    days: d.days,
    time: `${d.startTime}–${d.endTime}`,
    feeNPR: d.fee,
    roomNo: d.roomNo,
  };
}

export async function searchDoctors({ department, name, day }) {
  const filter = { isActive: true };
  if (department) filter.department = new RegExp(escapeRegex(department.trim()), 'i');
  if (name) filter.name = new RegExp(escapeRegex(name.replace(/^dr\.?\s*/i, '').trim()), 'i');
  if (day) {
    const d = normalizeDay(day);
    if (!d) return { error: `"${day}" is not a valid day. Use Sun, Mon, Tue, Wed, Thu or Fri.` };
    if (d === 'Sat') return { doctors: [], note: 'Saturday is a holiday. No doctors work on Saturday.' };
    filter.days = d;
  }

  const doctors = await Doctor.find(filter).sort({ department: 1, name: 1 });
  return { count: doctors.length, doctors: doctors.map(doctorInfo) };
}

// Find a doctor by id and return either { doctor } or { error }
export async function findDoctor(doctorId) {
  const doctor = await Doctor.findById(doctorId);
  if (!doctor || !doctor.isActive) return { error: 'Doctor not found. Use searchDoctors to get a valid doctorId.' };
  return { doctor };
}

// Times already booked for a doctor on a date, e.g. ["10:00", "10:30"]
export async function bookedTimes(doctorId, date) {
  const booked = await Appointment.find({ doctor: doctorId, date, status: 'booked' }).select('time');
  return booked.map((a) => a.time);
}

export async function checkAvailability({ doctorId, date }) {
  const { doctor, error } = await findDoctor(doctorId);
  if (error) return { error };

  const ruleError = checkDateRules(date, doctor);
  if (ruleError) return { error: ruleError };

  const slots = freeSlots(doctor, date, await bookedTimes(doctorId, date));
  return {
    doctor: doctor.name,
    department: doctor.department,
    date,
    day: dayOfWeek(date),
    freeSlots: slots,
    totalFree: slots.length,
  };
}
