import type { Pool } from "pg";
import { listTemplates } from "../templates/queries";
import { autoCloseAt, lastDoneLabel, orderForStart, suggestNextTemplate, type SetValues } from "./logic";

export type Session = {
  id: string;
  template_id: string | null; // null once the session was deleted
  template_name: string;
  status: "open" | "finished" | "auto_closed";
  started_at: Date;
  warmup_ended_at: Date | null;
  ended_at: Date | null;
};

const SESSION = `SELECT s.id, s.template_id, COALESCE(t.name, s.template_name, '?') AS template_name, s.status, s.started_at, s.warmup_ended_at, s.ended_at
  FROM workout_session s LEFT JOIN template t ON t.id = s.template_id`;

const isUuid = (id: string) => /^[0-9a-f-]{36}$/i.test(id);

// Lazy auto-close: called wherever session state is loaded (ADR 003).
// Not scoped to a user: the rule is the same for everyone and nothing is returned.
export async function closeStaleSession(db: Pool, now = new Date()) {
  const { rows } = await db.query<{ id: string; started_at: Date; last_logged: Date | null }>(
    `SELECT s.id, s.started_at, (SELECT max(logged_at) FROM set_log WHERE session_id = s.id) AS last_logged
     FROM workout_session s WHERE s.status = 'open'`,
  );
  for (const r of rows) {
    const closeAt = autoCloseAt(r.started_at.getTime(), r.last_logged?.getTime() ?? null, now.getTime());
    if (closeAt != null) {
      await db.query("UPDATE workout_session SET status = 'auto_closed', ended_at = $2 WHERE id = $1 AND status = 'open'", [r.id, new Date(closeAt)]);
    }
  }
}

export async function getOpenSession(db: Pool, userId: string) {
  await closeStaleSession(db);
  const { rows } = await db.query<Session>(`${SESSION} WHERE s.status = 'open' AND s.user_id = $1`, [userId]);
  return rows[0] ?? null;
}

export async function getSession(db: Pool, userId: string, id: string) {
  if (!isUuid(id)) return null;
  await closeStaleSession(db);
  const { rows } = await db.query<Session>(`${SESSION} WHERE s.id = $1 AND s.user_id = $2`, [id, userId]);
  return rows[0] ?? null;
}

export type PlanExercise = {
  id: string;
  title: string;
  description: string;
  rep_min: number;
  rep_max: number;
  weight_step: number;
  is_bodyweight: boolean;
  is_assisted: boolean;
  is_per_hand: boolean;
  sets: number;
};

// The template read live, in order.
// This and the reads below are not scoped by user: callers pass only ids already verified as owned.
export async function getPlan(db: Pool, templateId: string) {
  const { rows } = await db.query<PlanExercise>(
    `SELECT e.id, e.title, e.description, e.rep_min, e.rep_max, e.weight_step::float8 AS weight_step, e.is_bodyweight, e.is_assisted, e.is_per_hand, te.set_count AS sets
     FROM template_exercise te JOIN exercise e ON e.id = te.exercise_id
     WHERE te.template_id = $1 ORDER BY te.position, e.title`,
    [templateId],
  );
  return rows;
}

export type LoggedSet = { exercise_id: string; set_number: number; reps: number; weight: number | null; comment: string | null };

export async function getLoggedSets(db: Pool, sessionId: string) {
  const { rows } = await db.query<LoggedSet>(
    "SELECT exercise_id, set_number, reps, weight_kg::float8 AS weight, comment FROM set_log WHERE session_id = $1 ORDER BY set_number",
    [sessionId],
  );
  return rows;
}

// For each exercise, the sets of the most recent other non-open session that has it: { exerciseId: { setNumber: values } }.
export async function getLastTime(db: Pool, exerciseIds: string[], currentSessionId: string) {
  const { rows } = await db.query<{ exercise_id: string; set_number: number; reps: number; weight: number | null }>(
    `SELECT e.id AS exercise_id, sl.set_number, sl.reps, sl.weight_kg::float8 AS weight
     FROM unnest($1::uuid[]) AS e(id)
     JOIN LATERAL (
       SELECT ws.id FROM workout_session ws JOIN set_log s ON s.session_id = ws.id AND s.exercise_id = e.id
       WHERE ws.status <> 'open' AND ws.id <> $2 ORDER BY ws.started_at DESC LIMIT 1
     ) last ON true
     JOIN set_log sl ON sl.session_id = last.id AND sl.exercise_id = e.id`,
    [exerciseIds, currentSessionId],
  );
  const result: Record<string, Record<number, SetValues>> = {};
  for (const r of rows) (result[r.exercise_id] ??= {})[r.set_number] = { reps: r.reps, weight: r.weight };
  return result;
}

// Latest non-null comment per exercise from a previous (non-open) session.
export async function getLastComments(db: Pool, exerciseIds: string[], currentSessionId: string) {
  const { rows } = await db.query<{ exercise_id: string; comment: string }>(
    `SELECT DISTINCT ON (sl.exercise_id) sl.exercise_id, sl.comment
     FROM set_log sl JOIN workout_session ws ON ws.id = sl.session_id
     WHERE sl.exercise_id = ANY($1::uuid[]) AND ws.id <> $2 AND ws.status <> 'open' AND sl.comment IS NOT NULL
     ORDER BY sl.exercise_id, ws.started_at DESC, sl.set_number DESC`,
    [exerciseIds, currentSessionId],
  );
  return Object.fromEntries(rows.map((r) => [r.exercise_id, r.comment]));
}

// Home screen when no session is open: templates in order, with their exercises, last-done text and the rotation suggestion.
export async function getStartChoices(db: Pool, userId: string, now = new Date(), timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone) {
  const templates = await listTemplates(db, userId);
  const { rows: exercises } = await db.query<{ template_id: string; title: string; set_count: number }>(
    `SELECT te.template_id, e.title, te.set_count FROM template_exercise te JOIN exercise e ON e.id = te.exercise_id
     WHERE e.user_id = $1 ORDER BY te.position, e.title`,
    [userId],
  );
  // Latest finished (non-open) session of each template.
  const { rows: lastDone } = await db.query<{ template_id: string; started_at: Date }>(
    `SELECT DISTINCT ON (template_id) template_id, started_at FROM workout_session
     WHERE user_id = $1 AND status <> 'open' ORDER BY template_id, started_at DESC`,
    [userId],
  );
  const latest = lastDone.reduce<{ template_id: string; started_at: Date } | null>(
    (best, r) => (!best || r.started_at > best.started_at ? r : best),
    null,
  );
  const suggestedId = suggestNextTemplate(templates.map((t) => t.id), latest?.template_id ?? null);
  return {
    suggestedId,
    templates: orderForStart(templates.map((t) => {
      const done = lastDone.find((r) => r.template_id === t.id);
      return {
        ...t,
        exercises: exercises.filter((e) => e.template_id === t.id),
        lastDoneAt: done ? done.started_at.getTime() : null,
        lastDone: lastDoneLabel(done ? done.started_at.getTime() : null, now.getTime(), timeZone),
      };
    }), suggestedId),
  };
}
