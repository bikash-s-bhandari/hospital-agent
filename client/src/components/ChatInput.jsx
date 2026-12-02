// ChatInput — text box + Send button. Enter = send, Shift+Enter = new line.
import { useState } from 'react';

export default function ChatInput({ onSend, disabled, placeholder }) {
  const [text, setText] = useState('');

  function submit(e) {
    e?.preventDefault();
    if (!text.trim() || disabled) return;
    onSend(text.trim());
    setText('');
  }

  return (
    <form onSubmit={submit} className="flex gap-2">
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.shiftKey) submit(e);
        }}
        rows={2}
        placeholder={placeholder}
        className="flex-1 resize-none rounded-xl border border-slate-300 bg-white px-4 py-2 focus:border-teal-500 focus:outline-none"
      />
      <button
        type="submit"
        disabled={disabled || !text.trim()}
        className="rounded-xl bg-teal-600 px-5 font-semibold text-white hover:bg-teal-700 disabled:bg-slate-300"
      >
        {disabled ? 'Thinking…' : 'Send'}
      </button>
    </form>
  );
}
