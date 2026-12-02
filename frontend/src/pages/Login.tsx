import { useState, type FormEvent } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { ArrowRight, Lock, Mail } from 'lucide-react';
import LogoCestaCerta from '../components/brand/LogoCestaCerta';
import { Alert, Button, Field } from '../components/ui';
import { useAuth } from '../contexts/AuthContext';

/** Ilustração decorativa: "banca de feira" com frutas geométricas. */
function BancaIlustracao() {
  return (
    <svg viewBox="0 0 420 300" className="w-full max-w-md" aria-hidden>
      <ellipse cx="210" cy="272" rx="190" ry="16" fill="#0c271f" opacity=".55" />
      {/* frutas */}
      <circle cx="150" cy="120" r="46" fill="#E2553A" />
      <circle cx="134" cy="104" r="10" fill="#fff" opacity=".18" />
      <path d="M150 74c6-16 22-22 36-18-5 15-20 22-36 18Z" fill="#7BC47F" />
      <circle cx="250" cy="128" r="38" fill="#F2B33D" />
      <circle cx="238" cy="114" r="8" fill="#fff" opacity=".22" />
      <circle cx="306" cy="150" r="26" fill="#7BC47F" />
      <circle cx="92" cy="156" r="24" fill="#F7F3EC" />
      <path d="M86 140c3-6 9-8 14-7" stroke="#1E5B43" strokeWidth="4" strokeLinecap="round" fill="none" />
      {/* cesta */}
      <path d="M40 160h340l-26 92a18 18 0 0 1-17 13H83a18 18 0 0 1-17-13Z" fill="#F7F3EC" />
      <path d="M58 192h304M68 226h284" stroke="#12352A" strokeWidth="6" strokeLinecap="round" opacity=".14" />
      <path d="M168 214l26 24 54-52" fill="none" stroke="#1E5B43" strokeWidth="14" strokeLinecap="round" strokeLinejoin="round" />
      {/* etiqueta de preço */}
      <g transform="rotate(-10 352 92)">
        <rect x="318" y="72" width="78" height="40" rx="10" fill="#F2B33D" />
        <circle cx="330" cy="92" r="5" fill="#12352A" />
        <text x="342" y="98" fontFamily="JetBrains Mono, monospace" fontSize="16" fontWeight="700" fill="#12352A">
          100%
        </text>
      </g>
    </svg>
  );
}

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
    <div className="grid min-h-screen lg:grid-cols-[1.1fr_1fr]">
      {/* Painel de marca */}
      <div className="bg-feira relative hidden overflow-hidden p-12 text-app lg:flex lg:flex-col lg:justify-between">
        <div className="absolute -top-32 -right-24 h-96 w-96 rounded-full bg-mustard/10" />
        <div className="absolute -bottom-40 -left-24 h-[28rem] w-[28rem] rounded-full bg-accent/10" />
        <LogoCestaCerta inverted size={48} className="relative" />

        <div className="relative space-y-8">
          <BancaIlustracao />
          <div className="max-w-lg space-y-4">
            <h1 className="font-display text-5xl leading-[1.05] font-semibold text-app">
              O estoque da feira,
              <br />
              <em className="font-medium text-mustard">sempre na medida certa.</em>
            </h1>
            <p className="max-w-md text-[15px] leading-relaxed text-app/70">
              Entradas, saídas, perdas e alertas de reposição do Mercadinho Cesta Certa — tudo num só lugar, em poucos cliques.
            </p>
          </div>
          <div className="flex flex-wrap gap-2 text-xs font-bold">
            {['Bipou, registrou', 'Alerta de reposição', 'Controle de vencidos', 'Acesso por perfil'].map((t) => (
              <span key={t} className="rounded-full bg-white/8 px-3 py-1.5 text-app/80 ring-1 ring-white/10">
                {t}
              </span>
            ))}
          </div>
        </div>

        <p className="relative text-xs text-app/40">© {new Date().getFullYear()} Mercadinho Cesta Certa · Gestão de Estoque</p>
      </div>

      {/* Formulário */}
      <div className="flex items-center justify-center p-6 sm:p-10">
        <div className="fade-up w-full max-w-sm">
          <LogoCestaCerta className="mb-12 lg:hidden" size={44} />
          <p className="text-[11px] font-bold tracking-[0.2em] text-accent uppercase">Bem-vindo de volta</p>
          <h2 className="mt-2 text-4xl font-semibold">Entrar</h2>
          <p className="mt-2 mb-9 text-sm text-ink-soft">Use o e-mail e a senha cadastrados pelo gerente.</p>

          <form onSubmit={submit} className="space-y-5">
            {erro && <Alert>{erro}</Alert>}
            <Field label="E-mail">
              <div className="relative">
                <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-ink-soft/60" />
                <input
                  type="email"
                  autoFocus
                  required
                  autoComplete="username"
                  className="input h-12 pl-10"
                  placeholder="voce@cestacerta.com.br"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
            </Field>
            <Field label="Senha">
              <div className="relative">
                <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-ink-soft/60" />
                <input
                  type="password"
                  required
                  autoComplete="current-password"
                  className="input h-12 pl-10"
                  placeholder="••••••••"
                  value={senha}
                  onChange={(e) => setSenha(e.target.value)}
                />
              </div>
            </Field>
            <Button type="submit" size="lg" className="group w-full" loading={loading}>
              Entrar no sistema
              {!loading && <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />}
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
