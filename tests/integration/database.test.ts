import { afterAll, beforeAll, expect, it } from "vitest";
import { Pool } from "pg";
import { migrate } from "../../scripts/migrate";
import { testDatabaseUrl } from "../../scripts/test-database";

const url = testDatabaseUrl();
const pool = new Pool({ connectionString: url });

beforeAll(async () => {
  await pool.query("DROP SCHEMA public CASCADE; CREATE SCHEMA public");
  await migrate(url);
  await migrate(url);
}, 30_000);
afterAll(async () => { await pool.end(); });

it("creates only the Better Auth tables and records the baseline once", async () => {
  const tables = await pool.query<{ table_name: string }>("SELECT table_name FROM information_schema.tables WHERE table_schema='public' ORDER BY 1");
  expect(tables.rows.map((r) => r.table_name)).toEqual(["account", "schema_migrations", "session", "user", "verification"]);
  const applied = await pool.query("SELECT name FROM schema_migrations");
  expect(applied.rows).toEqual([{ name: "001_baseline.sql" }]);
});
