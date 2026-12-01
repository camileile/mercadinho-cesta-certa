import { useState, type FormEvent } from 'react';
import { AlertTriangle, Package, Pencil, Plus, Power, ScanBarcode } from 'lucide-react';
import StatusFilter, { type StatusValue } from '../components/StatusFilter';
import { Alert, Button, Card, EmptyState, EstoqueBadge, Field, Modal, Mono, PageHeader, Spinner } from '../components/ui';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { useDebounced, useFetch } from '../hooks/useFetch';
import { api } from '../lib/api';
import { fmtQtd, isCritico } from '../lib/format';
import { UNIDADES, type Categoria, type Produto, type Unidade } from '../lib/types';

const vazio = {
  id_categoria: '',
  nome: '',
  descricao: '',
  codigo_barras: '',
  unidade_medida: 'UN' as Unidade,
  estoque_atual: '0',
  estoque_minimo: '0',
};

/** RF08/RF12 (cadastro) + RF09 (consulta de saldo) + RF10 (destaque de alerta). */
export default function Produtos() {
  const { isAdmin } = useAuth();
  const toast = useToast();
  const [busca, setBusca] = useState('');
  const [cat, setCat] = useState('');
  const [status, setStatus] = useState<StatusValue>('1');
  const [soAlerta, setSoAlerta] = useState(false);
  const q = useDebounced(busca, 200);

  const categorias = useFetch(() => api.get<Categoria[]>('/categorias'), []);
  const { data, loading, error, reload } = useFetch(
    () => api.get<Produto[]>('/produtos', { busca: q, id_categoria: cat, ativo: status, alerta: soAlerta ? 1 : undefined }),
    [q, cat, status, soAlerta],
  );

  const [open, setOpen] = useState(false);
  const [edit, setEdit] = useState<Produto | null>(null);
  const [form, setForm] = useState(vazio);
  const [saving, setSaving] = useState(false);
  const [erro, setErro] = useState('');

  const abrir = (p?: Produto) => {
    setEdit(p ?? null);
    setForm(
      p
        ? {
            id_categoria: String(p.id_categoria),
            nome: p.nome,
            descricao: p.descricao ?? '',
            codigo_barras: p.codigo_barras,
            unidade_medida: p.unidade_medida,
            estoque_atual: String(p.estoque_atual),
            estoque_minimo: String(p.estoque_minimo),
          }
        : vazio,
    );
    setErro('');
    setOpen(true);
  };

  async function salvar(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setErro('');
    try {
      const body = { ...form, id_categoria: Number(form.id_categoria) };
      if (edit) await api.put(`/produtos/${edit.id_produto}`, body);
      else await api.post('/produtos', body);
      toast('ok', edit ? 'Produto atualizado.' : 'Produto cadastrado.');
      setOpen(false);
      reload();
    } catch (err) {
      setErro((err as Error).message);
    } finally {
      setSaving(false);
    }
  }

  async function alternar(p: Produto) {
    try {
      await api.patch(`/produtos/${p.id_produto}/status`, { ativo: p.ativo ? 0 : 1 });
      toast('ok', p.ativo ? `${p.nome} inativado: bloqueado em novas movimentações.` : `${p.nome} reativado.`);
      reload();
    } catch (err) {
      toast('error', (err as Error).message);
    }
  }

  // Categorias disponíveis no formulário: somente ativas (RF05), mantendo a atual na edição.
  const catOptions = (categorias.data ?? []).filter((c) => c.ativo || String(c.id_categoria) === form.id_categoria);
  const criticos = (data ?? []).filter(isCritico).length;

  return (
    <>
      <PageHeader
        icon={<Package />}
        title="Produtos & Estoque"
        subtitle="Consulta de saldo em tempo real e cadastro de mercadorias (RF08–RF10, RF12)"
        actions={isAdmin && <Button icon={<Plus className="h-4 w-4" />} onClick={() => abrir()}>Novo Produto</Button>}
      />

      <Card>
        <div className="flex flex-col gap-3 border-b border-line p-4 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <ScanBarcode className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              autoFocus
              className="input pl-9"
              placeholder="Bipe o código de barras ou digite o nome do produto…"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
            />
          </div>
          <select className="input lg:w-56" value={cat} onChange={(e) => setCat(e.target.value)} aria-label="Filtrar por categoria">
            <option value="">Todas as categorias</option>
            {categorias.data?.map((c) => (
              <option key={c.id_categoria} value={c.id_categoria}>
                {c.nome}{!c.ativo ? ' (inativa)' : ''}
              </option>
            ))}
          </select>
          <StatusFilter value={status} onChange={setStatus} />
          <button
            type="button"
            onClick={() => setSoAlerta((v) => !v)}
            className={`inline-flex h-9 items-center gap-2 rounded-lg border px-3 text-xs font-semibold transition-colors ${
              soAlerta ? 'border-warn-line bg-warn-soft text-warn' : 'border-line text-ink-soft hover:bg-slate-50'
            }`}
          >
            <AlertTriangle className="h-4 w-4" /> Só alertas
          </button>
        </div>

        {criticos > 0 && !soAlerta && (
          <div className="flex items-center gap-2 border-b border-warn-line/40 bg-warn-soft px-4 py-2 text-sm text-amber-800">
            <AlertTriangle className="h-4 w-4" /> {criticos} produto(s) desta lista estão no estoque mínimo ou abaixo.
          </div>
        )}

        {loading && !data ? (
          <Spinner />
        ) : error ? (
          <div className="p-4"><Alert>{error}</Alert></div>
        ) : !data?.length ? (
          <EmptyState icon={<Package className="h-10 w-10" />} title="Nenhum produto encontrado" text="Ajuste a busca ou os filtros." />
        ) : (
          <div className="overflow-x-auto">
            <table className="table-base">
              <thead>
                <tr>
                  <th>Código de barras</th>
                  <th>Produto</th>
                  <th>Categoria</th>
                  <th className="text-right">Saldo atual</th>
                  <th className="text-right">Mínimo</th>
                  <th>Situação</th>
                  {isAdmin && <th className="text-right">Ações</th>}
                </tr>
              </thead>
              <tbody>
                {data.map((p) => {
                  const crit = isCritico(p);
                  return (
                    <tr key={p.id_produto} className={`${!p.ativo ? 'opacity-60' : ''} ${crit ? 'bg-warn-soft/40' : ''}`}>
                      <td><Mono className="text-xs">{p.codigo_barras}</Mono></td>
                      <td>
                        <p className="font-medium">{p.nome}</p>
                        {p.descricao && <p className="text-xs text-ink-soft">{p.descricao}</p>}
                      </td>
                      <td className="text-ink-soft">{p.categoria_nome}</td>
                      <td className="text-right">
                        <Mono className={`font-semibold ${crit ? 'text-warn' : 'text-ink'}`}>{fmtQtd(p.estoque_atual, p.unidade_medida)}</Mono>{' '}
                        <span className="text-xs text-ink-soft">{p.unidade_medida}</span>
                      </td>
                      <td className="text-right"><Mono className="text-ink-soft">{fmtQtd(p.estoque_minimo, p.unidade_medida)}</Mono></td>
                      <td><EstoqueBadge atual={p.estoque_atual} minimo={p.estoque_minimo} ativo={p.ativo} /></td>
                      {isAdmin && (
                        <td>
                          <div className="flex justify-end gap-1">
                            <Button size="sm" variant="ghost" icon={<Pencil className="h-4 w-4" />} onClick={() => abrir(p)}>Editar</Button>
                            <Button size="sm" variant="ghost" className={p.ativo ? 'text-danger' : 'text-ok'} icon={<Power className="h-4 w-4" />} onClick={() => alternar(p)}>
                              {p.ativo ? 'Inativar' : 'Ativar'}
                            </Button>
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Modal
        open={open}
        wide
        title={edit ? 'Editar produto' : 'Novo produto'}
        onClose={() => setOpen(false)}
        footer={
          <>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancelar</Button>
            <Button type="submit" form="form-prod" loading={saving}>Salvar</Button>
          </>
        }
      >
        <form id="form-prod" onSubmit={salvar} className="grid gap-4 sm:grid-cols-2">
          {erro && <div className="sm:col-span-2"><Alert>{erro}</Alert></div>}
          <Field label="Código de barras (EAN)">
            <input className="input font-mono" required autoFocus inputMode="numeric" pattern="\d{8,14}" maxLength={14} value={form.codigo_barras} onChange={(e) => setForm({ ...form, codigo_barras: e.target.value.replace(/\D/g, '') })} />
          </Field>
          <Field label="Categoria (somente ativas)">
            <select className="input" required value={form.id_categoria} onChange={(e) => setForm({ ...form, id_categoria: e.target.value })}>
              <option value="">Selecione…</option>
              {catOptions.map((c) => (
                <option key={c.id_categoria} value={c.id_categoria}>{c.nome}{!c.ativo ? ' (inativa)' : ''}</option>
              ))}
            </select>
          </Field>
          <div className="sm:col-span-2">
            <Field label="Nome do produto">
              <input className="input" required maxLength={120} value={form.nome} onChange={(e) => setForm({ ...form, nome: e.target.value })} />
            </Field>
          </div>
          <div className="sm:col-span-2">
            <Field label="Descrição">
              <input className="input" maxLength={255} value={form.descricao} onChange={(e) => setForm({ ...form, descricao: e.target.value })} />
            </Field>
          </div>
          <Field label="Unidade de medida">
            <select className="input" value={form.unidade_medida} onChange={(e) => setForm({ ...form, unidade_medida: e.target.value as Unidade })}>
              {UNIDADES.map((u) => <option key={u.value} value={u.value}>{u.label}</option>)}
            </select>
          </Field>
          <Field label="Estoque mínimo" hint="Abaixo ou igual a este valor o produto entra em alerta.">
            <input className="input font-mono" type="number" min={0} step="0.001" required value={form.estoque_minimo} onChange={(e) => setForm({ ...form, estoque_minimo: e.target.value })} />
          </Field>
          <Field
            label={edit ? 'Saldo atual (somente leitura)' : 'Saldo inicial'}
            hint={edit ? 'O saldo só é alterado por Entradas e Saídas, garantindo rastreabilidade.' : 'Quantidade já existente na loja no momento do cadastro.'}
          >
            <input className="input font-mono" type="number" min={0} step="0.001" disabled={!!edit} value={form.estoque_atual} onChange={(e) => setForm({ ...form, estoque_atual: e.target.value })} />
          </Field>
        </form>
      </Modal>
    </>
  );
}
