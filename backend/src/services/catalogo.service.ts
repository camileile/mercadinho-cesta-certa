import { categoriaRepository } from '../repositories/categoria.repository';
import { fornecedorRepository } from '../repositories/fornecedor.repository';
import { produtoRepository, type ProdutoFiltro } from '../repositories/produto.repository';
import type { CategoriaInput, FornecedorInput, ProdutoInput } from '../schemas/catalogo.schema';
import { AppError, notFound } from '../utils/AppError';

/* =============================================================== categoria */
export const categoriaService = {
  list: (f: { busca?: string; ativo?: number }) => categoriaRepository.list(f),

  async get(id: number) {
    const c = await categoriaRepository.findById(id);
    if (!c) throw notFound('Categoria');
    return c;
  },

  /** RF04 — nome único. */
  async create(d: CategoriaInput) {
    if (await categoriaRepository.findByNome(d.nome)) throw new AppError('Já existe uma categoria com este nome.', 409);
    return categoriaRepository.findById(await categoriaRepository.create(d));
  },

  async update(id: number, d: CategoriaInput) {
    await this.get(id);
    const outra = await categoriaRepository.findByNome(d.nome);
    if (outra && outra.id_categoria !== id) throw new AppError('Já existe uma categoria com este nome.', 409);
    await categoriaRepository.update(id, d);
    return categoriaRepository.findById(id);
  },

  /** RF05 */
  async setAtivo(id: number, ativo: number) {
    await this.get(id);
    await categoriaRepository.setAtivo(id, ativo);
    return categoriaRepository.findById(id);
  },
};

/* ============================================================== fornecedor */
export const fornecedorService = {
  list: (f: { busca?: string; ativo?: number }) => fornecedorRepository.list(f),

  async get(id: number) {
    const f = await fornecedorRepository.findById(id);
    if (!f) throw notFound('Fornecedor');
    return f;
  },

  /** RF06 — CNPJ válido e único. */
  async create(d: FornecedorInput) {
    if (await fornecedorRepository.findByCnpj(d.cnpj)) throw new AppError('Já existe um fornecedor com este CNPJ.', 409);
    return fornecedorRepository.findById(await fornecedorRepository.create(d));
  },

  async update(id: number, d: FornecedorInput) {
    await this.get(id);
    const outro = await fornecedorRepository.findByCnpj(d.cnpj);
    if (outro && outro.id_fornecedor !== id) throw new AppError('Já existe um fornecedor com este CNPJ.', 409);
    await fornecedorRepository.update(id, d);
    return fornecedorRepository.findById(id);
  },

  /** RF07 */
  async setAtivo(id: number, ativo: number) {
    await this.get(id);
    await fornecedorRepository.setAtivo(id, ativo);
    return fornecedorRepository.findById(id);
  },
};

/* ================================================================= produto */
async function assertCategoriaAtiva(id_categoria: number) {
  const cat = await categoriaRepository.findById(id_categoria);
  if (!cat) throw new AppError('Categoria informada não existe.', 422);
  if (cat.ativo !== 1) throw new AppError(`A categoria "${cat.nome}" está inativa e não pode receber produtos.`, 422);
}

export const produtoService = {
  list: (f: ProdutoFiltro) => produtoRepository.list(f),

  async get(id: number) {
    const p = await produtoRepository.findById(id);
    if (!p) throw notFound('Produto');
    return p;
  },

  async getByCodigo(codigo: string) {
    const p = await produtoRepository.findByCodigo(codigo);
    if (!p) throw new AppError(`Nenhum produto com o código de barras ${codigo}.`, 404);
    return p;
  },

  /** RF08 — categoria ativa (RF05) e codigo_barras único. */
  async create(d: ProdutoInput) {
    await assertCategoriaAtiva(d.id_categoria);
    if (await produtoRepository.findByCodigo(d.codigo_barras))
      throw new AppError('Já existe um produto com este código de barras.', 409);
    return produtoRepository.findById(await produtoRepository.create(d));
  },

  async update(id: number, d: ProdutoInput) {
    const atual = await this.get(id);
    // Só exige categoria ativa se a categoria estiver sendo alterada.
    if (atual.id_categoria !== d.id_categoria) await assertCategoriaAtiva(d.id_categoria);
    const outro = await produtoRepository.findByCodigo(d.codigo_barras);
    if (outro && outro.id_produto !== id) throw new AppError('Já existe um produto com este código de barras.', 409);
    await produtoRepository.update(id, d);
    return produtoRepository.findById(id);
  },

  /** RF12 — exclusão lógica. */
  async setAtivo(id: number, ativo: number) {
    const p = await this.get(id);
    if (ativo === 1 && (p as unknown as { categoria_ativa: number }).categoria_ativa !== 1) {
      throw new AppError('Reative a categoria do produto antes de reativá-lo.', 422);
    }
    await produtoRepository.setAtivo(id, ativo);
    return produtoRepository.findById(id);
  },
};
