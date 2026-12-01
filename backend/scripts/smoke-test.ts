/**
 * Teste de integração ponta a ponta da API (requer API rodando + banco populado com seed.sql).
 * Uso: npm run db:setup && (npm run dev em outro terminal) && npm run test:smoke
 * Variável opcional: API_URL (padrão http://localhost:3333/api)
 */
const API = process.env.API_URL ?? 'http://localhost:3333/api';
let ok = 0;
let falhas = 0;

async function call(method: string, path: string, token?: string, body?: unknown) {
  const res = await fetch(API + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => null);
  return { status: res.status, data };
}

function check(nome: string, cond: boolean, extra?: unknown) {
  if (cond) {
    ok++;
    console.log(`  ✔ ${nome}`);
  } else {
    falhas++;
    console.log(`  ✖ ${nome}`, extra !== undefined ? JSON.stringify(extra).slice(0, 300) : '');
  }
}

const estoque = async (token: string, id: number) => Number((await call('GET', `/produtos/${id}`, token)).data.estoque_atual);

async function main() {
  console.log(`\n🧺 Smoke test — ${API}\n`);

  console.log('Saúde');
  check('GET /health', (await call('GET', '/health')).status === 200);

  console.log('RF02 — Autenticação');
  const admin = await call('POST', '/auth/login', undefined, { email: 'admin@cestacerta.com.br', senha: 'Admin@123' });
  check('login ADMIN válido', admin.status === 200 && !!admin.data.token, admin);
  const A = admin.data.token as string;
  const func = await call('POST', '/auth/login', undefined, { email: 'funcionario@cestacerta.com.br', senha: 'Func@123' });
  check('login FUNCIONARIO válido', func.status === 200);
  const F = func.data.token as string;
  check('senha errada → 401', (await call('POST', '/auth/login', undefined, { email: 'admin@cestacerta.com.br', senha: 'xxxxxx1' })).status === 401);
  check('usuário inativo → 403', (await call('POST', '/auth/login', undefined, { email: 'carlos@cestacerta.com.br', senha: 'Func@123' })).status === 403);
  check('sem token → 401', (await call('GET', '/produtos')).status === 401);

  console.log('RF02 — RBAC');
  check('FUNCIONARIO não lista usuários (403)', (await call('GET', '/usuarios', F)).status === 403);
  check('FUNCIONARIO não cria categoria (403)', (await call('POST', '/categorias', F, { nome: 'X' })).status === 403);
  check('FUNCIONARIO não acessa relatórios (403)', (await call('GET', '/relatorios/estoque', F)).status === 403);
  check('FUNCIONARIO consulta estoque (200)', (await call('GET', '/produtos', F)).status === 200);
  check('FUNCIONARIO vê dashboard (200)', (await call('GET', '/dashboard', F)).status === 200);

  console.log('RF01/RF03 — Usuários');
  const email = `teste.${Date.now()}@cestacerta.com.br`;
  const novo = await call('POST', '/usuarios', A, { nome: 'Teste Automatizado', email, senha: 'Teste123', perfil: 'FUNCIONARIO' });
  check('cria usuário (201, ativo=1, sem senha_hash na resposta)', novo.status === 201 && novo.data.ativo === 1 && !('senha_hash' in novo.data), novo);
  check('e-mail duplicado → 409', (await call('POST', '/usuarios', A, { nome: 'Dup', email, senha: 'Teste123', perfil: 'ADMIN' })).status === 409);
  await call('PATCH', `/usuarios/${novo.data.id_usuario}/status`, A, { ativo: 0 });
  check('usuário inativado não faz login', (await call('POST', '/auth/login', undefined, { email, senha: 'Teste123' })).status === 403);
  check('admin não inativa a si mesmo (422)', (await call('PATCH', '/usuarios/1/status', A, { ativo: 0 })).status === 422);

  console.log('RF10 — Alertas (seed)');
  const dash = await call('GET', '/dashboard', A);
  check('seed gera 11 itens críticos', dash.data.kpis.itens_criticos === 11, dash.data.kpis);
  check('RF11 — perdas por vencimento listadas', dash.data.perdas_vencimento.length > 0);

  console.log('RF04–RF08, RF12 — Cadastros');
  check('categoria com nome duplicado → 409', (await call('POST', '/categorias', A, { nome: 'Bebidas' })).status === 409);
  const prodCatInativa = await call('POST', '/produtos', A, {
    id_categoria: 8, nome: 'Petisco', codigo_barras: '7890000000001', unidade_medida: 'UN', estoque_minimo: 1,
  });
  check('produto em categoria inativa → 422', prodCatInativa.status === 422, prodCatInativa);
  check('código de barras duplicado → 409', (await call('POST', '/produtos', A, {
    id_categoria: 1, nome: 'Dup', codigo_barras: '2000000000015', unidade_medida: 'KG',
  })).status === 409);
  check('CNPJ inválido → 422', (await call('POST', '/fornecedores', A, { razao_social: 'Teste Ltda', nome_fantasia: 'Teste', cnpj: '11111111111111' })).status === 422);
  check('CNPJ duplicado → 409', (await call('POST', '/fornecedores', A, { razao_social: 'Teste Ltda', nome_fantasia: 'Teste', cnpj: '11.222.333/0001-81' })).status === 409);
  check('busca por código de barras', (await call('GET', '/produtos/codigo/7891000100103', F)).data?.nome?.startsWith('Leite'));

  console.log('RF13–RF15 — Entrada');
  check('fornecedor inativo bloqueado → 422', (await call('POST', '/entradas', F, {
    id_fornecedor: 5, itens: [{ id_produto: 23, quantidade: 1, valor_unitario: 1 }],
  })).status === 422);
  check('produto inativo bloqueado → 422', (await call('POST', '/entradas', F, {
    id_fornecedor: 1, itens: [{ id_produto: 30, quantidade: 1, valor_unitario: 1 }],
  })).status === 422);
  const tomateAntes = await estoque(A, 2);
  const leiteAntes = await estoque(A, 5);
  const ent = await call('POST', '/entradas', F, {
    id_fornecedor: 1, numero_documento: 'NF-TESTE-1', observacao: 'Entrega parcial (teste)',
    itens: [{ id_produto: 2, quantidade: 20.5, valor_unitario: 5.5 }, { id_produto: 5, quantidade: 12, valor_unitario: 4.4 }],
  });
  check('entrada com 2 itens criada (201)', ent.status === 201 && ent.data.itens.length === 2, ent);
  check('saldo somado (tomate +20.5)', (await estoque(A, 2)) === Math.round((tomateAntes + 20.5) * 1000) / 1000);
  check('saldo somado (leite +12)', (await estoque(A, 5)) === leiteAntes + 12);

  console.log('RF16–RF20 — Saída');
  const presunto = await estoque(A, 28);
  const arroz = await estoque(A, 9);
  const insuf = await call('POST', '/saidas', F, {
    motivo: 'VENDA',
    itens: [{ id_produto: 9, quantidade: 1 }, { id_produto: 28, quantidade: presunto + 10 }],
  });
  check('quantidade > estoque_atual → 422 "Estoque insuficiente"', insuf.status === 422 && /insuficiente/i.test(insuf.data.message), insuf);
  check('RNF04 — nada gravado (arroz inalterado)', (await estoque(A, 9)) === arroz);
  check('motivo inválido → 422', (await call('POST', '/saidas', F, { motivo: 'ROUBO', itens: [{ id_produto: 9, quantidade: 1 }] })).status === 422);
  check('sem itens → 422', (await call('POST', '/saidas', F, { motivo: 'VENDA', itens: [] })).status === 422);
  const okSaida = await call('POST', '/saidas', F, {
    motivo: 'VENCIMENTO', observacao: 'teste',
    itens: [{ id_produto: 9, quantidade: 2 }, { id_produto: 9, quantidade: 1 }],
  });
  check('saída válida (201)', okSaida.status === 201, okSaida);
  check('saldo subtraído (arroz −3)', (await estoque(A, 9)) === arroz - 3);
  const zerar = await call('POST', '/saidas', F, { motivo: 'VENDA', itens: [{ id_produto: 9, quantidade: arroz - 3 }] });
  check('baixa exata até zero permitida', zerar.status === 201 && (await estoque(A, 9)) === 0, zerar);
  check('sem saldo → 422', (await call('POST', '/saidas', F, { motivo: 'VENDA', itens: [{ id_produto: 9, quantidade: 0.001 }] })).status === 422);

  console.log('RF21 — Histórico');
  const hv = await call('GET', '/historico?motivo=VENCIMENTO', F);
  check('filtro motivo → somente saídas VENCIMENTO', hv.status === 200 && hv.data.length > 0 && hv.data.every((m: { motivo: string }) => m.motivo === 'VENCIMENTO'));
  const hf = await call('GET', '/historico?id_fornecedor=1', F);
  check('filtro fornecedor → somente entradas', hf.data.length > 0 && hf.data.every((m: { tipo: string }) => m.tipo === 'ENTRADA'));
  const hd = await call('GET', '/historico?numero_documento=NF-TESTE-1', F);
  check('filtro nº documento', hd.data.length === 2);
  check('período inválido → 422', (await call('GET', '/historico?data_inicio=2026-12-10&data_fim=2026-12-01', F)).status === 422);

  console.log('RF22 — Relatórios');
  const comp = await call('GET', '/relatorios/compras-fornecedor', A);
  check('compras por fornecedor com SUM(qtd × valor)', comp.status === 200 && comp.data.length > 0 && Number(comp.data[0].custo_total) > 0);
  const sm = await call('GET', '/relatorios/saidas-motivo', A);
  check('saídas por motivo (3 motivos)', sm.data.resumo.length === 3, sm.data.resumo);
  const pe = await call('GET', '/relatorios/estoque?criticos=1', A);
  check('posição de estoque — críticos', pe.status === 200 && pe.data.every((r: { critico: number }) => r.critico === 1));

  console.log(`\nResultado: ${ok} ok, ${falhas} falha(s)\n`);
  process.exit(falhas ? 1 : 0);
}

main().catch((e) => {
  console.error('Erro ao executar o smoke test:', e.message);
  process.exit(1);
});
