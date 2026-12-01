import { query } from '../config/database';

export interface Periodo {
  data_inicio?: string; // yyyy-mm-dd
  data_fim?: string; // yyyy-mm-dd (inclusive)
}

export interface HistoricoFiltro extends Periodo {
  tipo?: 'ENTRADA' | 'SAIDA';
  id_produto?: number;
  codigo_barras?: string;
  id_fornecedor?: number;
  numero_documento?: string;
  motivo?: 'VENDA' | 'AVARIA' | 'VENCIMENTO';
  id_usuario?: number;
  limit?: number;
}

/** Monta filtro de período que aproveita os índices de data (sem DATE() na coluna). */
function periodo(col: string, p: Periodo, where: string[], params: unknown[]) {
  if (p.data_inicio) {
    where.push(`${col} >= ?`);
    params.push(p.data_inicio);
  }
  if (p.data_fim) {
    where.push(`${col} < DATE_ADD(?, INTERVAL 1 DAY)`);
    params.push(p.data_fim);
  }
}

export const relatorioRepository = {
  /* ----------------------------------------------------------- Dashboard */
  async kpis() {
    const [r] = await query<Record<string, number>>(
      `SELECT
         (SELECT COUNT(*) FROM produto WHERE ativo = 1) AS produtos_ativos,
         (SELECT COUNT(*) FROM produto WHERE ativo = 1 AND estoque_atual <= estoque_minimo) AS itens_criticos,
         (SELECT COUNT(*) FROM produto WHERE ativo = 1 AND estoque_atual <= 0) AS itens_zerados,
         (SELECT COUNT(*) FROM entrada WHERE data_entrada >= DATE_SUB(CURDATE(), INTERVAL 29 DAY)) AS entradas_30d,
         (SELECT COALESCE(SUM(ie.quantidade * ie.valor_unitario), 0)
            FROM item_entrada ie JOIN entrada e ON e.id_entrada = ie.id_entrada
           WHERE e.data_entrada >= DATE_SUB(CURDATE(), INTERVAL 29 DAY)) AS compras_30d,
         (SELECT COUNT(*) FROM saida WHERE data_saida >= DATE_SUB(CURDATE(), INTERVAL 29 DAY)) AS saidas_30d,
         (SELECT COUNT(*) FROM saida WHERE motivo = 'VENCIMENTO' AND data_saida >= DATE_SUB(CURDATE(), INTERVAL 29 DAY)) AS ocorrencias_vencimento_30d,
         (SELECT COUNT(*) FROM saida WHERE motivo = 'AVARIA' AND data_saida >= DATE_SUB(CURDATE(), INTERVAL 29 DAY)) AS ocorrencias_avaria_30d,
         (SELECT COUNT(*) FROM entrada WHERE DATE(data_entrada) = CURDATE())
           + (SELECT COUNT(*) FROM saida WHERE DATE(data_saida) = CURDATE()) AS movimentacoes_hoje`,
    );
    return r;
  },

  /** RF10 — produtos ativos com estoque_atual <= estoque_minimo. */
  alertas: () =>
    query(
      `SELECT p.id_produto, p.nome, p.codigo_barras, p.unidade_medida, p.estoque_atual, p.estoque_minimo,
              c.nome AS categoria_nome, (p.estoque_minimo - p.estoque_atual) AS deficit
         FROM produto p JOIN categoria c ON c.id_categoria = p.id_categoria
        WHERE p.ativo = 1 AND p.estoque_atual <= p.estoque_minimo
        ORDER BY (p.estoque_atual / NULLIF(p.estoque_minimo, 0)) ASC, p.nome`,
    ),

  /** RF11 — saídas com motivo VENCIMENTO cruzadas com item_saida (id_produto, quantidade). */
  perdasVencimento: (p: Periodo) => {
    const where = ["s.motivo = 'VENCIMENTO'"];
    const params: unknown[] = [];
    periodo('s.data_saida', p, where, params);
    return query(
      `SELECT pr.id_produto, pr.nome, pr.codigo_barras, pr.unidade_medida, c.nome AS categoria_nome,
              SUM(isd.quantidade) AS quantidade_perdida,
              COUNT(DISTINCT s.id_saida) AS ocorrencias,
              MAX(s.data_saida) AS ultima_ocorrencia,
              (SELECT ie.valor_unitario FROM item_entrada ie JOIN entrada e ON e.id_entrada = ie.id_entrada
                WHERE ie.id_produto = pr.id_produto ORDER BY e.data_entrada DESC, ie.id_item_entrada DESC LIMIT 1) AS ultimo_custo
         FROM saida s
         JOIN item_saida isd ON isd.id_saida = s.id_saida
         JOIN produto pr     ON pr.id_produto = isd.id_produto
         JOIN categoria c    ON c.id_categoria = pr.id_categoria
        WHERE ${where.join(' AND ')}
        GROUP BY pr.id_produto
        ORDER BY quantidade_perdida DESC`,
      params,
    );
  },

  /** Movimentação diária (nº de documentos) dos últimos N dias. */
  serieDiaria: (dias: number) =>
    query(
      `WITH RECURSIVE d AS (
          SELECT DATE_SUB(CURDATE(), INTERVAL ? DAY) AS dia
          UNION ALL SELECT dia + INTERVAL 1 DAY FROM d WHERE dia < CURDATE()
        )
        SELECT DATE_FORMAT(d.dia, '%Y-%m-%d') AS dia,
               (SELECT COUNT(*) FROM entrada e WHERE DATE(e.data_entrada) = d.dia) AS entradas,
               (SELECT COUNT(*) FROM saida s WHERE DATE(s.data_saida) = d.dia AND s.motivo = 'VENDA') AS vendas,
               (SELECT COUNT(*) FROM saida s WHERE DATE(s.data_saida) = d.dia AND s.motivo <> 'VENDA') AS perdas
          FROM d ORDER BY d.dia`,
      [dias - 1],
    ),

  /* ------------------------------------------------- RF21 — Histórico */
  historico(f: HistoricoFiltro) {
    const we: string[] = [];
    const pe: unknown[] = [];
    const ws: string[] = [];
    const ps: unknown[] = [];

    periodo('e.data_entrada', f, we, pe);
    periodo('s.data_saida', f, ws, ps);
    if (f.id_produto) {
      we.push('ie.id_produto = ?');
      pe.push(f.id_produto);
      ws.push('isd.id_produto = ?');
      ps.push(f.id_produto);
    }
    if (f.codigo_barras) {
      we.push('p.codigo_barras = ?');
      pe.push(f.codigo_barras);
      ws.push('p.codigo_barras = ?');
      ps.push(f.codigo_barras);
    }
    if (f.id_usuario) {
      we.push('e.id_usuario = ?');
      pe.push(f.id_usuario);
      ws.push('s.id_usuario = ?');
      ps.push(f.id_usuario);
    }
    if (f.id_fornecedor) {
      we.push('e.id_fornecedor = ?');
      pe.push(f.id_fornecedor);
    }
    if (f.numero_documento) {
      we.push('e.numero_documento LIKE ?');
      pe.push(`%${f.numero_documento}%`);
    }
    if (f.motivo) {
      ws.push('s.motivo = ?');
      ps.push(f.motivo);
    }

    // Filtros exclusivos de um tipo removem o outro lado da união.
    const incluiEntrada = f.tipo !== 'SAIDA' && !f.motivo;
    const incluiSaida = f.tipo !== 'ENTRADA' && !f.id_fornecedor && !f.numero_documento;

    const partes: string[] = [];
    const params: unknown[] = [];
    if (incluiEntrada) {
      partes.push(`SELECT 'ENTRADA' AS tipo, e.id_entrada AS id_movimento, ie.id_item_entrada AS id_item, e.data_entrada AS data,
                          p.id_produto, p.nome AS produto, p.codigo_barras, p.unidade_medida,
                          ie.quantidade, ie.valor_unitario, (ie.quantidade * ie.valor_unitario) AS valor_total,
                          f.nome_fantasia AS fornecedor, e.numero_documento, NULL AS motivo,
                          u.nome AS usuario, e.observacao
                     FROM entrada e
                     JOIN item_entrada ie ON ie.id_entrada = e.id_entrada
                     JOIN produto p       ON p.id_produto = ie.id_produto
                     JOIN fornecedor f    ON f.id_fornecedor = e.id_fornecedor
                     JOIN usuario u       ON u.id_usuario = e.id_usuario
                    ${we.length ? `WHERE ${we.join(' AND ')}` : ''}`);
      params.push(...pe);
    }
    if (incluiSaida) {
      partes.push(`SELECT 'SAIDA' AS tipo, s.id_saida AS id_movimento, isd.id_item_saida AS id_item, s.data_saida AS data,
                          p.id_produto, p.nome AS produto, p.codigo_barras, p.unidade_medida,
                          isd.quantidade, NULL AS valor_unitario, NULL AS valor_total,
                          NULL AS fornecedor, NULL AS numero_documento, s.motivo,
                          u.nome AS usuario, s.observacao
                     FROM saida s
                     JOIN item_saida isd ON isd.id_saida = s.id_saida
                     JOIN produto p      ON p.id_produto = isd.id_produto
                     JOIN usuario u      ON u.id_usuario = s.id_usuario
                    ${ws.length ? `WHERE ${ws.join(' AND ')}` : ''}`);
      params.push(...ps);
    }
    if (!partes.length) return Promise.resolve([]);
    const limit = Math.min(Math.max(f.limit ?? 500, 1), 5000);
    return query(`${partes.join(' UNION ALL ')} ORDER BY data DESC, id_movimento DESC, id_item ASC LIMIT ${limit}`, params);
  },

  /* ----------------------------------------------- RF22 — Relatórios */
  posicaoEstoque: (somenteCriticos: boolean) =>
    query(
      `SELECT p.id_produto, p.codigo_barras, p.nome, c.nome AS categoria_nome, p.unidade_medida,
              p.estoque_atual, p.estoque_minimo,
              (p.estoque_atual <= p.estoque_minimo) AS critico,
              GREATEST(p.estoque_minimo - p.estoque_atual, 0) AS sugestao_reposicao,
              (SELECT ie.valor_unitario FROM item_entrada ie JOIN entrada e ON e.id_entrada = ie.id_entrada
                WHERE ie.id_produto = p.id_produto ORDER BY e.data_entrada DESC, ie.id_item_entrada DESC LIMIT 1) AS ultimo_custo
         FROM produto p JOIN categoria c ON c.id_categoria = p.id_categoria
        WHERE p.ativo = 1 ${somenteCriticos ? 'AND p.estoque_atual <= p.estoque_minimo' : ''}
        ORDER BY critico DESC, c.nome, p.nome`,
    ),

  comprasPorFornecedor: (p: Periodo) => {
    const where: string[] = [];
    const params: unknown[] = [];
    periodo('e.data_entrada', p, where, params);
    return query(
      `SELECT f.id_fornecedor, f.nome_fantasia, f.razao_social, f.cnpj, f.ativo,
              COUNT(DISTINCT e.id_entrada) AS total_entradas,
              COUNT(ie.id_item_entrada) AS total_itens,
              SUM(ie.quantidade) AS quantidade_total,
              SUM(ie.quantidade * ie.valor_unitario) AS custo_total,
              MAX(e.data_entrada) AS ultima_entrada
         FROM entrada e
         JOIN fornecedor f    ON f.id_fornecedor = e.id_fornecedor
         JOIN item_entrada ie ON ie.id_entrada = e.id_entrada
        ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
        GROUP BY f.id_fornecedor
        ORDER BY custo_total DESC`,
      params,
    );
  },

  saidasPorMotivo: (p: Periodo) => {
    const where: string[] = [];
    const params: unknown[] = [];
    periodo('s.data_saida', p, where, params);
    const w = where.length ? `WHERE ${where.join(' AND ')}` : '';
    return Promise.all([
      query(
        `SELECT s.motivo, COUNT(DISTINCT s.id_saida) AS ocorrencias, COUNT(isd.id_item_saida) AS total_itens,
                SUM(isd.quantidade) AS quantidade_total
           FROM saida s JOIN item_saida isd ON isd.id_saida = s.id_saida
          ${w}
          GROUP BY s.motivo ORDER BY FIELD(s.motivo, 'VENDA', 'AVARIA', 'VENCIMENTO')`,
        params,
      ),
      query(
        `SELECT s.motivo, p.id_produto, p.nome, p.codigo_barras, p.unidade_medida, c.nome AS categoria_nome,
                SUM(isd.quantidade) AS quantidade, COUNT(DISTINCT s.id_saida) AS ocorrencias
           FROM saida s
           JOIN item_saida isd ON isd.id_saida = s.id_saida
           JOIN produto p      ON p.id_produto = isd.id_produto
           JOIN categoria c    ON c.id_categoria = p.id_categoria
          ${w}
          GROUP BY s.motivo, p.id_produto
          ORDER BY FIELD(s.motivo, 'VENDA', 'AVARIA', 'VENCIMENTO'), quantidade DESC`,
        params,
      ),
    ]).then(([resumo, detalhes]) => ({ resumo, detalhes }));
  },
};
