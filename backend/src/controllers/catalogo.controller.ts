import type { Request, Response } from 'express';
import { categoriaSchema, fornecedorSchema, produtoSchema } from '../schemas/catalogo.schema';
import { categoriaService, fornecedorService, produtoService } from '../services/catalogo.service';
import { idParam, statusSchema } from '../utils/http';

const ativoQuery = (v: unknown) => (v === '1' ? 1 : v === '0' ? 0 : undefined);
const str = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : undefined);

export const categoriaController = {
  list: async (req: Request, res: Response) => {
    res.json(await categoriaService.list({ busca: str(req.query.busca), ativo: ativoQuery(req.query.ativo) }));
  },
  get: async (req: Request, res: Response) => {
    res.json(await categoriaService.get(idParam(req)));
  },
  create: async (req: Request, res: Response) => {
    res.status(201).json(await categoriaService.create(categoriaSchema.parse(req.body)));
  },
  update: async (req: Request, res: Response) => {
    res.json(await categoriaService.update(idParam(req), categoriaSchema.parse(req.body)));
  },
  setStatus: async (req: Request, res: Response) => {
    res.json(await categoriaService.setAtivo(idParam(req), statusSchema.parse(req.body).ativo));
  },
};

export const fornecedorController = {
  list: async (req: Request, res: Response) => {
    res.json(await fornecedorService.list({ busca: str(req.query.busca), ativo: ativoQuery(req.query.ativo) }));
  },
  get: async (req: Request, res: Response) => {
    res.json(await fornecedorService.get(idParam(req)));
  },
  create: async (req: Request, res: Response) => {
    res.status(201).json(await fornecedorService.create(fornecedorSchema.parse(req.body)));
  },
  update: async (req: Request, res: Response) => {
    res.json(await fornecedorService.update(idParam(req), fornecedorSchema.parse(req.body)));
  },
  setStatus: async (req: Request, res: Response) => {
    res.json(await fornecedorService.setAtivo(idParam(req), statusSchema.parse(req.body).ativo));
  },
};

export const produtoController = {
  list: async (req: Request, res: Response) => {
    res.json(
      await produtoService.list({
        busca: str(req.query.busca),
        id_categoria: Number(req.query.id_categoria) || undefined,
        ativo: ativoQuery(req.query.ativo),
        alerta: req.query.alerta === '1',
        limit: Number(req.query.limit) || undefined,
      }),
    );
  },
  get: async (req: Request, res: Response) => {
    res.json(await produtoService.get(idParam(req)));
  },
  getByCodigo: async (req: Request, res: Response) => {
    res.json(await produtoService.getByCodigo(String(req.params.codigo).replace(/\D/g, '')));
  },
  create: async (req: Request, res: Response) => {
    res.status(201).json(await produtoService.create(produtoSchema.parse(req.body)));
  },
  update: async (req: Request, res: Response) => {
    res.json(await produtoService.update(idParam(req), produtoSchema.parse(req.body)));
  },
  setStatus: async (req: Request, res: Response) => {
    res.json(await produtoService.setAtivo(idParam(req), statusSchema.parse(req.body).ativo));
  },
};
