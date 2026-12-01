import { execute, query } from '../config/database';
import type { Perfil } from '../middlewares/auth';

export interface UsuarioRow {
  id_usuario: number;
  nome: string;
  email: string;
  senha_hash: string;
  perfil: Perfil;
  ativo: number;
  data_cadastro: Date;
}

const PUBLIC_COLS = 'id_usuario, nome, email, perfil, ativo, data_cadastro';

export const usuarioRepository = {
  findByEmail: async (email: string) =>
    (await query<UsuarioRow>('SELECT * FROM usuario WHERE email = ?', [email]))[0],

  findById: async (id: number) =>
    (await query<Omit<UsuarioRow, 'senha_hash'>>(`SELECT ${PUBLIC_COLS} FROM usuario WHERE id_usuario = ?`, [id]))[0],

  list: (busca?: string) =>
    query<Omit<UsuarioRow, 'senha_hash'>>(
      `SELECT ${PUBLIC_COLS},
              (SELECT COUNT(*) FROM entrada e WHERE e.id_usuario = u.id_usuario) AS total_entradas,
              (SELECT COUNT(*) FROM saida s   WHERE s.id_usuario = u.id_usuario) AS total_saidas
         FROM usuario u
        WHERE (? IS NULL OR u.nome LIKE ? OR u.email LIKE ?)
        ORDER BY u.ativo DESC, u.nome`,
      [busca ?? null, `%${busca ?? ''}%`, `%${busca ?? ''}%`],
    ),

  create: async (d: { nome: string; email: string; senha_hash: string; perfil: Perfil }) =>
    (await execute('INSERT INTO usuario (nome, email, senha_hash, perfil, ativo) VALUES (?, ?, ?, ?, 1)', [
      d.nome,
      d.email,
      d.senha_hash,
      d.perfil,
    ])).insertId,

  update: (id: number, d: { nome: string; email: string; perfil: Perfil; senha_hash?: string }) =>
    d.senha_hash
      ? execute('UPDATE usuario SET nome = ?, email = ?, perfil = ?, senha_hash = ? WHERE id_usuario = ?', [
          d.nome,
          d.email,
          d.perfil,
          d.senha_hash,
          id,
        ])
      : execute('UPDATE usuario SET nome = ?, email = ?, perfil = ? WHERE id_usuario = ?', [d.nome, d.email, d.perfil, id]),

  setAtivo: (id: number, ativo: number) => execute('UPDATE usuario SET ativo = ? WHERE id_usuario = ?', [ativo, id]),

  countAdminsAtivos: async () =>
    Number((await query<{ n: number }>("SELECT COUNT(*) AS n FROM usuario WHERE perfil = 'ADMIN' AND ativo = 1"))[0].n),
};
