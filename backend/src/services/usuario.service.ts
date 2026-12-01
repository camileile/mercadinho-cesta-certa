import bcrypt from 'bcryptjs';
import { env } from '../config/env';
import { usuarioRepository } from '../repositories/usuario.repository';
import type { UsuarioCreate, UsuarioUpdate } from '../schemas/usuario.schema';
import { AppError, notFound } from '../utils/AppError';

export const usuarioService = {
  list: (busca?: string) => usuarioRepository.list(busca),

  async get(id: number) {
    const u = await usuarioRepository.findById(id);
    if (!u) throw notFound('Usuário');
    return u;
  },

  /** RF01 — senha nunca é armazenada em texto puro (RNF01). */
  async create(d: UsuarioCreate) {
    if (await usuarioRepository.findByEmail(d.email)) throw new AppError('Já existe um usuário com este e-mail.', 409);
    const senha_hash = await bcrypt.hash(d.senha, env.BCRYPT_ROUNDS);
    const id = await usuarioRepository.create({ nome: d.nome, email: d.email, perfil: d.perfil, senha_hash });
    return usuarioRepository.findById(id);
  },

  async update(id: number, d: UsuarioUpdate, solicitanteId: number) {
    const atual = await this.get(id);
    const outro = await usuarioRepository.findByEmail(d.email);
    if (outro && outro.id_usuario !== id) throw new AppError('Já existe um usuário com este e-mail.', 409);
    if (id === solicitanteId && atual.perfil === 'ADMIN' && d.perfil !== 'ADMIN') {
      throw new AppError('Você não pode remover o seu próprio perfil de administrador.', 422);
    }
    const senha_hash = d.senha ? await bcrypt.hash(d.senha, env.BCRYPT_ROUNDS) : undefined;
    await usuarioRepository.update(id, { nome: d.nome, email: d.email, perfil: d.perfil, senha_hash });
    return usuarioRepository.findById(id);
  },

  /** RF03 — exclusão lógica; histórico em entrada/saida permanece intacto. */
  async setAtivo(id: number, ativo: number, solicitanteId: number) {
    const u = await this.get(id);
    if (!ativo && id === solicitanteId) throw new AppError('Você não pode inativar o próprio usuário.', 422);
    if (!ativo && u.perfil === 'ADMIN' && u.ativo === 1 && (await usuarioRepository.countAdminsAtivos()) <= 1) {
      throw new AppError('É necessário manter ao menos um administrador ativo.', 422);
    }
    await usuarioRepository.setAtivo(id, ativo);
    return usuarioRepository.findById(id);
  },
};
