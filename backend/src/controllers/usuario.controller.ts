import type { Request, Response } from 'express';
import { usuarioCreateSchema, usuarioUpdateSchema } from '../schemas/usuario.schema';
import { usuarioService } from '../services/usuario.service';
import { idParam, statusSchema } from '../utils/http';

export const usuarioController = {
  async list(req: Request, res: Response) {
    res.json(await usuarioService.list((req.query.busca as string) || undefined));
  },
  async get(req: Request, res: Response) {
    res.json(await usuarioService.get(idParam(req)));
  },
  async create(req: Request, res: Response) {
    res.status(201).json(await usuarioService.create(usuarioCreateSchema.parse(req.body)));
  },
  async update(req: Request, res: Response) {
    res.json(await usuarioService.update(idParam(req), usuarioUpdateSchema.parse(req.body), req.user!.id_usuario));
  },
  async setStatus(req: Request, res: Response) {
    const { ativo } = statusSchema.parse(req.body);
    res.json(await usuarioService.setAtivo(idParam(req), ativo, req.user!.id_usuario));
  },
};
