import { Router } from 'express';
import { pool } from '../config/database';
import { authRoutes, usuarioRoutes } from './auth.routes';
import { categoriaRoutes, fornecedorRoutes, produtoRoutes } from './catalogo.routes';
import { entradaRoutes, saidaRoutes } from './movimentacao.routes';
import { dashboardRoutes, historicoRoutes, relatorioRoutes } from './relatorio.routes';

export const routes = Router();

/** Saúde da API e do banco (útil para conferir o deploy). */
routes.get('/health', async (_req, res) => {
  const inicio = Date.now();
  let banco: 'ok' | 'indisponivel' = 'ok';
  try {
    await pool.query('SELECT 1');
  } catch (e) {
    banco = 'indisponivel';
    console.error('[health] banco indisponível:', (e as Error).message);
  }
  res.status(banco === 'ok' ? 200 : 503).json({
    status: banco === 'ok' ? 'ok' : 'degradado',
    app: 'Mercadinho Cesta Certa API',
    banco,
    latencia_ms: Date.now() - inicio,
    time: new Date().toISOString(),
  });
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
