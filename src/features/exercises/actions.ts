"use server";

import { revalidatePath } from "next/cache";
import { requireSession } from "@/server/auth/session";
import { getPool } from "@/server/db/client";
import { parseExercise, type ExerciseErrors } from "./validation";

export type ExerciseFormState = { errors: ExerciseErrors & { set_count?: string }; values?: Record<string, string> } | null;

// Updates an exercise and its set count in the session (hidden template_id).
export async function saveExercise(_prev: ExerciseFormState, form: FormData): Promise<ExerciseFormState> {
  const { user } = await requireSession();
  const { values, errors } = parseExercise(form);
  const setCount = Number(form.get("set_count"));
  const allErrors: NonNullable<ExerciseFormState>["errors"] = { ...errors };
  if (!Number.isInteger(setCount) || setCount < 1 || setCount > 20) allErrors.set_count = "Enter a number from 1 to 20.";
  if (Object.keys(allErrors).length) {
    return { errors: allErrors, values: Object.fromEntries([...form].map(([k, v]) => [k, String(v)])) };
  }
  const db = getPool();
  const id = String(form.get("id"));
  const { rowCount } = await db.query(
    "UPDATE exercise SET title=$1, description=$2, rep_min=$3, rep_max=$4, weight_step=$5, is_bodyweight=$6, is_assisted=$7, is_per_hand=$8 WHERE id=$9 AND user_id=$10",
    [values.title, values.description, values.rep_min, values.rep_max, values.weight_step, values.is_bodyweight, values.is_assisted, values.is_per_hand, id, user.id],
  );
  // Only for the user's own exercise, which can only be in the user's own templates.
  if (rowCount) await db.query("UPDATE template_exercise SET set_count = $3 WHERE template_id = $1 AND exercise_id = $2", [String(form.get("template_id")), id, setCount]);
  revalidatePath("/config");
  return null;
}

// Logged sets of the exercise are deleted with it; the workouts themselves stay.
export async function deleteExercise(form: FormData) {
  const { user } = await requireSession();
  await getPool().query("DELETE FROM exercise WHERE id = $1 AND user_id = $2", [String(form.get("id")), user.id]);
  revalidatePath("/config");
}
