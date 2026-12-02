import { useState, type FormEvent } from 'react';
import { Pencil, Plus, Power, Search, Tags } from 'lucide-react';
import StatusFilter, { type StatusValue } from '../components/StatusFilter';
import { Alert, AtivoBadge, Button, Card, EmptyState, Field, Modal, PageHeader, Spinner } from '../components/ui';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { useDebounced, useFetch } from '../hooks/useFetch';
import { api } from '../lib/api';
import type { Categoria } from '../lib/types';

export default function Categorias() {
  const { isAdmin } = useAuth();
  const toast = useToast();
  const [busca, setBusca] = useState('');
  const [status, setStatus] = useState<StatusValue>('');
  const q = useDebounced(busca);
  const { data, loading, error, reload } = useFetch(() => api.get<Categoria[]>('/categorias', { busca: q, ativo: status }), [q, status]);

  const [open, setOpen] = useState(false);
  const [edit, setEdit] = useState<Categoria | null>(null);
  const [form, setForm] = useState({ nome: '', descricao: '' });
  const [saving, setSaving] = useState(false);
  const [erro, setErro] = useState('');

  const abrir = (c?: Categoria) => {
    setEdit(c ?? null);
    setForm({ nome: c?.nome ?? '', descricao: c?.descricao ?? '' });
    setErro('');
    setOpen(true);
  };

  async function salvar(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setErro('');
    try {
      if (edit) await api.put(`/categorias/${edit.id_categoria}`, form);
      else await api.post('/categorias', form);
      toast('ok', edit ? 'Categoria atualizada.' : 'Categoria cadastrada.');
      setOpen(false);
      reload();
    } catch (err) {
      setErro((err as Error).message);
    } finally {
      setSaving(false);
    }
  }

  async function alternar(c: Categoria) {
    try {
      await api.patch(`/categorias/${c.id_categoria}/status`, { ativo: c.ativo ? 0 : 1 });
      toast('ok', c.ativo ? `Categoria "${c.nome}" inativada: não poderá ser usada em novos produtos.` : `Categoria "${c.nome}" reativada.`);
      reload();
    } catch (err) {
      toast('error', (err as Error).message);
    }
  }

  return (
    <>
      <PageHeader
        icon={<Tags />}
        title="Categorias"
        subtitle="Organização do mix de produtos (RF04–RF05)"
        actions={isAdmin && <Button icon={<Plus className="h-4 w-4" />} onClick={() => abrir()}>Nova Categoria</Button>}
      />
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line p-4">
          <div className="relative w-full max-w-sm">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink-soft/50" />
            <input className="input pl-9" placeholder="Buscar categoria…" value={busca} onChange={(e) => setBusca(e.target.value)} />
          </div>
          <StatusFilter value={status} onChange={setStatus} />
        </div>
        {loading && !data ? (
          <Spinner />
        ) : error ? (
          <div className="p-4"><Alert>{error}</Alert></div>
        ) : !data?.length ? (
          <EmptyState icon={<Tags className="h-10 w-10" />} title="Nenhuma categoria encontrada" />
        ) : (
          <div className="overflow-x-auto">
            <table className="table-base">
              <thead>
                <tr>
                  <th>Nome</th>
                  <th>Descrição</th>
                  <th className="text-right">Produtos</th>
                  <th>Status</th>
                  {isAdmin && <th className="text-right">Ações</th>}
                </tr>
              </thead>
              <tbody>
                {data.map((c) => (
                  <tr key={c.id_categoria} className={c.ativo ? '' : 'opacity-60'}>
                    <td className="font-medium">{c.nome}</td>
                    <td className="text-ink-soft">{c.descricao || '—'}</td>
                    <td className="text-right font-mono">{c.total_produtos ?? 0}</td>
                    <td><AtivoBadge ativo={c.ativo} /></td>
                    {isAdmin && (
                      <td>
                        <div className="flex justify-end gap-1">
                          <Button size="sm" variant="ghost" icon={<Pencil className="h-4 w-4" />} onClick={() => abrir(c)}>Editar</Button>
                          <Button size="sm" variant="ghost" className={c.ativo ? 'text-danger' : 'text-ok'} icon={<Power className="h-4 w-4" />} onClick={() => alternar(c)}>
                            {c.ativo ? 'Inativar' : 'Ativar'}
                          </Button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Modal
        open={open}
        title={edit ? 'Editar categoria' : 'Nova categoria'}
        onClose={() => setOpen(false)}
        footer={
          <>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancelar</Button>
            <Button type="submit" form="form-cat" loading={saving}>Salvar</Button>
          </>
        }
      >
        <form id="form-cat" onSubmit={salvar} className="space-y-4">
          {erro && <Alert>{erro}</Alert>}
          <Field label="Nome (único)">
            <input className="input" required maxLength={80} autoFocus value={form.nome} onChange={(e) => setForm({ ...form, nome: e.target.value })} />
          </Field>
          <Field label="Descrição">
            <textarea className="input min-h-20" maxLength={255} value={form.descricao} onChange={(e) => setForm({ ...form, descricao: e.target.value })} />
          </Field>
        </form>
      </Modal>
    </>
  );
}
