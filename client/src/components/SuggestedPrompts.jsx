// SuggestedPrompts — clickable example questions (fast seminar demo).
export default function SuggestedPrompts({ prompts, onPick, disabled }) {
  return (
    <div className="flex flex-wrap gap-2">
      {prompts.map((p) => (
        <button
          key={p}
          onClick={() => onPick(p)}
          disabled={disabled}
          className="rounded-full border border-teal-200 bg-white px-3 py-1 text-sm text-teal-800 hover:bg-teal-50 disabled:opacity-50"
        >
          {p}
        </button>
      ))}
    </div>
  );
}
