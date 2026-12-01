import { execute, query, type Db, pool } from '../config/database';
import type { ProdutoInput } from '../schemas/catalogo.schema';

export interface ProdutoRow {
  id_produto: number;
  id_categoria: number;
  nome: string;
  descricao: string | null;
  codigo_barras: string;
  unidade_medida: string;
  estoque_atual: number;
  estoque_minimo: number;
  ativo: number;
  data_cadastro: Date;
}

export interface ProdutoFiltro {
  busca?: string;
  id_categoria?: number;
  ativo?: number;
  alerta?: boolean;
  limit?: number;
}

const SELECT = `SELECT p.*, c.nome AS categoria_nome, c.ativo AS categoria_ativa
                  FROM produto p JOIN categoria c ON c.id_categoria = p.id_categoria`;

export const produtoRepository = {
  /** RF09 — busca por nome/código de barras + filtro por categoria; RF10 — filtro de alerta. */
  list: (f: ProdutoFiltro) => {
    const where: string[] = [];
    const params: unknown[] = [];
    if (f.busca) {
      where.push('(p.nome LIKE ? OR p.codigo_barras LIKE ?)');
      params.push(`%${f.busca}%`, `${f.busca}%`);
    }
    if (f.id_categoria) {
      where.push('p.id_categoria = ?');
      params.push(f.id_categoria);
    }
    if (f.ativo !== undefined) {
      where.push('p.ativo = ?');
      params.push(f.ativo);
    }
    if (f.alerta) where.push('p.ativo = 1 AND p.estoque_atual <= p.estoque_minimo');
    const sql = `${SELECT} ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
                 ORDER BY p.ativo DESC, (p.estoque_atual <= p.estoque_minimo) DESC, p.nome
                 ${f.limit ? `LIMIT ${Math.min(Math.max(1, f.limit), 500)}` : ''}`;
    return query<ProdutoRow & { categoria_nome: string; categoria_ativa: number }>(sql, params);
  },
  findById: async (id: number) => (await query<ProdutoRow>(`${SELECT} WHERE p.id_produto = ?`, [id]))[0],
  findByCodigo: async (codigo: string) =>
    (await query<ProdutoRow>(`${SELECT} WHERE p.codigo_barras = ?`, [codigo]))[0],

  /** Lê produtos com bloqueio de linha (SELECT … FOR UPDATE) dentro de uma transação. */
  lockMany: (ids: number[], db: Db) =>
    query<ProdutoRow>(
      `SELECT id_produto, nome, unidade_medida, estoque_atual, estoque_minimo, ativo
         FROM produto WHERE id_produto IN (${ids.map(() => '?').join(',')}) ORDER BY id_produto FOR UPDATE`,
      ids,
      db,
    ),

  create: async (d: ProdutoInput) =>
    (
      await execute(
        `INSERT INTO produto (id_categoria, nome, descricao, codigo_barras, unidade_medida, estoque_atual, estoque_minimo, ativo)
         VALUES (?, ?, ?, ?, ?, ?, ?, 1)`,
        [d.id_categoria, d.nome, d.descricao, d.codigo_barras, d.unidade_medida, d.estoque_atual, d.estoque_minimo],
      )
    ).insertId,

  /** estoque_atual NÃO é editável aqui: só muda via entradas/saídas (rastreabilidade). */
  update: (id: number, d: ProdutoInput) =>
    execute(
      `UPDATE produto SET id_categoria = ?, nome = ?, descricao = ?, codigo_barras = ?, unidade_medida = ?, estoque_minimo = ?
        WHERE id_produto = ?`,
      [d.id_categoria, d.nome, d.descricao, d.codigo_barras, d.unidade_medida, d.estoque_minimo, id],
    ),

  setAtivo: (id: number, ativo: number) => execute('UPDATE produto SET ativo = ? WHERE id_produto = ?', [ativo, id]),

  addEstoque: (id: number, delta: number, db: Db = pool) =>
    execute('UPDATE produto SET estoque_atual = estoque_atual + ? WHERE id_produto = ?', [delta, id], db),
};
