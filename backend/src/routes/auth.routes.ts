import { Router } from 'express';
import { authController } from '../controllers/auth.controller';
import { usuarioController } from '../controllers/usuario.controller';
import { authenticate, authorize } from '../middlewares/auth';

export const authRoutes = Router();
authRoutes.post('/login', authController.login);
authRoutes.get('/me', authenticate, authController.me);

/** RF01–RF03 — gestão de usuários: exclusiva do ADMIN. */
export const usuarioRoutes = Router();
usuarioRoutes.use(authenticate, authorize('ADMIN'));
usuarioRoutes.get('/', usuarioController.list);
usuarioRoutes.get('/:id', usuarioController.get);
usuarioRoutes.post('/', usuarioController.create);
usuarioRoutes.put('/:id', usuarioController.update);
usuarioRoutes.patch('/:id/status', usuarioController.setStatus);
