import { z } from 'zod';

const data = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Data deve estar no formato AAAA-MM-DD.')
  .optional()
  .or(z.literal('').transform(() => undefined));

const idOpt = z.coerce.number().int().positive().optional().or(z.literal('').transform(() => undefined));
const txtOpt = z.string().trim().max(60).optional().transform((v) => v || undefined);

export const periodoSchema = z
  .object({ data_inicio: data, data_fim: data })
  .refine((p) => !p.data_inicio || !p.data_fim || p.data_inicio <= p.data_fim, {
    message: 'A data inicial deve ser anterior ou igual à data final.',
    path: ['data_inicio'],
  });

export const historicoSchema = z
  .object({
    data_inicio: data,
    data_fim: data,
    tipo: z.enum(['ENTRADA', 'SAIDA']).optional().or(z.literal('').transform(() => undefined)),
    id_produto: idOpt,
    codigo_barras: z.string().regex(/^\d{1,14}$/, 'Código de barras inválido.').optional().or(z.literal('').transform(() => undefined)),
    id_fornecedor: idOpt,
    numero_documento: txtOpt,
    motivo: z.enum(['VENDA', 'AVARIA', 'VENCIMENTO']).optional().or(z.literal('').transform(() => undefined)),
    id_usuario: idOpt,
    limit: z.coerce.number().int().positive().max(5000).optional(),
  })
  .refine((p) => !p.data_inicio || !p.data_fim || p.data_inicio <= p.data_fim, {
    message: 'A data inicial deve ser anterior ou igual à data final.',
    path: ['data_inicio'],
  });
