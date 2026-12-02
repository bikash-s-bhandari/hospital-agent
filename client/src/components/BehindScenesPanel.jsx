// =============================================================
// BehindScenesPanel — "what did the AI just do?" (latest message)
// -------------------------------------------------------------
// trace = { steps: [...], usage: { promptTokens, outputTokens, totalTokens, aiCalls }, totalMs }
// It comes from the backend (server/lib/trace.js).
// =============================================================
import TraceStep from './TraceStep.jsx';

export default function BehindScenesPanel({ trace, modeName }) {
  return (
    <div className="flex h-full flex-col">
      <div className="border-b border-slate-200 px-4 py-3">
        <h2 className="font-bold">🔍 AI Behind the Scenes</h2>
        <p className="text-xs text-slate-500">What happened for your latest message in {modeName} mode</p>
      </div>

      <div className="flex-1 overflow-y-auto p-3">
        {!trace ? (
          <p className="mt-6 text-center text-sm text-slate-400">Send a message to see each step here.</p>
        ) : (
          <ol className="space-y-2">
            {trace.steps.map((s) => (
              <TraceStep key={s.step} step={s} />
            ))}
          </ol>
        )}
      </div>

      {trace && (
        <div className="grid grid-cols-3 gap-2 border-t border-slate-200 p-3 text-center text-xs">
          <Stat label="Total time" value={`${(trace.totalMs / 1000).toFixed(1)}s`} />
          <Stat label="AI calls" value={trace.usage.aiCalls} />
          <Stat
            label="Tokens (in / out)"
            value={`${trace.usage.promptTokens} / ${trace.usage.outputTokens}`}
          />
        </div>
      )}
    </div>
  );
}

function Stat({ label, value }) {
  return (
    <div className="rounded-lg bg-slate-100 p-2">
      <div className="text-base font-bold">{value}</div>
      <div className="text-slate-500">{label}</div>
    </div>
  );
}
