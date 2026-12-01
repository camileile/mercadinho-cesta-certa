import type { Request } from 'express';
import { z } from 'zod';
import { AppError } from './AppError';

/** Lê e valida o parâmetro :id da rota. */
export const idParam = (req: Request, name = 'id') => {
  const id = Number(req.params[name]);
  if (!Number.isInteger(id) || id <= 0) throw new AppError('Identificador inválido.', 400);
  return id;
};

/** Esquema para PATCH /:id/status */
export const statusSchema = z.object({ ativo: z.union([z.boolean(), z.literal(0), z.literal(1)]).transform((v) => (v ? 1 : 0)) });

/** Converte string vazia em undefined (campos opcionais de formulário). */
export const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Máximo de ${max} caracteres.`)
    .optional()
    .nullable()
    .transform((v) => (v ? v : null));
