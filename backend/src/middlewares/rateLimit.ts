import type { NextFunction, Request, Response } from 'express';
import { AppError } from '../utils/AppError';

/**
 * Limitador simples em memória (janela fixa por IP).
 * Protege o login contra tentativas de força bruta. Em ambiente serverless cada instância
 * tem a sua contagem — é uma barreira adicional ao custo do bcrypt, não um controle absoluto.
 */
export function rateLimit({ max, janelaMs, mensagem }: { max: number; janelaMs: number; mensagem: string }) {
  const hits = new Map<string, { n: number; reset: number }>();

  return (req: Request, res: Response, next: NextFunction) => {
    const agora = Date.now();
    const chave = req.ip ?? 'desconhecido';
    let h = hits.get(chave);
    if (!h || h.reset <= agora) {
      h = { n: 0, reset: agora + janelaMs };
      hits.set(chave, h);
    }
    h.n++;

    // Limpeza ocasional para não acumular IPs antigos.
    if (hits.size > 5000) for (const [k, v] of hits) if (v.reset <= agora) hits.delete(k);

    res.setHeader('RateLimit-Limit', String(max));
    res.setHeader('RateLimit-Remaining', String(Math.max(0, max - h.n)));
    if (h.n > max) {
      res.setHeader('Retry-After', String(Math.ceil((h.reset - agora) / 1000)));
      throw new AppError(mensagem, 429);
    }
    next();
  };
}
