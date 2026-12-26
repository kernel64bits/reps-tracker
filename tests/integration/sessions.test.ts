import { afterAll, beforeAll, expect, it } from "vitest";
import { Pool } from "pg";
import { migrate } from "../../scripts/migrate";
import { testDatabaseUrl } from "../../scripts/test-database";
import { closeStaleSession, getLastComments, getLastTime, getOpenSession } from "../../src/features/sessions/queries";

const url = testDatabaseUrl();
const pool = new Pool({ connectionString: url });
let template: string;
let exercise: string;
let user: string;

beforeAll(async () => {
  await pool.query("DROP SCHEMA public CASCADE; CREATE SCHEMA public");
  await migrate(url);
  user = (await pool.query(`INSERT INTO "user" (name, email) VALUES ('x', 'x@reps.local') RETURNING id`)).rows[0].id;
  await pool.query("UPDATE template SET user_id = $1", [user]);
  await pool.query("UPDATE exercise SET user_id = $1", [user]);
  template = (await pool.query("SELECT id FROM template LIMIT 1")).rows[0].id;
  exercise = (await pool.query("SELECT id FROM exercise LIMIT 1")).rows[0].id;
}, 30_000);
afterAll(async () => { await pool.end(); });

const ago = (minutes: number) => new Date(Date.now() - minutes * 60_000);

async function session(status: string, startedMinutesAgo: number) {
  const { rows } = await pool.query(
    "INSERT INTO workout_session (user_id, template_id, status, started_at) VALUES ($1, $2, $3, $4) RETURNING id", [user, template, status, ago(startedMinutesAgo)]);
  return rows[0].id as string;
}
async function log(sessionId: string, n: number, reps: number, weight: number | null, minutesAgo: number, comment: string | null = null) {
  await pool.query(
    "INSERT INTO set_log (session_id, exercise_id, set_number, reps, weight_kg, logged_at, comment) VALUES ($1,$2,$3,$4,$5,$6,$7)",
    [sessionId, exercise, n, reps, weight, ago(minutesAgo), comment]);
}

it("closes a stale open session at its last set, and leaves a recent one open", async () => {
  const stale = await session("open", 300);
  await log(stale, 1, 10, 20, 200);
  await closeStaleSession(pool);
  const row = (await pool.query("SELECT status, ended_at FROM workout_session WHERE id = $1", [stale])).rows[0];
  expect(row.status).toBe("auto_closed");
  expect(Math.abs(row.ended_at.getTime() - ago(200).getTime())).toBeLessThan(5000);

  const fresh = await session("open", 90);
  await log(fresh, 1, 10, 20, 10);
  expect((await getOpenSession(pool, user))?.id).toBe(fresh);
});

it("closes a stale session without sets at started_at", async () => {
  await pool.query("UPDATE workout_session SET status = 'finished', ended_at = now() WHERE status = 'open'");
  const empty = await session("open", 120);
  await closeStaleSession(pool);
  const row = (await pool.query("SELECT status, ended_at, started_at FROM workout_session WHERE id = $1", [empty])).rows[0];
  expect(row.status).toBe("auto_closed");
  expect(row.ended_at.getTime()).toBe(row.started_at.getTime());
});

it("returns last time and last comment from the latest other non-open session having the exercise", async () => {
  await pool.query("DELETE FROM set_log; DELETE FROM workout_session");
  const old = await session("finished", 3000);
  await log(old, 1, 12, 15, 2990, "old note");
  const prev = await session("auto_closed", 2000);
  await log(prev, 1, 10, 20, 1990);
  await log(prev, 2, 9, 20, 1980, "heavy today");
  const current = await session("open", 5);
  await log(current, 1, 8, 25, 1, "current note");

  expect(await getLastTime(pool, [exercise], current)).toEqual({ [exercise]: { 1: { reps: 10, weight: 20 }, 2: { reps: 9, weight: 20 } } });
  expect(await getLastComments(pool, [exercise], current)).toEqual({ [exercise]: "heavy today" });
});
