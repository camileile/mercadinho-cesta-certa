import { execute, query, type Db } from '../config/database';

export const entradaRepository = {
  insert: async (
    d: { id_fornecedor: number; id_usuario: number; numero_documento: string | null; observacao: string | null },
    db: Db,
  ) =>
    (
      await execute(
        'INSERT INTO entrada (id_fornecedor, id_usuario, data_entrada, numero_documento, observacao) VALUES (?, ?, NOW(), ?, ?)',
        [d.id_fornecedor, d.id_usuario, d.numero_documento, d.observacao],
        db,
      )
    ).insertId,

  insertItem: (id_entrada: number, i: { id_produto: number; quantidade: number; valor_unitario: number }, db: Db) =>
    execute(
      'INSERT INTO item_entrada (id_entrada, id_produto, quantidade, valor_unitario) VALUES (?, ?, ?, ?)',
      [id_entrada, i.id_produto, i.quantidade, i.valor_unitario],
      db,
    ),

  list: (limit = 20) =>
    query(
      `SELECT e.id_entrada, e.data_entrada, e.numero_documento, e.observacao,
              f.nome_fantasia AS fornecedor, u.nome AS usuario,
              COUNT(ie.id_item_entrada) AS total_itens,
              COALESCE(SUM(ie.quantidade * ie.valor_unitario), 0) AS valor_total
         FROM entrada e
         JOIN fornecedor f ON f.id_fornecedor = e.id_fornecedor
         JOIN usuario u    ON u.id_usuario    = e.id_usuario
         LEFT JOIN item_entrada ie ON ie.id_entrada = e.id_entrada
        GROUP BY e.id_entrada
        ORDER BY e.data_entrada DESC, e.id_entrada DESC
        LIMIT ?`,
      [limit],
    ),

  findById: async (id: number) => {
    const [cab] = await query(
      `SELECT e.*, f.nome_fantasia AS fornecedor, f.cnpj, u.nome AS usuario
         FROM entrada e
         JOIN fornecedor f ON f.id_fornecedor = e.id_fornecedor
         JOIN usuario u    ON u.id_usuario    = e.id_usuario
        WHERE e.id_entrada = ?`,
      [id],
    );
    if (!cab) return undefined;
    const itens = await query(
      `SELECT ie.*, p.nome, p.codigo_barras, p.unidade_medida, (ie.quantidade * ie.valor_unitario) AS subtotal
         FROM item_entrada ie JOIN produto p ON p.id_produto = ie.id_produto
        WHERE ie.id_entrada = ? ORDER BY ie.id_item_entrada`,
      [id],
    );
    return { ...cab, itens };
  },
};

export const saidaRepository = {
  insert: async (d: { id_usuario: number; motivo: string; observacao: string | null }, db: Db) =>
    (
      await execute(
        'INSERT INTO saida (id_usuario, data_saida, motivo, observacao) VALUES (?, NOW(), ?, ?)',
        [d.id_usuario, d.motivo, d.observacao],
        db,
      )
    ).insertId,

  insertItem: (id_saida: number, i: { id_produto: number; quantidade: number }, db: Db) =>
    execute('INSERT INTO item_saida (id_saida, id_produto, quantidade) VALUES (?, ?, ?)', [id_saida, i.id_produto, i.quantidade], db),

  /** Baixa condicional: só atualiza se houver saldo (proteção extra contra corrida). */
  baixar: (id_produto: number, quantidade: number, db: Db) =>
    execute(
      'UPDATE produto SET estoque_atual = estoque_atual - ? WHERE id_produto = ? AND estoque_atual >= ?',
      [quantidade, id_produto, quantidade],
      db,
    ),

  list: (limit = 20) =>
    query(
      `SELECT s.id_saida, s.data_saida, s.motivo, s.observacao, u.nome AS usuario,
              COUNT(isd.id_item_saida) AS total_itens, COALESCE(SUM(isd.quantidade), 0) AS quantidade_total
         FROM saida s
         JOIN usuario u ON u.id_usuario = s.id_usuario
         LEFT JOIN item_saida isd ON isd.id_saida = s.id_saida
        GROUP BY s.id_saida
        ORDER BY s.data_saida DESC, s.id_saida DESC
        LIMIT ?`,
      [limit],
    ),

  findById: async (id: number) => {
    const [cab] = await query(
      `SELECT s.*, u.nome AS usuario FROM saida s JOIN usuario u ON u.id_usuario = s.id_usuario WHERE s.id_saida = ?`,
      [id],
    );
    if (!cab) return undefined;
    const itens = await query(
      `SELECT isd.*, p.nome, p.codigo_barras, p.unidade_medida, p.estoque_atual, p.estoque_minimo
         FROM item_saida isd JOIN produto p ON p.id_produto = isd.id_produto
        WHERE isd.id_saida = ? ORDER BY isd.id_item_saida`,
      [id],
    );
    return { ...cab, itens };
  },
};
