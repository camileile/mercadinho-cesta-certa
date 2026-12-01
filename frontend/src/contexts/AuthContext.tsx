import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { api, setUnauthorizedHandler, tokenStore } from '../lib/api';
import type { Perfil } from '../lib/types';

export interface SessionUser {
  id_usuario: number;
  nome: string;
  email: string;
  perfil: Perfil;
}

interface AuthCtx {
  user: SessionUser | null;
  loading: boolean;
  login: (email: string, senha: string) => Promise<void>;
  logout: () => void;
  isAdmin: boolean;
}

const Ctx = createContext<AuthCtx | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [loading, setLoading] = useState(true);

  const logout = useCallback(() => {
    tokenStore.clear();
    setUser(null);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(logout);
    if (!tokenStore.get()) {
      setLoading(false);
      return;
    }
    api
      .get<{ usuario: SessionUser }>('/auth/me')
      .then((r) => setUser(r.usuario))
      .catch(() => tokenStore.clear())
      .finally(() => setLoading(false));
  }, [logout]);

  const login = useCallback(async (email: string, senha: string) => {
    const r = await api.post<{ token: string; usuario: SessionUser }>('/auth/login', { email, senha });
    tokenStore.set(r.token);
    setUser(r.usuario);
  }, []);

  const value = useMemo(
    () => ({ user, loading, login, logout, isAdmin: user?.perfil === 'ADMIN' }),
    [user, loading, login, logout],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const c = useContext(Ctx);
  if (!c) throw new Error('useAuth deve ser usado dentro de <AuthProvider>');
  return c;
}
