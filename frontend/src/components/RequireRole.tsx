import type { ReactNode } from 'react';
import { ShieldAlert } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import type { Perfil } from '../lib/types';
import { Card, EmptyState } from './ui';

/** RNF01 — protege telas no frontend conforme o perfil (o backend também valida). */
export default function RequireRole({ perfis, children }: { perfis: Perfil[]; children: ReactNode }) {
  const { user } = useAuth();
  if (!user || !perfis.includes(user.perfil)) {
    return (
      <Card>
        <EmptyState
          icon={<ShieldAlert className="h-12 w-12" />}
          title="Acesso restrito"
          text="Esta área é exclusiva para administradores. Fale com o gerente da loja se precisar de acesso."
        />
      </Card>
    );
  }
  return <>{children}</>;
}
