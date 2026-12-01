import type { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';
import { AppError } from '../utils/AppError';

const mysqlMessages: Record<string, [number, string]> = {
  ER_DUP_ENTRY: [409, 'Registro duplicado: já existe um cadastro com este valor único.'],
  ER_NO_REFERENCED_ROW_2: [422, 'Referência inválida: o registro relacionado não existe.'],
  ER_ROW_IS_REFERENCED_2: [409, 'Registro possui histórico vinculado e não pode ser excluído. Use a inativação.'],
  ER_CHECK_CONSTRAINT_VIOLATED: [422, 'Operação viola uma regra de integridade do estoque.'],
};

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (err instanceof AppError) {
    return res.status(err.status).json({ message: err.message, details: err.details });
  }
  if (err instanceof ZodError) {
    const issues = err.issues.map((i) => ({ campo: i.path.join('.'), mensagem: i.message }));
    return res.status(422).json({ message: issues[0]?.mensagem ?? 'Dados inválidos.', details: issues });
  }
  const code = (err as { code?: string })?.code;
  if (code && mysqlMessages[code]) {
    const [status, message] = mysqlMessages[code];
    return res.status(status).json({ message });
  }
  if (code === 'ECONNREFUSED' || code === 'ER_ACCESS_DENIED_ERROR' || code === 'ER_BAD_DB_ERROR') {
    console.error('[db]', err);
    return res.status(503).json({ message: 'Banco de dados indisponível. Verifique a configuração do MySQL.' });
  }
  console.error('[erro não tratado]', err);
  return res.status(500).json({ message: 'Erro interno do servidor.' });
}
