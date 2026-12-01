/**
 * Cria o banco (schema.sql) e popula os dados iniciais (seed.sql).
 *
 *   npm run db:setup          → usa backend/.env (MySQL local)
 *   npm run db:setup:nuvem    → usa backend/.env.nuvem (ex.: Aiven, com DB_SSL=true)
 *   tsx scripts/db-setup.ts --env=<arquivo>
 *
 * Atenção: o schema.sql executa DROP DATABASE — todos os dados serão recriados.
 */
import { config } from 'dotenv';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import mysql from 'mysql2/promise';
import { dbConnectionOptions, dbTimezone } from '../src/config/dbOptions';

const envArg = process.argv.find((a) => a.startsWith('--env='))?.slice(6) ?? '.env';
const envPath = join(__dirname, '..', envArg);
if (!existsSync(envPath)) {
  console.error(`✖ Arquivo de configuração não encontrado: ${envArg} (crie a partir de .env.example)`);
  process.exit(1);
}
config({ path: envPath, override: true });

async function main() {
  const opts = dbConnectionOptions();
  console.log(`→ Conectando em ${opts.host}:${opts.port} como ${opts.user}${opts.ssl ? ' (SSL)' : ''}...`);
  const conn = await mysql.createConnection({ ...opts, multipleStatements: true });
  await conn.query(`SET time_zone = ${mysql.escape(dbTimezone())}`);

  const dir = join(__dirname, '..', '..', 'database');
  for (const file of ['schema.sql', 'seed.sql']) {
    process.stdout.write(`→ Executando ${file}... `);
    await conn.query(readFileSync(join(dir, file), 'utf8'));
    console.log('ok');
  }
  const [rows] = await conn.query(
    `SELECT (SELECT COUNT(*) FROM mercadinho_cesta_certa.produto) AS produtos,
            (SELECT COUNT(*) FROM mercadinho_cesta_certa.produto WHERE ativo = 1 AND estoque_atual <= estoque_minimo) AS alertas`,
  );
  console.log('✔ Banco pronto:', (rows as object[])[0]);
  await conn.end();
}

main().catch((e) => {
  console.error('✖ Falha ao configurar o banco:', e.message);
  process.exit(1);
});
