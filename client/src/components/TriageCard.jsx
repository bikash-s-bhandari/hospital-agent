// TriageCard — shows the Triage Agent's JSON result: department + urgency.
const URGENCY_STYLE = {
  routine: 'bg-green-100 text-green-800',
  soon: 'bg-amber-100 text-amber-800',
  emergency: 'bg-red-100 text-red-800',
};

export default function TriageCard({ triage }) {
  return (
    <div className="mb-2 rounded-lg border border-indigo-200 bg-indigo-50 p-3 text-sm">
      <div className="flex flex-wrap items-center gap-2">
        <span>🩺 Suggested department:</span>
        <b className="text-indigo-900">{triage.department}</b>
        <span className={`rounded px-2 py-0.5 text-xs font-semibold ${URGENCY_STYLE[triage.urgency] || ''}`}>
          {triage.urgency}
        </span>
      </div>
      <div className="mt-1 text-slate-600">{triage.reason}</div>
      <div className="mt-1 text-xs text-slate-500">This is a suggestion, not a diagnosis.</div>
    </div>
  );
}
