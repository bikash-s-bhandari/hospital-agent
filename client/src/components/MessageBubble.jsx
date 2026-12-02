// =============================================================
// MessageBubble — renders ONE chat message
// -------------------------------------------------------------
// message.role: 'user' | 'assistant' | 'system'
// Optional extras on assistant messages:
//   emergency, triage, sources, approvals, agent, error
// =============================================================
import Markdown from 'react-markdown';
import EmergencyCard from './EmergencyCard.jsx';
import TriageCard from './TriageCard.jsx';
import SourcesList from './SourcesList.jsx';
import ApprovalCard from './ApprovalCard.jsx';
import { DISCLAIMER } from '../config/modes.js';

export default function MessageBubble({ message, onApproval }) {
  const { role, content } = message;

  // User message → right side, teal bubble
  if (role === 'user') {
    return (
      <div className="flex justify-end">
        <div className="max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-br-sm bg-teal-600 px-4 py-2 text-white">
          {content}
        </div>
      </div>
    );
  }

  // System note (e.g. "✔ Appointment booked") → small centered pill
  if (role === 'system') {
    return (
      <div className="text-center">
        <span className="inline-block rounded-full bg-slate-200 px-4 py-1 text-sm text-slate-700">{content}</span>
      </div>
    );
  }

  // Emergency → red card instead of a normal bubble
  if (message.emergency) {
    return (
      <div className="max-w-[85%]">
        {message.triage && <TriageCard triage={message.triage} />}
        <EmergencyCard text={content} />
      </div>
    );
  }

  // Normal AI message → left side, white card
  return (
    <div className="flex justify-start">
      <div className="max-w-[85%]">
        <div
          className={`rounded-2xl rounded-bl-sm border px-4 py-3 shadow-sm ${
            message.error ? 'border-red-200 bg-red-50 text-red-700' : 'border-slate-200 bg-white'
          }`}
        >
          {message.agent && (
            <div className="mb-1 text-xs font-semibold uppercase text-indigo-600">🤖 {message.agent} agent</div>
          )}
          {message.triage && <TriageCard triage={message.triage} />}

          <div className="markdown">
            <Markdown>{content || '…'}</Markdown>
          </div>

          <SourcesList sources={message.sources} />

          {message.approvals?.map((a) => (
            <ApprovalCard
              key={a.approvalId}
              approval={a}
              onApprove={() => onApproval(message.id, a, true)}
              onReject={() => onApproval(message.id, a, false)}
            />
          ))}
        </div>
        {!message.error && <div className="mt-1 pl-2 text-xs text-slate-400">{DISCLAIMER}</div>}
      </div>
    </div>
  );
}
