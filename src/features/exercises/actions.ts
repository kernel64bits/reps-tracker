"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireSession } from "@/server/auth/session";
import { getPool } from "@/server/db/client";
import { parseExercise, type ExerciseErrors } from "./validation";

export type ExerciseFormState = { errors: ExerciseErrors; values?: Record<string, string> } | null;

// Create (no id) or update (hidden id field) an exercise.
export async function saveExercise(_prev: ExerciseFormState, form: FormData): Promise<ExerciseFormState> {
  await requireSession();
  const { values, errors } = parseExercise(form);
  if (Object.keys(errors).length) {
    return { errors, values: Object.fromEntries([...form].map(([k, v]) => [k, String(v)])) };
  }
  const args = [values.title, values.description, values.rep_min, values.rep_max, values.weight_step, values.is_bodyweight];
  const id = String(form.get("id") ?? "");
  if (id) {
    await getPool().query(
      "UPDATE exercise SET title=$1, description=$2, rep_min=$3, rep_max=$4, weight_step=$5, is_bodyweight=$6 WHERE id=$7",
      [...args, id],
    );
  } else {
    await getPool().query(
      "INSERT INTO exercise (title, description, rep_min, rep_max, weight_step, is_bodyweight) VALUES ($1,$2,$3,$4,$5,$6)",
      args,
    );
  }
  revalidatePath("/config/exercises");
  redirect("/config/exercises");
}

export async function setArchived(form: FormData) {
  await requireSession();
  await getPool().query("UPDATE exercise SET archived = $1 WHERE id = $2", [form.get("archived") === "true", String(form.get("id"))]);
  revalidatePath("/config/exercises");
}
