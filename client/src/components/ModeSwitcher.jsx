// ModeSwitcher — the 3 big mode buttons (Chat | Ask Hospital | Assistant).
import { MODES } from '../config/modes.js';

export default function ModeSwitcher({ mode, onChange }) {
  const active = MODES.find((m) => m.id === mode);

  return (
    <div>
      <div className="grid grid-cols-3 gap-2">
        {MODES.map((m) => (
          <button
            key={m.id}
            onClick={() => onChange(m.id)}
            className={`rounded-xl border-2 px-3 py-2 text-left transition ${
              m.id === mode ? 'border-teal-600 bg-teal-50' : 'border-transparent bg-white hover:border-slate-300'
            }`}
          >
            <div className="font-semibold">
              {m.icon} {m.name}
            </div>
            <div className="text-xs text-slate-500">{m.concept}</div>
          </button>
        ))}
      </div>
      <p className="mt-2 text-sm text-slate-600">{active.description}</p>
    </div>
  );
}
