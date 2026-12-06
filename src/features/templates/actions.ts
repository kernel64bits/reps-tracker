"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireSession } from "@/server/auth/session";
import { getPool } from "@/server/db/client";

const text = (form: FormData, name: string) => String(form.get(name) ?? "").trim();
const refresh = () => revalidatePath("/config");

export type TemplateFormState = { error: string } | null;

export async function createTemplate(_prev: TemplateFormState, form: FormData): Promise<TemplateFormState> {
  await requireSession();
  const name = text(form, "name");
  if (!name) return { error: "Name is required." };
  const { rows } = await getPool().query<{ id: string }>(
    `INSERT INTO template (name, position) VALUES ($1, COALESCE((SELECT max(position) FROM template), 0) + 1)
     ON CONFLICT (name) DO NOTHING RETURNING id`,
    [name],
  );
  if (!rows[0]) return { error: "A session with this name already exists." };
  redirect(`/config?open=${rows[0].id}`);
}

export async function renameTemplate(_prev: TemplateFormState, form: FormData): Promise<TemplateFormState> {
  await requireSession();
  const name = text(form, "name");
  if (!name) return { error: "Name is required." };
  const id = text(form, "id");
  const { rowCount } = await getPool().query("UPDATE template SET name = $1 WHERE id = $2 AND NOT EXISTS (SELECT 1 FROM template WHERE name = $1 AND id <> $2)", [name, id]);
  if (!rowCount) return { error: "A session with this name already exists." };
  refresh();
  return null;
}

// Past workouts stay (stats): they keep the session name and lose the link to the template.
export async function deleteTemplate(form: FormData) {
  await requireSession();
  const id = text(form, "id");
  const db = getPool();
  await db.query("UPDATE workout_session SET template_name = (SELECT name FROM template WHERE id = $1) WHERE template_id = $1", [id]);
  await db.query("DELETE FROM template WHERE id = $1", [id]);
  refresh();
}

// Creates a new exercise with default values at the end of the session, then opens it for editing.
export async function addExercise(form: FormData) {
  await requireSession();
  const id = text(form, "id");
  const title = text(form, "title");
  if (!title) return;
  const db = getPool();
  const { rows } = await db.query<{ id: string }>("INSERT INTO exercise (title, rep_min, rep_max) VALUES ($1, 8, 12) RETURNING id", [title]);
  await db.query(
    `INSERT INTO template_exercise (template_id, exercise_id, position, set_count)
     VALUES ($1, $2, COALESCE((SELECT max(position) FROM template_exercise WHERE template_id = $1), 0) + 1, 3)`,
    [id, rows[0].id],
  );
  redirect(`/config?open=${id}&exercise=${rows[0].id}`);
}

export async function moveExercise(form: FormData) {
  await requireSession();
  const id = text(form, "id");
  const exerciseId = text(form, "exercise_id");
  const delta = text(form, "direction") === "up" ? -1 : 1;
  const { rows } = await getPool().query<{ exercise_id: string }>(
    "SELECT exercise_id FROM template_exercise WHERE template_id = $1 ORDER BY position, exercise_id", [id]);
  const ids = rows.map((r) => r.exercise_id);
  const from = ids.indexOf(exerciseId);
  const to = from + delta;
  if (from >= 0 && to >= 0 && to < ids.length) {
    [ids[from], ids[to]] = [ids[to], ids[from]];
    // One statement, so the whole reorder is atomic.
    await getPool().query(
      `UPDATE template_exercise te SET position = v.pos
       FROM unnest($2::uuid[]) WITH ORDINALITY AS v(exercise_id, pos)
       WHERE te.template_id = $1 AND te.exercise_id = v.exercise_id`,
      [id, ids],
    );
  }
  refresh();
}

// Applies a full new order (drag and drop). Ignored unless `ids` is exactly the template's current exercise set.
export async function reorderExercises(templateId: string, ids: string[]) {
  await requireSession();
  const { rows } = await getPool().query<{ exercise_id: string }>(
    "SELECT exercise_id FROM template_exercise WHERE template_id = $1", [templateId]);
  const current = new Set(rows.map((r) => r.exercise_id));
  if (ids.length !== current.size || new Set(ids).size !== ids.length || !ids.every((id) => current.has(id))) return;
  await getPool().query(
    `UPDATE template_exercise te SET position = v.pos
     FROM unnest($2::uuid[]) WITH ORDINALITY AS v(exercise_id, pos)
     WHERE te.template_id = $1 AND te.exercise_id = v.exercise_id`,
    [templateId, ids],
  );
  refresh();
}
