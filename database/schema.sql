-- =====================================================================
--  Mercadinho Cesta Certa — Sistema de Controle de Estoque
--  Modelo relacional normalizado (1FN) — 8 tabelas
--  SGBD: MySQL 8.0+  |  Engine: InnoDB (transações ACID)  |  utf8mb4
-- =====================================================================

DROP DATABASE IF EXISTS mercadinho_cesta_certa;
CREATE DATABASE mercadinho_cesta_certa
  DEFAULT CHARACTER SET utf8mb4
  DEFAULT COLLATE utf8mb4_0900_ai_ci;

USE mercadinho_cesta_certa;

-- ---------------------------------------------------------------------
-- 1. usuario  (RF01, RF02, RF03)
-- ---------------------------------------------------------------------
CREATE TABLE usuario (
  id_usuario     INT           NOT NULL AUTO_INCREMENT,
  nome           VARCHAR(100)  NOT NULL,
  email          VARCHAR(150)  NOT NULL,
  senha_hash     VARCHAR(255)  NOT NULL,
  perfil         ENUM('ADMIN','FUNCIONARIO') NOT NULL,
  ativo          TINYINT(1)    NOT NULL DEFAULT 1,
  data_cadastro  DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT pk_usuario PRIMARY KEY (id_usuario),
  CONSTRAINT uq_usuario_email UNIQUE (email),
  CONSTRAINT ck_usuario_ativo CHECK (ativo IN (0,1))
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 2. categoria  (RF04, RF05)
-- ---------------------------------------------------------------------
CREATE TABLE categoria (
  id_categoria  INT           NOT NULL AUTO_INCREMENT,
  nome          VARCHAR(80)   NOT NULL,
  descricao     VARCHAR(255)  NULL,
  ativo         TINYINT(1)    NOT NULL DEFAULT 1,
  CONSTRAINT pk_categoria PRIMARY KEY (id_categoria),
  CONSTRAINT uq_categoria_nome UNIQUE (nome),
  CONSTRAINT ck_categoria_ativo CHECK (ativo IN (0,1))
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 3. fornecedor  (RF06, RF07)
-- ---------------------------------------------------------------------
CREATE TABLE fornecedor (
  id_fornecedor  INT           NOT NULL AUTO_INCREMENT,
  razao_social   VARCHAR(150)  NOT NULL,
  nome_fantasia  VARCHAR(150)  NOT NULL,
  cnpj           VARCHAR(14)   NOT NULL,
  telefone       VARCHAR(20)   NULL,
  email          VARCHAR(150)  NULL,
  endereco       VARCHAR(255)  NULL,
  ativo          TINYINT(1)    NOT NULL DEFAULT 1,
  CONSTRAINT pk_fornecedor PRIMARY KEY (id_fornecedor),
  CONSTRAINT uq_fornecedor_cnpj UNIQUE (cnpj),
  CONSTRAINT ck_fornecedor_cnpj CHECK (REGEXP_LIKE(cnpj, '^[0-9]{14}$')),
  CONSTRAINT ck_fornecedor_ativo CHECK (ativo IN (0,1))
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 4. produto  (RF08, RF09, RF10, RF12)
-- ---------------------------------------------------------------------
CREATE TABLE produto (
  id_produto      INT            NOT NULL AUTO_INCREMENT,
  id_categoria    INT            NOT NULL,
  nome            VARCHAR(120)   NOT NULL,
  descricao       VARCHAR(255)   NULL,
  codigo_barras   VARCHAR(14)    NOT NULL,
  unidade_medida  ENUM('UN','KG','CX','LT','PCT') NOT NULL,
  estoque_atual   DECIMAL(10,3)  NOT NULL DEFAULT 0.000,
  estoque_minimo  DECIMAL(10,3)  NOT NULL DEFAULT 0.000,
  ativo           TINYINT(1)     NOT NULL DEFAULT 1,
  data_cadastro   DATETIME       NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT pk_produto PRIMARY KEY (id_produto),
  CONSTRAINT uq_produto_codigo_barras UNIQUE (codigo_barras),
  CONSTRAINT fk_produto_categoria FOREIGN KEY (id_categoria)
    REFERENCES categoria (id_categoria) ON UPDATE CASCADE ON DELETE RESTRICT,
  -- RF20 / RNF04: o saldo nunca pode ficar negativo (defesa em profundidade)
  CONSTRAINT ck_produto_estoque_atual  CHECK (estoque_atual  >= 0),
  CONSTRAINT ck_produto_estoque_minimo CHECK (estoque_minimo >= 0),
  CONSTRAINT ck_produto_ativo CHECK (ativo IN (0,1))
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 5. entrada  (RF13)
-- ---------------------------------------------------------------------
CREATE TABLE entrada (
  id_entrada        INT           NOT NULL AUTO_INCREMENT,
  id_fornecedor     INT           NOT NULL,
  id_usuario        INT           NOT NULL,
  data_entrada      DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  numero_documento  VARCHAR(50)   NULL,
  observacao        VARCHAR(255)  NULL,
  CONSTRAINT pk_entrada PRIMARY KEY (id_entrada),
  CONSTRAINT fk_entrada_fornecedor FOREIGN KEY (id_fornecedor)
    REFERENCES fornecedor (id_fornecedor) ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_entrada_usuario FOREIGN KEY (id_usuario)
    REFERENCES usuario (id_usuario) ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 6. item_entrada  (RF14, RF15)
-- ---------------------------------------------------------------------
CREATE TABLE item_entrada (
  id_item_entrada  INT            NOT NULL AUTO_INCREMENT,
  id_entrada       INT            NOT NULL,
  id_produto       INT            NOT NULL,
  quantidade       DECIMAL(10,3)  NOT NULL,
  valor_unitario   DECIMAL(10,2)  NOT NULL,
  CONSTRAINT pk_item_entrada PRIMARY KEY (id_item_entrada),
  CONSTRAINT fk_item_entrada_entrada FOREIGN KEY (id_entrada)
    REFERENCES entrada (id_entrada) ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_item_entrada_produto FOREIGN KEY (id_produto)
    REFERENCES produto (id_produto) ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT ck_item_entrada_quantidade CHECK (quantidade > 0),
  CONSTRAINT ck_item_entrada_valor CHECK (valor_unitario >= 0)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 7. saida  (RF16, RF17)
-- ---------------------------------------------------------------------
CREATE TABLE saida (
  id_saida    INT           NOT NULL AUTO_INCREMENT,
  id_usuario  INT           NOT NULL,
  data_saida  DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  motivo      ENUM('VENDA','AVARIA','VENCIMENTO') NOT NULL,
  observacao  VARCHAR(255)  NULL,
  CONSTRAINT pk_saida PRIMARY KEY (id_saida),
  CONSTRAINT fk_saida_usuario FOREIGN KEY (id_usuario)
    REFERENCES usuario (id_usuario) ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 8. item_saida  (RF18, RF19, RF20)
-- ---------------------------------------------------------------------
CREATE TABLE item_saida (
  id_item_saida  INT            NOT NULL AUTO_INCREMENT,
  id_saida       INT            NOT NULL,
  id_produto     INT            NOT NULL,
  quantidade     DECIMAL(10,3)  NOT NULL,
  CONSTRAINT pk_item_saida PRIMARY KEY (id_item_saida),
  CONSTRAINT fk_item_saida_saida FOREIGN KEY (id_saida)
    REFERENCES saida (id_saida) ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_item_saida_produto FOREIGN KEY (id_produto)
    REFERENCES produto (id_produto) ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT ck_item_saida_quantidade CHECK (quantidade > 0)
) ENGINE=InnoDB;

-- =====================================================================
--  RNF02 — Índices de desempenho
--  (email, cnpj e codigo_barras já possuem índice UNIQUE; as FKs recebem
--   índices explícitos com nome padronizado; filtros frequentes também.)
-- =====================================================================
CREATE INDEX idx_produto_categoria      ON produto (id_categoria);
CREATE INDEX idx_produto_nome           ON produto (nome);
CREATE INDEX idx_produto_alerta         ON produto (ativo, estoque_atual, estoque_minimo);
CREATE INDEX idx_entrada_fornecedor     ON entrada (id_fornecedor);
CREATE INDEX idx_entrada_usuario        ON entrada (id_usuario);
CREATE INDEX idx_entrada_data           ON entrada (data_entrada);
CREATE INDEX idx_entrada_documento      ON entrada (numero_documento);
CREATE INDEX idx_item_entrada_entrada   ON item_entrada (id_entrada);
CREATE INDEX idx_item_entrada_produto   ON item_entrada (id_produto);
CREATE INDEX idx_saida_usuario          ON saida (id_usuario);
CREATE INDEX idx_saida_data             ON saida (data_saida);
CREATE INDEX idx_saida_motivo           ON saida (motivo);
CREATE INDEX idx_item_saida_saida       ON item_saida (id_saida);
CREATE INDEX idx_item_saida_produto     ON item_saida (id_produto);
