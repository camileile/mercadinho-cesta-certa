# 🧺 Mercadinho Cesta Certa — Sistema de Controle de Estoque

> **Frescor de Bairro & Agilidade Operacional** — sistema web full-stack para catalogar, movimentar e monitorar o estoque do Mercadinho Cesta Certa, com alertas de reposição, controle de perdas por vencimento/avaria e relatórios gerenciais.

**Discente:** Camile da Anunciação Lima

---

![Acesso ao Cesta Certa com atalhos visuais para os recursos da loja.](docs/interface.jpg)

## Uma saída com o mesmo produto em duas linhas

[Abrir a loja](https://mercadinho-cesta-certa.vercel.app) · [Consultar a saúde da API](https://mercadinho-cesta-certa-api.vercel.app/api/health)

O caixa registra duas linhas de três unidades de um produto com cinco em estoque. O sistema precisa conferir o conjunto antes de registrar a venda.

| Saldo inicial | Linhas | Total solicitado | Resultado |
| --- | --- | --- | --- |
| 5 | 3 + 2 | 5 | Saída permitida, saldo zero |
| 5 | 3 + 3 | 6 | Saída rejeitada, saldo cinco |

A [tela de movimentação](frontend/src/pages/NovaMovimentacao.tsx) reúne os itens. O [serviço](backend/src/services/movimentacao.service.ts) soma as quantidades por produto e protege a atualização com uma transação. A distinção entre venda, avaria e vencimento continua disponível para os relatórios.

## Sumário

1. [Stack](#stack)
2. [Arquitetura](#arquitetura)
3. [Como rodar localmente](#como-rodar-localmente)
4. [Usuários de teste](#usuários-de-teste)
5. [Variáveis de ambiente](#variáveis-de-ambiente)
6. [Modelo de dados (1FN)](#modelo-de-dados-1fn)
7. [Rastreabilidade dos requisitos](#rastreabilidade-dos-requisitos)
8. [API REST](#api-rest)
9. [Identidade visual](#identidade-visual)
10. [Testes](#testes)
11. [Fluxo Git](#fluxo-git)

---

## Stack

| Camada | Tecnologias |
|---|---|
| **Frontend** | React 19 · TypeScript · Vite 6 · Tailwind CSS 4 · Lucide Icons · React Router 7 |
| **Backend** | Node.js 20+ · Express 5 · TypeScript · Zod · JWT (`jsonwebtoken`) · `bcryptjs` · Helmet · CORS |
| **Banco** | MySQL 8+ (InnoDB, `utf8mb4`) via `mysql2/promise` com transações ACID |

## Arquitetura

```
mercadinho-cesta-certa/
├── database/
│   ├── schema.sql          # 8 tabelas 1FN, PK/FK, UNIQUE, CHECK e índices (RNF02)
│   └── seed.sql            # massa realista: 4 usuários, 8 categorias, 6 fornecedores, 30 produtos, 12 entradas, 6 saídas
├── backend/
│   ├── scripts/
│   │   ├── db-setup.ts     # executa schema.sql + seed.sql (npm run db:setup)
│   │   └── smoke-test.ts   # 43 verificações ponta a ponta (npm run test:smoke)
│   └── src/
│       ├── config/         # env (validado com Zod) e pool MySQL + withTransaction()
│       ├── middlewares/    # authenticate (JWT + ativo=1), authorize(perfis), errorHandler
│       ├── schemas/        # validação Zod das entradas
│       ├── routes/         # roteamento por recurso + RBAC
│       ├── controllers/    # HTTP ⇄ serviço
│       ├── services/       # regras de negócio (RF01–RF22)
│       ├── repositories/   # SQL parametrizado
│       └── utils/          # AppError, validador de CNPJ, helpers
└── frontend/
    ├── public/favicon.svg
    └── src/
        ├── components/     # brand/LogoCestaCerta.tsx, layout/AppLayout.tsx, ui/*, ProductPicker
        ├── contexts/       # AuthContext (sessão/RBAC), ToastContext
        ├── hooks/          # useFetch, useDebounced
        ├── lib/            # api (fetch + JWT), format, csv, types
        └── pages/          # Dashboard, NovaMovimentacao, Historico, Produtos, Categorias,
                            # Fornecedores, Usuarios, Relatorios, Login
```

**Fluxo de uma movimentação (RNF04):**

```
POST /api/saidas ─► authenticate ─► Zod ─► service.registrarSaida
                                            └─ BEGIN
                                               SELECT … FROM produto WHERE id IN (…) FOR UPDATE   ← trava as linhas
                                               valida ativo = 1 e Σquantidade ≤ estoque_atual   ← RF12 / RF20
                                               INSERT saida; INSERT item_saida (n)
                                               UPDATE produto SET estoque_atual = estoque_atual − q WHERE … AND estoque_atual ≥ q
                                               COMMIT   (qualquer erro → ROLLBACK: nada é gravado)
```

## Como rodar localmente

**Pré-requisitos:** Node.js 20+ e MySQL 8+ em execução.

```bash
# 1) Backend
cd backend
cp .env.example .env          # Windows: copy .env.example .env  → preencha DB_PASSWORD e JWT_SECRET
npm install
npm run db:setup              # cria o banco mercadinho_cesta_certa e popula com o seed (⚠ recria do zero)
npm run dev                   # API em http://localhost:3333/api

# 2) Frontend (outro terminal)
cd frontend
npm install
npm run dev                   # http://localhost:5173  (proxy /api → :3333)
```

Alternativa ao `db:setup`, pelo cliente MySQL:

```bash
mysql -u root -p --default-character-set=utf8mb4 < database/schema.sql
mysql -u root -p --default-character-set=utf8mb4 < database/seed.sql
```

**Build de produção:** `npm run build` em `backend/` (gera `dist/`, rode com `npm start`) e em `frontend/` (gera `dist/` estático; defina `VITE_API_URL` se a API estiver em outro domínio).

## Usuários de teste

| Perfil | E-mail | Senha | Observação |
|---|---|---|---|
| **ADMIN** | `admin@cestacerta.com.br` | `Admin@123` | Acesso total |
| **FUNCIONARIO** | `funcionario@cestacerta.com.br` | `Func@123` | Consulta e movimentação |
| **FUNCIONARIO** | `marina@cestacerta.com.br` | `Func@123` | Consulta e movimentação |
| FUNCIONARIO (inativo) | `carlos@cestacerta.com.br` | `Func@123` | Login bloqueado (RF03) |

> Credenciais exclusivas para desenvolvimento. Troque-as (e o `JWT_SECRET`) antes de qualquer implantação.

O seed deixa **11 produtos em alerta de estoque mínimo**, 1 categoria inativa (Pet Shop), 1 fornecedor inativo (Higiene Total) e 1 produto inativo — para demonstrar todas as regras.

## Variáveis de ambiente

`backend/.env` (modelo em [`backend/.env.example`](backend/.env.example)):

| Variável | Padrão | Descrição |
|---|---|---|
| `PORT` | `3333` | Porta da API |
| `CORS_ORIGIN` | `http://localhost:5173` | Origens permitidas (separadas por vírgula) |
| `DB_HOST` / `DB_PORT` | `localhost` / `3306` | Servidor MySQL |
| `DB_USER` / `DB_PASSWORD` | `root` / *(vazio)* | Credenciais MySQL |
| `DB_NAME` | `mercadinho_cesta_certa` | Banco |
| `JWT_SECRET` | — | **Obrigatório**, ≥ 16 caracteres |
| `JWT_EXPIRES_IN` | `8h` | Validade da sessão (um turno) |
| `BCRYPT_ROUNDS` | `10` | Custo do hash de senha |

Frontend (opcional): `VITE_API_URL` (padrão `/api`, via proxy do Vite).

## Modelo de dados (1FN)

```
categoria 1───N produto N───1 item_entrada N───1 entrada N───1 fornecedor
                   │                               │
                   └──N item_saida N───1 saida     └──N───1 usuario
                                          └────────────N───1 usuario
```

| Tabela | Destaques |
|---|---|
| `usuario` | `email` UNIQUE · `senha_hash` bcrypt · `perfil` ENUM(`ADMIN`,`FUNCIONARIO`) · `ativo` |
| `categoria` | `nome` UNIQUE · `ativo` |
| `fornecedor` | `cnpj` VARCHAR(14) UNIQUE + CHECK 14 dígitos (DV validado na API) · `ativo` |
| `produto` | FK `id_categoria` · `codigo_barras` UNIQUE · `unidade_medida` ENUM(`UN`,`KG`,`CX`,`LT`,`PCT`) · `estoque_atual`/`estoque_minimo` DECIMAL(10,3) com CHECK ≥ 0 |
| `entrada` / `item_entrada` | FKs fornecedor/usuário/produto · `quantidade` > 0 · `valor_unitario` DECIMAL(10,2) ≥ 0 |
| `saida` / `item_saida` | `motivo` ENUM(`VENDA`,`AVARIA`,`VENCIMENTO`) · `quantidade` > 0 |

Todas as FKs usam `ON DELETE RESTRICT`: o histórico nunca é apagado; desativação é sempre lógica (`ativo = 0`). Índices de desempenho (RNF02) em `codigo_barras`, `cnpj`, `email`, todas as FKs, datas de movimentação, `motivo`, `numero_documento` e no par (`ativo`, `estoque_atual`, `estoque_minimo`) usado pelos alertas.

## Rastreabilidade dos requisitos

| Requisito | Onde |
|---|---|
| **RF01** Cadastrar usuários | `POST /api/usuarios` · tela **Usuários** |
| **RF02** Autenticação e RBAC | `POST /api/auth/login`, middlewares `authenticate`/`authorize` · `RequireRole` no frontend |
| **RF03** Ativar/inativar usuários | `PATCH /api/usuarios/:id/status` (impede inativar a si mesmo e o último ADMIN) |
| **RF04/RF05** Categorias | `/api/categorias` · categoria inativa não aceita novos produtos |
| **RF06/RF07** Fornecedores | `/api/fornecedores` · CNPJ com DV e único · inativo bloqueado em entradas |
| **RF08/RF12** Produtos | `/api/produtos` · código único, categoria ativa, saldo inicial · inativo bloqueado em movimentações |
| **RF09** Consulta de saldo | **Produtos & Estoque**: busca instantânea por nome/código, filtro por categoria |
| **RF10** Alerta de estoque mínimo | Dashboard + destaque âmbar na lista (`estoque_atual <= estoque_minimo`, `ativo = 1`) |
| **RF11** Perdas por vencimento | Painel no Dashboard (90 dias, custo estimado) + `/api/dashboard/perdas-vencimento` + relatório por motivo |
| **RF13–RF15** Entradas | **Nova Entrada**: NF, observação, múltiplos itens, soma automática em transação |
| **RF16–RF19** Saídas | **Nova Saída**: motivo obrigatório, múltiplos itens, baixa automática em transação |
| **RF20** Quantidade indisponível | Validação no cliente (destaque em vermelho) **e** no servidor dentro da transação → HTTP 422 “Estoque insuficiente” |
| **RF21** Histórico | **Histórico**: período, produto, código de barras, fornecedor, nº documento, motivo, usuário · CSV |
| **RF22** Relatórios | **Relatórios** (ADMIN): posição/críticos, compras por fornecedor `SUM(quantidade*valor_unitario)`, saídas e perdas por motivo · CSV + Imprimir/PDF |
| **RNF01** Segurança | bcrypt, JWT, revalidação de `ativo` a cada requisição, Helmet, SQL parametrizado, RBAC em API e UI |
| **RNF02** Desempenho | Índices dedicados; consultas de alerta/histórico sem funções sobre colunas indexadas |
| **RNF03** Usabilidade | Atalhos **+ Nova Entrada / − Nova Saída** no Dashboard, foco automático no campo de código de barras; leitura + Enter adiciona o item (nova leitura soma +1) |
| **RNF04** Integridade | `withTransaction()` + `SELECT … FOR UPDATE` + baixa condicional + CHECK `estoque_atual >= 0` |

**Fluxo em até 4 cliques (RNF03):**
- *Saída:* ① **− Nova Saída** → (bipar produtos + Enter) → ② **Confirmar Saída** (motivo VENDA já selecionado; trocar o motivo = +1 clique).
- *Entrada:* ① **+ Nova Entrada** → ② ③ escolher fornecedor → (bipar + valor) → ④ **Confirmar Entrada**.

**Matriz de permissões:**

| Recurso | ADMIN | FUNCIONARIO |
|---|:-:|:-:|
| Dashboard, alertas, perdas, histórico | ✅ | ✅ |
| Consultar produtos/categorias/fornecedores | ✅ | ✅ |
| Registrar entradas e saídas | ✅ | ✅ |
| Cadastrar/editar/ativar categorias, fornecedores, produtos | ✅ | ❌ |
| Gerenciar usuários | ✅ | ❌ |
| Relatórios gerenciais | ✅ | ❌ |

## API REST

Base: `http://localhost:3333/api` · autenticação `Authorization: Bearer <token>`.

| Método | Rota | Perfil |
|---|---|---|
| `POST` | `/auth/login` · `GET /auth/me` | público / autenticado |
| `GET POST PUT PATCH` | `/usuarios`, `/usuarios/:id`, `/usuarios/:id/status` | ADMIN |
| `GET` | `/categorias`, `/fornecedores`, `/produtos`, `/produtos/codigo/:codigo` | todos |
| `POST PUT PATCH` | `/categorias`, `/fornecedores`, `/produtos` (+ `/:id`, `/:id/status`) | ADMIN |
| `GET POST` | `/entradas`, `/entradas/:id`, `/saidas`, `/saidas/:id` | todos |
| `GET` | `/dashboard`, `/dashboard/alertas`, `/dashboard/perdas-vencimento` | todos |
| `GET` | `/historico?data_inicio&data_fim&tipo&id_produto&codigo_barras&id_fornecedor&numero_documento&motivo&id_usuario` | todos |
| `GET` | `/relatorios/estoque?criticos=1`, `/relatorios/compras-fornecedor`, `/relatorios/saidas-motivo` | ADMIN |

Exemplo de saída:

```json
POST /api/saidas
{ "motivo": "VENCIMENTO", "observacao": "Lote vencido", "itens": [{ "id_produto": 6, "quantidade": 4 }] }
```

Erros seguem o formato `{ "message": "...", "details": ... }` (401 sessão, 403 perfil, 409 duplicidade, 422 regra de negócio).

## Identidade visual — “Feira Viva”

Inspirada na banca de feira de bairro: verde-floresta profundo, tomate maduro, mostarda e papel creme, com títulos em serifa editorial. Tokens em [`frontend/src/index.css`](frontend/src/index.css) (`@theme` do Tailwind 4).

| Token | Cor | Uso |
|---|---|---|
| Verde Feira (`brand`) | `#1E5B43` / hover `#164633` / suave `#E3EFE7` | ações principais |
| Floresta (`forest`) | `#12352A` | barra lateral, cartaz do painel, login |
| Tomate (`accent`) | `#E2553A` / hover `#C64128` / suave `#FDE7E1` | destaques, Nova Saída |
| Mostarda (`mustard`) | `#F2B33D` / suave `#FDF1D6` | item ativo do menu, detalhes |
| Neutros quentes | `#F7F3EC` fundo · `#FFFFFF` cards · `#E8E1D5` bordas · `#1C2A23`/`#5D6A63` textos | superfícies |
| Normal / Entrada | `#2B8A57` + `#E1F3E8` | status |
| Estoque mínimo | `#B87D0A` + `#FCF0D2` + borda `#E9B949` | alerta RF10 |
| Perdas / erro | `#CF4430` + `#FBE4DE` + borda `#E97A66` | AVARIA, VENCIMENTO, RF20 |
| Venda | `#2F6FD1` + `#E1EBFB` | saída por VENDA |

Tipografia: **Fraunces** (títulos e números de destaque), **Manrope** (interface, formulários e tabelas), **JetBrains Mono** (código de barras, CNPJ, nº documento, saldos). Símbolo vetorial em [`LogoCestaCerta.tsx`](frontend/src/components/brand/LogoCestaCerta.tsx) — cesta creme com o check de conferência carregando tomate, limão e broto — e [`favicon.svg`](frontend/public/favicon.svg).

## Testes

```bash
cd backend
npm run db:setup     # banco limpo com seed
npm run dev          # em outro terminal
npm run test:smoke   # 43 verificações: auth, RBAC, cadastros, transações, RF20, histórico, relatórios
```

Também: `npm run typecheck` (backend) e `npm run build` (frontend).

## Deploy (Vercel + Aiven)

**Produção:** https://mercadinho-cesta-certa.vercel.app · API: https://mercadinho-cesta-certa-api.vercel.app/api/health

```
Navegador ─► Vercel "mercadinho-cesta-certa" (frontend/, Vite estático)
                 └─ /api/* (rewrite) ─► Vercel "mercadinho-cesta-certa-api" (backend/, Express serverless)
                                             └─ TLS ─► Aiven for MySQL 8
```

| Projeto Vercel | Root Directory | Configuração |
|---|---|---|
| `mercadinho-cesta-certa` | `frontend` | [`frontend/vercel.json`](frontend/vercel.json): proxy `/api/*` → API e fallback SPA |
| `mercadinho-cesta-certa-api` | `backend` | [`backend/vercel.json`](backend/vercel.json): função [`api/index.ts`](backend/api/index.ts); build roda `typecheck` + `db:init` |

**Variáveis de ambiente da API no Vercel:** `NODE_ENV=production`, `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`*, `DB_NAME`, `DB_SSL=true`, `DB_SSL_CA` (conteúdo do `ca.pem` com `\n`), `DB_POOL_LIMIT=3`, `DB_TIMEZONE=-03:00`, `JWT_SECRET`*, `JWT_EXPIRES_IN`, `BCRYPT_ROUNDS`, `CORS_ORIGIN`. (*segredos)

**Banco:** o build da API executa `npm run db:init`, que cria as tabelas e o seed **apenas se o banco estiver vazio** (nunca apaga dados). Para recriar do zero a partir de uma máquina com acesso à porta do Aiven: preencha `backend/.env.nuvem` (modelo: `.env.example`, com `DB_SSL=true` e `DB_SSL_CA_FILE=ca.pem`) e rode `npm run db:setup:nuvem`.

> Redes que bloqueiam portas não padrão (ex.: laboratórios) impedem a conexão direta ao Aiven; o `db:init` no build contorna isso.

## Fluxo Git

Commits no padrão *Conventional Commits*, uma branch por feature, integradas em `develop` e promovidas para `main`:

| Branch | Conteúdo |
|---|---|
| `main` | versão estável consolidada |
| `develop` | integração e testes |
| `feat/database-schema` | `schema.sql`, índices, constraints, `seed.sql` |
| `feat/visual-identity-ui` | design system, paleta, tipografia, logotipo SVG, layout base |
| `feat/auth-and-rbac` | login JWT, bcrypt, RBAC, usuários (RF01–RF03) |
| `feat/catalog-suppliers` | categorias, fornecedores, produtos (RF04–RF09, RF12) |
| `feat/inventory-movements` | entradas/saídas transacionais (RF13–RF20) |
| `feat/dashboard-reports` | dashboard, alertas, perdas, histórico, relatórios (RF10, RF11, RF21, RF22) |
