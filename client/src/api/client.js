// =============================================================
// api/client.js — every call to the backend goes through here
// -------------------------------------------------------------
// api(path, options) → JSON helper that adds the JWT automatically
// streamChat()       → reads the Mode 1 streaming response word by word
// 🔐 No API keys here! The Gemini key lives only on the server.
// =============================================================
const TOKEN_KEY = 'sudur_care_token';

export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const setToken = (token) => localStorage.setItem(TOKEN_KEY, token);
export const clearToken = () => localStorage.removeItem(TOKEN_KEY);

function authHeaders() {
  const token = getToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
}

// Turn a failed response into an Error with a friendly message (+ trace if any)
async function toError(res) {
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && getToken()) {
    clearToken(); // session expired → back to login
    window.location.href = '/login';
  }
  const err = new Error(data.error || `Request failed (${res.status})`);
  err.status = res.status;
  err.trace = data.trace;
  return err;
}

// Example: api('/doctors')  or  api('/rag/ask', { method: 'POST', body: { question } })
export async function api(path, { method = 'GET', body, formData } = {}) {
  const headers = { ...authHeaders() };
  if (body) headers['Content-Type'] = 'application/json';

  const res = await fetch(`/api${path}`, {
    method,
    headers,
    body: formData || (body ? JSON.stringify(body) : undefined),
  });

  if (!res.ok) throw await toError(res);
  return res.json();
}

// Must match TRACE_MARKER in server/routes/chat.js
const TRACE_MARKER = '\n@@TRACE@@';

// Mode 1 streaming. onText(fullTextSoFar) is called many times while text arrives.
export async function streamChat(messages, onText) {
  const res = await fetch('/api/chat/stream', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify({ messages }),
  });
  if (!res.ok) throw await toError(res);

  // Emergency → the server answers with normal JSON instead of a stream
  if (res.headers.get('content-type')?.includes('application/json')) return res.json();

  // Read the stream piece by piece
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let full = '';
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    full += decoder.decode(value, { stream: true });
    const cut = full.indexOf(TRACE_MARKER);
    onText(cut === -1 ? full : full.slice(0, cut)); // never show the trace JSON as text
  }

  // The end of the stream contains the trace JSON
  const cut = full.indexOf(TRACE_MARKER);
  if (cut === -1) return { reply: full, trace: null };
  return { reply: full.slice(0, cut), trace: JSON.parse(full.slice(cut + TRACE_MARKER.length)) };
}
