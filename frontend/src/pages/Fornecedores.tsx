import { useState, type FormEvent } from 'react';
import { Mail, Pencil, Phone, Plus, Power, Search, Truck } from 'lucide-react';
import StatusFilter, { type StatusValue } from '../components/StatusFilter';
import { Alert, AtivoBadge, Button, Card, EmptyState, Field, Modal, Mono, PageHeader, Spinner } from '../components/ui';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { useDebounced, useFetch } from '../hooks/useFetch';
import { api } from '../lib/api';
import { fmtCnpj, onlyDigits } from '../lib/format';
import type { Fornecedor } from '../lib/types';

const vazio = { razao_social: '', nome_fantasia: '', cnpj: '', telefone: '', email: '', endereco: '' };

const maskCnpj = (v: string) =>
  onlyDigits(v)
    .slice(0, 14)
    .replace(/^(\d{2})(\d)/, '$1.$2')
    .replace(/^(\d{2})\.(\d{3})(\d)/, '$1.$2.$3')
    .replace(/\.(\d{3})(\d)/, '.$1/$2')
    .replace(/(\d{4})(\d)/, '$1-$2');

export default function Fornecedores() {
  const { isAdmin } = useAuth();
  const toast = useToast();
  const [busca, setBusca] = useState('');
  const [status, setStatus] = useState<StatusValue>('');
  const q = useDebounced(busca);
  const { data, loading, error, reload } = useFetch(
    () => api.get<(Fornecedor & { total_entradas: number })[]>('/fornecedores', { busca: q, ativo: status }),
    [q, status],
  );

  const [open, setOpen] = useState(false);
  const [edit, setEdit] = useState<Fornecedor | null>(null);
  const [form, setForm] = useState(vazio);
  const [saving, setSaving] = useState(false);
  const [erro, setErro] = useState('');

  const abrir = (f?: Fornecedor) => {
    setEdit(f ?? null);
    setForm(
      f
        ? { razao_social: f.razao_social, nome_fantasia: f.nome_fantasia, cnpj: maskCnpj(f.cnpj), telefone: f.telefone ?? '', email: f.email ?? '', endereco: f.endereco ?? '' }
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
      const body = { ...form, cnpj: onlyDigits(form.cnpj) };
      if (edit) await api.put(`/fornecedores/${edit.id_fornecedor}`, body);
      else await api.post('/fornecedores', body);
      toast('ok', edit ? 'Fornecedor atualizado.' : 'Fornecedor cadastrado.');
      setOpen(false);
      reload();
    } catch (err) {
      setErro((err as Error).message);
    } finally {
      setSaving(false);
    }
  }

  async function alternar(f: Fornecedor) {
    try {
      await api.patch(`/fornecedores/${f.id_fornecedor}/status`, { ativo: f.ativo ? 0 : 1 });
      toast('ok', f.ativo ? `${f.nome_fantasia} inativado: bloqueado em novas entradas.` : `${f.nome_fantasia} reativado.`);
      reload();
    } catch (err) {
      toast('error', (err as Error).message);
    }
  }

  const set = (k: keyof typeof vazio) => (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [k]: e.target.value });

  return (
    <>
      <PageHeader
        icon={<Truck />}
        title="Fornecedores"
        subtitle="Empresas que abastecem a loja (RF06–RF07)"
        actions={isAdmin && <Button icon={<Plus className="h-4 w-4" />} onClick={() => abrir()}>Novo Fornecedor</Button>}
      />
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line p-4">
          <div className="relative w-full max-w-sm">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink-soft/50" />
            <input className="input pl-9" placeholder="Razão social, fantasia ou CNPJ…" value={busca} onChange={(e) => setBusca(e.target.value)} />
          </div>
          <StatusFilter value={status} onChange={setStatus} />
        </div>
        {loading && !data ? (
          <Spinner />
        ) : error ? (
          <div className="p-4"><Alert>{error}</Alert></div>
        ) : !data?.length ? (
          <EmptyState icon={<Truck className="h-10 w-10" />} title="Nenhum fornecedor encontrado" />
        ) : (
          <div className="overflow-x-auto">
            <table className="table-base">
              <thead>
                <tr>
                  <th>Fornecedor</th>
                  <th>CNPJ</th>
                  <th>Contato</th>
                  <th className="text-right">Entradas</th>
                  <th>Status</th>
                  {isAdmin && <th className="text-right">Ações</th>}
                </tr>
              </thead>
              <tbody>
                {data.map((f) => (
                  <tr key={f.id_fornecedor} className={f.ativo ? '' : 'opacity-60'}>
                    <td>
                      <p className="font-medium">{f.nome_fantasia}</p>
                      <p className="text-xs text-ink-soft">{f.razao_social}</p>
                    </td>
                    <td><Mono className="text-xs">{fmtCnpj(f.cnpj)}</Mono></td>
                    <td className="text-xs text-ink-soft">
                      {f.telefone && <p className="flex items-center gap-1"><Phone className="h-3 w-3" /> {f.telefone}</p>}
                      {f.email && <p className="flex items-center gap-1"><Mail className="h-3 w-3" /> {f.email}</p>}
                    </td>
                    <td className="text-right font-mono">{f.total_entradas}</td>
                    <td><AtivoBadge ativo={f.ativo} /></td>
                    {isAdmin && (
                      <td>
                        <div className="flex justify-end gap-1">
                          <Button size="sm" variant="ghost" icon={<Pencil className="h-4 w-4" />} onClick={() => abrir(f)}>Editar</Button>
                          <Button size="sm" variant="ghost" className={f.ativo ? 'text-danger' : 'text-ok'} icon={<Power className="h-4 w-4" />} onClick={() => alternar(f)}>
                            {f.ativo ? 'Inativar' : 'Ativar'}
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
        wide
        title={edit ? 'Editar fornecedor' : 'Novo fornecedor'}
        onClose={() => setOpen(false)}
        footer={
          <>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancelar</Button>
            <Button type="submit" form="form-forn" loading={saving}>Salvar</Button>
          </>
        }
      >
        <form id="form-forn" onSubmit={salvar} className="grid gap-4 sm:grid-cols-2">
          {erro && <div className="sm:col-span-2"><Alert>{erro}</Alert></div>}
          <div className="sm:col-span-2">
            <Field label="Razão social">
              <input className="input" required maxLength={150} autoFocus value={form.razao_social} onChange={set('razao_social')} />
            </Field>
          </div>
          <Field label="Nome fantasia">
            <input className="input" required maxLength={150} value={form.nome_fantasia} onChange={set('nome_fantasia')} />
          </Field>
          <Field label="CNPJ" hint="Validado (dígitos verificadores) e único no sistema.">
            <input className="input font-mono" required inputMode="numeric" placeholder="00.000.000/0000-00" value={form.cnpj} onChange={(e) => setForm({ ...form, cnpj: maskCnpj(e.target.value) })} />
          </Field>
          <Field label="Telefone">
            <input className="input" maxLength={20} placeholder="(71) 3000-0000" value={form.telefone} onChange={set('telefone')} />
          </Field>
          <Field label="E-mail">
            <input className="input" type="email" maxLength={150} value={form.email} onChange={set('email')} />
          </Field>
          <div className="sm:col-span-2">
            <Field label="Endereço">
              <input className="input" maxLength={255} value={form.endereco} onChange={set('endereco')} />
            </Field>
          </div>
        </form>
      </Modal>
    </>
  );
}
