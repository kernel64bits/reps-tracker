"use server";

import { redirect } from "next/navigation";
import { requireSession } from "@/server/auth/session";
import { getPool } from "@/server/db/client";
import { getOpenSession } from "./queries";
import { parseSet } from "./logic";
import { streakCompletedBy } from "../stats/queries";

const text = (form: FormData, name: string) => String(form.get(name) ?? "");

export async function startSession(form: FormData) {
  await requireSession();
  const db = getPool();
  let id = (await getOpenSession(db))?.id;
  if (!id) {
    const { rows } = await db.query<{ id: string }>(
      "INSERT INTO workout_session (template_id, status, started_at) VALUES ($1, 'open', now()) RETURNING id",
      [text(form, "template_id")],
    );
    id = rows[0].id;
  }
  redirect(`/session/${id}`);
}

export async function startWorkout(form: FormData) {
  await requireSession();
  const id = text(form, "id");
  await getPool().query("UPDATE workout_session SET warmup_ended_at = now() WHERE id = $1 AND status = 'open' AND warmup_ended_at IS NULL", [id]);
  redirect(`/session/${id}`);
}

export async function finishSession(form: FormData) {
  await requireSession();
  const id = text(form, "id");
  const db = getPool();
  const { rowCount } = await db.query("UPDATE workout_session SET status = 'finished', ended_at = now() WHERE id = $1 AND status = 'open'", [id]);
  // Closing the last missing session of the week: tell the history page to celebrate the streak.
  const streak = rowCount ? await streakCompletedBy(db, id) : null;
  redirect(streak ? `/history/${id}?streak=${streak}` : `/history/${id}`);
}

export type LogSetInput = { sessionId: string; exerciseId: string; setNumber: number; reps: string; weight: string; comment: string };

// Validate a set: upsert on (session, exercise, set number), so validating again corrects it.
// Throws when the session is not open or the values are invalid; the client then shows "Not saved, retry".
export async function logSet(input: LogSetInput) {
  await requireSession();
  const values = parseSet(input);
  if (!values || !Number.isInteger(input.setNumber) || input.setNumber < 1) throw new Error("Invalid set");
  const db = getPool();
  const comment = input.comment.trim() || null;
  const { rowCount } = await db.query(
    `INSERT INTO set_log (session_id, exercise_id, set_number, reps, weight_kg, comment)
     SELECT s.id, $2, $3, $4, $5, $6 FROM workout_session s WHERE s.id = $1 AND s.status = 'open'
     ON CONFLICT (session_id, exercise_id, set_number)
     DO UPDATE SET reps = EXCLUDED.reps, weight_kg = EXCLUDED.weight_kg, comment = EXCLUDED.comment, logged_at = now()`,
    [input.sessionId, input.exerciseId, input.setNumber, values.reps, values.weight, comment],
  );
  if (!rowCount) throw new Error("Session is closed");
  // The comment belongs to the exercise: keep it the same on all its sets of this session.
  await db.query("UPDATE set_log SET comment = $3 WHERE session_id = $1 AND exercise_id = $2", [input.sessionId, input.exerciseId, comment]);
}
