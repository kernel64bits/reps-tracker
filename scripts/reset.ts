import { Pool } from "pg";
import { migrate } from "./migrate";

// Same key as scripts/migrate.ts. The transaction-level lock is released at COMMIT, so migrate() can take its own
// session lock afterwards.
const MIGRATION_LOCK_KEY = 831027;

export type TableCount = { name: string; rows: number };
export type SchemaPlan = { name: string; tables: TableCount[] };
export type ResetPlan = { schemas: SchemaPlan[] };
export type ResetResult = { plan: ResetPlan; applied: boolean; migrationsApplied: string[] };

// public is always planned (dropped and recreated). Other schemas are planned unless they are system schemas,
// owned by Neon (`neon`, `neon_auth`), or owned by an extension.
const SCHEMAS_SQL = `
SELECT n.nspname AS name
  FROM pg_namespace n
 WHERE n.nspname = 'public'
    OR (left(n.nspname, 3) <> 'pg_'
        AND n.nspname NOT IN ('information_schema', 'neon', 'neon_auth')
        AND NOT EXISTS (
          SELECT 1 FROM pg_depend d
           WHERE d.classid = 'pg_namespace'::regclass
             AND d.objid = n.oid
             AND d.deptype = 'e'))
 ORDER BY n.nspname`;

const TABLES_SQL = `
SELECT n.nspname AS schema, c.relname AS name, format('%I.%I', n.nspname, c.relname) AS qualified
  FROM pg_class c
  JOIN pg_namespace n ON n.oid = c.relnamespace
 WHERE c.relkind IN ('r', 'p')
   AND NOT c.relispartition
   AND n.nspname = ANY($1)
 ORDER BY n.nspname, c.relname`;

// Identifier quoting equivalent to pg's quote_ident(). Only used for schema names taken from pg_namespace.
function quoteIdent(name: string): string {
  return `"${name.replace(/"/g, '""')}"`;
}

export async function planReset(pool: Pool): Promise<ResetPlan> {
  const schemaRows = await pool.query<{ name: string }>(SCHEMAS_SQL);
  const names = schemaRows.rows.map((row) => row.name);
  const tableRows = await pool.query<{ schema: string; name: string; qualified: string }>(TABLES_SQL, [names]);

  const schemas: SchemaPlan[] = names.map((name) => ({ name, tables: [] }));
  const byName = new Map(schemas.map((schema) => [schema.name, schema]));
  for (const table of tableRows.rows) {
    const schema = byName.get(table.schema);
    if (!schema) continue;
    // `qualified` was built server-side with format('%I.%I'), so the identifiers are quoted.
    const counted = await pool.query<{ n: number }>(`SELECT count(*)::int AS n FROM ${table.qualified}`);
    schema.tables.push({ name: table.name, rows: counted.rows[0].n });
  }
  return { schemas };
}

// Without `yes` this is a dry run: it only reads. With `yes` it drops the planned schemas in one transaction,
// recreates `public`, then re-runs the migrations.
export async function reset(url: string, opts: { yes: boolean }): Promise<ResetResult> {
  const pool = new Pool({ connectionString: url });
  try {
    const plan = await planReset(pool);
    if (!opts.yes) return { plan, applied: false, migrationsApplied: [] };

    const dropped = plan.schemas.map((schema) => schema.name);
    const extensions = await pool.query<{ extname: string; nspname: string }>(
      `SELECT e.extname, n.nspname
         FROM pg_extension e
         JOIN pg_namespace n ON n.oid = e.extnamespace
        WHERE n.nspname = ANY($1)
        ORDER BY n.nspname, e.extname`,
      [dropped],
    );
    if (extensions.rowCount) {
      const first = extensions.rows[0];
      throw new Error(
        `Refusing to reset: extension "${first.extname}" is installed in schema "${first.nspname}", which the reset would drop. Remove the extension first.`,
      );
    }

    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      await client.query("SELECT pg_advisory_xact_lock($1)", [MIGRATION_LOCK_KEY]);
      for (const name of dropped) {
        await client.query(`DROP SCHEMA ${quoteIdent(name)} CASCADE`);
      }
      await client.query("CREATE SCHEMA public");
      await client.query("COMMIT");
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }

    await migrate(url);

    const migrationsApplied = (await pool.query<{ name: string }>("SELECT name FROM schema_migrations ORDER BY name")).rows.map(
      (row) => row.name,
    );
    return { plan, applied: true, migrationsApplied };
  } finally {
    await pool.end();
  }
}

export function formatResetPlan(plan: ResetPlan): string {
  const lines: string[] = [];
  for (const schema of plan.schemas) {
    const rows = schema.tables.reduce((sum, table) => sum + table.rows, 0);
    lines.push(`schema ${schema.name}: ${schema.tables.length} tables, ${rows} rows`);
    for (const table of schema.tables) {
      lines.push(`  ${table.name}: ${table.rows} rows`);
    }
  }
  return lines.join("\n");
}

// CLI: `npm run db:reset -- [--yes]`, with DATABASE_URL set. Prints the host and database name, never the URL.
if (process.argv[1]?.endsWith("scripts/reset.ts")) {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is required");
  const yes = process.argv.slice(2).includes("--yes");
  const parsed = new URL(url);
  console.log(`target: host ${parsed.hostname} database ${decodeURIComponent(parsed.pathname.replace(/^\//, ""))}`);
  const result = await reset(url, { yes });
  console.log(formatResetPlan(result.plan));
  if (!result.applied) {
    console.log("Dry run only: pass --yes to wipe these schemas and re-run the migrations.");
  } else {
    console.log(`Reset done. ${result.migrationsApplied.length} migrations applied. Accounts were removed: create the user again.`);
  }
}
