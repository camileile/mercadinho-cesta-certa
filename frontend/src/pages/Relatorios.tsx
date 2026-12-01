import { useState } from 'react';
import { BarChart3, Boxes, Download, FileBarChart, Printer, Truck } from 'lucide-react';
import LogoCestaCerta from '../components/brand/LogoCestaCerta';
import { Alert, Badge, Button, Card, EmptyState, EstoqueBadge, Field, MotivoBadge, Mono, PageHeader, Spinner } from '../components/ui';
import { useAuth } from '../contexts/AuthContext';
import { useFetch } from '../hooks/useFetch';
import { api } from '../lib/api';
import { downloadCsv } from '../lib/csv';
import { fmtCnpj, fmtData, fmtMoeda, fmtQtd, isoDate } from '../lib/format';
import type { Unidade } from '../lib/types';

type Aba = 'estoque' | 'compras' | 'saidas';

interface PosRow {
  id_produto: number;
  codigo_barras: string;
  nome: string;
  categoria_nome: string;
  unidade_medida: Unidade;
  estoque_atual: number;
  estoque_minimo: number;
  critico: number;
  sugestao_reposicao: number;
  ultimo_custo: number | null;
}
interface CompraRow {
  id_fornecedor: number;
  nome_fantasia: string;
  razao_social: string;
  cnpj: string;
  ativo: number;
  total_entradas: number;
  total_itens: number;
  quantidade_total: number;
  custo_total: number;
  ultima_entrada: string;
}
interface SaidasResp {
  resumo: { motivo: string; ocorrencias: number; total_itens: number; quantidade_total: number }[];
  detalhes: {
    motivo: string;
    id_produto: number;
    nome: string;
    codigo_barras: string;
    unidade_medida: Unidade;
    categoria_nome: string;
    quantidade: number;
    ocorrencias: number;
  }[];
}

const abas: { id: Aba; label: string; icon: React.ReactNode }[] = [
  { id: 'estoque', label: 'Posição de Estoque', icon: <Boxes className="h-4 w-4" /> },
  { id: 'compras', label: 'Compras por Fornecedor', icon: <Truck className="h-4 w-4" /> },
  { id: 'saidas', label: 'Saídas e Perdas por Motivo', icon: <BarChart3 className="h-4 w-4" /> },
];

const hoje = new Date();

/** RF22 — Relatórios gerenciais com exportação CSV e impressão/PDF. */
export default function Relatorios() {
  const { user } = useAuth();
  const [aba, setAba] = useState<Aba>('estoque');
  const [criticos, setCriticos] = useState(false);
  const [periodo, setPeriodo] = useState({
    data_inicio: isoDate(new Date(hoje.getFullYear(), hoje.getMonth() - 2, 1)),
    data_fim: isoDate(hoje),
  });

  const estoque = useFetch(
    () => (aba === 'estoque' ? api.get<PosRow[]>('/relatorios/estoque', { criticos: criticos ? 1 : undefined }) : Promise.resolve(null)),
    [aba, criticos],
  );
  const compras = useFetch(
    () => (aba === 'compras' ? api.get<CompraRow[]>('/relatorios/compras-fornecedor', periodo) : Promise.resolve(null)),
    [aba, periodo],
  );
  const saidas = useFetch(
    () => (aba === 'saidas' ? api.get<SaidasResp>('/relatorios/saidas-motivo', periodo) : Promise.resolve(null)),
    [aba, periodo],
  );

  const atual = aba === 'estoque' ? estoque : aba === 'compras' ? compras : saidas;
  const titulo = abas.find((a) => a.id === aba)!.label;

  function exportar() {
    if (aba === 'estoque' && estoque.data) {
      downloadCsv('posicao-estoque', estoque.data, [
        { header: 'Código de barras', value: (r) => r.codigo_barras },
        { header: 'Produto', value: (r) => r.nome },
        { header: 'Categoria', value: (r) => r.categoria_nome },
        { header: 'Unidade', value: (r) => r.unidade_medida },
        { header: 'Estoque atual', value: (r) => Number(r.estoque_atual) },
        { header: 'Estoque mínimo', value: (r) => Number(r.estoque_minimo) },
        { header: 'Situação', value: (r) => (r.critico ? 'CRÍTICO' : 'NORMAL') },
        { header: 'Sugestão de reposição', value: (r) => Number(r.sugestao_reposicao) },
        { header: 'Último custo unitário', value: (r) => (r.ultimo_custo === null ? '' : Number(r.ultimo_custo)) },
        { header: 'Valor em estoque (custo)', value: (r) => Number(r.estoque_atual) * Number(r.ultimo_custo ?? 0) },
      ]);
    } else if (aba === 'compras' && compras.data) {
      downloadCsv('compras-por-fornecedor', compras.data, [
        { header: 'Fornecedor', value: (r) => r.nome_fantasia },
        { header: 'Razão social', value: (r) => r.razao_social },
        { header: 'CNPJ', value: (r) => fmtCnpj(r.cnpj) },
        { header: 'Entradas', value: (r) => Number(r.total_entradas) },
        { header: 'Itens', value: (r) => Number(r.total_itens) },
        { header: 'Quantidade total', value: (r) => Number(r.quantidade_total) },
        { header: 'Custo total (R$)', value: (r) => Number(r.custo_total) },
        { header: 'Última entrada', value: (r) => fmtData(r.ultima_entrada) },
      ]);
    } else if (aba === 'saidas' && saidas.data) {
      downloadCsv('saidas-por-motivo', saidas.data.detalhes, [
        { header: 'Motivo', value: (r) => r.motivo },
        { header: 'Código de barras', value: (r) => r.codigo_barras },
        { header: 'Produto', value: (r) => r.nome },
        { header: 'Categoria', value: (r) => r.categoria_nome },
        { header: 'Unidade', value: (r) => r.unidade_medida },
        { header: 'Quantidade', value: (r) => Number(r.quantidade) },
        { header: 'Ocorrências', value: (r) => Number(r.ocorrencias) },
      ]);
    }
  }

  return (
    <>
      <PageHeader
        icon={<FileBarChart />}
        title="Relatórios Gerenciais"
        subtitle="Consolidados de estoque, compras e perdas (RF22)"
        actions={
          <>
            <Button variant="outline" icon={<Download className="h-4 w-4" />} onClick={exportar} disabled={!atual.data}>Exportar CSV</Button>
            <Button variant="accent" icon={<Printer className="h-4 w-4" />} onClick={() => window.print()} disabled={!atual.data}>Imprimir / PDF</Button>
          </>
        }
      />

      <div className="no-print mb-4 flex flex-wrap gap-2">
        {abas.map((a) => (
          <button
            key={a.id}
            onClick={() => setAba(a.id)}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${
              aba === a.id ? 'bg-brand text-white shadow-sm' : 'border border-line bg-surface text-ink-soft hover:text-ink'
            }`}
          >
            {a.icon} {a.label}
          </button>
        ))}
      </div>

      <Card className="no-print mb-6 flex flex-wrap items-end gap-4 p-4">
        {aba === 'estoque' ? (
          <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium">
            <input type="checkbox" className="h-4 w-4 accent-[#D97706]" checked={criticos} onChange={(e) => setCriticos(e.target.checked)} />
            Somente itens críticos (estoque ≤ mínimo)
          </label>
        ) : (
          <>
            <Field label="De">
              <input type="date" className="input" value={periodo.data_inicio} onChange={(e) => setPeriodo({ ...periodo, data_inicio: e.target.value })} />
            </Field>
            <Field label="Até">
              <input type="date" className="input" value={periodo.data_fim} onChange={(e) => setPeriodo({ ...periodo, data_fim: e.target.value })} />
            </Field>
          </>
        )}
      </Card>

      <Card className="print-full p-6">
        {/* Cabeçalho do relatório (visível também na impressão) */}
        <div className="mb-6 flex flex-wrap items-start justify-between gap-4 border-b border-line pb-4">
          <LogoCestaCerta size={40} />
          <div className="text-right text-sm">
            <p className="font-display text-lg font-bold">{titulo}</p>
            <p className="text-ink-soft">
              {aba === 'estoque'
                ? `Posição em ${fmtData(new Date())}${criticos ? ' · somente críticos' : ''}`
                : `Período: ${fmtData(periodo.data_inicio + 'T00:00', false)} a ${fmtData(periodo.data_fim + 'T00:00', false)}`}
            </p>
            <p className="text-xs text-ink-soft">Emitido por {user?.nome}</p>
          </div>
        </div>

        {atual.loading && !atual.data ? (
          <Spinner />
        ) : atual.error ? (
          <Alert>{atual.error}</Alert>
        ) : aba === 'estoque' && estoque.data ? (
          <RelEstoque rows={estoque.data} />
        ) : aba === 'compras' && compras.data ? (
          <RelCompras rows={compras.data} />
        ) : aba === 'saidas' && saidas.data ? (
          <RelSaidas data={saidas.data} />
        ) : null}
      </Card>
    </>
  );
}

function RelEstoque({ rows }: { rows: PosRow[] }) {
  if (!rows.length) return <EmptyState title="Nenhum produto para exibir" />;
  const crit = rows.filter((r) => r.critico).length;
  const valor = rows.reduce((s, r) => s + Number(r.estoque_atual) * Number(r.ultimo_custo ?? 0), 0);
  return (
    <>
      <div className="mb-4 grid gap-3 sm:grid-cols-3">
        <Resumo label="Produtos listados" value={rows.length} />
        <Resumo label="Itens críticos" value={crit} tone="text-warn" />
        <Resumo label="Valor em estoque (último custo)" value={fmtMoeda(valor)} />
      </div>
      <div className="overflow-x-auto">
        <table className="table-base">
          <thead>
            <tr>
              <th>Código</th>
              <th>Produto</th>
              <th>Categoria</th>
              <th className="text-right">Atual</th>
              <th className="text-right">Mínimo</th>
              <th className="text-right">Repor</th>
              <th>Situação</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id_produto} className={r.critico ? 'bg-warn-soft/40' : ''}>
                <td><Mono className="text-xs">{r.codigo_barras}</Mono></td>
                <td className="font-medium">{r.nome}</td>
                <td className="text-ink-soft">{r.categoria_nome}</td>
                <td className="text-right"><Mono className={r.critico ? 'font-semibold text-warn' : ''}>{fmtQtd(r.estoque_atual, r.unidade_medida)}</Mono> <span className="text-xs text-ink-soft">{r.unidade_medida}</span></td>
                <td className="text-right"><Mono className="text-ink-soft">{fmtQtd(r.estoque_minimo, r.unidade_medida)}</Mono></td>
                <td className="text-right"><Mono>{Number(r.sugestao_reposicao) > 0 ? fmtQtd(r.sugestao_reposicao, r.unidade_medida) : '—'}</Mono></td>
                <td><EstoqueBadge atual={r.estoque_atual} minimo={r.estoque_minimo} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

function RelCompras({ rows }: { rows: CompraRow[] }) {
  if (!rows.length) return <EmptyState title="Nenhuma compra no período" />;
  const total = rows.reduce((s, r) => s + Number(r.custo_total), 0);
  const max = Math.max(...rows.map((r) => Number(r.custo_total)), 1);
  return (
    <>
      <div className="mb-4 grid gap-3 sm:grid-cols-3">
        <Resumo label="Fornecedores" value={rows.length} />
        <Resumo label="Entradas" value={rows.reduce((s, r) => s + Number(r.total_entradas), 0)} />
        <Resumo label="Custo total — Σ(quantidade × valor unitário)" value={fmtMoeda(total)} tone="text-brand" />
      </div>
      <div className="overflow-x-auto">
        <table className="table-base">
          <thead>
            <tr>
              <th>Fornecedor</th>
              <th>CNPJ</th>
              <th className="text-right">Entradas</th>
              <th className="text-right">Itens</th>
              <th>Participação</th>
              <th className="text-right">Custo total</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id_fornecedor}>
                <td>
                  <p className="font-medium">{r.nome_fantasia} {!r.ativo && <Badge tone="neutral">Inativo</Badge>}</p>
                  <p className="text-xs text-ink-soft">Última: {fmtData(r.ultima_entrada, false)}</p>
                </td>
                <td><Mono className="text-xs">{fmtCnpj(r.cnpj)}</Mono></td>
                <td className="text-right font-mono">{r.total_entradas}</td>
                <td className="text-right font-mono">{r.total_itens}</td>
                <td className="w-48">
                  <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                    <div className="h-full rounded-full bg-brand" style={{ width: `${(Number(r.custo_total) / max) * 100}%` }} />
                  </div>
                  <span className="text-[11px] text-ink-soft">{((Number(r.custo_total) / total) * 100).toFixed(1)}%</span>
                </td>
                <td className="text-right"><Mono className="font-semibold">{fmtMoeda(r.custo_total)}</Mono></td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <td colSpan={5} className="px-4 py-3 text-right font-semibold">Total</td>
              <td className="px-4 py-3 text-right"><Mono className="font-bold text-brand">{fmtMoeda(total)}</Mono></td>
            </tr>
          </tfoot>
        </table>
      </div>
    </>
  );
}

function RelSaidas({ data }: { data: SaidasResp }) {
  if (!data.resumo.length) return <EmptyState title="Nenhuma saída no período" />;
  const card: Record<string, string> = { VENDA: 'border-sale bg-sale-soft', AVARIA: 'border-danger-line bg-danger-soft', VENCIMENTO: 'border-danger-line bg-danger-soft' };
  return (
    <>
      <div className="mb-6 grid gap-3 sm:grid-cols-3">
        {data.resumo.map((r) => (
          <div key={r.motivo} className={`rounded-xl border-l-4 p-4 ${card[r.motivo]}`}>
            <MotivoBadge motivo={r.motivo} />
            <p className="mt-2 font-display text-2xl font-extrabold"><Mono>{r.ocorrencias}</Mono> <span className="text-sm font-medium text-ink-soft">ocorrência(s)</span></p>
            <p className="text-xs text-ink-soft">{r.total_itens} item(ns) · <Mono>{fmtQtd(r.quantidade_total)}</Mono> unidades/kg/L</p>
          </div>
        ))}
      </div>
      <div className="overflow-x-auto">
        <table className="table-base">
          <thead>
            <tr>
              <th>Motivo</th>
              <th>Produto</th>
              <th>Categoria</th>
              <th className="text-right">Ocorrências</th>
              <th className="text-right">Quantidade</th>
            </tr>
          </thead>
          <tbody>
            {data.detalhes.map((d) => (
              <tr key={`${d.motivo}-${d.id_produto}`} className={d.motivo !== 'VENDA' ? 'bg-danger-soft/30' : ''}>
                <td><MotivoBadge motivo={d.motivo} /></td>
                <td>
                  <p className="font-medium">{d.nome}</p>
                  <Mono className="text-xs text-ink-soft">{d.codigo_barras}</Mono>
                </td>
                <td className="text-ink-soft">{d.categoria_nome}</td>
                <td className="text-right font-mono">{d.ocorrencias}</td>
                <td className="text-right"><Mono className="font-semibold">{fmtQtd(d.quantidade, d.unidade_medida)}</Mono> <span className="text-xs text-ink-soft">{d.unidade_medida}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

function Resumo({ label, value, tone = '' }: { label: string; value: React.ReactNode; tone?: string }) {
  return (
    <div className="rounded-xl border border-line bg-slate-50 p-4">
      <p className="text-xs font-semibold tracking-wide text-ink-soft uppercase">{label}</p>
      <p className={`mt-1 font-display text-2xl font-extrabold ${tone}`}><Mono>{value}</Mono></p>
    </div>
  );
}
