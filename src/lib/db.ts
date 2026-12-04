import "server-only";
import { Pool, types, type PoolClient } from "pg";

// DATE → "YYYY-MM-DD" (sin conversiones de zona horaria)
types.setTypeParser(1082, (v) => v);

declare global {
  // eslint-disable-next-line no-var
  var __quinchaPool: Pool | undefined;
}

export class NotConfiguredError extends Error {
  constructor() {
    super("DATABASE_URL no está configurada");
  }
}

export function isDbConfigured() {
  return Boolean(process.env.DATABASE_URL);
}

function createPool() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new NotConfiguredError();
  const isLocal = /@(localhost|127\.0\.0\.1)[:/]/.test(connectionString) || process.env.DATABASE_SSL === "disable";
  return new Pool({
    connectionString,
    max: Number(process.env.DATABASE_POOL_MAX ?? 5),
    idleTimeoutMillis: 10_000,
    ssl: isLocal
      ? undefined
      : process.env.DATABASE_CA_CERT
        ? { ca: process.env.DATABASE_CA_CERT.replace(/\\n/g, "\n") }
        : { rejectUnauthorized: false },
  });
}

export function pool(): Pool {
  if (!globalThis.__quinchaPool) globalThis.__quinchaPool = createPool();
  return globalThis.__quinchaPool;
}

export async function query<T = Record<string, unknown>>(text: string, params: unknown[] = []) {
  const res = await pool().query(text, params);
  return res.rows as T[];
}

/** Ejecuta fn dentro de una transacción. Hace rollback ante cualquier error. */
export async function tx<T>(fn: (c: PoolClient) => Promise<T>): Promise<T> {
  const client = await pool().connect();
  try {
    await client.query("begin");
    const out = await fn(client);
    await client.query("commit");
    return out;
  } catch (e) {
    await client.query("rollback").catch(() => {});
    throw e;
  } finally {
    client.release();
  }
}
