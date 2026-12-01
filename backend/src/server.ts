import { app } from './app';
import { env } from './config/env';
import { pool } from './config/database';

const server = app.listen(env.PORT, async () => {
  console.log(`🧺 Mercadinho Cesta Certa API em http://localhost:${env.PORT}/api`);
  try {
    await pool.query('SELECT 1');
    console.log(`✅ MySQL conectado (${env.DB_HOST}:${env.DB_PORT}/${env.DB_NAME})`);
  } catch (e) {
    console.error('⚠️  Não foi possível conectar ao MySQL:', (e as Error).message);
  }
});

const shutdown = () => {
  server.close(() => pool.end().finally(() => process.exit(0)));
};
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
