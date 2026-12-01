import { useState, type FormEvent } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { Lock, Mail, ShieldCheck, Leaf, Zap } from 'lucide-react';
import LogoCestaCerta from '../components/brand/LogoCestaCerta';
import { Alert, Button, Field } from '../components/ui';
import { useAuth } from '../contexts/AuthContext';

export default function Login() {
  const { user, login } = useAuth();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [erro, setErro] = useState('');
  const [loading, setLoading] = useState(false);

  if (user) return <Navigate to={(location.state as { from?: string })?.from ?? '/'} replace />;

  async function submit(e: FormEvent) {
    e.preventDefault();
    setErro('');
    setLoading(true);
    try {
      await login(email, senha);
    } catch (err) {
      setErro((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      {/* Painel de marca */}
      <div className="relative hidden overflow-hidden bg-brand p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="absolute -top-24 -right-24 h-80 w-80 rounded-full bg-white/10" />
        <div className="absolute -bottom-32 -left-16 h-96 w-96 rounded-full bg-accent/30" />
        <LogoCestaCerta inverted size={48} className="relative" />
        <div className="relative max-w-md space-y-6">
          <h1 className="font-display text-4xl leading-tight font-extrabold text-white">
            Frescor de bairro,
            <br />
            agilidade de grande rede.
          </h1>
          <p className="text-green-100">
            Controle entradas, saídas, perdas e alertas de reposição do Mercadinho Cesta Certa em poucos cliques.
          </p>
          <ul className="space-y-3 text-sm text-green-50">
            <li className="flex items-center gap-3"><Zap className="h-5 w-5 text-accent-soft" /> Movimentações em até 4 cliques</li>
            <li className="flex items-center gap-3"><Leaf className="h-5 w-5 text-accent-soft" /> Monitoramento de perdas por vencimento</li>
            <li className="flex items-center gap-3"><ShieldCheck className="h-5 w-5 text-accent-soft" /> Acesso seguro por perfil</li>
          </ul>
        </div>
        <p className="relative text-xs text-green-200">© {new Date().getFullYear()} Mercadinho Cesta Certa</p>
      </div>

      {/* Formulário */}
      <div className="flex items-center justify-center p-6">
        <div className="w-full max-w-sm">
          <LogoCestaCerta className="mb-10 lg:hidden" />
          <h2 className="text-2xl font-bold">Entrar no sistema</h2>
          <p className="mt-1 mb-8 text-sm text-ink-soft">Use seu e-mail e senha cadastrados.</p>

          <form onSubmit={submit} className="space-y-4">
            {erro && <Alert>{erro}</Alert>}
            <Field label="E-mail">
              <div className="relative">
                <Mail className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="email"
                  autoFocus
                  required
                  autoComplete="username"
                  className="input pl-9"
                  placeholder="voce@cestacerta.com.br"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
            </Field>
            <Field label="Senha">
              <div className="relative">
                <Lock className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="password"
                  required
                  autoComplete="current-password"
                  className="input pl-9"
                  placeholder="••••••••"
                  value={senha}
                  onChange={(e) => setSenha(e.target.value)}
                />
              </div>
            </Field>
            <Button type="submit" size="lg" className="w-full" loading={loading}>
              Entrar
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
