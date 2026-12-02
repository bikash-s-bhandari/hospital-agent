// =============================================================
// lib/dates.js — date helpers in Nepal time (Asia/Kathmandu)
// -------------------------------------------------------------
// Dates are stored as simple strings "YYYY-MM-DD" and times as "HH:mm".
// Strings are easy for students to read and easy for the AI to produce.
// Used by: lib/slots.js, tools/*, agents/prompts.js, scripts/seed.js
// =============================================================
export const TIMEZONE = 'Asia/Kathmandu';
export const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

// Today's date in Nepal, e.g. "2026-11-27"
export function todayInNepal() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: TIMEZONE }).format(new Date());
}

// Current time in Nepal, e.g. "14:05"
export function nowTimeInNepal() {
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: TIMEZONE,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(new Date());
}

// "2026-11-29" → "Sun"
export function dayOfWeek(dateStr) {
  return DAY_NAMES[new Date(`${dateStr}T00:00:00Z`).getUTCDay()];
}

// ("2026-11-27", 2) → "2026-11-29"
export function addDays(dateStr, days) {
  const d = new Date(`${dateStr}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

// Number of days from a to b ("2026-11-27", "2026-11-29") → 2
export function daysBetween(a, b) {
  return Math.round((new Date(`${b}T00:00:00Z`) - new Date(`${a}T00:00:00Z`)) / 86400000);
}

// "sunday" / "Sun" / "SUN" → "Sun"  (null if not a day name)
export function normalizeDay(input) {
  if (!input) return null;
  const short = input.trim().slice(0, 3).toLowerCase();
  return DAY_NAMES.find((d) => d.toLowerCase() === short) || null;
}

// Next N dates with day names — given to the AI so it never has to do date math.
export function upcomingDates(count = 14) {
  const today = todayInNepal();
  return Array.from({ length: count }, (_, i) => {
    const date = addDays(today, i);
    return { date, day: dayOfWeek(date) };
  });
}

// Next date (after today) that falls on the given day, e.g. next "Sun".
export function nextDateForDay(day) {
  const today = todayInNepal();
  for (let i = 1; i <= 7; i++) {
    const date = addDays(today, i);
    if (dayOfWeek(date) === day) return date;
  }
  return null;
}
