import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  FileBarChart,
  History,
  LayoutDashboard,
  Package,
  Palette,
  Tags,
  Truck,
  Users,
} from 'lucide-react';
import AppLayout, { type NavItem } from './components/layout/AppLayout';
import RequireRole from './components/RequireRole';
import { Spinner } from './components/ui';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { ToastProvider } from './contexts/ToastContext';
import Dashboard from './pages/Dashboard';
import Login from './pages/Login';
import NovaMovimentacao from './pages/NovaMovimentacao';

// Telas menos usadas são carregadas sob demanda (bundle inicial menor).
const Categorias = lazy(() => import('./pages/Categorias'));
const DesignSystem = lazy(() => import('./pages/DesignSystem'));
const Fornecedores = lazy(() => import('./pages/Fornecedores'));
const Historico = lazy(() => import('./pages/Historico'));
const Produtos = lazy(() => import('./pages/Produtos'));
const Relatorios = lazy(() => import('./pages/Relatorios'));
const Usuarios = lazy(() => import('./pages/Usuarios'));

const navBase: (NavItem & { admin?: boolean })[] = [
  { to: '/', label: 'Painel', icon: <LayoutDashboard />, section: 'Operação' },
  { to: '/entradas/nova', label: 'Nova Entrada', icon: <ArrowDownToLine />, section: 'Operação' },
  { to: '/saidas/nova', label: 'Nova Saída', icon: <ArrowUpFromLine />, section: 'Operação' },
  { to: '/historico', label: 'Histórico', icon: <History />, section: 'Operação' },
  { to: '/produtos', label: 'Produtos & Estoque', icon: <Package />, section: 'Cadastros' },
  { to: '/categorias', label: 'Categorias', icon: <Tags />, section: 'Cadastros' },
  { to: '/fornecedores', label: 'Fornecedores', icon: <Truck />, section: 'Cadastros' },
  { to: '/relatorios', label: 'Relatórios', icon: <FileBarChart />, section: 'Gestão', admin: true },
  { to: '/usuarios', label: 'Usuários', icon: <Users />, section: 'Gestão', admin: true },
  { to: '/design-system', label: 'Design System', icon: <Palette />, section: 'Gestão', admin: true },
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
      <Suspense fallback={<Spinner />}>
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/entradas/nova" element={<NovaMovimentacao key="entrada" tipo="entrada" />} />
        <Route path="/saidas/nova" element={<NovaMovimentacao key="saida" tipo="saida" />} />
        <Route path="/historico" element={<Historico />} />
        <Route path="/produtos" element={<Produtos />} />
        <Route path="/categorias" element={<Categorias />} />
        <Route path="/fornecedores" element={<Fornecedores />} />
        <Route path="/relatorios" element={admin(<Relatorios />)} />
        <Route path="/usuarios" element={admin(<Usuarios />)} />
        <Route path="/design-system" element={admin(<DesignSystem />)} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      </Suspense>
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
