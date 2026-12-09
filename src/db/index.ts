import 'server-only';
import { drizzle, type NodePgDatabase } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema';

// Neon (integração da Vercel) cria DATABASE_URL; RDS ou outro Postgres: é só trocar essa variável.
export const DATABASE_URL = (process.env.DATABASE_URL || process.env.POSTGRES_URL || '').trim();
export const temBanco = !!DATABASE_URL;

let _db: NodePgDatabase<typeof schema> | null = null;

export function db() {
  if (!temBanco) throw new Error('DATABASE_URL não configurada');
  if (!_db) {
    const pool = new Pool({
      connectionString: DATABASE_URL,
      max: 3,                       // funções da Vercel: poucas conexões por instância
      idleTimeoutMillis: 10_000,      // SSL vem da própria URL (sslmode=require)
    });
    _db = drizzle(pool, { schema });
  }
  return _db;
}
export { schema };
