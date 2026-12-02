// ApprovalCard — human-in-the-loop: the AI asked to book/cancel, YOU decide.
export default function ApprovalCard({ approval, onApprove, onReject }) {
  const { summary, state, tool } = approval;
  const isBooking = tool === 'bookAppointment';

  return (
    <div className="mt-3 rounded-lg border-2 border-amber-300 bg-amber-50 p-3">
      <div className="text-xs font-semibold uppercase text-amber-700">
        {isBooking ? '📅 Booking request' : '🗑️ Cancel request'} — needs your approval
      </div>
      <div className="mt-1 font-medium">{summary}</div>

      {state === 'pending' && (
        <div className="mt-2 flex gap-2">
          <button onClick={onApprove} className="rounded-lg bg-green-600 px-4 py-1.5 font-semibold text-white hover:bg-green-700">
            ✔ Approve
          </button>
          <button onClick={onReject} className="rounded-lg bg-slate-200 px-4 py-1.5 font-semibold hover:bg-slate-300">
            ✖ Reject
          </button>
        </div>
      )}
      {state === 'working' && <div className="mt-2 text-sm text-slate-500">Working…</div>}
      {state === 'approved' && <div className="mt-2 text-sm font-semibold text-green-700">✔ Approved</div>}
      {state === 'rejected' && <div className="mt-2 text-sm font-semibold text-slate-500">✖ Rejected by you</div>}
      {state === 'failed' && <div className="mt-2 text-sm font-semibold text-red-600">⚠️ Failed — see message below</div>}
    </div>
  );
}
