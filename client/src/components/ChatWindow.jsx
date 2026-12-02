// ChatWindow — the scrollable list of messages + "Thinking…" indicator.
import { useEffect, useRef } from 'react';
import MessageBubble from './MessageBubble.jsx';

export default function ChatWindow({ messages, loading, onApproval, emptyText }) {
  const bottomRef = useRef(null);

  // Auto-scroll to the newest message
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const last = messages[messages.length - 1];
  const isStreamingText = last?.streaming && last.content; // text is already appearing

  return (
    <div className="flex-1 space-y-4 overflow-y-auto p-4">
      {messages.length === 0 && <div className="mt-10 text-center text-slate-400">{emptyText}</div>}

      {messages.map((m) => (
        <MessageBubble key={m.id} message={m} onApproval={onApproval} />
      ))}

      {loading && !isStreamingText && (
        <div className="flex items-center gap-2 text-slate-500">
          <span className="animate-pulse text-xl">●●●</span> Thinking…
        </div>
      )}
      <div ref={bottomRef} />
    </div>
  );
}
