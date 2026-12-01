import { useState, type ReactNode } from 'react';
import { NavLink } from 'react-router-dom';
import { LogOut, Menu, X } from 'lucide-react';
import LogoCestaCerta from '../brand/LogoCestaCerta';

export interface NavItem {
  to: string;
  label: string;
  icon: ReactNode;
  section?: string;
}

interface Props {
  nav: NavItem[];
  user?: { nome: string; perfil: string } | null;
  onLogout?: () => void;
  children: ReactNode;
}

export default function AppLayout({ nav, user, onLogout, children }: Props) {
  const [open, setOpen] = useState(false);
  const sections = Array.from(new Set(nav.map((n) => n.section ?? '')));

  const sidebar = (
    <nav className="flex h-full flex-col">
      <div className="px-5 py-5">
        <LogoCestaCerta />
      </div>
      <div className="flex-1 space-y-5 overflow-y-auto px-3 pb-4">
        {sections.map((sec) => (
          <div key={sec}>
            {sec && <p className="px-3 pb-1 text-[11px] font-semibold tracking-wider text-slate-400 uppercase">{sec}</p>}
            <ul className="space-y-0.5">
              {nav
                .filter((n) => (n.section ?? '') === sec)
                .map((n) => (
                  <li key={n.to}>
                    <NavLink
                      to={n.to}
                      end={n.to === '/'}
                      onClick={() => setOpen(false)}
                      className={({ isActive }) =>
                        `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                          isActive ? 'bg-brand-soft text-brand' : 'text-ink-soft hover:bg-slate-100 hover:text-ink'
                        }`
                      }
                    >
                      <span className="[&>svg]:h-[18px] [&>svg]:w-[18px]">{n.icon}</span>
                      {n.label}
                    </NavLink>
                  </li>
                ))}
            </ul>
          </div>
        ))}
      </div>
      {user && (
        <div className="border-t border-line p-4">
          <div className="flex items-center gap-3">
            <div className="grid h-9 w-9 place-items-center rounded-full bg-accent-soft font-display text-sm font-bold text-accent">
              {user.nome
                .split(' ')
                .slice(0, 2)
                .map((p) => p[0])
                .join('')
                .toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">{user.nome}</p>
              <p className="text-xs text-ink-soft">{user.perfil === 'ADMIN' ? 'Administrador' : 'Funcionário'}</p>
            </div>
            {onLogout && (
              <button onClick={onLogout} title="Sair" className="rounded-lg p-2 text-ink-soft hover:bg-slate-100 hover:text-danger">
                <LogOut className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      )}
    </nav>
  );

  return (
    <div className="flex min-h-screen">
      {/* Sidebar desktop */}
      <aside className="no-print sticky top-0 hidden h-screen w-64 shrink-0 border-r border-line bg-surface lg:block">{sidebar}</aside>

      {/* Sidebar mobile */}
      {open && (
        <div className="no-print fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-slate-900/40" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-72 bg-surface shadow-xl">
            <button className="absolute top-4 right-3 rounded-lg p-1 text-ink-soft" onClick={() => setOpen(false)} aria-label="Fechar menu">
              <X className="h-5 w-5" />
            </button>
            {sidebar}
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="no-print sticky top-0 z-30 flex items-center gap-3 border-b border-line bg-surface/90 px-4 py-3 backdrop-blur lg:hidden">
          <button onClick={() => setOpen(true)} className="rounded-lg p-2 text-ink-soft hover:bg-slate-100" aria-label="Abrir menu">
            <Menu className="h-5 w-5" />
          </button>
          <LogoCestaCerta size={32} />
        </header>
        <main className="print-full mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</main>
      </div>
    </div>
  );
}
