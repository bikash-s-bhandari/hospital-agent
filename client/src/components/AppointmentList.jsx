// AppointmentList — "My Appointments" (reloads when refreshKey changes, e.g. after booking).
import { useEffect, useState } from 'react';
import { api } from '../api/client.js';

const STATUS_STYLE = {
  booked: 'bg-green-100 text-green-800',
  cancelled: 'bg-slate-200 text-slate-600',
  completed: 'bg-sky-100 text-sky-800',
};

export default function AppointmentList({ refreshKey }) {
  const [appointments, setAppointments] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    api('/appointments/me')
      .then((data) => setAppointments(data.appointments))
      .catch((err) => setError(err.message));
  }, [refreshKey]);

  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kathmandu' }).format(new Date());
  const upcoming = appointments.filter((a) => a.status === 'booked' && a.date >= today);
  const others = appointments.filter((a) => !upcoming.includes(a));

  return (
    <div className="p-4">
      <h2 className="mb-3 font-bold">📅 My Appointments</h2>
      {error && <p className="text-sm text-red-600">{error}</p>}
      {upcoming.length === 0 && <p className="text-sm text-slate-400">No upcoming appointments.</p>}

      <ul className="space-y-2">
        {upcoming.map((a) => (
          <AppointmentItem key={a.appointmentId} a={a} />
        ))}
      </ul>

      {others.length > 0 && (
        <details className="mt-4">
          <summary className="cursor-pointer text-sm text-slate-500">Past & cancelled ({others.length})</summary>
          <ul className="mt-2 space-y-2">
            {others.map((a) => (
              <AppointmentItem key={a.appointmentId} a={a} />
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}

function AppointmentItem({ a }) {
  return (
    <li className="rounded-lg border border-slate-200 bg-white p-3 text-sm">
      <div className="flex items-center justify-between gap-2">
        <b>{a.doctorName}</b>
        <span className={`rounded px-2 py-0.5 text-xs ${STATUS_STYLE[a.status]}`}>{a.status}</span>
      </div>
      <div className="text-slate-500">{a.department} · Room {a.roomNo}</div>
      <div className="mt-1">
        🗓️ {a.day} {a.date} · ⏰ {a.time}
      </div>
      {a.createdBy === 'ai' && <div className="mt-1 text-xs text-indigo-600">🤖 booked by AI assistant</div>}
    </li>
  );
}
