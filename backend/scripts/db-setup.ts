/**
 * Cria o banco (schema.sql) e popula os dados iniciais (seed.sql).
 * Uso: npm run db:setup   (lê as credenciais de backend/.env)
 * Atenção: o schema.sql executa DROP DATABASE — todos os dados serão recriados.
 */
import 'dotenv/config';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import mysql from 'mysql2/promise';

async function main() {
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST ?? 'localhost',
    port: Number(process.env.DB_PORT ?? 3306),
    user: process.env.DB_USER ?? 'root',
    password: process.env.DB_PASSWORD ?? '',
    multipleStatements: true,
    charset: 'utf8mb4',
  });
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
