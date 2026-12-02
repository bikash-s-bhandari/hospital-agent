// SourcesList — the documents the RAG answer came from ([1], [2], ...).
export default function SourcesList({ sources }) {
  if (!sources?.length) return null;
  return (
    <div className="mt-3 border-t border-slate-200 pt-2">
      <div className="mb-1 text-xs font-semibold uppercase text-slate-500">Sources</div>
      <ul className="space-y-1 text-sm">
        {sources.map((s) => (
          <li key={s.ref} className={s.cited === false ? 'opacity-50' : ''} title={s.preview}>
            <span className="font-mono font-semibold text-teal-700">[{s.ref}]</span> 📄 {s.source}
            <span className="text-slate-500"> · part {s.part} · score {s.score}</span>
            {s.cited === false && <span className="text-xs text-slate-400"> (not cited)</span>}
          </li>
        ))}
      </ul>
    </div>
  );
}
