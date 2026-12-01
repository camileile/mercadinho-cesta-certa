import { Router } from 'express';
import { authRoutes, usuarioRoutes } from './auth.routes';
import { categoriaRoutes, fornecedorRoutes, produtoRoutes } from './catalogo.routes';
import { entradaRoutes, saidaRoutes } from './movimentacao.routes';
import { dashboardRoutes, historicoRoutes, relatorioRoutes } from './relatorio.routes';

export const routes = Router();

routes.get('/health', (_req, res) => {
  res.json({ status: 'ok', app: 'Mercadinho Cesta Certa API', time: new Date().toISOString() });
});

routes.use('/auth', authRoutes);
routes.use('/usuarios', usuarioRoutes);
routes.use('/categorias', categoriaRoutes);
routes.use('/fornecedores', fornecedorRoutes);
routes.use('/produtos', produtoRoutes);
routes.use('/entradas', entradaRoutes);
routes.use('/saidas', saidaRoutes);
routes.use('/dashboard', dashboardRoutes);
routes.use('/historico', historicoRoutes);
routes.use('/relatorios', relatorioRoutes);
