// Accounts must never see or change each other's data: every query and server action is tried across accounts.
import { readdir, readFile } from "node:fs/promises";
import { Pool } from "pg";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { createUser } from "../../scripts/create-user";
import { migrate } from "../../scripts/migrate";
import { testDatabaseUrl } from "../../scripts/test-database";
import * as exerciseActions from "../../src/features/exercises/actions";
import * as historyActions from "../../src/features/history/actions";
import { listHistory } from "../../src/features/history/queries";
import * as sessionActions from "../../src/features/sessions/actions";
import { getOpenSession, getSession, getStartChoices } from "../../src/features/sessions/queries";
import { getStats, streakCompletedBy } from "../../src/features/stats/queries";
import * as templateActions from "../../src/features/templates/actions";
import { listConfig, listTemplates } from "../../src/features/templates/queries";

const ctx = vi.hoisted(() => {
  process.env.BETTER_AUTH_SECRET ??= "integration-test-secret-not-for-deployment";
  return { userId: "", pool: undefined as unknown };
});
vi.mock("@/server/db/client", () => ({ getPool: () => ctx.pool }));
vi.mock("@/server/auth/session", () => ({ requireSession: async () => ({ user: { id: ctx.userId } }) }));
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));
vi.mock("next/navigation", () => ({
  redirect: (url: string) => { throw Object.assign(new Error(`redirect ${url}`), { redirectedTo: url }); },
  RedirectType: { push: "push", replace: "replace" },
}));

const url = testDatabaseUrl();
const pool = new Pool({ connectionString: url });
ctx.pool = pool;
afterAll(async () => { await pool.end(); });

const wipe = () => pool.query("DROP SCHEMA public CASCADE; CREATE SCHEMA public");
const rows = async (sql: string, values: unknown[] = []) => (await pool.query(sql, values)).rows;
const one = async (sql: string, values: unknown[] = []) => Object.values((await rows(sql, values))[0])[0] as string;
const account = async (login: string) => (await createUser({ email: login, password: "password" })).id as string;

const as = (userId: string) => { ctx.userId = userId; };
function form(fields: Record<string, string | number>) {
  const data = new FormData();
  for (const [name, value] of Object.entries(fields)) data.set(name, String(value));
  return data;
}

// An action aimed at someone else's data may do nothing, return an error, redirect or throw.
// A database error is not an acceptable refusal: it would hide a broken query.
async function attempt(run: () => Promise<unknown>) {
  try {
    await run();
  } catch (error) {
    if ((error as { severity?: string }).severity) throw error;
  }
}

const unowned = () => one(`SELECT (SELECT count(*) FROM template WHERE user_id IS NULL)
  + (SELECT count(*) FROM exercise WHERE user_id IS NULL) + (SELECT count(*) FROM workout_session WHERE user_id IS NULL)`);

describe("accounts", () => {
  beforeAll(async () => {
    await wipe();
    await migrate(url);
  }, 30_000);

  it("the first account claims the seed rows, the second starts empty", async () => {
    expect(Number(await unowned())).toBeGreaterThan(0);
    const first = await account("first");
    expect(Number(await unowned())).toBe(0);
    expect((await listTemplates(pool, first)).map((t) => t.name)).toEqual(["A", "B"]);
    expect((await listConfig(pool, first)).flatMap((t) => t.exercises)).toHaveLength(12);

    const second = await account("second");
    expect(await listTemplates(pool, second)).toEqual([]);
    expect(await listConfig(pool, second)).toEqual([]);
    expect(await listHistory(pool, second)).toEqual([]);
    expect(await getOpenSession(pool, second)).toBeNull();
    expect((await getStartChoices(pool, second)).templates).toEqual([]);
    expect(await one("SELECT count(*)::int FROM exercise WHERE user_id = $1", [second])).toBe(0);
    expect((await listTemplates(pool, first))).toHaveLength(2);
  });
});

describe("isolation between accounts", () => {
  let a: string;
  let b: string;
  // A's data: template "A" with its exercises, a finished session and an open one.
  let template: string;
  let exercises: string[];
  let finished: string;
  let open: string;

  async function session(userId: string, templateId: string, status: "open" | "finished", exerciseId: string) {
    const id = await one(
      `INSERT INTO workout_session (user_id, template_id, status, started_at, ended_at)
       VALUES ($1, $2, $3, now() - interval '10 minutes', CASE WHEN $3 = 'finished' THEN now() END) RETURNING id`,
      [userId, templateId, status]);
    await pool.query("INSERT INTO set_log (session_id, exercise_id, set_number, reps, weight_kg, comment) VALUES ($1, $2, 1, 10, 20, 'private')", [id, exerciseId]);
    return id;
  }

  // Everything belonging to A, including rows another account could attach to it.
  async function snapshot() {
    const mine = "(SELECT id FROM template WHERE user_id = $1)";
    const myExercises = "(SELECT id FROM exercise WHERE user_id = $1)";
    const mySessions = "(SELECT id FROM workout_session WHERE user_id = $1)";
    return {
      templates: await rows("SELECT * FROM template WHERE user_id = $1 ORDER BY id", [a]),
      exercises: await rows("SELECT * FROM exercise WHERE user_id = $1 ORDER BY id", [a]),
      links: await rows(`SELECT * FROM template_exercise WHERE template_id IN ${mine} OR exercise_id IN ${myExercises} ORDER BY template_id, exercise_id`, [a]),
      sessions: await rows(`SELECT * FROM workout_session WHERE user_id = $1 OR template_id IN ${mine} ORDER BY id`, [a]),
      sets: await rows(`SELECT * FROM set_log WHERE session_id IN ${mySessions} OR exercise_id IN ${myExercises} ORDER BY id`, [a]),
    };
  }

  beforeAll(async () => {
    await wipe();
    await migrate(url);
    a = await account("a");
    b = await account("b");
    template = await one("SELECT id FROM template WHERE user_id = $1 AND name = 'A'", [a]);
    exercises = (await rows("SELECT exercise_id FROM template_exercise WHERE template_id = $1 ORDER BY position", [template])).map((r) => r.exercise_id);
    finished = await session(a, template, "finished", exercises[0]);
    open = await session(a, template, "open", exercises[0]);
  }, 30_000);

  // Each entry targets A's data. Run as B they must change nothing; run as A (in this order) each one must
  // change something, which proves the call is well formed.
  const attacks: [string, () => Promise<unknown>][] = [
    ["saveExercise", () => exerciseActions.saveExercise(null, form({
      id: exercises[0], template_id: template, title: "Changed", rep_min: 1, rep_max: 2, weight_step: 1, set_count: 9 }))],
    ["correctSet", () => historyActions.correctSet(form({ session_id: finished, exercise_id: exercises[0], set_number: 1, reps: 99, weight: "99" }))],
    ["correctComment", () => historyActions.correctComment(form({ session_id: finished, exercise_id: exercises[0], comment: "changed" }))],
    ["startWorkout", () => sessionActions.startWorkout(form({ id: open }))],
    ["logSet", () => sessionActions.logSet({ sessionId: open, exerciseId: exercises[0], setNumber: 2, reps: "5", weight: "5", comment: "changed" })],
    ["moveExercise", () => templateActions.moveExercise(form({ id: template, exercise_id: exercises[1], direction: "up" }))],
    ["reorderExercises", () => templateActions.reorderExercises(template, [...exercises].reverse())],
    ["addExercise", () => templateActions.addExercise(form({ id: template, title: "Added" }))],
    ["renameTemplate", () => templateActions.renameTemplate(null, form({ id: template, name: "Renamed" }))],
    ["finishSession", () => sessionActions.finishSession(form({ id: open }))],
    ["startSession", () => sessionActions.startSession(form({ template_id: template }))],
    ["deleteSession", () => historyActions.deleteSession(form({ session_id: finished }))],
    ["deleteSessionAndLeave", () => historyActions.deleteSessionAndLeave(form({ session_id: open }))],
    ["deleteExercise", () => exerciseActions.deleteExercise(form({ id: exercises[0] }))],
    ["deleteTemplate", () => templateActions.deleteTemplate(form({ id: template }))],
  ];

  it("covers every exported server action", () => {
    const exported = [exerciseActions, historyActions, sessionActions, templateActions].flatMap((m) => Object.keys(m));
    // createTemplate has no target id: it is covered by the "same names" test below.
    expect([...attacks.map(([name]) => name), "createTemplate"].sort()).toEqual(exported.sort());
  });

  it("queries only return the account's own data", async () => {
    expect(await getOpenSession(pool, b)).toBeNull();
    expect(await getSession(pool, b, open)).toBeNull();
    expect(await getSession(pool, b, finished)).toBeNull();
    expect(await listTemplates(pool, b)).toEqual([]);
    expect(await listConfig(pool, b)).toEqual([]);
    expect(await listHistory(pool, b)).toEqual([]);
    expect((await getStartChoices(pool, b)).templates).toEqual([]);
    const stats = await getStats(pool, b, "30d");
    expect(stats.range.current.sessions).toBe(0);
    expect(stats.streak.weeks.at(-1)).toMatchObject({ done: 0, total: 0 });
    expect(await streakCompletedBy(pool, b, finished)).toBeNull();

    expect((await getOpenSession(pool, a))?.id).toBe(open);
    expect((await getSession(pool, a, finished))?.id).toBe(finished);
    expect((await listHistory(pool, a)).map((s) => s.id).sort()).toEqual([finished, open].sort());
  });

  it.each(attacks)("B cannot %s on A's data", async (_name, run) => {
    const before = await snapshot();
    as(b);
    await attempt(run);
    expect(await snapshot()).toEqual(before);
  });

  it("both accounts can use the same names and have an open session each", async () => {
    const before = await snapshot();
    as(b);
    await attempt(() => templateActions.createTemplate(null, form({ name: "A" })));
    const own = await one("SELECT id FROM template WHERE user_id = $1 AND name = 'A'", [b]);
    expect(await templateActions.createTemplate(null, form({ name: "A" }))).toEqual({ error: expect.any(String) });
    // "B" is taken by A only.
    expect(await templateActions.renameTemplate(null, form({ id: own, name: "B" }))).toBeNull();
    await attempt(() => templateActions.addExercise(form({ id: own, title: "Own" })));
    await attempt(() => sessionActions.startSession(form({ template_id: own })));

    const mine = await getOpenSession(pool, b);
    expect(mine?.template_id).toBe(own);
    expect((await getOpenSession(pool, a))?.id).toBe(open);
    expect((await listConfig(pool, b)).map((t) => t.exercises.map((e) => e.title))).toEqual([["Own"]]);
    expect(await snapshot()).toEqual(before);
  });

  it("B cannot mix A's ids with its own", async () => {
    as(b);
    const own = await one("SELECT id FROM template WHERE user_id = $1", [b]);
    const ownExercise = await one("SELECT id FROM exercise WHERE user_id = $1", [b]);
    const ownSession = await one("SELECT id FROM workout_session WHERE user_id = $1", [b]);
    const before = await snapshot();
    const attempts = [
      // Logging A's exercise into B's session would expose its title in B's history.
      () => sessionActions.logSet({ sessionId: ownSession, exerciseId: exercises[0], setNumber: 1, reps: "5", weight: "", comment: "" }),
      () => exerciseActions.saveExercise(null, form({ id: exercises[0], template_id: own, title: "Changed", rep_min: 1, rep_max: 2, weight_step: 1, set_count: 9 })),
      () => exerciseActions.saveExercise(null, form({ id: ownExercise, template_id: template, title: "Own", rep_min: 1, rep_max: 2, weight_step: 1, set_count: 9 })),
      () => templateActions.moveExercise(form({ id: own, exercise_id: exercises[0], direction: "down" })),
      () => templateActions.reorderExercises(own, [exercises[0]]),
    ];
    for (const run of attempts) await attempt(run);
    expect(await snapshot()).toEqual(before);
    expect(await one("SELECT count(*)::int FROM set_log WHERE session_id = $1", [ownSession])).toBe(0);
  });

  it("the same calls do change A's data when A makes them", async () => {
    as(a);
    for (const [name, run] of attacks) {
      const before = await snapshot();
      await attempt(run);
      expect(await snapshot(), name).not.toEqual(before);
    }
  });
});

describe("migration 007 on existing data", () => {
  beforeAll(async () => {
    await wipe();
  });

  it("gives every existing row to the oldest account", async () => {
    const apply = async (name: string) => {
      const client = await pool.connect();
      try {
        await client.query("BEGIN");
        await client.query(await readFile(`db/migrations/${name}`, "utf8"));
        await client.query("COMMIT");
      } catch (error) {
        await client.query("ROLLBACK");
        throw error;
      } finally {
        client.release();
      }
    };
    const files = (await readdir("db/migrations")).filter((n) => n.endsWith(".sql")).sort();
    for (const name of files.filter((n) => n < "007")) await apply(name);

    const user = (email: string, createdAt: string) => one(
      `INSERT INTO "user" (name, email, "createdAt") VALUES ($1, $1, $2) RETURNING id`, [email, createdAt]);
    await user("newer@reps.local", "2026-02-01");
    const oldest = await user("older@reps.local", "2026-01-01");
    await pool.query("INSERT INTO workout_session (template_id, status, started_at) SELECT id, 'open', now() FROM template LIMIT 1");

    await apply("007_multi_user.sql");

    for (const table of ["template", "exercise", "workout_session"]) {
      expect(await rows(`SELECT DISTINCT user_id FROM ${table}`), table).toEqual([{ user_id: oldest }]);
    }
  });
});
