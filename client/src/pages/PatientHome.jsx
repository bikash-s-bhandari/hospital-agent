// =============================================================
// pages/PatientHome.jsx — THE MAIN DEMO SCREEN
// -------------------------------------------------------------
//  ┌──────────────┬──────────────────────────┬───────────────────┐
//  │ My           │ Mode switcher            │ AI Behind the     │
//  │ Appointments │ Chat window              │ Scenes panel      │
//  │              │ Suggested prompts + input│                   │
//  └──────────────┴──────────────────────────┴───────────────────┘
//
// Each mode keeps its OWN history. sendMessage() calls a different
// backend endpoint depending on the mode:
//   chat      → POST /api/chat/stream   (streaming)
//   rag       → POST /api/rag/ask
//   assistant → POST /api/assistant     (+ approve / reject)
// =============================================================
import { useState } from 'react';
import AppHeader from '../components/AppHeader.jsx';
import ModeSwitcher from '../components/ModeSwitcher.jsx';
import ChatWindow from '../components/ChatWindow.jsx';
import ChatInput from '../components/ChatInput.jsx';
import SuggestedPrompts from '../components/SuggestedPrompts.jsx';
import BehindScenesPanel from '../components/BehindScenesPanel.jsx';
import AppointmentList from '../components/AppointmentList.jsx';
import { MODES } from '../config/modes.js';
import { api, streamChat } from '../api/client.js';

const newId = () => crypto.randomUUID();
const EMPTY = { chat: [], rag: [], assistant: [] };

// Convert our UI messages into the simple { role, content } list the API expects.
// System notes ("✔ Appointment booked") are sent as assistant messages so the AI knows.
function toApiHistory(list) {
  return list
    .filter((m) => !m.error && m.content)
    .map((m) => ({ role: m.role === 'user' ? 'user' : 'assistant', content: m.content.slice(0, 4000) }))
    .slice(-20); // last 20 messages only
}

export default function PatientHome() {
  const [mode, setMode] = useState('chat');
  const [histories, setHistories] = useState(EMPTY); // separate history per mode
  const [traces, setTraces] = useState({}); // latest trace per mode
  const [loading, setLoading] = useState(false);
  const [showPanel, setShowPanel] = useState(true);
  const [assistantType, setAssistantType] = useState('multi'); // 'multi' | 'single' (Phase 4)
  const [refreshKey, setRefreshKey] = useState(0); // bump → My Appointments reloads
  const [mobileTab, setMobileTab] = useState('chat'); // small screens: chat | appointments | trace

  const modeInfo = MODES.find((m) => m.id === mode);
  const messages = histories[mode];

  // ---------- small state helpers ----------
  const updateMessages = (m, fn) => setHistories((h) => ({ ...h, [m]: fn(h[m]) }));
  const addMessage = (m, msg) => updateMessages(m, (list) => [...list, { id: newId(), ...msg }]);
  const patchMessage = (m, id, patch) =>
    updateMessages(m, (list) => list.map((msg) => (msg.id === id ? { ...msg, ...patch } : msg)));
  const setTrace = (m, trace) => trace && setTraces((t) => ({ ...t, [m]: trace }));

  // ---------- send a message ----------
  async function sendMessage(text) {
    const m = mode; // remember the mode (user might switch while waiting)
    const userMsg = { id: newId(), role: 'user', content: text };
    const history = toApiHistory([...histories[m], userMsg]);
    updateMessages(m, (list) => [...list, userMsg]);
    setLoading(true);
    setMobileTab('chat');

    try {
      if (m === 'chat') {
        // MODE 1: streaming — create an empty bubble and fill it as text arrives
        const id = newId();
        addMessage(m, { id, role: 'assistant', content: '', streaming: true });
        const result = await streamChat(history, (soFar) => patchMessage(m, id, { content: soFar }));
        patchMessage(m, id, { content: result.reply, emergency: result.emergency, streaming: false });
        setTrace(m, result.trace);
      } else if (m === 'rag') {
        // MODE 2: RAG — answer + sources
        const data = await api('/rag/ask', { method: 'POST', body: { question: text } });
        addMessage(m, { role: 'assistant', content: data.answer, sources: data.sources, emergency: data.emergency });
        setTrace(m, data.trace);
      } else {
        // MODE 3: Assistant — reply + triage card + approval cards
        const path = assistantType === 'single' ? '/assistant?mode=single' : '/assistant';
        const data = await api(path, { method: 'POST', body: { messages: history } });
        addMessage(m, {
          role: 'assistant',
          content: data.reply,
          agent: data.agent,
          triage: data.triage,
          emergency: data.emergency,
          sources: data.sources?.length ? data.sources : undefined,
          approvals: data.approvals?.map((a) => ({ ...a, state: 'pending' })),
        });
        setTrace(m, data.trace);
      }
    } catch (err) {
      // Remove an empty streaming bubble, then show the error as a message
      updateMessages(m, (list) => list.filter((x) => !(x.streaming && !x.content)));
      addMessage(m, { role: 'assistant', content: `⚠️ ${err.message}`, error: true });
      setTrace(m, err.trace);
    } finally {
      setLoading(false);
    }
  }

  // ---------- human approval (Assistant mode) ----------
  async function handleApproval(messageId, approval, approved) {
    const setState = (state) =>
      updateMessages('assistant', (list) =>
        list.map((msg) =>
          msg.id !== messageId
            ? msg
            : {
                ...msg,
                approvals: msg.approvals.map((a) => (a.approvalId === approval.approvalId ? { ...a, state } : a)),
              }
        )
      );

    setState('working');
    try {
      if (approved) {
        const data = await api(`/assistant/approve/${approval.approvalId}`, { method: 'POST' });
        setState('approved');
        addMessage('assistant', { role: 'system', content: `✔ ${data.message}: ${approval.summary}` });
        setRefreshKey((k) => k + 1); // reload My Appointments
      } else {
        await api(`/assistant/reject/${approval.approvalId}`, { method: 'POST' });
        setState('rejected');
        addMessage('assistant', { role: 'system', content: `✖ Cancelled by you: ${approval.summary}` });
      }
    } catch (err) {
      setState('failed');
      addMessage('assistant', { role: 'system', content: `⚠️ ${err.message}` });
    }
  }

  // ---------- layout pieces ----------
  const appointmentsPanel = <AppointmentList refreshKey={refreshKey} />;
  const tracePanel = <BehindScenesPanel trace={traces[mode]} modeName={modeInfo.name} />;

  return (
    <div className="flex h-screen flex-col">
      <AppHeader>
        <label className="ml-auto hidden w-fit cursor-pointer items-center gap-2 text-sm lg:flex">
          <input type="checkbox" checked={showPanel} onChange={(e) => setShowPanel(e.target.checked)} />
          Show Behind the Scenes
        </label>
      </AppHeader>

      {/* Mobile tabs (hidden on large screens) */}
      <div className="flex border-b border-slate-200 bg-white text-sm lg:hidden">
        {[
          ['chat', '💬 Chat'],
          ['appointments', '📅 Appointments'],
          ['trace', '🔍 Behind the Scenes'],
        ].map(([id, label]) => (
          <button
            key={id}
            onClick={() => setMobileTab(id)}
            className={`flex-1 py-2 ${mobileTab === id ? 'border-b-2 border-teal-600 font-semibold' : 'text-slate-500'}`}
          >
            {label}
          </button>
        ))}
      </div>

      <div
        className={`grid min-h-0 flex-1 grid-cols-1 ${
          showPanel ? 'lg:grid-cols-[270px_1fr_420px]' : 'lg:grid-cols-[270px_1fr]'
        }`}
      >
        {/* LEFT: My Appointments */}
        <aside className={`overflow-y-auto border-r border-slate-200 bg-slate-50 ${mobileTab === 'appointments' ? '' : 'hidden'} lg:block`}>
          {appointmentsPanel}
        </aside>

        {/* CENTER: mode switcher + chat */}
        <main className={`min-h-0 flex-col ${mobileTab === 'chat' ? 'flex' : 'hidden'} lg:flex`}>
          <div className="border-b border-slate-200 bg-slate-50 p-3">
            <ModeSwitcher mode={mode} onChange={setMode} />
          </div>

          <ChatWindow
            messages={messages}
            loading={loading}
            onApproval={handleApproval}
            emptyText={`${modeInfo.icon} ${modeInfo.name} mode — try a suggested question below.`}
          />

          <div className="space-y-2 border-t border-slate-200 bg-slate-50 p-3">
            <div className="flex flex-wrap items-center gap-3 text-sm">
              <SuggestedPrompts prompts={modeInfo.prompts} onPick={sendMessage} disabled={loading} />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
              {mode === 'assistant' ? (
                <label className="flex items-center gap-2 text-slate-600">
                  Agent style:
                  <select
                    value={assistantType}
                    onChange={(e) => setAssistantType(e.target.value)}
                    className="rounded border border-slate-300 bg-white px-2 py-1"
                  >
                    <option value="multi">Multi-agent (Router + specialists)</option>
                    <option value="single">Single agent (all tools) — Phase 4</option>
                  </select>
                </label>
              ) : (
                <span />
              )}
              <button
                onClick={() => {
                  updateMessages(mode, () => []);
                  setTraces((t) => ({ ...t, [mode]: null }));
                }}
                className="text-slate-500 hover:text-red-600"
              >
                🗑️ Clear {modeInfo.name} chat
              </button>
            </div>
            <ChatInput onSend={sendMessage} disabled={loading} placeholder={`Ask in ${modeInfo.name} mode… (English or नेपाली)`} />
          </div>
        </main>

        {/* RIGHT: Behind the Scenes */}
        {showPanel && (
          <aside className={`min-h-0 border-l border-slate-200 bg-white ${mobileTab === 'trace' ? '' : 'hidden'} lg:block`}>
            {tracePanel}
          </aside>
        )}
        {!showPanel && mobileTab === 'trace' && <aside className="min-h-0 bg-white lg:hidden">{tracePanel}</aside>}
      </div>
    </div>
  );
}
