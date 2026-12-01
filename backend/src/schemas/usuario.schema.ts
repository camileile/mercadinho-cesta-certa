import { z } from 'zod';

const senha = z
  .string()
  .min(8, 'A senha deve ter ao menos 8 caracteres.')
  .max(72, 'A senha deve ter no máximo 72 caracteres.')
  .regex(/[A-Za-z]/, 'A senha deve conter letras.')
  .regex(/\d/, 'A senha deve conter números.');

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('E-mail inválido.'),
  senha: z.string().min(1, 'Informe a senha.'),
});

export const usuarioCreateSchema = z.object({
  nome: z.string().trim().min(3, 'Informe o nome completo.').max(100),
  email: z.string().trim().toLowerCase().email('E-mail inválido.').max(150),
  senha,
  perfil: z.enum(['ADMIN', 'FUNCIONARIO'], { message: 'Perfil deve ser ADMIN ou FUNCIONARIO.' }),
});

export const usuarioUpdateSchema = z.object({
  nome: z.string().trim().min(3).max(100),
  email: z.string().trim().toLowerCase().email('E-mail inválido.').max(150),
  perfil: z.enum(['ADMIN', 'FUNCIONARIO']),
  senha: senha.optional().or(z.literal('').transform(() => undefined)),
});

export type UsuarioCreate = z.infer<typeof usuarioCreateSchema>;
export type UsuarioUpdate = z.infer<typeof usuarioUpdateSchema>;
