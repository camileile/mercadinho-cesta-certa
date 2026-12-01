import { execute, query } from '../config/database';
import type { CategoriaInput } from '../schemas/catalogo.schema';

export interface CategoriaRow {
  id_categoria: number;
  nome: string;
  descricao: string | null;
  ativo: number;
}

export const categoriaRepository = {
  list: (f: { busca?: string; ativo?: number }) =>
    query<CategoriaRow & { total_produtos: number }>(
      `SELECT c.*, (SELECT COUNT(*) FROM produto p WHERE p.id_categoria = c.id_categoria) AS total_produtos
         FROM categoria c
        WHERE (? IS NULL OR c.nome LIKE ?)
          AND (? IS NULL OR c.ativo = ?)
        ORDER BY c.ativo DESC, c.nome`,
      [f.busca ?? null, `%${f.busca ?? ''}%`, f.ativo ?? null, f.ativo ?? null],
    ),
  findById: async (id: number) => (await query<CategoriaRow>('SELECT * FROM categoria WHERE id_categoria = ?', [id]))[0],
  findByNome: async (nome: string) => (await query<CategoriaRow>('SELECT * FROM categoria WHERE nome = ?', [nome]))[0],
  create: async (d: CategoriaInput) =>
    (await execute('INSERT INTO categoria (nome, descricao, ativo) VALUES (?, ?, 1)', [d.nome, d.descricao])).insertId,
  update: (id: number, d: CategoriaInput) =>
    execute('UPDATE categoria SET nome = ?, descricao = ? WHERE id_categoria = ?', [d.nome, d.descricao, id]),
  setAtivo: (id: number, ativo: number) => execute('UPDATE categoria SET ativo = ? WHERE id_categoria = ?', [ativo, id]),
};
