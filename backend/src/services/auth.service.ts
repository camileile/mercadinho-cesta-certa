import bcrypt from 'bcryptjs';
import jwt, { type SignOptions } from 'jsonwebtoken';
import { env } from '../config/env';
import { usuarioRepository } from '../repositories/usuario.repository';
import { AppError } from '../utils/AppError';

// Hash fictício para equalizar o tempo de resposta quando o e-mail não existe (evita enumeração).
const DUMMY_HASH = bcrypt.hashSync('cesta-certa-dummy-password', 10);

export const authService = {
  /** RF02 — valida email + senha (bcrypt) + ativo = 1 e emite o JWT. */
  async login(email: string, senha: string) {
    const user = await usuarioRepository.findByEmail(email);
    const ok = await bcrypt.compare(senha, user?.senha_hash ?? DUMMY_HASH);
    if (!user || !ok) throw new AppError('E-mail ou senha incorretos.', 401);
    if (user.ativo !== 1) throw new AppError('Usuário inativo. Procure o administrador.', 403);

    const token = jwt.sign({ perfil: user.perfil }, env.JWT_SECRET, {
      subject: String(user.id_usuario),
      expiresIn: env.JWT_EXPIRES_IN as SignOptions['expiresIn'],
    });
    return {
      token,
      usuario: { id_usuario: user.id_usuario, nome: user.nome, email: user.email, perfil: user.perfil },
    };
  },
};
