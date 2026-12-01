import { useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ArrowDownToLine, ArrowUpFromLine, CheckCircle2, PackageOpen, Trash2 } from 'lucide-react';
import ProductPicker, { type ProductPickerHandle } from '../components/ProductPicker';
import { Alert, Button, Card, EmptyState, Field, MotivoBadge, Mono, PageHeader } from '../components/ui';
import { useToast } from '../contexts/ToastContext';
import { useFetch } from '../hooks/useFetch';
import { api, ApiError } from '../lib/api';
import { fmtData, fmtMoeda, fmtQtd } from '../lib/format';
import type { Fornecedor, Motivo, Produto } from '../lib/types';

type Tipo = 'entrada' | 'saida';
interface Linha {
  key: number;
  produto: Produto;
  quantidade: string;
  valor_unitario: string;
}

const MOTIVOS: { v: Motivo; l: string; d: string }[] = [
  { v: 'VENDA', l: 'Venda', d: 'Saída comercial ao cliente' },
  { v: 'AVARIA', l: 'Avaria', d: 'Produto danificado / quebrado' },
  { v: 'VENCIMENTO', l: 'Vencimento', d: 'Validade expirada — perda' },
];

/** Aceita casas decimais na quantidade. */
const fracionado = (p: Produto) => p.unidade_medida === 'KG' || p.unidade_medida === 'LT';
/** Vendido a granel (pesado na balança): a quantidade é sempre digitada. */
const granel = (p: Produto) => p.unidade_medida === 'KG';

/**
 * RF13–RF20 — Registro de entradas e saídas.
 * Fluxo em até 4 cliques (RNF03): [Nova Entrada] → [fornecedor] → bipar itens (Enter) → [Confirmar].
 */
export default function NovaMovimentacao({ tipo }: { tipo: Tipo }) {
  const entrada = tipo === 'entrada';
  const toast = useToast();
  const picker = useRef<ProductPickerHandle>(null);

  const fornecedores = useFetch(() => (entrada ? api.get<Fornecedor[]>('/fornecedores', { ativo: 1 }) : Promise.resolve([])), [entrada]);
  const recentes = useFetch(
    () => api.get<Record<string, string | number>[]>(entrada ? '/entradas' : '/saidas', { limit: 6 }),
    [entrada],
  );

  const [idFornecedor, setIdFornecedor] = useState('');
  const [numeroDoc, setNumeroDoc] = useState('');
  const [motivo, setMotivo] = useState<Motivo>('VENDA');
  const [obs, setObs] = useState('');
  const [linhas, setLinhas] = useState<Linha[]>([]);
  const [saving, setSaving] = useState(false);
  const [erro, setErro] = useState('');
  const [insuf, setInsuf] = useState<number[]>([]);

  const adicionar = (p: Produto) => {
    setErro('');
    setLinhas((ls) => {
      const existente = ls.find((l) => l.produto.id_produto === p.id_produto);
      // Bipar o mesmo produto novamente soma +1 na linha existente (fluxo de leitor).
      if (existente && !granel(p)) {
        return ls.map((l) => (l === existente ? { ...l, quantidade: String(Number(l.quantidade || 0) + 1) } : l));
      }
      if (existente) return ls;
      return [...ls, { key: Date.now() + Math.random(), produto: p, quantidade: granel(p) ? '' : '1', valor_unitario: '' }];
    });
  };

  const atualizar = (key: number, campo: 'quantidade' | 'valor_unitario', v: string) =>
    setLinhas((ls) => ls.map((l) => (l.key === key ? { ...l, [campo]: v } : l)));
  const remover = (key: number) => setLinhas((ls) => ls.filter((l) => l.key !== key));

  // RF20 no cliente: destaca antes mesmo de enviar (o backend revalida dentro da transação).
  const excede = (l: Linha) => !entrada && Number(l.quantidade) > Number(l.produto.estoque_atual);
  const total = linhas.reduce((s, l) => s + Number(l.quantidade || 0) * Number(l.valor_unitario || 0), 0);
  const invalido =
    !linhas.length ||
    linhas.some((l) => !(Number(l.quantidade) > 0) || (entrada && (l.valor_unitario === '' || Number(l.valor_unitario) < 0)) || excede(l)) ||
    (entrada && !idFornecedor);

  async function confirmar(e: FormEvent) {
    e.preventDefault();
    setErro('');
    setInsuf([]);
    setSaving(true);
    try {
      const itens = linhas.map((l) => ({
        id_produto: l.produto.id_produto,
        quantidade: Number(l.quantidade),
        ...(entrada ? { valor_unitario: Number(l.valor_unitario) } : {}),
      }));
      const r = entrada
        ? await api.post<{ id_entrada: number }>('/entradas', { id_fornecedor: Number(idFornecedor), numero_documento: numeroDoc, observacao: obs, itens })
        : await api.post<{ id_saida: number }>('/saidas', { motivo, observacao: obs, itens });
      const id = 'id_entrada' in r ? r.id_entrada : (r as { id_saida: number }).id_saida;
      toast('ok', `${entrada ? 'Entrada' : 'Saída'} nº ${id} confirmada — ${linhas.length} item(ns), saldo atualizado.`);
      setLinhas([]);
      setNumeroDoc('');
      setObs('');
      recentes.reload();
      picker.current?.focus();
    } catch (err) {
      const msg = (err as Error).message;
      setErro(msg);
      const det = (err as ApiError).details as { insuficientes?: { id_produto: number; disponivel: number }[] } | undefined;
      if (det?.insuficientes) {
        setInsuf(det.insuficientes.map((i) => i.id_produto));
        // Atualiza o saldo exibido com o valor real do servidor.
        setLinhas((ls) =>
          ls.map((l) => {
            const x = det.insuficientes!.find((i) => i.id_produto === l.produto.id_produto);
            return x ? { ...l, produto: { ...l.produto, estoque_atual: x.disponivel } } : l;
          }),
        );
      }
      toast('error', msg);
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <PageHeader
        icon={entrada ? <ArrowDownToLine /> : <ArrowUpFromLine />}
        title={entrada ? 'Nova Entrada de Estoque' : 'Nova Saída de Estoque'}
        subtitle={
          entrada
            ? 'Recebimento de mercadorias por nota fiscal ou recibo (RF13–RF15)'
            : 'Baixa por venda, avaria ou vencimento com validação de saldo (RF16–RF20)'
        }
      />

      <form onSubmit={confirmar} className="grid gap-6 xl:grid-cols-[1fr_320px]">
        <div className="space-y-6">
          <Card className="p-5">
            {entrada ? (
              <div className="grid gap-4 md:grid-cols-[2fr_1fr]">
                <Field label="Fornecedor (somente ativos)">
                  <select className="input" required value={idFornecedor} onChange={(e) => setIdFornecedor(e.target.value)}>
                    <option value="">Selecione o fornecedor…</option>
                    {fornecedores.data?.map((f) => (
                      <option key={f.id_fornecedor} value={f.id_fornecedor}>
                        {f.nome_fantasia} — {f.razao_social}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Nº documento (NF / recibo)">
                  <input className="input font-mono" maxLength={50} placeholder="NF-000000" value={numeroDoc} onChange={(e) => setNumeroDoc(e.target.value)} />
                </Field>
              </div>
            ) : (
              <div>
                <span className="label">Motivo da saída (obrigatório)</span>
                <div className="grid gap-2 sm:grid-cols-3" role="radiogroup" aria-label="Motivo da saída">
                  {MOTIVOS.map((m) => {
                    const ativo = motivo === m.v;
                    const cor = m.v === 'VENDA' ? 'border-sale bg-sale-soft text-sale' : 'border-danger-line bg-danger-soft text-danger';
                    return (
                      <button
                        type="button"
                        role="radio"
                        aria-checked={ativo}
                        key={m.v}
                        onClick={() => setMotivo(m.v)}
                        className={`rounded-xl border-2 px-4 py-3 text-left transition-colors ${ativo ? cor : 'border-line hover:bg-slate-50'}`}
                      >
                        <span className="block font-display text-sm font-bold">{m.l}</span>
                        <span className="text-xs opacity-80">{m.d}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </Card>

          <Card>
            <div className="border-b border-line p-5">
              <span className="label">Adicionar itens</span>
              <ProductPicker ref={picker} onPick={adicionar} />
            </div>
            {!linhas.length ? (
              <EmptyState
                icon={<PackageOpen className="h-10 w-10" />}
                title="Nenhum item adicionado"
                text="Bipe o código de barras com o leitor ou busque pelo nome. Cada leitura do mesmo produto soma +1."
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="table-base">
                  <thead>
                    <tr>
                      <th>Produto</th>
                      <th className="text-right">Saldo atual</th>
                      <th className="w-36">Quantidade</th>
                      {entrada && <th className="w-36">Valor unit. (R$)</th>}
                      {entrada && <th className="text-right">Subtotal</th>}
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {linhas.map((l) => {
                      const ruim = excede(l) || insuf.includes(l.produto.id_produto);
                      return (
                        <tr key={l.key} className={ruim ? 'bg-danger-soft/60' : ''}>
                          <td>
                            <p className="font-medium">{l.produto.nome}</p>
                            <Mono className="text-xs text-ink-soft">{l.produto.codigo_barras}</Mono>
                          </td>
                          <td className="text-right">
                            <Mono className={ruim ? 'font-semibold text-danger' : 'text-ink-soft'}>{fmtQtd(l.produto.estoque_atual, l.produto.unidade_medida)}</Mono>{' '}
                            <span className="text-xs text-ink-soft">{l.produto.unidade_medida}</span>
                          </td>
                          <td>
                            <input
                              className={`input font-mono ${ruim ? 'border-danger-line ring-2 ring-danger/20' : ''}`}
                              type="number"
                              min={fracionado(l.produto) ? 0.001 : 1}
                              step={fracionado(l.produto) ? 0.001 : 1}
                              required
                              value={l.quantidade}
                              onChange={(e) => atualizar(l.key, 'quantidade', e.target.value)}
                              aria-label={`Quantidade de ${l.produto.nome}`}
                            />
                            {ruim && <p className="mt-1 text-xs font-semibold text-danger">Estoque insuficiente</p>}
                          </td>
                          {entrada && (
                            <td>
                              <input
                                className="input font-mono"
                                type="number"
                                min={0}
                                step="0.01"
                                required
                                placeholder="0,00"
                                value={l.valor_unitario}
                                onChange={(e) => atualizar(l.key, 'valor_unitario', e.target.value)}
                                aria-label={`Valor unitário de ${l.produto.nome}`}
                              />
                            </td>
                          )}
                          {entrada && (
                            <td className="text-right"><Mono>{fmtMoeda(Number(l.quantidade || 0) * Number(l.valor_unitario || 0))}</Mono></td>
                          )}
                          <td className="text-right">
                            <button type="button" onClick={() => remover(l.key)} className="rounded-lg p-2 text-ink-soft hover:bg-danger-soft hover:text-danger" aria-label="Remover item">
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </Card>

          <Card className="p-5">
            <Field label={entrada ? 'Observação (entrega parcial, divergência na NF…)' : 'Observação / justificativa'}>
              <textarea className="input min-h-20" maxLength={255} value={obs} onChange={(e) => setObs(e.target.value)} />
            </Field>
          </Card>
        </div>

        {/* Resumo e confirmação */}
        <div className="space-y-6">
          <Card className="sticky top-6 space-y-4 p-5">
            <h2 className="text-lg font-bold">Resumo</h2>
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between"><dt className="text-ink-soft">Itens</dt><dd><Mono>{linhas.length}</Mono></dd></div>
              {entrada ? (
                <div className="flex justify-between border-t border-line pt-2">
                  <dt className="font-semibold">Total da nota</dt>
                  <dd><Mono className="text-lg font-bold text-brand">{fmtMoeda(total)}</Mono></dd>
                </div>
              ) : (
                <div className="flex items-center justify-between"><dt className="text-ink-soft">Motivo</dt><dd><MotivoBadge motivo={motivo} /></dd></div>
              )}
            </dl>
            {erro && <Alert>{erro}</Alert>}
            <Button
              type="submit"
              size="lg"
              variant={entrada ? 'primary' : 'accent'}
              className="w-full"
              loading={saving}
              disabled={invalido}
              icon={<CheckCircle2 className="h-5 w-5" />}
            >
              {entrada ? 'Confirmar Entrada' : 'Confirmar Saída'}
            </Button>
            <p className="text-xs text-ink-soft">
              {entrada
                ? 'Ao confirmar, as quantidades são somadas ao estoque em uma única transação.'
                : 'Ao confirmar, o saldo de todos os itens é validado e baixado em uma única transação. Se algum item não tiver saldo, nada é gravado.'}
            </p>
          </Card>

          <Card>
            <div className="flex items-center justify-between border-b border-line px-5 py-3">
              <h3 className="text-sm font-bold">{entrada ? 'Últimas entradas' : 'Últimas saídas'}</h3>
              <Link to="/historico" className="text-xs font-semibold text-brand hover:underline">Ver histórico</Link>
            </div>
            <ul className="divide-y divide-line">
              {recentes.data?.map((r) => (
                <li key={String(r.id_entrada ?? r.id_saida)} className="px-5 py-3 text-sm">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium">
                      #{String(r.id_entrada ?? r.id_saida)} {entrada ? `· ${r.fornecedor}` : ''}
                    </span>
                    {entrada ? <Mono className="text-xs">{fmtMoeda(r.valor_total)}</Mono> : <MotivoBadge motivo={String(r.motivo)} />}
                  </div>
                  <p className="text-xs text-ink-soft">
                    {fmtData(String(r.data_entrada ?? r.data_saida))} · {String(r.usuario)} · {String(r.total_itens)} item(ns)
                  </p>
                </li>
              ))}
              {recentes.data && !recentes.data.length && <li className="px-5 py-4 text-sm text-ink-soft">Sem registros.</li>}
            </ul>
          </Card>
        </div>
      </form>
    </>
  );
}
