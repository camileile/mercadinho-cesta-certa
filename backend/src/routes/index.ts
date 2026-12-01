import { Router } from 'express';
import { authRoutes, usuarioRoutes } from './auth.routes';

export const routes = Router();

routes.get('/health', (_req, res) => {
  res.json({ status: 'ok', app: 'Mercadinho Cesta Certa API', time: new Date().toISOString() });
});

routes.use('/auth', authRoutes);
routes.use('/usuarios', usuarioRoutes);
