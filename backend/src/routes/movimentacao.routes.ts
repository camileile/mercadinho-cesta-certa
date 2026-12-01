import { Router } from 'express';
import { movimentacaoController as c } from '../controllers/movimentacao.controller';
import { authenticate } from '../middlewares/auth';

/** Entradas e saídas: liberadas para ADMIN e FUNCIONARIO (operação diária — RF02). */
export const entradaRoutes = Router();
entradaRoutes.use(authenticate);
entradaRoutes.get('/', c.listarEntradas);
entradaRoutes.get('/:id', c.getEntrada);
entradaRoutes.post('/', c.criarEntrada);

export const saidaRoutes = Router();
saidaRoutes.use(authenticate);
saidaRoutes.get('/', c.listarSaidas);
saidaRoutes.get('/:id', c.getSaida);
saidaRoutes.post('/', c.criarSaida);
