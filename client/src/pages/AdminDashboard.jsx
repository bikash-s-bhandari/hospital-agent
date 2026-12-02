// =============================================================
// pages/AdminDashboard.jsx — admin panel
// -------------------------------------------------------------
// Stat cards + 3 tabs: Documents (upload/list/delete), Appointments, Doctors
// APIs used: /api/admin/stats, /api/admin/documents, /api/admin/appointments, /api/doctors
// =============================================================
import { useCallback, useEffect, useState } from 'react';
import AppHeader from '../components/AppHeader.jsx';
import DocumentUploader from '../components/DocumentUploader.jsx';
import { api } from '../api/client.js';

export default function AdminDashboard() {
  const [tab, setTab] = useState('documents');
  const [stats, setStats] = useState(null);

  const loadStats = useCallback(() => {
    api('/admin/stats').then(setStats).catch(() => {});
  }, []);
  useEffect(loadStats, [loadStats]);

  return (
    <div className="min-h-screen">
      <AppHeader />
      <div className="mx-auto max-w-6xl space-y-6 p-4">
        <h1 className="text-2xl font-bold">Admin Dashboard</h1>

        {/* Stat cards */}
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <StatCard icon="👨‍⚕️" label="Doctors" value={stats?.doctors} />
          <StatCard icon="📅" label="Today's appointments" value={stats?.todayAppointments} sub={`${stats?.upcoming ?? '–'} upcoming · ${stats?.aiBooked ?? '–'} by AI`} />
          <StatCard icon="📄" label="Documents" value={stats?.documents} />
          <StatCard icon="🧩" label="Chunks (vectors)" value={stats?.chunks} />
        </div>

        {/* Tabs */}
        <div className="flex gap-2 border-b border-slate-300">
          {[
            ['documents', '📄 Documents'],
            ['appointments', '📅 Appointments'],
            ['doctors', '👨‍⚕️ Doctors'],
          ].map(([id, label]) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={`-mb-px px-4 py-2 ${tab === id ? 'border-b-2 border-teal-600 font-semibold text-teal-700' : 'text-slate-500'}`}
            >
              {label}
            </button>
          ))}
        </div>

        {tab === 'documents' && <DocumentsTab onChange={loadStats} />}
        {tab === 'appointments' && <AppointmentsTab />}
        {tab === 'doctors' && <DoctorsTab />}
      </div>
    </div>
  );
}

function StatCard({ icon, label, value, sub }) {
  return (
    <div className="rounded-xl bg-white p-4 shadow-sm">
      <div className="text-2xl">{icon}</div>
      <div className="text-3xl font-bold">{value ?? '–'}</div>
      <div className="text-sm text-slate-500">{label}</div>
      {sub && <div className="text-xs text-slate-400">{sub}</div>}
    </div>
  );
}

// ---------------- Documents ----------------
function DocumentsTab({ onChange }) {
  const [documents, setDocuments] = useState([]);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    api('/admin/documents')
      .then((d) => setDocuments(d.documents))
      .catch((e) => setError(e.message));
  }, []);
  useEffect(load, [load]);

  async function remove(doc) {
    if (!confirm(`Delete "${doc.filename}" and all its chunks?`)) return;
    try {
      await api(`/admin/documents/${doc._id}`, { method: 'DELETE' });
      load();
      onChange();
    } catch (e) {
      setError(e.message);
    }
  }

  return (
    <div className="space-y-4">
      <DocumentUploader
        onUploaded={() => {
          load();
          onChange();
        }}
      />
      {error && <p className="text-sm text-red-600">{error}</p>}
      <Table
        headers={['File', 'Chunks', 'Uploaded by', 'Date', '']}
        rows={documents.map((d) => [
          <span key="f">📄 {d.filename}</span>,
          d.chunkCount,
          d.uploadedBy?.name || 'script (npm run ingest)',
          new Date(d.createdAt).toLocaleString(),
          <button key="del" onClick={() => remove(d)} className="text-red-600 hover:underline">
            Delete
          </button>,
        ])}
        empty="No documents yet. Upload one above or run `npm run ingest`."
      />
    </div>
  );
}

// ---------------- Appointments ----------------
function AppointmentsTab() {
  const [appointments, setAppointments] = useState([]);
  const [date, setDate] = useState('');
  const [status, setStatus] = useState('');

  useEffect(() => {
    const params = new URLSearchParams();
    if (date) params.set('date', date);
    if (status) params.set('status', status);
    api(`/admin/appointments?${params}`).then((d) => setAppointments(d.appointments));
  }, [date, status]);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-3 text-sm">
        <label className="flex items-center gap-2">
          Date
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="rounded border px-2 py-1" />
        </label>
        <label className="flex items-center gap-2">
          Status
          <select value={status} onChange={(e) => setStatus(e.target.value)} className="rounded border px-2 py-1">
            <option value="">All</option>
            <option value="booked">Booked</option>
            <option value="cancelled">Cancelled</option>
            <option value="completed">Completed</option>
          </select>
        </label>
        {(date || status) && (
          <button onClick={() => { setDate(''); setStatus(''); }} className="text-slate-500 hover:underline">
            Clear filters
          </button>
        )}
      </div>
      <Table
        headers={['Date', 'Time', 'Patient', 'Doctor', 'Reason', 'Status', 'Created by']}
        rows={appointments.map((a) => [
          `${a.day} ${a.date}`,
          a.time,
          a.patientName,
          `${a.doctorName} (${a.department})`,
          a.reason || '–',
          a.status,
          a.createdBy === 'ai' ? <span key="ai" className="font-semibold text-indigo-600">🤖 ai</span> : 'manual',
        ])}
        empty="No appointments match."
      />
    </div>
  );
}

// ---------------- Doctors (read-only) ----------------
function DoctorsTab() {
  const [doctors, setDoctors] = useState([]);
  useEffect(() => {
    api('/doctors').then((d) => setDoctors(d.doctors));
  }, []);

  return (
    <Table
      headers={['Name', 'Department', 'Days', 'Time', 'Fee (NPR)', 'Room']}
      rows={doctors.map((d) => [d.name, d.department, d.days.join(', '), d.time, d.feeNPR, d.roomNo])}
      empty="No doctors. Run `npm run seed`."
    />
  );
}

// Simple reusable table
function Table({ headers, rows, empty }) {
  return (
    <div className="overflow-x-auto rounded-xl bg-white shadow-sm">
      <table className="w-full text-left text-sm">
        <thead className="bg-slate-50 text-slate-600">
          <tr>
            {headers.map((h) => (
              <th key={h} className="px-3 py-2 font-semibold">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 && (
            <tr>
              <td colSpan={headers.length} className="px-3 py-6 text-center text-slate-400">
                {empty}
              </td>
            </tr>
          )}
          {rows.map((cells, i) => (
            <tr key={i} className="border-t border-slate-100">
              {cells.map((c, j) => (
                <td key={j} className="px-3 py-2">
                  {c}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
