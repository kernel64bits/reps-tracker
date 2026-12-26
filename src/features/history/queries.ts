import type { Pool } from "pg";
import { closeStaleSession, type Session } from "../sessions/queries";

export async function listHistory(db: Pool, userId: string) {
  await closeStaleSession(db);
  const { rows } = await db.query<Pick<Session, "id" | "template_name" | "status" | "started_at" | "ended_at">>(
    `SELECT s.id, COALESCE(t.name, s.template_name, '?') AS template_name, s.status, s.started_at, s.ended_at
     FROM workout_session s LEFT JOIN template t ON t.id = s.template_id WHERE s.user_id = $1 ORDER BY s.started_at DESC`,
    [userId],
  );
  return rows;
}

export type HistorySet = { exercise_id: string; title: string; set_number: number; reps: number; weight: number | null; comment: string | null; is_bodyweight: boolean };

// Sets of a session, grouped by exercise in the order they were first logged (free order).
// Not scoped by user: callers pass only a session id already verified as owned.
export async function getHistorySets(db: Pool, sessionId: string) {
  const { rows } = await db.query<HistorySet>(
    `SELECT sl.exercise_id, e.title, sl.set_number, sl.reps, sl.weight_kg::float8 AS weight, sl.comment, e.is_bodyweight
     FROM set_log sl JOIN exercise e ON e.id = sl.exercise_id
     WHERE sl.session_id = $1
     ORDER BY min(sl.logged_at) OVER (PARTITION BY sl.exercise_id), sl.exercise_id, sl.set_number`,
    [sessionId],
  );
  const groups: { exercise_id: string; title: string; comment: string | null; sets: HistorySet[] }[] = [];
  for (const row of rows) {
    let group = groups.find((g) => g.exercise_id === row.exercise_id);
    if (!group) groups.push((group = { exercise_id: row.exercise_id, title: row.title, comment: null, sets: [] }));
    group.sets.push(row);
    group.comment = row.comment ?? group.comment;
  }
  return groups;
}
