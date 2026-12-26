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

const names = async (sql: string) => (await pool.query(sql)).rows.map((r) => Object.values(r)[0]);

it("creates the auth and app tables and records each migration once", async () => {
  expect(await names("SELECT table_name FROM information_schema.tables WHERE table_schema='public' ORDER BY 1")).toEqual([
    "account", "exercise", "schema_migrations", "session", "set_log", "template", "template_exercise", "user", "verification", "workout_session",
  ]);
  expect(await names("SELECT name FROM schema_migrations ORDER BY 1")).toEqual(["001_baseline.sql", "002_schema.sql", "003_seed.sql", "004_delete_support.sql", "005_assisted.sql", "006_per_hand.sql", "007_multi_user.sql"]);
});

it("seeds template A with 5 exercises and B with 7, no logs", async () => {
  const counts = "SELECT t.name, count(*)::int AS n FROM template t JOIN template_exercise te ON te.template_id=t.id GROUP BY t.name ORDER BY t.name";
  expect((await pool.query(counts)).rows).toEqual([{ name: "A", n: 5 }, { name: "B", n: 7 }]);
  expect(await names("SELECT count(*)::int FROM set_log")).toEqual([0]);
  expect(await names("SELECT title FROM exercise WHERE title LIKE 'Presse%'")).toEqual(["Presse à cuisses, pieds hauts et écartés, dos plaqué"]);
});

it("rejects rep_max below rep_min", async () => {
  await expect(pool.query("INSERT INTO exercise (title, rep_min, rep_max) VALUES ('x', 8, 6)")).rejects.toThrow(/check/);
});

const newUser = async (email: string) =>
  (await pool.query('INSERT INTO "user" (name, email) VALUES ($1, $1) RETURNING id', [email])).rows[0].id as string;

async function newSession(userId: string, status: string) {
  const t = await names("SELECT id FROM template LIMIT 1");
  return (await pool.query("INSERT INTO workout_session (user_id, template_id, status, started_at) VALUES ($1, $2, $3, now()) RETURNING id", [userId, t[0], status])).rows[0].id as string;
}

it("allows only one open session per account", async () => {
  const first = await newUser("first@reps.local");
  await newSession(first, "open");
  await newSession(first, "finished");
  await newSession(first, "finished");
  await expect(newSession(first, "open")).rejects.toThrow(/duplicate key/);
  await newSession(await newUser("second@reps.local"), "open");
});

it("keeps template names unique per account", async () => {
  const insert = (userId: string) => pool.query("INSERT INTO template (user_id, name, position) VALUES ($1, 'mine', 3)", [userId]);
  const [first, second] = await names('SELECT id FROM "user" ORDER BY email');
  await insert(first as string);
  await insert(second as string);
  await expect(insert(first as string)).rejects.toThrow(/duplicate key/);
});

it("rejects a duplicate (session, exercise, set_number)", async () => {
  const [session] = await names("SELECT id FROM workout_session LIMIT 1");
  const [exercise] = await names("SELECT id FROM exercise LIMIT 1");
  const insert = () => pool.query("INSERT INTO set_log (session_id, exercise_id, set_number, reps) VALUES ($1, $2, 1, 10)", [session, exercise]);
  await insert();
  await expect(insert()).rejects.toThrow(/duplicate key/);
});

it("deleting an exercise drops its sets; deleting a template keeps its workouts", async () => {
  const [exercise] = await names("SELECT exercise_id FROM template_exercise LIMIT 1");
  const [session] = await names("SELECT id FROM workout_session LIMIT 1");
  const sets = () => pool.query("SELECT 1 FROM set_log WHERE exercise_id = $1", [exercise]);
  await pool.query("INSERT INTO set_log (session_id, exercise_id, set_number, reps) VALUES ($1, $2, 9, 10)", [session, exercise]);
  await pool.query("DELETE FROM exercise WHERE id = $1", [exercise]);
  expect((await sets()).rowCount).toBe(0);

  const before = (await pool.query("SELECT count(*)::int AS n FROM workout_session")).rows[0].n;
  await pool.query("DELETE FROM template");
  expect((await pool.query("SELECT count(*)::int AS n FROM workout_session")).rows[0].n).toBe(before);
});
