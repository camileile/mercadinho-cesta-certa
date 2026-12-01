/**
 * Ponto de entrada serverless para o Vercel.
 * Todas as requisições são reescritas para esta função (ver vercel.json) e
 * tratadas pelo mesmo app Express usado localmente em src/server.ts.
 */
import app from '../src/app';

export default app;
