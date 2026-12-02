import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowDownToLine,
  ArrowUpFromLine,
  CalendarX2,
  Minus,
  Package,
  Plus,
  RefreshCw,
  ShoppingCart,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { Alert, Badge, Card, EmptyState, MotivoBadge, Mono, Spinner } from '../components/ui';
import { useAuth } from '../contexts/AuthContext';
import { useFetch } from '../hooks/useFetch';
import { api } from '../lib/api';
import { fmtData, fmtMoeda, fmtQtd } from '../lib/format';
import type { Unidade } from '../lib/types';

interface Dash {
  kpis: Record<string, number>;
  alertas: {
    id_produto: number;
    nome: string;
    codigo_barras: string;
    unidade_medida: Unidade;
    estoque_atual: number;
    estoque_minimo: number;
    categoria_nome: string;
    deficit: number;
  }[];
  perdas_vencimento: {
    id_produto: number;
    nome: string;
    codigo_barras: string;
    unidade_medida: Unidade;
    categoria_nome: string;
    quantidade_perdida: number;
    ocorrencias: number;
    ultima_ocorrencia: string;
    ultimo_custo: number | null;
  }[];
  serie: { dia: string; entradas: number; vendas: number; perdas: number }[];
  recentes: {
    tipo: 'ENTRADA' | 'SAIDA';
    id_movimento: number;
    id_item: number;
    data: string;
    produto: string;
    unidade_medida: Unidade;
    quantidade: number;
    motivo: string | null;
    fornecedor: string | null;
    usuario: string;
  }[];
}

function Kpi({ label, value, hint, icon, tone }: { label: string; value: ReactNode; hint?: string; icon: ReactNode; tone: string }) {
  return (
    <Card className="group relative overflow-hidden p-5 transition-shadow hover:shadow-lift">
      <div className={`absolute -top-8 -right-8 h-24 w-24 rounded-full opacity-60 transition-transform group-hover:scale-110 ${tone}`} />
      <div className={`relative grid h-10 w-10 place-items-center rounded-xl ${tone}`}>{icon}</div>
      <p className="relative mt-4 text-[11px] font-bold tracking-[0.12em] text-ink-soft uppercase">{label}</p>
      <p className="relative mt-1 font-display text-[34px] leading-none font-semibold tracking-tight">{value}</p>
      {hint && <p className="relative mt-2 text-xs text-ink-soft">{hint}</p>}
    </Card>
  );
}

function saudacao() {
  const h = new Date().getHours();
  return h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite';
}

export default function Dashboard() {
  const { user } = useAuth();
  const { data, loading, error, reload } = useFetch(() => api.get<Dash>('/dashboard'), []);

  if (loading && !data) return <Spinner label="Carregando painel…" />;
  if (error) return <Alert>{error}</Alert>;
  if (!data) return null;

  const { kpis, alertas, perdas_vencimento: perdas, serie, recentes } = data;
  const maxSerie = Math.max(1, ...serie.map((s) => s.entradas + s.vendas + s.perdas));
  const custoPerdas = perdas.reduce((s, p) => s + Number(p.quantidade_perdida) * Number(p.ultimo_custo ?? 0), 0);

  return (
    <div className="space-y-6">
      {/* Cartaz de boas-vindas + RNF03: atalhos de 1 clique para os fluxos principais */}
      <section className="bg-feira fade-up relative overflow-hidden rounded-3xl p-6 text-app shadow-lift sm:p-8">
        <div className="absolute -top-20 -right-10 h-64 w-64 rounded-full bg-mustard/15" />
        <div className="absolute -right-20 -bottom-24 h-56 w-56 rounded-full bg-accent/20" />
        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-[11px] font-bold tracking-[0.2em] text-mustard uppercase">
              {new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long' })}
            </p>
            <h1 className="mt-2 font-display text-4xl font-semibold text-app sm:text-[44px]">
              {saudacao()}, <em className="font-medium text-mustard">{user?.nome.split(' ')[0]}</em>.
            </h1>
            <p className="mt-2 max-w-md text-sm text-app/70">
              {kpis.itens_criticos
                ? `${kpis.itens_criticos} produto(s) pedem reposição hoje. Bora deixar a banca cheia?`
                : 'Estoque em dia. Nenhum produto abaixo do mínimo.'}
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              to="/entradas/nova"
              className="group inline-flex items-center gap-3 rounded-2xl bg-app py-3 pr-5 pl-3 font-bold text-forest shadow-lift transition-transform hover:-translate-y-0.5"
            >
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-brand text-white"><Plus className="h-5 w-5" /></span>
              <span className="text-left leading-tight">
                Nova Entrada
                <span className="block text-xs font-medium text-ink-soft">receber mercadoria</span>
              </span>
              <ArrowDownToLine className="h-4 w-4 opacity-40 transition-transform group-hover:translate-y-0.5" />
            </Link>
            <Link
              to="/saidas/nova"
              className="group inline-flex items-center gap-3 rounded-2xl bg-accent py-3 pr-5 pl-3 font-bold text-white shadow-lift transition-transform hover:-translate-y-0.5"
            >
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-white/20"><Minus className="h-5 w-5" /></span>
              <span className="text-left leading-tight">
                Nova Saída
                <span className="block text-xs font-medium text-white/75">venda, avaria, vencimento</span>
              </span>
              <ArrowUpFromLine className="h-4 w-4 opacity-60 transition-transform group-hover:-translate-y-0.5" />
            </Link>
            <button
              onClick={reload}
              title="Atualizar painel"
              aria-label="Atualizar painel"
              className="grid h-16 w-12 place-items-center rounded-2xl bg-white/8 text-app/70 ring-1 ring-white/10 transition-colors hover:text-app"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>
      </section>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label="Produtos ativos" value={<Mono>{kpis.produtos_ativos}</Mono>} hint={`${kpis.movimentacoes_hoje} movimentação(ões) hoje`} icon={<Package className="h-5 w-5" />} tone="bg-brand-soft text-brand" />
        <Kpi
          label="Estoque mínimo"
          value={<Mono className={kpis.itens_criticos ? 'text-warn' : ''}>{kpis.itens_criticos}</Mono>}
          hint={kpis.itens_zerados ? `${kpis.itens_zerados} sem estoque` : 'itens para repor'}
          icon={<AlertTriangle className="h-5 w-5" />}
          tone="bg-warn-soft text-warn"
        />
        <Kpi label="Compras (30 dias)" value={<Mono className="text-2xl">{fmtMoeda(kpis.compras_30d)}</Mono>} hint={`${kpis.entradas_30d} entrada(s)`} icon={<ShoppingCart className="h-5 w-5" />} tone="bg-ok-soft text-ok" />
        <Kpi
          label="Perdas (30 dias)"
          value={<Mono className={kpis.ocorrencias_vencimento_30d ? 'text-danger' : ''}>{kpis.ocorrencias_vencimento_30d + kpis.ocorrencias_avaria_30d}</Mono>}
          hint={`${kpis.ocorrencias_vencimento_30d} vencimento · ${kpis.ocorrencias_avaria_30d} avaria`}
          icon={<CalendarX2 className="h-5 w-5" />}
          tone="bg-danger-soft text-danger"
        />
      </div>

      <div className="grid gap-6 xl:grid-cols-5">
        {/* RF10 — Alertas de estoque mínimo */}
        <Card className="xl:col-span-3">
          <div className="flex items-center justify-between border-b border-line px-5 py-4">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-warn" />
              <h2 className="text-base font-bold">Alertas de reposição</h2>
              <Badge tone="warn">{alertas.length}</Badge>
            </div>
            <Link to="/produtos" className="text-xs font-semibold text-brand hover:underline">Ver estoque</Link>
          </div>
          {!alertas.length ? (
            <EmptyState title="Tudo em dia!" text="Nenhum produto ativo abaixo do estoque mínimo." />
          ) : (
            <ul className="max-h-[420px] divide-y divide-line overflow-y-auto">
              {alertas.map((a) => {
                const pct = Math.max(0, Math.min(100, (Number(a.estoque_atual) / Math.max(Number(a.estoque_minimo), 0.001)) * 100));
                return (
                  <li key={a.id_produto} className="flex items-center gap-4 border-l-4 border-warn-line bg-warn-soft/30 px-5 py-3">
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium">{a.nome}</p>
                      <p className="text-xs text-ink-soft">
                        {a.categoria_nome} · <Mono>{a.codigo_barras}</Mono>
                      </p>
                      <div className="mt-2 h-1.5 w-full max-w-xs overflow-hidden rounded-full bg-amber-100">
                        <div className={`h-full rounded-full ${Number(a.estoque_atual) <= 0 ? 'bg-danger' : 'bg-warn'}`} style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                    <div className="text-right">
                      <p>
                        <Mono className={`text-lg font-bold ${Number(a.estoque_atual) <= 0 ? 'text-danger' : 'text-warn'}`}>{fmtQtd(a.estoque_atual, a.unidade_medida)}</Mono>
                        <span className="text-xs text-ink-soft"> / {fmtQtd(a.estoque_minimo, a.unidade_medida)} {a.unidade_medida}</span>
                      </p>
                      <p className="text-xs text-ink-soft">repor ≥ <Mono>{fmtQtd(Math.max(a.deficit, 0), a.unidade_medida)}</Mono></p>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        {/* RF11 — Perdas por vencimento */}
        <Card className="xl:col-span-2">
          <div className="flex items-center justify-between border-b border-line px-5 py-4">
            <div className="flex items-center gap-2">
              <CalendarX2 className="h-5 w-5 text-danger" />
              <h2 className="text-base font-bold">Perdas por vencimento</h2>
            </div>
            <span className="text-xs text-ink-soft">últimos 90 dias</span>
          </div>
          {!perdas.length ? (
            <EmptyState title="Sem perdas por vencimento" text="Nenhuma baixa com motivo VENCIMENTO no período." />
          ) : (
            <>
              <div className="border-b border-line bg-danger-soft/50 px-5 py-3 text-sm text-red-800">
                Custo estimado das perdas: <Mono className="font-bold">{fmtMoeda(custoPerdas)}</Mono>
              </div>
              <ul className="divide-y divide-line">
                {perdas.slice(0, 6).map((p) => (
                  <li key={p.id_produto} className="flex items-center justify-between gap-3 px-5 py-3">
                    <div className="min-w-0">
                      <p className="truncate font-medium">{p.nome}</p>
                      <p className="text-xs text-ink-soft">
                        {p.ocorrencias} ocorrência(s) · última {fmtData(p.ultima_ocorrencia, false)}
                      </p>
                    </div>
                    <Mono className="font-bold whitespace-nowrap text-danger">
                      −{fmtQtd(p.quantidade_perdida, p.unidade_medida)} {p.unidade_medida}
                    </Mono>
                  </li>
                ))}
              </ul>
              <p className="px-5 py-3 text-xs text-ink-soft">
                Dica: reduza o pedido desses itens ou negocie lotes menores com o fornecedor.
              </p>
            </>
          )}
        </Card>
      </div>

      <div className="grid gap-6 xl:grid-cols-5">
        <Card className="p-5 xl:col-span-3">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-bold">Movimentações — últimos 14 dias</h2>
            <div className="flex gap-3 text-xs text-ink-soft">
              <span className="flex items-center gap-1"><i className="h-2.5 w-2.5 rounded-sm bg-ok" /> Entradas</span>
              <span className="flex items-center gap-1"><i className="h-2.5 w-2.5 rounded-sm bg-sale" /> Vendas</span>
              <span className="flex items-center gap-1"><i className="h-2.5 w-2.5 rounded-sm bg-danger" /> Perdas</span>
            </div>
          </div>
          <div className="flex h-44 items-end gap-1.5" role="img" aria-label="Gráfico de movimentações diárias">
            {serie.map((s) => {
              const tot = s.entradas + s.vendas + s.perdas;
              const [, mes, dia] = s.dia.split('-');
              return (
                <div key={s.dia} className="group flex flex-1 flex-col items-center gap-1" title={`${dia}/${mes}:${s.entradas} entrada(s), ${s.vendas} venda(s), ${s.perdas} perda(s)`}>
                  <div className="flex w-full flex-1 flex-col justify-end overflow-hidden rounded-md bg-app">
                    <div className="flex flex-col-reverse" style={{ height: `${(tot / maxSerie) * 100}%` }}>
                      {s.entradas > 0 && <div className="bg-ok" style={{ flex: s.entradas }} />}
                      {s.vendas > 0 && <div className="bg-sale" style={{ flex: s.vendas }} />}
                      {s.perdas > 0 && <div className="bg-danger" style={{ flex: s.perdas }} />}
                    </div>
                  </div>
                  <span className="font-mono text-[10px] text-ink-soft">{dia}</span>
                </div>
              );
            })}
          </div>
        </Card>

        <Card className="xl:col-span-2">
          <div className="flex items-center justify-between border-b border-line px-5 py-4">
            <h2 className="text-base font-bold">Últimas movimentações</h2>
            <Link to="/historico" className="text-xs font-semibold text-brand hover:underline">Histórico</Link>
          </div>
          <ul className="divide-y divide-line">
            {recentes.map((r) => (
              <li key={`${r.tipo}-${r.id_item}`} className="flex items-center justify-between gap-3 px-5 py-2.5 text-sm">
                <div className="min-w-0">
                  <p className="truncate font-medium">{r.produto}</p>
                  <p className="text-xs text-ink-soft">{fmtData(r.data)} · {r.usuario}</p>
                </div>
                <div className="flex flex-col items-end gap-1">
                  {r.tipo === 'ENTRADA' ? <Badge tone="ok">Entrada</Badge> : <MotivoBadge motivo={r.motivo!} />}
                  <Mono className={`text-xs font-semibold ${r.tipo === 'ENTRADA' ? 'text-ok' : 'text-ink'}`}>
                    {r.tipo === 'ENTRADA' ? '+' : '−'}{fmtQtd(r.quantidade, r.unidade_medida)} {r.unidade_medida}
                  </Mono>
                </div>
              </li>
            ))}
            {!recentes.length && <li className="px-5 py-4 text-sm text-ink-soft">Sem movimentações.</li>}
          </ul>
        </Card>
      </div>
    </div>
  );
}
