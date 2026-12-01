import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowDownToLine,
  ArrowUpFromLine,
  CalendarX2,
  LayoutDashboard,
  Minus,
  Package,
  Plus,
  RefreshCw,
  ShoppingCart,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { Alert, Badge, Button, Card, EmptyState, MotivoBadge, Mono, PageHeader, Spinner } from '../components/ui';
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
    <Card className="p-5">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-semibold tracking-wide text-ink-soft uppercase">{label}</p>
          <p className="mt-2 font-display text-3xl font-extrabold tracking-tight">{value}</p>
          {hint && <p className="mt-1 text-xs text-ink-soft">{hint}</p>}
        </div>
        <div className={`grid h-10 w-10 place-items-center rounded-xl ${tone}`}>{icon}</div>
      </div>
    </Card>
  );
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
      <PageHeader
        icon={<LayoutDashboard />}
        title={`Olá, ${user?.nome.split(' ')[0]}!`}
        subtitle={new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long' })}
        actions={
          <>
            <Button variant="ghost" icon={<RefreshCw className="h-4 w-4" />} onClick={reload}>Atualizar</Button>
          </>
        }
      />

      {/* RNF03 — atalhos de 1 clique para os fluxos principais */}
      <div className="grid gap-4 sm:grid-cols-2">
        <Link
          to="/entradas/nova"
          className="group flex items-center gap-4 rounded-2xl bg-brand p-5 text-white shadow-sm transition-colors hover:bg-brand-hover"
        >
          <div className="grid h-12 w-12 place-items-center rounded-xl bg-white/15"><Plus className="h-7 w-7" /></div>
          <div>
            <p className="font-display text-xl font-extrabold">Nova Entrada</p>
            <p className="text-sm text-green-100">Receber mercadorias de fornecedor</p>
          </div>
          <ArrowDownToLine className="ml-auto h-6 w-6 opacity-60 transition-transform group-hover:translate-y-0.5" />
        </Link>
        <Link
          to="/saidas/nova"
          className="group flex items-center gap-4 rounded-2xl bg-accent p-5 text-white shadow-sm transition-colors hover:bg-accent-hover"
        >
          <div className="grid h-12 w-12 place-items-center rounded-xl bg-white/15"><Minus className="h-7 w-7" /></div>
          <div>
            <p className="font-display text-xl font-extrabold">Nova Saída</p>
            <p className="text-sm text-orange-100">Venda, avaria ou vencimento</p>
          </div>
          <ArrowUpFromLine className="ml-auto h-6 w-6 opacity-60 transition-transform group-hover:-translate-y-0.5" />
        </Link>
      </div>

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
                  <div className="flex w-full flex-1 flex-col justify-end overflow-hidden rounded-md bg-slate-50">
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
