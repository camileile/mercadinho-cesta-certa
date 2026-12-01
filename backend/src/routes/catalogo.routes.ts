import { Router } from 'express';
import { categoriaController, fornecedorController, produtoController } from '../controllers/catalogo.controller';
import { authenticate, authorize } from '../middlewares/auth';

const admin = authorize('ADMIN');

/** Leitura liberada para todos os perfis autenticados; escrita exclusiva do ADMIN (RF02). */
export const categoriaRoutes = Router();
categoriaRoutes.use(authenticate);
categoriaRoutes.get('/', categoriaController.list);
categoriaRoutes.get('/:id', categoriaController.get);
categoriaRoutes.post('/', admin, categoriaController.create);
categoriaRoutes.put('/:id', admin, categoriaController.update);
categoriaRoutes.patch('/:id/status', admin, categoriaController.setStatus);

export const fornecedorRoutes = Router();
fornecedorRoutes.use(authenticate);
fornecedorRoutes.get('/', fornecedorController.list);
fornecedorRoutes.get('/:id', fornecedorController.get);
fornecedorRoutes.post('/', admin, fornecedorController.create);
fornecedorRoutes.put('/:id', admin, fornecedorController.update);
fornecedorRoutes.patch('/:id/status', admin, fornecedorController.setStatus);

export const produtoRoutes = Router();
produtoRoutes.use(authenticate);
produtoRoutes.get('/', produtoController.list);
produtoRoutes.get('/codigo/:codigo', produtoController.getByCodigo);
produtoRoutes.get('/:id', produtoController.get);
produtoRoutes.post('/', admin, produtoController.create);
produtoRoutes.put('/:id', admin, produtoController.update);
produtoRoutes.patch('/:id/status', admin, produtoController.setStatus);
