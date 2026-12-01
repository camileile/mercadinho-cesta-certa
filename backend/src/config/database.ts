import mysql, { type PoolConnection, type ResultSetHeader, type RowDataPacket } from 'mysql2/promise';
import { env } from './env';

export const pool = mysql.createPool({
  host: env.DB_HOST,
  port: env.DB_PORT,
  user: env.DB_USER,
  password: env.DB_PASSWORD,
  database: env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
  decimalNumbers: true, // DECIMAL -> number
  dateStrings: false,
  timezone: 'local',
  charset: 'utf8mb4',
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
