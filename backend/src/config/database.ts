import mysql, { type PoolConnection, type ResultSetHeader, type RowDataPacket } from 'mysql2/promise';
import { env } from './env';
import { dbConnectionOptions, dbTimezone } from './dbOptions';

/**
 * Pool de conexões. Em ambiente serverless (Vercel) cada instância da função mantém o seu
 * próprio pool, por isso o limite é configurável (DB_POOL_LIMIT) e as conexões ociosas expiram.
 */
export const pool = mysql.createPool({
  ...dbConnectionOptions(),
  database: env.DB_NAME,
  waitForConnections: true,
  connectionLimit: env.DB_POOL_LIMIT,
  maxIdle: env.DB_POOL_LIMIT,
  idleTimeout: 60_000,
  enableKeepAlive: true,
});

// Garante que NOW()/CURDATE() usem o horário de Brasília mesmo com o servidor em UTC.
pool.pool.on('connection', (conn) => {
  conn.query(`SET time_zone = ${mysql.escape(dbTimezone())}`);
});

/** Executor comum a pool e conexões transacionais. */
export type Db = Pick<PoolConnection, 'query' | 'execute'>;

export async function query<T = RowDataPacket>(sql: string, params: unknown[] = [], db: Db = pool): Promise<T[]> {
  const [rows] = await db.query<RowDataPacket[]>(sql, params);
  return rows as unknown as T[];
}

export async function execute(sql: string, params: unknown[] = [], db: Db = pool): Promise<ResultSetHeader> {
  const [res] = await db.execute<ResultSetHeader>(sql, params as never[]);
  return res;
}

/**
 * RNF04 — Executa `fn` dentro de uma transação ACID (BEGIN / COMMIT / ROLLBACK).
 * Qualquer erro lançado desfaz TODAS as alterações: o estoque nunca é alterado parcialmente.
 */
export async function withTransaction<T>(fn: (conn: PoolConnection) => Promise<T>): Promise<T> {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const result = await fn(conn);
    await conn.commit();
    return result;
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}
