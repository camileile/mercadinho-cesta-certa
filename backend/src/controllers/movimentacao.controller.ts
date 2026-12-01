import type { Request, Response } from 'express';
import { entradaSchema, saidaSchema } from '../schemas/movimentacao.schema';
import { movimentacaoService } from '../services/movimentacao.service';
import { idParam } from '../utils/http';

const limit = (req: Request) => Math.min(Math.max(Number(req.query.limit) || 20, 1), 200);

export const movimentacaoController = {
  criarEntrada: async (req: Request, res: Response) => {
    const d = entradaSchema.parse(req.body);
    res.status(201).json(await movimentacaoService.registrarEntrada(d, req.user!.id_usuario));
  },
  listarEntradas: async (req: Request, res: Response) => {
    res.json(await movimentacaoService.listarEntradas(limit(req)));
  },
  getEntrada: async (req: Request, res: Response) => {
    res.json(await movimentacaoService.getEntrada(idParam(req)));
  },
  criarSaida: async (req: Request, res: Response) => {
    const d = saidaSchema.parse(req.body);
    res.status(201).json(await movimentacaoService.registrarSaida(d, req.user!.id_usuario));
  },
  listarSaidas: async (req: Request, res: Response) => {
    res.json(await movimentacaoService.listarSaidas(limit(req)));
  },
  getSaida: async (req: Request, res: Response) => {
    res.json(await movimentacaoService.getSaida(idParam(req)));
  },
};
