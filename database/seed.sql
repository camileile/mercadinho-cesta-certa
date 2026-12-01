-- =====================================================================
--  Mercadinho Cesta Certa — Massa de dados inicial (seed)
--  Executar APÓS schema.sql.
--
--  Usuários de teste (senhas armazenadas com bcrypt, custo 10):
--    ADMIN        admin@cestacerta.com.br        / Admin@123
--    FUNCIONARIO  funcionario@cestacerta.com.br  / Func@123
--    FUNCIONARIO  marina@cestacerta.com.br       / Func@123
--    (inativo)    carlos@cestacerta.com.br       / Func@123  -> login bloqueado
--
--  Datas são relativas a NOW() para que o painel sempre mostre dados recentes.
--  O estoque_atual é recalculado ao final a partir das movimentações, então
--  o saldo é 100% consistente com o histórico (entradas − saídas).
-- =====================================================================

USE mercadinho_cesta_certa;

START TRANSACTION;

-- ---------------------------------------------------------------- usuario
INSERT INTO usuario (id_usuario, nome, email, senha_hash, perfil, ativo, data_cadastro) VALUES
 (1, 'Ana Beatriz Rocha',   'admin@cestacerta.com.br',       '$2a$10$MTKpSpzuL7z2aRmu.4/BZuKh7Vdh6ZkOAy0cBPBksl8lIUbryd6DO', 'ADMIN',       1, NOW() - INTERVAL 90 DAY),
 (2, 'João Pereira',        'funcionario@cestacerta.com.br', '$2a$10$Osn3EypPMZWxjEqz0cU4IuI9C4Xj3sbttHhoIxgv35FGz06Gi3Na2', 'FUNCIONARIO', 1, NOW() - INTERVAL 80 DAY),
 (3, 'Marina Costa',        'marina@cestacerta.com.br',      '$2a$10$Osn3EypPMZWxjEqz0cU4IuI9C4Xj3sbttHhoIxgv35FGz06Gi3Na2', 'FUNCIONARIO', 1, NOW() - INTERVAL 70 DAY),
 (4, 'Carlos Lima',         'carlos@cestacerta.com.br',      '$2a$10$Osn3EypPMZWxjEqz0cU4IuI9C4Xj3sbttHhoIxgv35FGz06Gi3Na2', 'FUNCIONARIO', 0, NOW() - INTERVAL 60 DAY);

-- -------------------------------------------------------------- categoria
INSERT INTO categoria (id_categoria, nome, descricao, ativo) VALUES
 (1, 'Hortifrúti',          'Frutas, verduras e legumes frescos',               1),
 (2, 'Laticínios',          'Leites, iogurtes, queijos e derivados',            1),
 (3, 'Mercearia',           'Grãos, massas, óleos, café e açúcar',              1),
 (4, 'Bebidas',             'Refrigerantes, águas, sucos e cervejas',           1),
 (5, 'Padaria',             'Pães, bolos e produtos de panificação',            1),
 (6, 'Higiene e Limpeza',   'Produtos de limpeza doméstica e higiene pessoal',  1),
 (7, 'Carnes e Frios',      'Carnes resfriadas, aves, embutidos e frios',       1),
 (8, 'Pet Shop',            'Rações e acessórios (linha descontinuada)',        0);

-- ------------------------------------------------------------- fornecedor
INSERT INTO fornecedor (id_fornecedor, razao_social, nome_fantasia, cnpj, telefone, email, endereco, ativo) VALUES
 (1, 'Hortifruti Vale Verde Ltda',               'Vale Verde Hortifrúti', '11222333000181', '(71) 3344-1020', 'vendas@valeverde.com.br',     'Rod. BA-526, Km 8, Ceasa — Salvador/BA',            1),
 (2, 'Laticínios Serra Azul S.A.',               'Serra Azul',            '45231876000187', '(75) 3221-4400', 'pedidos@serraazul.com.br',    'Av. Industrial, 1500 — Feira de Santana/BA',        1),
 (3, 'Distribuidora de Alimentos Bom Preço Ltda','Bom Preço Atacado',     '60345128000119', '(71) 3022-9090', 'comercial@bompreco.com.br',   'Rua do Atacado, 300, Galpão 4 — Simões Filho/BA',   1),
 (4, 'Bebidas Rio Claro Distribuidora Ltda',     'Rio Claro Bebidas',     '78901234000105', '(71) 3505-7788', 'sac@rioclarobebidas.com.br',  'Via Parafuso, 2200 — Camaçari/BA',                  1),
 (5, 'Higiene Total Comércio Ltda',              'Higiene Total',         '27564819000138', '(71) 3288-1212', 'contato@higienetotal.com.br', 'Rua Chile, 45, Sala 3 — Salvador/BA',               0),
 (6, 'Frigorífico Boi Nobre Ltda',               'Boi Nobre',             '33987152000189', '(77) 3421-6060', 'pedidos@boinobre.com.br',     'Rod. BR-116, Km 830 — Vitória da Conquista/BA',     1);

-- ---------------------------------------------------------------- produto
-- estoque_atual inicia em 0 e é recalculado ao final a partir do histórico.
INSERT INTO produto (id_produto, id_categoria, nome, descricao, codigo_barras, unidade_medida, estoque_atual, estoque_minimo, ativo, data_cadastro) VALUES
 ( 1, 1, 'Banana Prata',                  'Banana prata climatizada, vendida a granel',      '2000000000015', 'KG',  0, 15.000, 1, NOW() - INTERVAL 85 DAY),
 ( 2, 1, 'Tomate Italiano',               'Tomate italiano selecionado',                     '2000000000022', 'KG',  0, 10.000, 1, NOW() - INTERVAL 85 DAY),
 ( 3, 1, 'Alface Crespa',                 'Pé de alface crespa hidropônica',                 '2000000000039', 'UN',  0, 20.000, 1, NOW() - INTERVAL 85 DAY),
 ( 4, 1, 'Batata Inglesa',                'Batata inglesa lavada',                           '2000000000046', 'KG',  0, 20.000, 1, NOW() - INTERVAL 85 DAY),
 ( 5, 2, 'Leite Integral UHT 1L',         'Leite integral longa vida, caixa 1 litro',        '7891000100103', 'LT',  0, 48.000, 1, NOW() - INTERVAL 84 DAY),
 ( 6, 2, 'Iogurte Natural 170g',          'Iogurte natural integral, pote 170 g',            '7891000244159', 'UN',  0, 24.000, 1, NOW() - INTERVAL 84 DAY),
 ( 7, 2, 'Queijo Mussarela Fatiado',      'Mussarela fatiada no balcão',                     '2000000000077', 'KG',  0,  5.000, 1, NOW() - INTERVAL 84 DAY),
 ( 8, 2, 'Manteiga com Sal 200g',         'Manteiga extra com sal, pote 200 g',              '7896051130116', 'UN',  0, 12.000, 1, NOW() - INTERVAL 84 DAY),
 ( 9, 3, 'Arroz Branco Tipo 1 5kg',       'Arroz agulhinha tipo 1, pacote 5 kg',             '7896006716112', 'PCT', 0, 20.000, 1, NOW() - INTERVAL 83 DAY),
 (10, 3, 'Feijão Carioca 1kg',            'Feijão carioca tipo 1, pacote 1 kg',              '7896006744115', 'PCT', 0, 30.000, 1, NOW() - INTERVAL 83 DAY),
 (11, 3, 'Açúcar Refinado 1kg',           'Açúcar refinado especial, pacote 1 kg',           '7896032501010', 'PCT', 0, 25.000, 1, NOW() - INTERVAL 83 DAY),
 (12, 3, 'Café Torrado e Moído 500g',     'Café tradicional a vácuo, 500 g',                 '7896005800058', 'PCT', 0, 15.000, 1, NOW() - INTERVAL 83 DAY),
 (13, 3, 'Óleo de Soja 900ml',            'Óleo de soja refinado, garrafa 900 ml',           '7891107101621', 'UN',  0, 24.000, 1, NOW() - INTERVAL 83 DAY),
 (14, 3, 'Macarrão Espaguete 500g',       'Massa de sêmola espaguete nº 8',                  '7896022204983', 'PCT', 0, 30.000, 1, NOW() - INTERVAL 83 DAY),
 (15, 4, 'Refrigerante Cola 2L',          'Refrigerante sabor cola, garrafa PET 2 L',        '7894900011517', 'UN',  0, 24.000, 1, NOW() - INTERVAL 82 DAY),
 (16, 4, 'Água Mineral 500ml (cx 12)',    'Água mineral sem gás, caixa com 12 unidades',     '17896045102112','CX',  0, 10.000, 1, NOW() - INTERVAL 82 DAY),
 (17, 4, 'Suco de Uva Integral 1L',       'Suco de uva 100% integral, garrafa 1 L',          '7896048281012', 'UN',  0, 12.000, 1, NOW() - INTERVAL 82 DAY),
 (18, 4, 'Cerveja Pilsen Lata (cx 12)',   'Cerveja pilsen lata 350 ml, caixa com 12',        '17891149103102','CX',  0,  8.000, 1, NOW() - INTERVAL 82 DAY),
 (19, 5, 'Pão Francês',                   'Pão francês assado no dia',                       '2000000000190', 'KG',  0,  8.000, 1, NOW() - INTERVAL 81 DAY),
 (20, 5, 'Pão de Forma Tradicional 500g', 'Pão de forma fatiado, 500 g',                     '7896002301015', 'PCT', 0, 10.000, 1, NOW() - INTERVAL 81 DAY),
 (21, 5, 'Bolo de Fubá Caseiro',          'Bolo de fubá inteiro, produção local',            '2000000000213', 'UN',  0,  5.000, 1, NOW() - INTERVAL 81 DAY),
 (22, 6, 'Sabão em Pó 1kg',               'Sabão em pó multiação, caixa 1 kg',               '7891035617102', 'UN',  0, 12.000, 1, NOW() - INTERVAL 80 DAY),
 (23, 6, 'Detergente Neutro 500ml',       'Detergente líquido neutro, frasco 500 ml',        '7891022100259', 'UN',  0, 24.000, 1, NOW() - INTERVAL 80 DAY),
 (24, 6, 'Papel Higiênico Folha Dupla 12un','Papel higiênico folha dupla, pacote 12 rolos',  '7896110005123', 'PCT', 0, 15.000, 1, NOW() - INTERVAL 80 DAY),
 (25, 6, 'Creme Dental 90g',              'Creme dental com flúor, 90 g',                    '7891528039114', 'UN',  0, 20.000, 1, NOW() - INTERVAL 80 DAY),
 (26, 7, 'Peito de Frango Resfriado',     'Peito de frango com osso, resfriado',             '2000000000268', 'KG',  0, 10.000, 1, NOW() - INTERVAL 79 DAY),
 (27, 7, 'Carne Moída de Patinho',        'Patinho moído na hora',                           '2000000000275', 'KG',  0,  8.000, 1, NOW() - INTERVAL 79 DAY),
 (28, 7, 'Presunto Cozido Fatiado',       'Presunto cozido fatiado no balcão',               '2000000000282', 'KG',  0,  4.000, 1, NOW() - INTERVAL 79 DAY),
 (29, 7, 'Linguiça Toscana',              'Linguiça toscana suína resfriada',                '2000000000299', 'KG',  0,  6.000, 1, NOW() - INTERVAL 79 DAY),
 (30, 8, 'Ração para Cães Adultos 1kg',   'Linha pet descontinuada (produto inativo)',       '7896181212345', 'PCT', 0,  0.000, 0, NOW() - INTERVAL 78 DAY);

-- ---------------------------------------------------------------- entrada
INSERT INTO entrada (id_entrada, id_fornecedor, id_usuario, data_entrada, numero_documento, observacao) VALUES
 ( 1, 3, 1, NOW() - INTERVAL 58 DAY, 'NF-000101', 'Compra mensal de mercearia e padaria'),
 ( 2, 2, 2, NOW() - INTERVAL 55 DAY, 'NF-002345', NULL),
 ( 3, 1, 2, NOW() - INTERVAL 50 DAY, 'NF-007781', 'Entrega parcial: faltaram 20 kg de tomate, reposição prevista para a próxima semana'),
 ( 4, 4, 1, NOW() - INTERVAL 45 DAY, 'NF-055120', NULL),
 ( 5, 5, 3, NOW() - INTERVAL 40 DAY, 'NF-009034', 'Última compra antes da inativação do fornecedor'),
 ( 6, 6, 1, NOW() - INTERVAL 35 DAY, 'NF-001203', 'Carnes conferidas na temperatura correta (≤ 4 °C)'),
 ( 7, 3, 3, NOW() - INTERVAL 28 DAY, 'NF-000142', NULL),
 ( 8, 2, 2, NOW() - INTERVAL 20 DAY, 'NF-002398', 'Divergência na NF: 2 caixas de iogurte com embalagem amassada — fornecedor notificado'),
 ( 9, 1, 2, NOW() - INTERVAL 14 DAY, 'NF-007830', NULL),
 (10, 3, 1, NOW() - INTERVAL  7 DAY, 'NF-000188', NULL),
 (11, 4, 3, NOW() - INTERVAL  3 DAY, 'NF-055301', NULL),
 (12, 6, 2, NOW() - INTERVAL  2 DAY, 'NF-001260', 'Recebido por João no turno da manhã');

-- ----------------------------------------------------------- item_entrada
INSERT INTO item_entrada (id_entrada, id_produto, quantidade, valor_unitario) VALUES
 (1,  9,  60, 22.90), (1, 10,  80,  7.49), (1, 11,  60,  4.19), (1, 12,  40, 15.80),
 (1, 13,  72,  6.29), (1, 14,  80,  3.89), (1, 20,  30,  6.50), (1, 21,  15,  9.00),
 (2,  5, 120,  4.39), (2,  6,  48,  2.10), (2,  7,  15, 38.90), (2,  8,  30,  9.80),
 (3,  1,  60,  3.20), (3,  2,  50,  5.40), (3,  3,  60,  1.50), (3,  4,  80,  3.10),
 (4, 15,  96,  6.20), (4, 16,  30,  9.60), (4, 17,  36, 11.40), (4, 18,  20, 38.50),
 (5, 22,  30, 12.90), (5, 23,  72,  1.89), (5, 24,  30, 14.50), (5, 25,  48,  3.20),
 (6, 26,  50, 13.90), (6, 27,  30, 32.50), (6, 28,  12, 29.90), (6, 29,  20, 19.80),
 (7, 19,  40, 11.00), (7, 20,  20,  6.50),
 (8,  5,  96,  4.45), (8,  6,  36,  2.15),
 (9,  1,  40,  3.30), (9,  2,  30,  5.60), (9,  3,  40,  1.55), (9,  4,  50,  3.05),
 (10, 9,  30, 23.40), (10,10,  40,  7.59), (10,12,  20, 16.20), (10,14,  40,  3.95),
 (11,15,  48,  6.35), (11,16,  15,  9.80), (11,18,  10, 39.90),
 (12,26,  30, 14.20), (12,27,  15, 33.10), (12,29,  10, 20.10);

-- ------------------------------------------------------------------ saida
INSERT INTO saida (id_saida, id_usuario, data_saida, motivo, observacao) VALUES
 (1, 2, NOW() - INTERVAL 25 DAY, 'VENDA',      'Baixa consolidada das vendas do PDV — quinzena 1'),
 (2, 3, NOW() - INTERVAL 30 DAY, 'AVARIA',     'Caixas danificadas durante a movimentação interna'),
 (3, 1, NOW() - INTERVAL 18 DAY, 'VENCIMENTO', 'Lote vencido identificado na conferência de validade'),
 (4, 3, NOW() - INTERVAL 12 DAY, 'AVARIA',     'Frutas e legumes amassados na gôndola'),
 (5, 2, NOW() - INTERVAL  6 DAY, 'VENCIMENTO', 'Folhosos e frios fora da validade'),
 (6, 3, NOW() - INTERVAL  1 DAY, 'VENDA',      'Baixa consolidada das vendas do PDV — quinzena 2');

-- ------------------------------------------------------------- item_saida
INSERT INTO item_saida (id_saida, id_produto, quantidade) VALUES
 -- saída 1: VENDA
 (1,  1, 40), (1,  2, 35), (1,  3, 40), (1,  4, 50), (1,  5, 100), (1,  6, 30),
 (1,  7, 5),  (1,  8, 10), (1,  9, 35), (1, 10, 45), (1, 11, 20),  (1, 12, 30),
 (1, 13, 22), (1, 14, 40), (1, 15, 60), (1, 16, 15), (1, 17, 10),  (1, 18, 12),
 (1, 19, 20), (1, 20, 18), (1, 21, 5),  (1, 22, 8),  (1, 23, 22),  (1, 24, 6),
 (1, 25, 12), (1, 26, 30), (1, 27, 20), (1, 28, 5),  (1, 29, 12),
 -- saída 2: AVARIA
 (2, 13, 2), (2, 15, 3), (2, 6, 4),
 -- saída 3: VENCIMENTO
 (3,  6, 18), (3, 5, 6), (3, 20, 8),
 -- saída 4: AVARIA
 (4,  2, 8), (4, 1, 12), (4, 29, 1),
 -- saída 5: VENCIMENTO
 (5,  3, 15), (5, 21, 4), (5, 28, 1.5),
 -- saída 6: VENDA
 (6,  1, 30), (6,  2, 27), (6,  3, 30), (6,  4, 35), (6,  5, 70), (6,  6, 20),
 (6,  7, 4.45),(6, 8, 8), (6,  9, 20), (6, 10, 30), (6, 11, 18), (6, 12, 18),
 (6, 13, 18), (6, 14, 30), (6, 15, 40), (6, 16, 13), (6, 17, 10), (6, 18, 10),
 (6, 19, 14.5),(6,20, 12), (6, 21, 3),  (6, 22, 7),  (6, 23, 18), (6, 24, 6),
 (6, 25, 10), (6, 26, 22.3),(6,27, 13.8),(6, 28, 3.25),(6, 29, 9);

-- ---------------------------------------------------------------------
-- Recalcula o saldo (estoque_atual = Σ entradas − Σ saídas) por produto.
-- Resultado esperado: 11 produtos ativos em alerta de estoque mínimo.
-- ---------------------------------------------------------------------
UPDATE produto p
LEFT JOIN (SELECT id_produto, SUM(quantidade) AS q FROM item_entrada GROUP BY id_produto) e
       ON e.id_produto = p.id_produto
LEFT JOIN (SELECT id_produto, SUM(quantidade) AS q FROM item_saida GROUP BY id_produto) s
       ON s.id_produto = p.id_produto
SET p.estoque_atual = COALESCE(e.q, 0) - COALESCE(s.q, 0);

COMMIT;
