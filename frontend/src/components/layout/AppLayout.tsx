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

const iniciais = (nome: string) =>
  nome
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase();

export default function AppLayout({ nav, user, onLogout, children }: Props) {
  const [open, setOpen] = useState(false);
  const sections = Array.from(new Set(nav.map((n) => n.section ?? '')));

  const sidebar = (
    <nav className="bg-feira flex h-full flex-col text-app">
      <div className="px-6 pt-7 pb-6">
        <LogoCestaCerta inverted size={42} />
      </div>
      <div className="flex-1 space-y-6 overflow-y-auto px-4 pb-4">
        {sections.map((sec) => (
          <div key={sec}>
            {sec && <p className="px-3 pb-2 text-[10px] font-bold tracking-[0.2em] text-app/40 uppercase">{sec}</p>}
            <ul className="space-y-1">
              {nav
                .filter((n) => (n.section ?? '') === sec)
                .map((n) => (
                  <li key={n.to}>
                    <NavLink
                      to={n.to}
                      end={n.to === '/'}
                      onClick={() => setOpen(false)}
                      className={({ isActive }) =>
                        `group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-all ${
                          isActive
                            ? 'bg-app text-forest shadow-lift'
                            : 'text-app/70 hover:bg-white/8 hover:text-app'
                        }`
                      }
                    >
                      {({ isActive }) => (
                        <>
                          <span
                            className={`grid h-7 w-7 place-items-center rounded-lg transition-colors [&>svg]:h-[17px] [&>svg]:w-[17px] ${
                              isActive ? 'bg-mustard text-forest' : 'bg-white/6 text-app/80 group-hover:text-mustard'
                            }`}
                          >
                            {n.icon}
                          </span>
                          {n.label}
                        </>
                      )}
                    </NavLink>
                  </li>
                ))}
            </ul>
          </div>
        ))}
      </div>
      {user && (
        <div className="m-4 rounded-2xl bg-white/6 p-3 ring-1 ring-white/10">
          <div className="flex items-center gap-3">
            <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-accent font-display text-sm font-bold text-white">
              {iniciais(user.nome)}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-bold text-app">{user.nome}</p>
              <p className="text-xs text-mustard">{user.perfil === 'ADMIN' ? 'Administrador' : 'Funcionário'}</p>
            </div>
            {onLogout && (
              <button
                onClick={onLogout}
                title="Sair"
                aria-label="Sair"
                className="rounded-lg p-2 text-app/60 transition-colors hover:bg-white/10 hover:text-white"
              >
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
      <aside className="no-print sticky top-0 hidden h-screen w-[17.5rem] shrink-0 lg:block">{sidebar}</aside>

      {/* Sidebar mobile */}
      {open && (
        <div className="no-print fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-forest/50 backdrop-blur-sm" onClick={() => setOpen(false)} />
          <aside className="fade-up absolute inset-y-0 left-0 w-[17.5rem] shadow-xl">
            <button
              className="absolute top-6 right-3 z-10 rounded-lg p-1.5 text-app/70 hover:bg-white/10"
              onClick={() => setOpen(false)}
              aria-label="Fechar menu"
            >
              <X className="h-5 w-5" />
            </button>
            {sidebar}
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="no-print sticky top-0 z-30 flex items-center gap-3 border-b border-line bg-app/90 px-4 py-3 backdrop-blur lg:hidden">
          <button onClick={() => setOpen(true)} className="rounded-lg p-2 text-ink-soft hover:bg-ink/5" aria-label="Abrir menu">
            <Menu className="h-5 w-5" />
          </button>
          <LogoCestaCerta size={34} />
        </header>
        <main className="print-full mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-10 lg:py-10">{children}</main>
      </div>
    </div>
  );
}
