/**
 * Cria o banco (schema.sql) e popula os dados iniciais (seed.sql).
 *
 *   npm run db:setup          → usa backend/.env (MySQL local)            ⚠ recria do zero
 *   npm run db:setup:nuvem    → usa backend/.env.nuvem (ex.: Aiven)       ⚠ recria do zero
 *   npm run db:init           → usa as variáveis do ambiente (ex.: build do Vercel)
 *                               e SÓ cria se o banco ainda não existir — nunca apaga dados.
 *
 * Opções: --env=<arquivo>  carrega variáveis de um arquivo
 *         --if-empty       pula se o banco já tiver as tabelas; falha de conexão vira aviso
 */
import { config } from 'dotenv';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import mysql from 'mysql2/promise';
import { dbConnectionOptions, dbTimezone } from '../src/config/dbOptions';

const args = process.argv.slice(2);
const ifEmpty = args.includes('--if-empty');
const envArg = args.find((a) => a.startsWith('--env='))?.slice(6);
const DB_NAME = 'mercadinho_cesta_certa';

if (envArg) {
  const envPath = join(__dirname, '..', envArg);
  if (!existsSync(envPath)) {
    console.error(`✖ Arquivo de configuração não encontrado: ${envArg} (crie a partir de .env.example)`);
    process.exit(1);
  }
  config({ path: envPath, override: true });
} else if (!ifEmpty) {
  config({ path: join(__dirname, '..', '.env') });
}

async function main() {
  if (ifEmpty && !process.env.DB_HOST) {
    console.log('ℹ db:init: DB_HOST não definido — etapa de banco ignorada.');
    return;
  }
  const opts = dbConnectionOptions();
  console.log(`→ Conectando em ${opts.host}:${opts.port} como ${opts.user}${opts.ssl ? ' (SSL)' : ''}...`);

  let conn: mysql.Connection;
  try {
    conn = await mysql.createConnection({ ...opts, multipleStatements: true, connectTimeout: 20_000 });
  } catch (e) {
    if (ifEmpty) {
      const err = e as Error & { code?: string };
      console.warn(`⚠ db:init: não foi possível conectar ao banco (${err.code ?? ''} ${err.message}). Etapa ignorada.`);
      return;
    }
    throw e;
  }
  await conn.query(`SET time_zone = ${mysql.escape(dbTimezone())}`);

  if (ifEmpty) {
    const [r] = await conn.query(
      'SELECT COUNT(*) AS n FROM information_schema.tables WHERE table_schema = ? AND table_name = ?',
      [DB_NAME, 'usuario'],
    );
    if (Number((r as { n: number }[])[0].n) > 0) {
      console.log(`✔ db:init: banco ${DB_NAME} já existe — nada a fazer.`);
      await conn.end();
      return;
    }
    console.log(`→ db:init: banco ${DB_NAME} vazio — criando tabelas e dados iniciais.`);
  }

  const dir = join(__dirname, '..', '..', 'database');
  for (const file of ['schema.sql', 'seed.sql']) {
    process.stdout.write(`→ Executando ${file}... `);
    await conn.query(readFileSync(join(dir, file), 'utf8'));
    console.log('ok');
  }
  const [rows] = await conn.query(
    `SELECT (SELECT COUNT(*) FROM ${DB_NAME}.produto) AS produtos,
            (SELECT COUNT(*) FROM ${DB_NAME}.produto WHERE ativo = 1 AND estoque_atual <= estoque_minimo) AS alertas`,
  );
  console.log('✔ Banco pronto:', (rows as object[])[0]);
  await conn.end();
}

main().catch((e) => {
  console.error('✖ Falha ao configurar o banco:', e.message);
  process.exit(1);
});
