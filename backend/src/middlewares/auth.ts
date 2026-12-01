import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { query } from '../config/database';
import { AppError } from '../utils/AppError';

export type Perfil = 'ADMIN' | 'FUNCIONARIO';

export interface AuthUser {
  id_usuario: number;
  nome: string;
  email: string;
  perfil: Perfil;
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

/** RNF01 — Exige JWT válido e usuário ainda ativo (ativo = 1). */
export async function authenticate(req: Request, _res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) throw new AppError('Sessão não informada. Faça login.', 401);

  let payload: { sub: string };
  try {
    payload = jwt.verify(header.slice(7), env.JWT_SECRET) as { sub: string };
  } catch {
    throw new AppError('Sessão expirada ou inválida. Faça login novamente.', 401);
  }

  // Revalida no banco: um usuário inativado perde o acesso imediatamente (RF03).
  const [user] = await query<AuthUser & { ativo: number }>(
    'SELECT id_usuario, nome, email, perfil, ativo FROM usuario WHERE id_usuario = ?',
    [Number(payload.sub)],
  );
  if (!user || user.ativo !== 1) throw new AppError('Usuário inativo ou inexistente.', 401);

  req.user = { id_usuario: user.id_usuario, nome: user.nome, email: user.email, perfil: user.perfil };
  next();
}

/** RF02 — RBAC: restringe a rota aos perfis informados. */
export const authorize =
  (...perfis: Perfil[]) =>
  (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) throw new AppError('Não autenticado.', 401);
    if (!perfis.includes(req.user.perfil)) {
      throw new AppError('Acesso negado: seu perfil não tem permissão para esta operação.', 403);
    }
    next();
  };
