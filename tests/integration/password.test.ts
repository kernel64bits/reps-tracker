import { Pool } from "pg";
import { afterAll, beforeAll, expect, it, vi } from "vitest";
import { createUser } from "../../scripts/create-user";
import { migrate } from "../../scripts/migrate";
import { setPassword } from "../../scripts/set-password";
import { testDatabaseUrl } from "../../scripts/test-database";
import { getAuth } from "../../src/server/auth/auth";

const ctx = vi.hoisted(() => {
  process.env.BETTER_AUTH_SECRET ??= "integration-test-secret-not-for-deployment";
  return { pool: undefined as unknown };
});
vi.mock("../../src/server/db/client", () => ({ getPool: () => ctx.pool }));

const url = testDatabaseUrl();
const pool = new Pool({ connectionString: url });
ctx.pool = pool;

beforeAll(async () => {
  await pool.query("DROP SCHEMA public CASCADE; CREATE SCHEMA public");
  await migrate(url);
}, 30_000);
afterAll(async () => { await pool.end(); });

const signIn = (email: string, password: string) => getAuth().api.signInEmail({ body: { email, password } });
const count = async (sql: string, values: unknown[]) => (await pool.query(sql, values)).rows[0].n as number;

it("changes the password, signs that account out and leaves everything else", async () => {
  const alex = await createUser({ email: "alex", password: "old-password" });
  const sam = await createUser({ email: "sam", password: "sam-password" });
  await signIn(alex.email, "old-password");
  await signIn(sam.email, "sam-password");
  const sessions = (id: string) => count('SELECT count(*)::int AS n FROM session WHERE "userId" = $1', [id]);
  const templates = () => count("SELECT count(*)::int AS n FROM template WHERE user_id = $1", [alex.id]);
  const before = await templates();

  await setPassword({ email: "Alex", password: "new-password" });

  expect(await sessions(alex.id)).toBe(0);
  expect(await sessions(sam.id)).toBe(1);
  expect(await templates()).toBe(before);
  await expect(signIn(alex.email, "old-password")).rejects.toThrow();
  await expect(signIn(alex.email, "new-password")).resolves.toBeTruthy();
  await expect(signIn(sam.email, "sam-password")).resolves.toBeTruthy();
});

it("refuses an unknown login", async () => {
  await expect(setPassword({ email: "nobody", password: "x" })).rejects.toThrow(/No account/);
});
