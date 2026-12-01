import 'dotenv/config';
import { z } from 'zod';

const schema = z.object({
  NODE_ENV: z.string().default('development'),
  PORT: z.coerce.number().default(3333),
  /** Origens permitidas (separadas por vírgula). Desnecessário quando o frontend usa o proxy /api. */
  CORS_ORIGIN: z.string().default('http://localhost:5173'),
  DB_HOST: z.string().default('localhost'),
  DB_PORT: z.coerce.number().default(3306),
  DB_USER: z.string().default('root'),
  DB_PASSWORD: z.string().default(''),
  DB_NAME: z.string().default('mercadinho_cesta_certa'),
  DB_POOL_LIMIT: z.coerce.number().int().min(1).max(50).default(10),
  JWT_SECRET: z.string().min(16, 'JWT_SECRET deve ter ao menos 16 caracteres'),
  JWT_EXPIRES_IN: z.string().default('8h'),
  BCRYPT_ROUNDS: z.coerce.number().int().min(8).max(14).default(10),
  /** Tentativas de login por IP a cada 15 minutos. */
  LOGIN_RATE_LIMIT: z.coerce.number().int().min(1).default(10),
});

const parsed = schema.safeParse(process.env);
if (!parsed.success) {
  // Lança em vez de process.exit(): em ambiente serverless o erro aparece nos logs da função.
  const campos = JSON.stringify(parsed.error.flatten().fieldErrors);
  console.error('❌ Variáveis de ambiente inválidas:', campos);
  throw new Error(`Variáveis de ambiente inválidas: ${campos}`);
}

export const env = parsed.data;
export const isProduction = env.NODE_ENV === 'production';
