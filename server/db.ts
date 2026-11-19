import { Pool } from "pg";

let pool: Pool | null = null;

export function isDatabaseConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL?.trim());
}

export function getDbPool(): Pool {
  const connectionString = process.env.DATABASE_URL?.trim();
  if (!connectionString) {
    throw new Error(
      "Neon database connection is not configured. Set DATABASE_URL in the server environment.",
    );
  }

  if (!pool) {
    const isLocal =
      connectionString.includes("localhost") ||
      connectionString.includes("127.0.0.1");
    pool = new Pool({
      connectionString,
      ssl: isLocal ? false : { rejectUnauthorized: false },
      max: 5,
      connectionTimeoutMillis: 8000,
    });
  }

  return pool;
}

/**
 * Read-only health check against Neon PostgreSQL.
 * Never modifies or deletes existing database data.
 */
export async function checkDatabaseConnection(): Promise<boolean> {
  if (!isDatabaseConfigured()) return false;
  const db = getDbPool();
  const result = await db.query<{ ok: number }>("SELECT 1 AS ok");
  return result.rows[0]?.ok === 1;
}

/**
 * Read-only list of existing table names in public schema.
 * Never exposes rows, secrets, or modifies data.
 */
export async function listPublicTablesReadOnly(): Promise<string[]> {
  if (!isDatabaseConfigured()) return [];
  const db = getDbPool();
  const result = await db.query<{ table_name: string }>(
    `SELECT table_name
     FROM information_schema.tables
     WHERE table_schema = 'public'
     ORDER BY table_name`,
  );
  return result.rows.map((r) => r.table_name);
}

export interface ReadOnlyIdentityRecord {
  table: string;
  matched: boolean;
  record: Record<string, unknown> | null;
}

/**
 * Read-only identity lookup for an authenticated Clerk user ID.
 * Inspects existing tables non-destructively without creating, modifying,
 * or deleting any schema or rows.
 */
export async function lookupClerkIdentityReadOnly(
  clerkUserId: string,
): Promise<ReadOnlyIdentityRecord | null> {
  const db = getDbPool();
  const tablesResult = await db.query<{
    table_name: string;
    column_name: string;
  }>(
    `SELECT table_name, column_name
     FROM information_schema.columns
     WHERE table_schema = 'public'
       AND table_name IN ('profiles', 'users')
       AND column_name IN ('clerk_user_id', 'clerk_id', 'id')`,
  );

  for (const preferred of [
    { table: "profiles", column: "clerk_user_id" },
    { table: "profiles", column: "clerk_id" },
    { table: "users", column: "clerk_user_id" },
    { table: "users", column: "clerk_id" },
    { table: "profiles", column: "id" },
    { table: "users", column: "id" },
  ]) {
    const exists = tablesResult.rows.some(
      (row) =>
        row.table_name === preferred.table &&
        row.column_name === preferred.column,
    );
    if (!exists) continue;

    // For UUID primary key columns, avoid casting arbitrary Clerk `user_...`
    // strings into invalid UUID errors.
    const result = await db.query<Record<string, unknown>>(
      `SELECT * FROM public.${preferred.table} WHERE ${preferred.column}::text = $1 LIMIT 1`,
      [clerkUserId],
    );
    return {
      table: preferred.table,
      matched: result.rows.length > 0,
      record: result.rows[0] ?? null,
    };
  }

  return null;
}
