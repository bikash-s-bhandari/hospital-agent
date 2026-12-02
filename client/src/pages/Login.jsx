// =============================================================
// pages/Login.jsx — email/password login + 2 quick demo buttons
// =============================================================
import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

const DEMO_PATIENT = { email: 'patient@demo.com', password: 'demo123' };
const DEMO_ADMIN = { email: 'admin@demo.com', password: 'admin123' };

export default function Login() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to={user.role === 'admin' ? '/admin' : '/'} replace />;

  async function doLogin(creds) {
    setBusy(true);
    setError('');
    try {
      const u = await login(creds.email, creds.password);
      navigate(u.role === 'admin' ? '/admin' : '/');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-teal-700 to-teal-500 p-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-xl">
        <div className="mb-6 text-center">
          <div className="text-5xl">🏥</div>
          <h1 className="mt-2 text-2xl font-bold">Sudur Care</h1>
          <p className="text-slate-500">Hospital AI Help Desk · Dhangadhi</p>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            doLogin({ email, password });
          }}
          className="space-y-3"
        >
          <input
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-4 py-2 focus:border-teal-500 focus:outline-none"
            required
          />
          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-4 py-2 focus:border-teal-500 focus:outline-none"
            required
          />
          <button disabled={busy} className="w-full rounded-lg bg-teal-600 py-2 font-semibold text-white hover:bg-teal-700 disabled:opacity-50">
            {busy ? 'Logging in…' : 'Login'}
          </button>
        </form>

        {error && <p className="mt-3 text-center text-sm text-red-600">{error}</p>}

        <div className="my-5 flex items-center gap-3 text-xs text-slate-400">
          <div className="h-px flex-1 bg-slate-200" /> quick demo <div className="h-px flex-1 bg-slate-200" />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <button
            onClick={() => doLogin(DEMO_PATIENT)}
            disabled={busy}
            className="rounded-lg border-2 border-teal-600 py-2 font-semibold text-teal-700 hover:bg-teal-50"
          >
            🧑 Login as Demo Patient
          </button>
          <button
            onClick={() => doLogin(DEMO_ADMIN)}
            disabled={busy}
            className="rounded-lg border-2 border-slate-600 py-2 font-semibold text-slate-700 hover:bg-slate-50"
          >
            🛠️ Login as Demo Admin
          </button>
        </div>
      </div>
    </div>
  );
}
