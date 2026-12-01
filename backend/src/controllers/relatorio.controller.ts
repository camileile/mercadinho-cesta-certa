import type { Request, Response } from 'express';
import { historicoSchema, periodoSchema } from '../schemas/relatorio.schema';
import { relatorioService } from '../services/relatorio.service';

export const relatorioController = {
  dashboard: async (_req: Request, res: Response) => {
    res.json(await relatorioService.dashboard());
  },
  alertas: async (_req: Request, res: Response) => {
    res.json(await relatorioService.alertas());
  },
  perdasVencimento: async (req: Request, res: Response) => {
    res.json(await relatorioService.perdasVencimento(periodoSchema.parse(req.query)));
  },
  historico: async (req: Request, res: Response) => {
    res.json(await relatorioService.historico(historicoSchema.parse(req.query)));
  },
  posicaoEstoque: async (req: Request, res: Response) => {
    res.json(await relatorioService.posicaoEstoque(req.query.criticos === '1'));
  },
  compras: async (req: Request, res: Response) => {
    res.json(await relatorioService.comprasPorFornecedor(periodoSchema.parse(req.query)));
  },
  saidas: async (req: Request, res: Response) => {
    res.json(await relatorioService.saidasPorMotivo(periodoSchema.parse(req.query)));
  },
};
