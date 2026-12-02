// AppHeader — top bar with hospital name, page links, user name and logout.
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function AppHeader({ children }) {
  const { user, logout } = useAuth();
  const { pathname } = useLocation();

  const linkClass = (path) =>
    `rounded-lg px-3 py-1.5 text-sm font-medium ${pathname === path ? 'bg-white/20' : 'hover:bg-white/10'}`;

  return (
    <header className="bg-teal-700 text-white shadow">
      <div className="flex flex-wrap items-center gap-3 px-4 py-3">
        <Link to="/" className="flex items-center gap-2">
          <span className="text-2xl">🏥</span>
          <div className="leading-tight">
            <div className="text-lg font-bold">Sudur Care</div>
            <div className="text-xs text-teal-100">Hospital AI Help Desk · Dhangadhi</div>
          </div>
        </Link>

        <nav className="ml-2 flex gap-1">
          <Link to="/" className={linkClass('/')}>Help Desk</Link>
          {user?.role === 'admin' && <Link to="/admin" className={linkClass('/admin')}>Admin</Link>}
        </nav>

        <div className="flex-1">{children}</div>

        <div className="flex items-center gap-3 text-sm">
          <span className="hidden sm:inline">
            {user?.name} <span className="rounded bg-white/20 px-1.5 py-0.5 text-xs">{user?.role}</span>
          </span>
          <button onClick={logout} className="rounded-lg bg-white/15 px-3 py-1.5 hover:bg-white/25">
            Logout
          </button>
        </div>
      </div>
    </header>
  );
}
