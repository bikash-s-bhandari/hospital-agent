// App.jsx — all pages (routes) of the app in one place.
//   /login  → Login page
//   /       → Patient Home (the main demo screen with 3 modes)
//   /admin  → Admin Dashboard (admins only)
import { Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login.jsx';
import PatientHome from './pages/PatientHome.jsx';
import AdminDashboard from './pages/AdminDashboard.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <PatientHome />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin"
        element={
          <ProtectedRoute adminOnly>
            <AdminDashboard />
          </ProtectedRoute>
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
