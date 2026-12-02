import { useState, type FormEvent } from 'react';
import { Pencil, Plus, Power, Search, Users } from 'lucide-react';
import { AtivoBadge, Badge, Button, Card, EmptyState, Field, Modal, PageHeader, Spinner, Alert } from '../components/ui';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { useDebounced, useFetch } from '../hooks/useFetch';
import { api } from '../lib/api';
import { fmtData } from '../lib/format';
import type { Perfil, Usuario } from '../lib/types';

const vazio = { nome: '', email: '', senha: '', perfil: 'FUNCIONARIO' as Perfil };

export default function Usuarios() {
  const { user } = useAuth();
  const toast = useToast();
  const [busca, setBusca] = useState('');
  const q = useDebounced(busca);
  const { data, loading, error, reload } = useFetch(() => api.get<Usuario[]>('/usuarios', { busca: q }), [q]);

  const [edit, setEdit] = useState<Usuario | null>(null);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(vazio);
  const [saving, setSaving] = useState(false);
  const [erro, setErro] = useState('');

  const abrir = (u?: Usuario) => {
    setEdit(u ?? null);
    setForm(u ? { nome: u.nome, email: u.email, senha: '', perfil: u.perfil } : vazio);
    setErro('');
    setOpen(true);
  };

  async function salvar(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setErro('');
    try {
      if (edit) await api.put(`/usuarios/${edit.id_usuario}`, form);
      else await api.post('/usuarios', form);
      toast('ok', edit ? 'Usuário atualizado.' : 'Usuário cadastrado com sucesso.');
      setOpen(false);
      reload();
    } catch (err) {
      setErro((err as Error).message);
    } finally {
      setSaving(false);
    }
  }

  async function alternar(u: Usuario) {
    try {
      await api.patch(`/usuarios/${u.id_usuario}/status`, { ativo: u.ativo ? 0 : 1 });
      toast('ok', u.ativo ? `${u.nome} foi inativado(a).` : `${u.nome} foi reativado(a).`);
      reload();
    } catch (err) {
      toast('error', (err as Error).message);
    }
  }

  return (
    <>
      <PageHeader
        icon={<Users />}
        title="Usuários"
        subtitle="Cadastro, perfis de acesso e ativação (RF01–RF03)"
        actions={<Button icon={<Plus className="h-4 w-4" />} onClick={() => abrir()}>Novo Usuário</Button>}
      />
      <Card>
        <div className="border-b border-line p-4">
          <div className="relative max-w-sm">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink-soft/50" />
            <input className="input pl-9" placeholder="Buscar por nome ou e-mail…" value={busca} onChange={(e) => setBusca(e.target.value)} />
          </div>
        </div>
        {loading && !data ? (
          <Spinner />
        ) : error ? (
          <div className="p-4"><Alert>{error}</Alert></div>
        ) : !data?.length ? (
          <EmptyState icon={<Users className="h-10 w-10" />} title="Nenhum usuário encontrado" />
        ) : (
          <div className="overflow-x-auto">
            <table className="table-base">
              <thead>
                <tr>
                  <th>Nome</th>
                  <th>E-mail</th>
                  <th>Perfil</th>
                  <th>Movimentações</th>
                  <th>Cadastro</th>
                  <th>Status</th>
                  <th className="text-right">Ações</th>
                </tr>
              </thead>
              <tbody>
                {data.map((u) => (
                  <tr key={u.id_usuario} className={u.ativo ? '' : 'opacity-60'}>
                    <td className="font-medium">{u.nome}{u.id_usuario === user?.id_usuario && <span className="ml-2 text-xs text-ink-soft">(você)</span>}</td>
                    <td className="text-ink-soft">{u.email}</td>
                    <td>{u.perfil === 'ADMIN' ? <Badge tone="accent">Administrador</Badge> : <Badge tone="brand">Funcionário</Badge>}</td>
                    <td className="font-mono text-xs text-ink-soft">{u.total_entradas ?? 0} ent. · {u.total_saidas ?? 0} saí.</td>
                    <td className="text-ink-soft">{fmtData(u.data_cadastro, false)}</td>
                    <td><AtivoBadge ativo={u.ativo} /></td>
                    <td>
                      <div className="flex justify-end gap-1">
                        <Button size="sm" variant="ghost" icon={<Pencil className="h-4 w-4" />} onClick={() => abrir(u)}>Editar</Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          disabled={u.id_usuario === user?.id_usuario}
                          className={u.ativo ? 'text-danger hover:text-danger' : 'text-ok hover:text-ok'}
                          icon={<Power className="h-4 w-4" />}
                          onClick={() => alternar(u)}
                        >
                          {u.ativo ? 'Inativar' : 'Ativar'}
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Modal
        open={open}
        title={edit ? 'Editar usuário' : 'Novo usuário'}
        onClose={() => setOpen(false)}
        footer={
          <>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancelar</Button>
            <Button type="submit" form="form-usuario" loading={saving}>Salvar</Button>
          </>
        }
      >
        <form id="form-usuario" onSubmit={salvar} className="space-y-4">
          {erro && <Alert>{erro}</Alert>}
          <Field label="Nome completo">
            <input className="input" required minLength={3} maxLength={100} autoFocus value={form.nome} onChange={(e) => setForm({ ...form, nome: e.target.value })} />
          </Field>
          <Field label="E-mail">
            <input className="input" type="email" required maxLength={150} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </Field>
          <Field label={edit ? 'Nova senha (opcional)' : 'Senha'} hint="Mínimo de 8 caracteres, com letras e números. Armazenada com hash bcrypt.">
            <input className="input" type="password" required={!edit} minLength={8} autoComplete="new-password" value={form.senha} onChange={(e) => setForm({ ...form, senha: e.target.value })} />
          </Field>
          <Field label="Perfil de acesso">
            <select className="input" value={form.perfil} onChange={(e) => setForm({ ...form, perfil: e.target.value as Perfil })}>
              <option value="FUNCIONARIO">Funcionário — consulta e movimentação</option>
              <option value="ADMIN">Administrador — acesso total</option>
            </select>
          </Field>
        </form>
      </Modal>
    </>
  );
}
