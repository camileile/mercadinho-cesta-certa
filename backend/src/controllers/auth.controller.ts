import type { Request, Response } from 'express';
import { loginSchema } from '../schemas/usuario.schema';
import { authService } from '../services/auth.service';

export const authController = {
  async login(req: Request, res: Response) {
    const { email, senha } = loginSchema.parse(req.body);
    res.json(await authService.login(email, senha));
  },

  me(req: Request, res: Response) {
    res.json({ usuario: req.user });
  },
};
