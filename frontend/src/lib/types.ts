export type Perfil = 'ADMIN' | 'FUNCIONARIO';
export type Unidade = 'UN' | 'KG' | 'CX' | 'LT' | 'PCT';
export type Motivo = 'VENDA' | 'AVARIA' | 'VENCIMENTO';

export interface Usuario {
  id_usuario: number;
  nome: string;
  email: string;
  perfil: Perfil;
  ativo: number;
  data_cadastro: string;
  total_entradas?: number;
  total_saidas?: number;
}

export interface Categoria {
  id_categoria: number;
  nome: string;
  descricao: string | null;
  ativo: number;
  total_produtos?: number;
}

export interface Fornecedor {
  id_fornecedor: number;
  razao_social: string;
  nome_fantasia: string;
  cnpj: string;
  telefone: string | null;
  email: string | null;
  endereco: string | null;
  ativo: number;
}

export interface Produto {
  id_produto: number;
  id_categoria: number;
  categoria_nome?: string;
  categoria_ativa?: number;
  nome: string;
  descricao: string | null;
  codigo_barras: string;
  unidade_medida: Unidade;
  estoque_atual: number;
  estoque_minimo: number;
  ativo: number;
  data_cadastro: string;
}

export const UNIDADES: { value: Unidade; label: string }[] = [
  { value: 'UN', label: 'UN — Unidade' },
  { value: 'KG', label: 'KG — Quilograma' },
  { value: 'CX', label: 'CX — Caixa' },
  { value: 'LT', label: 'LT — Litro' },
  { value: 'PCT', label: 'PCT — Pacote' },
];
