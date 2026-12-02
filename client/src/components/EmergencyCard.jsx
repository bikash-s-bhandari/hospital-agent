// EmergencyCard — big red card. Shown when the safety layer detects an emergency.
import Markdown from 'react-markdown';

export default function EmergencyCard({ text }) {
  return (
    <div className="rounded-xl border-2 border-red-500 bg-red-50 p-4 text-red-900">
      <div className="mb-1 text-lg font-bold">🚨 Possible emergency</div>
      <div className="markdown">
        <Markdown>{text}</Markdown>
      </div>
      <a href="tel:102" className="mt-3 inline-block rounded-lg bg-red-600 px-4 py-2 font-bold text-white">
        📞 Call 102
      </a>
    </div>
  );
}
