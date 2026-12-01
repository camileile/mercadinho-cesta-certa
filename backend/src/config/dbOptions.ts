import { existsSync, readFileSync } from 'node:fs';
import type { ConnectionOptions } from 'mysql2';

/**
 * Opções de conexão MySQL comuns à API e aos scripts (db:setup).
 * Lê direto de process.env para poder ser usado sem as variáveis da API (ex.: JWT_SECRET).
 *
 * - DB_SSL=true      → conexão TLS (obrigatória em bancos gerenciados como o Aiven)
 * - DB_SSL_CA        → certificado CA em PEM (conteúdo do ca.pem; aceita "\n" literal)
 * - DB_SSL_CA_FILE   → alternativa local: caminho do arquivo ca.pem
 * - DB_TIMEZONE      → fuso da sessão MySQL (padrão -03:00, horário de Brasília)
 */
export function dbConnectionOptions(e: NodeJS.ProcessEnv = process.env): ConnectionOptions {
  const ssl = /^(1|true|required)$/i.test(e.DB_SSL ?? '');
  const caFile = e.DB_SSL_CA_FILE && existsSync(e.DB_SSL_CA_FILE) ? readFileSync(e.DB_SSL_CA_FILE, 'utf8') : undefined;
  const ca = (e.DB_SSL_CA?.replace(/\\n/g, '\n') || caFile)?.trim() || undefined;
  return {
    host: e.DB_HOST ?? 'localhost',
    port: Number(e.DB_PORT ?? 3306),
    user: e.DB_USER ?? 'root',
    password: e.DB_PASSWORD ?? '',
    charset: 'utf8mb4',
    timezone: dbTimezone(e),
    decimalNumbers: true, // DECIMAL -> number
    ssl: ssl ? { rejectUnauthorized: true, ...(ca ? { ca } : {}) } : undefined,
  };
}

export const dbTimezone = (e: NodeJS.ProcessEnv = process.env) => e.DB_TIMEZONE || '-03:00';
