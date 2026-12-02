// =============================================================
// tools/appointments.js — getMyAppointments, book, cancel
// -------------------------------------------------------------
// Booking and cancelling have TWO parts:
//   prepare...() → checks everything, builds a summary (no data changed)
//   run...()     → actually changes the database (only after human approval)
// 🔐 `user` always comes from the JWT (req.user), NEVER from the AI.
// =============================================================
import Appointment from '../models/Appointment.js';
import { todayInNepal, dayOfWeek } from '../lib/dates.js';
import { checkDateRules, freeSlots } from '../lib/slots.js';
import { findDoctor, bookedTimes } from './doctors.js';

// Format an appointment for the AI / frontend
export function appointmentInfo(a) {
  return {
    appointmentId: String(a._id),
    doctorName: a.doctor?.name,
    department: a.doctor?.department,
    roomNo: a.doctor?.roomNo,
    date: a.date,
    day: dayOfWeek(a.date),
    time: a.time,
    reason: a.reason,
    status: a.status,
    createdBy: a.createdBy,
  };
}

// ---------- getMyAppointments (no approval needed) ----------
export async function getMyAppointments(_args, user) {
  const list = await Appointment.find({
    patient: user._id,
    status: 'booked',
    date: { $gte: todayInNepal() },
  })
    .populate('doctor')
    .sort({ date: 1, time: 1 });

  return { count: list.length, appointments: list.map(appointmentInfo) };
}

// ---------- bookAppointment ----------
// Shared check used by BOTH prepare and run (run re-checks because the
// slot may have been taken while the user was deciding).
async function checkSlot({ doctorId, date, time }) {
  const { doctor, error } = await findDoctor(doctorId);
  if (error) return { error };

  const ruleError = checkDateRules(date, doctor);
  if (ruleError) return { error: ruleError };

  const free = freeSlots(doctor, date, await bookedTimes(doctorId, date));
  if (!free.includes(time)) {
    return { error: `${time} is not available for ${doctor.name} on ${date}. Free slots: ${free.join(', ') || 'none'}.` };
  }
  return { doctor };
}

export async function prepareBooking(args) {
  const { doctor, error } = await checkSlot(args);
  if (error) return { error };
  return {
    summary: `Book ${doctor.name} (${doctor.department}) — ${dayOfWeek(args.date)} ${args.date}, ${args.time} · Room ${doctor.roomNo} · Fee NPR ${doctor.fee}`,
  };
}

export async function runBooking(args, user) {
  const { doctor, error } = await checkSlot(args); // re-check!
  if (error) return { error };

  const appt = await Appointment.create({
    patient: user._id,
    doctor: doctor._id,
    date: args.date,
    time: args.time,
    reason: args.reason,
    createdBy: 'ai',
  });
  appt.doctor = doctor;
  return { success: true, message: 'Appointment booked', appointment: appointmentInfo(appt) };
}

// ---------- cancelAppointment ----------
async function findMyBookedAppointment(appointmentId, user) {
  // Filtering by patient = user._id means a patient can NEVER touch someone else's appointment.
  const appt = await Appointment.findOne({ _id: appointmentId, patient: user._id }).populate('doctor');
  if (!appt) return { error: 'Appointment not found in your appointments.' };
  if (appt.status !== 'booked') return { error: `This appointment is already ${appt.status}.` };
  if (appt.date < todayInNepal()) return { error: 'Past appointments cannot be cancelled.' };
  return { appt };
}

export async function prepareCancel({ appointmentId }, user) {
  const { appt, error } = await findMyBookedAppointment(appointmentId, user);
  if (error) return { error };
  return {
    summary: `Cancel appointment with ${appt.doctor.name} (${appt.doctor.department}) — ${dayOfWeek(appt.date)} ${appt.date}, ${appt.time}`,
  };
}

export async function runCancel({ appointmentId }, user) {
  const { appt, error } = await findMyBookedAppointment(appointmentId, user);
  if (error) return { error };
  appt.status = 'cancelled';
  await appt.save();
  return { success: true, message: 'Appointment cancelled', appointment: appointmentInfo(appt) };
}
