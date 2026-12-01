import { useState, type FormEvent } from 'react';
import { Download, Eraser, Filter, History } from 'lucide-react';
import { Alert, Badge, Button, Card, EmptyState, Field, MotivoBadge, Mono, PageHeader, Spinner } from '../components/ui';
import { useAuth } from '../contexts/AuthContext';
import { useFetch } from '../hooks/useFetch';
import { api } from '../lib/api';
import { downloadCsv } from '../lib/csv';
import { fmtData, fmtMoeda, fmtQtd, isoDate } from '../lib/format';
import type { Fornecedor, Produto, Unidade, Usuario } from '../lib/types';

interface Mov {
  tipo: 'ENTRADA' | 'SAIDA';
  id_movimento: number;
  id_item: number;
  data: string;
  id_produto: number;
  produto: string;
  codigo_barras: string;
  unidade_medida: Unidade;
  quantidade: number;
  valor_unitario: number | null;
  valor_total: number | null;
  fornecedor: string | null;
  numero_documento: string | null;
  motivo: string | null;
  usuario: string;
  observacao: string | null;
}

const hoje = new Date();
const inicial = {
  data_inicio: isoDate(new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() - 29)),
  data_fim: isoDate(hoje),
  tipo: '',
  id_produto: '',
  codigo_barras: '',
  id_fornecedor: '',
  numero_documento: '',
  motivo: '',
  id_usuario: '',
};

/** RF21 — Histórico unificado de entradas e saídas com filtros. */
export default function Historico() {
  const { isAdmin } = useAuth();
  const [form, setForm] = useState(inicial);
  const [filtros, setFiltros] = useState(inicial);

  const produtos = useFetch(() => api.get<Produto[]>('/produtos'), []);
  const fornecedores = useFetch(() => api.get<Fornecedor[]>('/fornecedores'), []);
  const usuarios = useFetch(() => (isAdmin ? api.get<Usuario[]>('/usuarios') : Promise.resolve([] as Usuario[])), [isAdmin]);
  const { data, loading, error } = useFetch(() => api.get<Mov[]>('/historico', filtros), [filtros]);

  const set = (k: keyof typeof inicial) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm({ ...form, [k]: e.target.value });

  const filtrar = (e: FormEvent) => {
    e.preventDefault();
    setFiltros({ ...form });
  };

  const totEntradas = (data ?? []).filter((m) => m.tipo === 'ENTRADA');
  const totSaidas = (data ?? []).filter((m) => m.tipo === 'SAIDA');
  const valorEntradas = totEntradas.reduce((s, m) => s + Number(m.valor_total ?? 0), 0);

  const exportar = () =>
    downloadCsv('historico-movimentacoes', data ?? [], [
      { header: 'Tipo', value: (m) => m.tipo },
      { header: 'Nº movimento', value: (m) => m.id_movimento },
      { header: 'Data', value: (m) => fmtData(m.data) },
      { header: 'Código de barras', value: (m) => m.codigo_barras },
      { header: 'Produto', value: (m) => m.produto },
      { header: 'Unidade', value: (m) => m.unidade_medida },
      { header: 'Quantidade', value: (m) => Number(m.quantidade) },
      { header: 'Valor unitário', value: (m) => (m.valor_unitario === null ? '' : Number(m.valor_unitario)) },
      { header: 'Valor total', value: (m) => (m.valor_total === null ? '' : Number(m.valor_total)) },
      { header: 'Fornecedor', value: (m) => m.fornecedor },
      { header: 'Nº documento', value: (m) => m.numero_documento },
      { header: 'Motivo', value: (m) => m.motivo },
      { header: 'Usuário', value: (m) => m.usuario },
      { header: 'Observação', value: (m) => m.observacao },
    ]);

  return (
    <>
      <PageHeader
        icon={<History />}
        title="Histórico de Movimentações"
        subtitle="Entradas e saídas unificadas com rastreabilidade por item (RF21)"
        actions={<Button variant="outline" icon={<Download className="h-4 w-4" />} disabled={!data?.length} onClick={exportar}>Exportar CSV</Button>}
      />

      <Card className="mb-6 p-5">
        <form onSubmit={filtrar} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Field label="De">
            <input type="date" className="input" value={form.data_inicio} onChange={set('data_inicio')} />
          </Field>
          <Field label="Até">
            <input type="date" className="input" value={form.data_fim} onChange={set('data_fim')} />
          </Field>
          <Field label="Tipo">
            <select className="input" value={form.tipo} onChange={set('tipo')}>
              <option value="">Entradas e saídas</option>
              <option value="ENTRADA">Somente entradas</option>
              <option value="SAIDA">Somente saídas</option>
            </select>
          </Field>
          <Field label="Motivo (saídas)">
            <select className="input" value={form.motivo} onChange={set('motivo')}>
              <option value="">Todos</option>
              <option value="VENDA">Venda</option>
              <option value="AVARIA">Avaria</option>
              <option value="VENCIMENTO">Vencimento</option>
            </select>
          </Field>
          <Field label="Produto">
            <select className="input" value={form.id_produto} onChange={set('id_produto')}>
              <option value="">Todos</option>
              {produtos.data?.map((p) => <option key={p.id_produto} value={p.id_produto}>{p.nome}</option>)}
            </select>
          </Field>
          <Field label="Código de barras">
            <input className="input font-mono" inputMode="numeric" maxLength={14} value={form.codigo_barras} onChange={(e) => setForm({ ...form, codigo_barras: e.target.value.replace(/\D/g, '') })} />
          </Field>
          <Field label="Fornecedor (entradas)">
            <select className="input" value={form.id_fornecedor} onChange={set('id_fornecedor')}>
              <option value="">Todos</option>
              {fornecedores.data?.map((f) => <option key={f.id_fornecedor} value={f.id_fornecedor}>{f.nome_fantasia}</option>)}
            </select>
          </Field>
          <Field label="Nº documento (entradas)">
            <input className="input font-mono" maxLength={50} value={form.numero_documento} onChange={set('numero_documento')} />
          </Field>
          {isAdmin && (
            <Field label="Usuário responsável">
              <select className="input" value={form.id_usuario} onChange={set('id_usuario')}>
                <option value="">Todos</option>
                {usuarios.data?.map((u) => <option key={u.id_usuario} value={u.id_usuario}>{u.nome}</option>)}
              </select>
            </Field>
          )}
          <div className="flex items-end gap-2 sm:col-span-2 lg:col-span-4 lg:justify-end">
            <Button type="button" variant="ghost" icon={<Eraser className="h-4 w-4" />} onClick={() => { setForm(inicial); setFiltros(inicial); }}>Limpar</Button>
            <Button type="submit" icon={<Filter className="h-4 w-4" />}>Filtrar</Button>
          </div>
        </form>
      </Card>

      {data && (
        <div className="mb-4 flex flex-wrap gap-3 text-sm">
          <Badge tone="neutral">{data.length} registro(s)</Badge>
          <Badge tone="ok">{totEntradas.length} item(ns) de entrada · {fmtMoeda(valorEntradas)}</Badge>
          <Badge tone="sale">{totSaidas.length} item(ns) de saída</Badge>
        </div>
      )}

      <Card>
        {loading && !data ? (
          <Spinner />
        ) : error ? (
          <div className="p-4"><Alert>{error}</Alert></div>
        ) : !data?.length ? (
          <EmptyState icon={<History className="h-10 w-10" />} title="Nenhuma movimentação encontrada" text="Altere o período ou os filtros." />
        ) : (
          <div className="overflow-x-auto">
            <table className="table-base">
              <thead>
                <tr>
                  <th>Data</th>
                  <th>Tipo</th>
                  <th>Produto</th>
                  <th className="text-right">Qtd.</th>
                  <th className="text-right">Valor</th>
                  <th>Origem / Motivo</th>
                  <th>Usuário</th>
                </tr>
              </thead>
              <tbody>
                {data.map((m) => (
                  <tr key={`${m.tipo}-${m.id_item}`}>
                    <td className="whitespace-nowrap text-ink-soft">
                      {fmtData(m.data)}
                      <p className="font-mono text-[11px]">#{m.id_movimento}</p>
                    </td>
                    <td>{m.tipo === 'ENTRADA' ? <Badge tone="ok">Entrada</Badge> : <Badge tone="neutral">Saída</Badge>}</td>
                    <td>
                      <p className="font-medium">{m.produto}</p>
                      <Mono className="text-xs text-ink-soft">{m.codigo_barras}</Mono>
                    </td>
                    <td className="text-right whitespace-nowrap">
                      <Mono className={`font-semibold ${m.tipo === 'ENTRADA' ? 'text-ok' : m.motivo === 'VENDA' ? 'text-sale' : 'text-danger'}`}>
                        {m.tipo === 'ENTRADA' ? '+' : '−'}{fmtQtd(m.quantidade, m.unidade_medida)}
                      </Mono>{' '}
                      <span className="text-xs text-ink-soft">{m.unidade_medida}</span>
                    </td>
                    <td className="text-right whitespace-nowrap">
                      {m.valor_total !== null ? (
                        <>
                          <Mono>{fmtMoeda(m.valor_total)}</Mono>
                          <p className="text-[11px] text-ink-soft">{fmtMoeda(m.valor_unitario)}/un</p>
                        </>
                      ) : '—'}
                    </td>
                    <td>
                      {m.tipo === 'ENTRADA' ? (
                        <>
                          <p className="text-sm">{m.fornecedor}</p>
                          {m.numero_documento && <Mono className="text-xs text-ink-soft">{m.numero_documento}</Mono>}
                        </>
                      ) : (
                        <MotivoBadge motivo={m.motivo!} />
                      )}
                      {m.observacao && <p className="mt-1 max-w-xs truncate text-xs text-ink-soft" title={m.observacao}>{m.observacao}</p>}
                    </td>
                    <td className="text-ink-soft">{m.usuario}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </>
  );
}
