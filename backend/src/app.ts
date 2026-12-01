import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { env } from './config/env';
import { routes } from './routes';
import { errorHandler } from './middlewares/errorHandler';

export const app = express();

app.disable('x-powered-by');
// Atrás do proxy do Vercel: usa o IP real do cliente (X-Forwarded-For) no rate limit.
app.set('trust proxy', 1);
app.use(helmet());
app.use(cors({ origin: env.CORS_ORIGIN.split(',').map((o) => o.trim()) }));
app.use(express.json({ limit: '1mb' }));

// Respostas da API nunca devem ser guardadas em cache (dados de estoque mudam a todo momento).
app.use('/api', (_req, res, next) => {
  res.setHeader('Cache-Control', 'no-store');
  next();
});

app.use('/api', routes);
app.use('/api', (_req, res) => {
  res.status(404).json({ message: 'Rota não encontrada.' });
});
app.use(errorHandler);

export default app;
