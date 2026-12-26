"use server";

import { revalidatePath } from "next/cache";
import { redirect, RedirectType } from "next/navigation";
import { requireSession } from "@/server/auth/session";
import { getPool } from "@/server/db/client";
import { parseSet } from "../sessions/logic";

const text = (form: FormData, name: string) => String(form.get(name) ?? "");

// Correct reps/weight of an existing set. logged_at and the session's ended_at are left alone.
export async function correctSet(form: FormData) {
  await requireSession();
  const values = parseSet({ reps: text(form, "reps"), weight: text(form, "weight") });
  if (!values) return;
  await getPool().query(
    "UPDATE set_log SET reps = $4, weight_kg = $5 WHERE session_id = $1 AND exercise_id = $2 AND set_number = $3",
    [text(form, "session_id"), text(form, "exercise_id"), Number(text(form, "set_number")), values.reps, values.weight],
  );
  revalidatePath(`/history/${text(form, "session_id")}`);
}

// The comment is per exercise: stored on every set of that exercise in the session.
export async function correctComment(form: FormData) {
  await requireSession();
  await getPool().query("UPDATE set_log SET comment = $3 WHERE session_id = $1 AND exercise_id = $2", [
    text(form, "session_id"), text(form, "exercise_id"), text(form, "comment").trim() || null,
  ]);
  revalidatePath(`/history/${text(form, "session_id")}`);
}

// Sets are deleted with the session (ON DELETE CASCADE).
export async function deleteSession(form: FormData) {
  await requireSession();
  await getPool().query("DELETE FROM workout_session WHERE id = $1", [text(form, "session_id")]);
  revalidatePath("/", "layout");
}

// From the detail page, which no longer exists afterwards: replace it so Back does not return to it.
export async function deleteSessionAndLeave(form: FormData) {
  await deleteSession(form);
  redirect("/history", RedirectType.replace);
}
