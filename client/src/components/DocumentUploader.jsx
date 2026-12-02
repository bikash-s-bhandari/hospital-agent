// DocumentUploader — drag & drop a PDF/TXT/MD file → backend ingests it into RAG.
import { useRef, useState } from 'react';
import { api } from '../api/client.js';

export default function DocumentUploader({ onUploaded }) {
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);
  const [status, setStatus] = useState({ type: '', text: '' });
  const [uploading, setUploading] = useState(false);

  async function upload(file) {
    if (!file) return;
    setUploading(true);
    setStatus({ type: 'info', text: `Uploading "${file.name}"… (extract → chunk → embed → save)` });
    try {
      const formData = new FormData();
      formData.append('file', file); // field name must be "file" (see server/routes/admin.js)
      const data = await api('/admin/documents', { method: 'POST', formData });
      setStatus({ type: 'ok', text: data.message });
      onUploaded?.();
    } catch (err) {
      setStatus({ type: 'error', text: err.message });
    } finally {
      setUploading(false);
    }
  }

  return (
    <div>
      <div
        onClick={() => inputRef.current.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          upload(e.dataTransfer.files[0]);
        }}
        className={`cursor-pointer rounded-xl border-2 border-dashed p-6 text-center transition ${
          dragging ? 'border-teal-500 bg-teal-50' : 'border-slate-300 bg-white hover:bg-slate-50'
        }`}
      >
        <div className="text-3xl">📄</div>
        <div className="font-medium">{uploading ? 'Processing…' : 'Drop a PDF, TXT or MD file here, or click to choose'}</div>
        <div className="text-xs text-slate-500">Max 10 MB. Same file name = replaces the old version.</div>
        <input
          ref={inputRef}
          type="file"
          accept=".pdf,.txt,.md"
          className="hidden"
          onChange={(e) => {
            upload(e.target.files[0]);
            e.target.value = '';
          }}
        />
      </div>
      {status.text && (
        <p
          className={`mt-2 text-sm ${
            status.type === 'error' ? 'text-red-600' : status.type === 'ok' ? 'text-green-700' : 'text-slate-600'
          }`}
        >
          {status.text}
        </p>
      )}
    </div>
  );
}
