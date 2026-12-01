import { Router } from 'express';
import { relatorioController as c } from '../controllers/relatorio.controller';
import { authenticate, authorize } from '../middlewares/auth';

/** Dashboard, alertas, perdas e histórico: todos os perfis (RF10, RF11, RF21). */
export const dashboardRoutes = Router();
dashboardRoutes.use(authenticate);
dashboardRoutes.get('/', c.dashboard);
dashboardRoutes.get('/alertas', c.alertas);
dashboardRoutes.get('/perdas-vencimento', c.perdasVencimento);

export const historicoRoutes = Router();
historicoRoutes.use(authenticate);
historicoRoutes.get('/', c.historico);

/** RF22 — relatórios gerenciais: exclusivos do ADMIN. */
export const relatorioRoutes = Router();
relatorioRoutes.use(authenticate, authorize('ADMIN'));
relatorioRoutes.get('/estoque', c.posicaoEstoque);
relatorioRoutes.get('/compras-fornecedor', c.compras);
relatorioRoutes.get('/saidas-motivo', c.saidas);
