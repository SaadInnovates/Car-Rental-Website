import pg from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import { env } from "../config/env.js";
import * as schema from "./schema.js";

// Return DATE columns as 'YYYY-MM-DD' strings instead of JS Dates shifted by the server timezone.
pg.types.setTypeParser(pg.types.builtins.DATE, (v) => v);

export function sslConfig() {
  if (!env.DB_SSL) return false;
  // With Supabase's CA the certificate is fully verified. Without it the connection is
  // still encrypted, but the server certificate isn't checked.
  return env.DB_SSL_CA ? { ca: env.DB_SSL_CA, rejectUnauthorized: true } : { rejectUnauthorized: false };
}

export const pool = new pg.Pool({
  connectionString: env.DATABASE_URL,
  ssl: sslConfig(),
  max: env.DB_POOL_MAX,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 10_000,
  application_name: "autoinnovates-api",
});

export const db = drizzle(pool, { schema });

export async function pingDb() {
  await pool.query("select 1");
}

export async function closeDb() {
  await pool.end();
}
