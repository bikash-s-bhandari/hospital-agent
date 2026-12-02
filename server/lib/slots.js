// =============================================================
// lib/slots.js — appointment slot rules
// -------------------------------------------------------------
// Free slots = all slots from the doctor's schedule − already booked slots.
// Used by: tools/doctors.js (checkAvailability), tools/appointments.js (booking)
// =============================================================
import { todayInNepal, nowTimeInNepal, dayOfWeek, daysBetween } from './dates.js';

export const MAX_DAYS_AHEAD = 30;

// "HH:mm" ↔ minutes since midnight (easier to add 15 minutes)
const toMinutes = (t) => {
  const [h, m] = t.split(':').map(Number);
  return h * 60 + m;
};
const toTime = (mins) =>
  `${String(Math.floor(mins / 60)).padStart(2, '0')}:${String(mins % 60).padStart(2, '0')}`;

// ("10:00", "11:00", 15) → ["10:00", "10:15", "10:30", "10:45"]
export function generateSlots(startTime, endTime, slotMinutes = 15) {
  const slots = [];
  for (let m = toMinutes(startTime); m + slotMinutes <= toMinutes(endTime); m += slotMinutes) {
    slots.push(toTime(m));
  }
  return slots;
}

// Returns an error message if the date is not allowed, otherwise null.
export function checkDateRules(date, doctor) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return 'Date must be in YYYY-MM-DD format.';

  const today = todayInNepal();
  const diff = daysBetween(today, date);
  const day = dayOfWeek(date);

  if (diff < 0) return `${date} is in the past. Today is ${today}.`;
  if (diff > MAX_DAYS_AHEAD) return `Bookings are only open for the next ${MAX_DAYS_AHEAD} days.`;
  if (day === 'Sat') return 'Saturday is a public holiday. The OPD is closed.';
  if (doctor && !doctor.days.includes(day)) {
    return `${doctor.name} does not work on ${day}. Working days: ${doctor.days.join(', ')}.`;
  }
  return null;
}

// Free slots for a doctor on a date, given a list of already booked times.
export function freeSlots(doctor, date, bookedTimes = []) {
  let slots = generateSlots(doctor.startTime, doctor.endTime, doctor.slotMinutes);
  slots = slots.filter((t) => !bookedTimes.includes(t));

  // If the date is today, hide times that have already passed.
  if (date === todayInNepal()) {
    const now = nowTimeInNepal();
    slots = slots.filter((t) => t > now);
  }
  return slots;
}
