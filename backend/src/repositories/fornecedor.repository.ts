import { execute, query } from '../config/database';
import type { FornecedorInput } from '../schemas/catalogo.schema';

export interface FornecedorRow extends FornecedorInput {
  id_fornecedor: number;
  ativo: number;
}

export const fornecedorRepository = {
  list: (f: { busca?: string; ativo?: number }) => {
    const like = `%${f.busca ?? ''}%`;
    const digits = (f.busca ?? '').replace(/\D/g, '');
    return query<FornecedorRow & { total_entradas: number }>(
      `SELECT f.*, (SELECT COUNT(*) FROM entrada e WHERE e.id_fornecedor = f.id_fornecedor) AS total_entradas
         FROM fornecedor f
        WHERE (? IS NULL OR f.razao_social LIKE ? OR f.nome_fantasia LIKE ? OR (? <> '' AND f.cnpj LIKE ?))
          AND (? IS NULL OR f.ativo = ?)
        ORDER BY f.ativo DESC, f.nome_fantasia`,
      [f.busca ?? null, like, like, digits, `%${digits}%`, f.ativo ?? null, f.ativo ?? null],
    );
  },
  findById: async (id: number) =>
    (await query<FornecedorRow>('SELECT * FROM fornecedor WHERE id_fornecedor = ?', [id]))[0],
  findByCnpj: async (cnpj: string) => (await query<FornecedorRow>('SELECT * FROM fornecedor WHERE cnpj = ?', [cnpj]))[0],
  create: async (d: FornecedorInput) =>
    (
      await execute(
        `INSERT INTO fornecedor (razao_social, nome_fantasia, cnpj, telefone, email, endereco, ativo)
         VALUES (?, ?, ?, ?, ?, ?, 1)`,
        [d.razao_social, d.nome_fantasia, d.cnpj, d.telefone, d.email, d.endereco],
      )
    ).insertId,
  update: (id: number, d: FornecedorInput) =>
    execute(
      `UPDATE fornecedor SET razao_social = ?, nome_fantasia = ?, cnpj = ?, telefone = ?, email = ?, endereco = ?
        WHERE id_fornecedor = ?`,
      [d.razao_social, d.nome_fantasia, d.cnpj, d.telefone, d.email, d.endereco, id],
    ),
  setAtivo: (id: number, ativo: number) => execute('UPDATE fornecedor SET ativo = ? WHERE id_fornecedor = ?', [ativo, id]),
};
