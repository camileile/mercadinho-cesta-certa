import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { Palette, Users } from 'lucide-react';
import AppLayout, { type NavItem } from './components/layout/AppLayout';
import RequireRole from './components/RequireRole';
import { Spinner } from './components/ui';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { ToastProvider } from './contexts/ToastContext';
import DesignSystem from './pages/DesignSystem';
import Login from './pages/Login';
import Usuarios from './pages/Usuarios';

const navBase: (NavItem & { admin?: boolean })[] = [
  { to: '/usuarios', label: 'Usuários', icon: <Users />, section: 'Administração', admin: true },
  { to: '/design-system', label: 'Design System', icon: <Palette />, section: 'Administração', admin: true },
];

function Shell() {
  const { user, loading, logout, isAdmin } = useAuth();
  const location = useLocation();

  if (loading) return <Spinner label="Verificando sessão…" />;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;

  const nav = navBase.filter((n) => !n.admin || isAdmin);
  const admin = (el: React.ReactNode) => <RequireRole perfis={['ADMIN']}>{el}</RequireRole>;

  return (
    <AppLayout nav={nav} user={user} onLogout={logout}>
      <Routes>
        <Route path="/usuarios" element={admin(<Usuarios />)} />
        <Route path="/design-system" element={admin(<DesignSystem />)} />
        <Route path="*" element={<Navigate to={isAdmin ? '/usuarios' : '/design-system'} replace />} />
      </Routes>
    </AppLayout>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/*" element={<Shell />} />
        </Routes>
      </AuthProvider>
    </ToastProvider>
  );
}
