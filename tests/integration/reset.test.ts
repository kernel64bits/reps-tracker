import { afterAll, beforeAll, beforeEach, expect, it } from "vitest";
import { Pool } from "pg";
import { migrate } from "../../scripts/migrate";
import { formatResetPlan, planReset, reset } from "../../scripts/reset";
import { testDatabaseUrl } from "../../scripts/test-database";

const url = testDatabaseUrl();
const pool = new Pool({ connectionString: url });

beforeAll(async () => {
  await pool.query("DROP SCHEMA IF EXISTS extra_schema CASCADE; DROP SCHEMA IF EXISTS ext_schema CASCADE");
}, 30_000);

beforeEach(async () => {
  await pool.query("DROP SCHEMA IF EXISTS extra_schema CASCADE; DROP SCHEMA IF EXISTS ext_schema CASCADE");
  await pool.query("DROP SCHEMA public CASCADE; CREATE SCHEMA public");
  await migrate(url);
  await pool.query("CREATE SCHEMA extra_schema; CREATE TABLE extra_schema.note (id int); INSERT INTO extra_schema.note VALUES (1), (2)");
}, 30_000);

afterAll(async () => {
  await pool.query("DROP SCHEMA IF EXISTS extra_schema CASCADE; DROP SCHEMA IF EXISTS ext_schema CASCADE");
  await pool.end();
});

const scalar = async (sql: string) => Object.values((await pool.query(sql)).rows[0])[0];

it("dry run lists every schema with row counts and changes nothing", async () => {
  const result = await reset(url, { yes: false });
  expect(result.applied).toBe(false);
  expect(result.migrationsApplied).toEqual([]);
  expect(result.plan.schemas.map((schema) => schema.name)).toEqual(["extra_schema", "public"]);
  const extra = result.plan.schemas.find((schema) => schema.name === "extra_schema");
  expect(extra?.tables).toEqual([{ name: "note", rows: 2 }]);
  expect(formatResetPlan(result.plan)).toContain("note: 2 rows");
  expect(await scalar("SELECT count(*)::int FROM extra_schema.note")).toBe(2);
  expect(await scalar("SELECT count(*)::int FROM exercise")).toBeGreaterThan(0);
});

it("with yes it wipes data and extra schemas, then rebuilds from the migrations", async () => {
  await pool.query("INSERT INTO \"user\" (id, name, email, \"emailVerified\", \"createdAt\", \"updatedAt\") VALUES (gen_random_uuid(), 'x', 'x@reps.local', false, now(), now())");
  expect(await scalar("SELECT count(*)::int FROM \"user\"")).toBe(1);

  const result = await reset(url, { yes: true });
  expect(result.applied).toBe(true);

  expect(await scalar("SELECT count(*)::int FROM \"user\"")).toBe(0);
  expect(await scalar("SELECT count(*)::int FROM pg_namespace WHERE nspname = 'extra_schema'")).toBe(0);
  const recorded = (await pool.query<{ name: string }>("SELECT name FROM schema_migrations ORDER BY name")).rows.map((row) => row.name);
  expect(result.migrationsApplied).toEqual(recorded);
  expect(recorded).toContain("001_baseline.sql");
  expect(await scalar("SELECT count(*)::int FROM set_log")).toBe(0);
  expect(await scalar("SELECT count(*)::int FROM exercise")).toBeGreaterThan(0);

  const plan = await planReset(pool);
  expect(plan.schemas.map((schema) => schema.name)).toEqual(["public"]);
});

it("refuses to reset when an extension lives in a schema it would drop, and drops nothing", async () => {
  await pool.query("CREATE SCHEMA ext_schema; CREATE EXTENSION pgcrypto SCHEMA ext_schema");
  await expect(reset(url, { yes: true })).rejects.toThrow(/extension "pgcrypto" is installed in schema "ext_schema"/);
  expect(await scalar("SELECT count(*)::int FROM extra_schema.note")).toBe(2);
  expect(await scalar("SELECT count(*)::int FROM exercise")).toBeGreaterThan(0);
});
