import { query, withTransaction } from '../config/database';
import { entradaRepository, saidaRepository } from '../repositories/movimentacao.repository';
import { produtoRepository, type ProdutoRow } from '../repositories/produto.repository';
import type { EntradaInput, SaidaInput } from '../schemas/movimentacao.schema';
import { AppError, notFound } from '../utils/AppError';
import type { Db } from '../config/database';

const round3 = (n: number) => Math.round(n * 1000) / 1000;

/** Bloqueia (FOR UPDATE) e valida que todos os produtos existem e estão ativos (RF12). */
async function lockProdutosAtivos(ids: number[], db: Db) {
  const unicos = [...new Set(ids)];
  const rows = await produtoRepository.lockMany(unicos, db);
  const map = new Map<number, ProdutoRow>(rows.map((r) => [r.id_produto, r]));
  const faltando = unicos.filter((id) => !map.has(id));
  if (faltando.length) throw new AppError(`Produto(s) inexistente(s): ${faltando.join(', ')}.`, 422);
  const inativos = rows.filter((r) => r.ativo !== 1);
  if (inativos.length) {
    throw new AppError(
      `Produto(s) inativo(s) não podem ser movimentados: ${inativos.map((p) => p.nome).join(', ')}.`,
      422,
    );
  }
  return map;
}

export const movimentacaoService = {
  /**
   * RF13 + RF14 + RF15 — registra cabeçalho, itens e soma o saldo em UMA transação.
   * Qualquer falha (fornecedor inativo, produto inativo, erro de banco) desfaz tudo (RNF04).
   */
  registrarEntrada: (d: EntradaInput, id_usuario: number) =>
    withTransaction(async (conn) => {
      const [forn] = await query<{ ativo: number; nome_fantasia: string }>(
        'SELECT ativo, nome_fantasia FROM fornecedor WHERE id_fornecedor = ? FOR SHARE',
        [d.id_fornecedor],
        conn,
      );
      if (!forn) throw new AppError('Fornecedor não encontrado.', 422);
      if (forn.ativo !== 1) throw new AppError(`O fornecedor "${forn.nome_fantasia}" está inativo e não pode receber novas entradas.`, 422);

      await lockProdutosAtivos(
        d.itens.map((i) => i.id_produto),
        conn,
      );

      const id_entrada = await entradaRepository.insert(
        { id_fornecedor: d.id_fornecedor, id_usuario, numero_documento: d.numero_documento, observacao: d.observacao },
        conn,
      );
      for (const item of d.itens) {
        await entradaRepository.insertItem(id_entrada, item, conn);
        await produtoRepository.addEstoque(item.id_produto, item.quantidade, conn);
      }
      return id_entrada;
    }).then((id) => entradaRepository.findById(id)),

  /**
   * RF16–RF20 — valida o saldo de TODOS os itens antes de gravar; se qualquer item exceder
   * o estoque_atual, nada é gravado e o erro lista os itens com estoque insuficiente.
   */
  registrarSaida: (d: SaidaInput, id_usuario: number) =>
    withTransaction(async (conn) => {
      const produtos = await lockProdutosAtivos(
        d.itens.map((i) => i.id_produto),
        conn,
      );

      // Soma quantidades do mesmo produto informado em mais de uma linha.
      const solicitado = new Map<number, number>();
      for (const i of d.itens) solicitado.set(i.id_produto, round3((solicitado.get(i.id_produto) ?? 0) + i.quantidade));

      const insuficientes = [...solicitado.entries()]
        .map(([id, qtd]) => ({ p: produtos.get(id)!, qtd }))
        .filter(({ p, qtd }) => qtd > Number(p.estoque_atual))
        .map(({ p, qtd }) => ({
          id_produto: p.id_produto,
          nome: p.nome,
          unidade_medida: p.unidade_medida,
          solicitado: qtd,
          disponivel: Number(p.estoque_atual),
        }));

      if (insuficientes.length) {
        throw new AppError(
          `Estoque insuficiente para: ${insuficientes
            .map((i) => `${i.nome} (solicitado ${i.solicitado} ${i.unidade_medida}, disponível ${i.disponivel})`)
            .join('; ')}.`,
          422,
          { insuficientes },
        );
      }

      const id_saida = await saidaRepository.insert({ id_usuario, motivo: d.motivo, observacao: d.observacao }, conn);
      for (const item of d.itens) {
        await saidaRepository.insertItem(id_saida, item, conn);
        const r = await saidaRepository.baixar(item.id_produto, item.quantidade, conn);
        if (r.affectedRows !== 1) throw new AppError('Estoque insuficiente (saldo alterado durante a operação).', 409);
      }
      return id_saida;
    }).then((id) => saidaRepository.findById(id)),

  listarEntradas: (limit?: number) => entradaRepository.list(limit),
  listarSaidas: (limit?: number) => saidaRepository.list(limit),

  async getEntrada(id: number) {
    const e = await entradaRepository.findById(id);
    if (!e) throw notFound('Entrada');
    return e;
  },
  async getSaida(id: number) {
    const s = await saidaRepository.findById(id);
    if (!s) throw notFound('Saída');
    return s;
  },
};
