import { z } from 'zod';
import { optionalText } from '../utils/http';

const quantidade = z.coerce
  .number({ invalid_type_error: 'Quantidade deve ser numérica.' })
  .positive('A quantidade deve ser maior que zero.')
  .max(9999999.999, 'Quantidade acima do limite.')
  .transform((v) => Math.round(v * 1000) / 1000);

const idProduto = z.coerce.number().int().positive('Produto inválido.');

/** RF13 + RF14 */
export const entradaSchema = z.object({
  id_fornecedor: z.coerce.number({ invalid_type_error: 'Selecione o fornecedor.' }).int().positive('Selecione o fornecedor.'),
  numero_documento: optionalText(50),
  observacao: optionalText(255),
  itens: z
    .array(
      z.object({
        id_produto: idProduto,
        quantidade,
        valor_unitario: z.coerce
          .number({ invalid_type_error: 'Valor unitário deve ser numérico.' })
          .min(0, 'O valor unitário não pode ser negativo.')
          .max(99999999.99)
          .transform((v) => Math.round(v * 100) / 100),
      }),
    )
    .min(1, 'Adicione ao menos um item à entrada.')
    .max(200, 'Máximo de 200 itens por entrada.'),
});
export type EntradaInput = z.infer<typeof entradaSchema>;

/** RF16 + RF17 + RF18 */
export const saidaSchema = z.object({
  motivo: z.enum(['VENDA', 'AVARIA', 'VENCIMENTO'], {
    errorMap: () => ({ message: 'Selecione o motivo da saída: VENDA, AVARIA ou VENCIMENTO.' }),
  }),
  observacao: optionalText(255),
  itens: z
    .array(z.object({ id_produto: idProduto, quantidade }))
    .min(1, 'Adicione ao menos um item à saída.')
    .max(200, 'Máximo de 200 itens por saída.'),
});
export type SaidaInput = z.infer<typeof saidaSchema>;
