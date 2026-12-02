import postgres from "postgres";
import { buildSeed } from "@/lib/seed";

/**
 * Neon (or any Postgres) connection. Uses DATABASE_URL, which Vercel injects
 * automatically when the Neon Marketplace integration is connected to the
 * project. Connection is cached across warm serverless invocations.
 */
const globalForDb = globalThis as unknown as { ibadyetSql?: postgres.Sql };

export function getSql(): postgres.Sql {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new DbUnavailableError();
  }
  if (!globalForDb.ibadyetSql) {
    const isLocal = /localhost|127\.0\.0\.1|0\.0\.0\.0/.test(url);
    globalForDb.ibadyetSql = postgres(url, {
      ssl: isLocal ? false : "require", // Neon requires TLS; local PGlite/Postgres does not
      max: 4,
      prepare: false, // safe with Neon's pooled (pgbouncer) endpoints
      connect_timeout: 10,
    });
  }
  return globalForDb.ibadyetSql;
}

export class DbUnavailableError extends Error {
  constructor() {
    super("DATABASE_URL is not configured");
    this.name = "DbUnavailableError";
  }
}

let schemaReady = false;

/** Idempotent schema — safe to run on every cold start. */
export async function ensureSchema() {
  if (schemaReady) return;
  const sql = getSql();
  await sql`
    CREATE TABLE IF NOT EXISTS ibadyet_users (
      id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      email         text UNIQUE NOT NULL,
      password_hash text NOT NULL,
      display_name  text NOT NULL DEFAULT '',
      created_at    timestamptz NOT NULL DEFAULT now()
    )
  `;
  await sql`
    CREATE TABLE IF NOT EXISTS ibadyet_state (
      user_id    uuid PRIMARY KEY REFERENCES ibadyet_users(id) ON DELETE CASCADE,
      data       jsonb NOT NULL,
      updated_at timestamptz NOT NULL DEFAULT now()
    )
  `;
  schemaReady = true;
}

/** Seed the demo ledger for a brand-new account so the app isn't empty. */
export function demoStateJson() {
  return buildSeed();
}
