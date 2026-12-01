import { Routes, Route, Navigate } from 'react-router-dom';
import { Palette } from 'lucide-react';
import AppLayout, { type NavItem } from './components/layout/AppLayout';
import DesignSystem from './pages/DesignSystem';

const nav: NavItem[] = [{ to: '/design-system', label: 'Design System', icon: <Palette />, section: 'Marca' }];

export default function App() {
  return (
    <AppLayout nav={nav}>
      <Routes>
        <Route path="/design-system" element={<DesignSystem />} />
        <Route path="*" element={<Navigate to="/design-system" replace />} />
      </Routes>
    </AppLayout>
  );
}
