// =============================================================
// TraceStep — one row in the "AI Behind the Scenes" timeline
// -------------------------------------------------------------
// step = { step, type, label, detail, data?, ms }
// Click "JSON" to see the raw data (great for teaching!).
// =============================================================
import { useState } from 'react';

// Icon + color for each step type
const TYPE_STYLE = {
  safety: { icon: '🛡️', color: 'border-green-400 bg-green-50' },
  router: { icon: '🔀', color: 'border-purple-400 bg-purple-50' },
  agent: { icon: '🤖', color: 'border-indigo-400 bg-indigo-50' },
  tool: { icon: '🔧', color: 'border-sky-400 bg-sky-50' },
  rag: { icon: '📚', color: 'border-teal-400 bg-teal-50' },
  handoff: { icon: '🤝', color: 'border-pink-400 bg-pink-50' },
  approval: { icon: '⏳', color: 'border-amber-400 bg-amber-50' },
  llm: { icon: '🧠', color: 'border-slate-400 bg-slate-50' },
  error: { icon: '❌', color: 'border-red-400 bg-red-50' },
};

export default function TraceStep({ step }) {
  const [open, setOpen] = useState(false);
  const style = TYPE_STYLE[step.type] || TYPE_STYLE.llm;
  const isEmergency = step.label.includes('EMERGENCY');

  return (
    <li className={`rounded-lg border-l-4 p-2 text-sm ${isEmergency ? 'border-red-500 bg-red-50' : style.color}`}>
      <div className="flex items-start gap-2">
        <span className="w-5 shrink-0 text-right text-xs text-slate-400">{step.step}.</span>
        <span>{style.icon}</span>
        <div className="min-w-0 flex-1">
          <div className="font-semibold">{step.label}</div>
          {step.detail && <div className="break-words text-slate-600">{step.detail}</div>}
        </div>
        <span className="shrink-0 text-xs text-slate-400">{step.ms}ms</span>
      </div>

      {/* RAG steps: show the retrieved chunks nicely */}
      {step.data?.chunks && (
        <ul className="mt-2 space-y-1 pl-7">
          {step.data.chunks.map((c) => (
            <li key={c.ref} className="rounded bg-white p-2 text-xs shadow-sm">
              <div className="font-semibold">
                [{c.ref}] {c.source} · part {c.part} · <span className="text-teal-700">score {c.score}</span>
              </div>
              <div className="text-slate-500">{c.preview}</div>
            </li>
          ))}
        </ul>
      )}

      {step.data !== undefined && (
        <div className="pl-7">
          <button onClick={() => setOpen(!open)} className="mt-1 text-xs font-medium text-sky-700 hover:underline">
            {open ? '▾ Hide JSON' : '▸ Show JSON'}
          </button>
          {open && (
            <pre className="mt-1 max-h-72 overflow-auto rounded bg-slate-900 p-2 text-xs text-green-200">
              {JSON.stringify(step.data, null, 2)}
            </pre>
          )}
        </div>
      )}
    </li>
  );
}
