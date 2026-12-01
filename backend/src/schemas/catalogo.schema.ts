import { z } from 'zod';
import { optionalText } from '../utils/http';
import { isValidCnpj, onlyDigits } from '../utils/validators';

/* ------------------------------------------------------------ categoria */
export const categoriaSchema = z.object({
  nome: z.string().trim().min(2, 'Informe o nome da categoria.').max(80),
  descricao: optionalText(255),
});
export type CategoriaInput = z.infer<typeof categoriaSchema>;

/* ----------------------------------------------------------- fornecedor */
export const fornecedorSchema = z.object({
  razao_social: z.string().trim().min(3, 'Informe a razão social.').max(150),
  nome_fantasia: z.string().trim().min(2, 'Informe o nome fantasia.').max(150),
  cnpj: z
    .string()
    .transform(onlyDigits)
    .refine((v) => v.length === 14, 'CNPJ deve conter 14 dígitos.')
    .refine(isValidCnpj, 'CNPJ inválido (dígitos verificadores não conferem).'),
  telefone: optionalText(20),
  email: z
    .string()
    .trim()
    .max(150)
    .email('E-mail inválido.')
    .optional()
    .nullable()
    .or(z.literal('').transform(() => null))
    .transform((v) => v || null),
  endereco: optionalText(255),
});
export type FornecedorInput = z.infer<typeof fornecedorSchema>;

/* -------------------------------------------------------------- produto */
const qtd = (campo: string) =>
  z.coerce
    .number({ invalid_type_error: `${campo} deve ser numérico.` })
    .min(0, `${campo} não pode ser negativo.`)
    .max(9999999.999, `${campo} acima do limite.`);

export const produtoSchema = z.object({
  id_categoria: z.coerce.number().int().positive('Selecione a categoria.'),
  nome: z.string().trim().min(2, 'Informe o nome do produto.').max(120),
  descricao: optionalText(255),
  codigo_barras: z
    .string()
    .trim()
    .regex(/^\d{8,14}$/, 'Código de barras deve conter de 8 a 14 dígitos (EAN-8, EAN-13, DUN-14).'),
  unidade_medida: z.enum(['UN', 'KG', 'CX', 'LT', 'PCT'], { message: 'Unidade de medida inválida.' }),
  estoque_atual: qtd('Estoque inicial').default(0),
  estoque_minimo: qtd('Estoque mínimo').default(0),
});
export type ProdutoInput = z.infer<typeof produtoSchema>;
