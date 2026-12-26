"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireSession } from "@/server/auth/session";
import { getPool } from "@/server/db/client";

const text = (form: FormData, name: string) => String(form.get(name) ?? "").trim();
const refresh = () => revalidatePath("/config");

export type TemplateFormState = { error: string } | null;

export async function createTemplate(_prev: TemplateFormState, form: FormData): Promise<TemplateFormState> {
  const { user } = await requireSession();
  const name = text(form, "name");
  if (!name) return { error: "Name is required." };
  const { rows } = await getPool().query<{ id: string }>(
    `INSERT INTO template (user_id, name, position) VALUES ($1, $2, COALESCE((SELECT max(position) FROM template WHERE user_id = $1), 0) + 1)
     ON CONFLICT (user_id, name) DO NOTHING RETURNING id`,
    [user.id, name],
  );
  if (!rows[0]) return { error: "A session with this name already exists." };
  redirect(`/config?open=${rows[0].id}`);
}

export async function renameTemplate(_prev: TemplateFormState, form: FormData): Promise<TemplateFormState> {
  const { user } = await requireSession();
  const name = text(form, "name");
  if (!name) return { error: "Name is required." };
  const id = text(form, "id");
  const { rowCount } = await getPool().query("UPDATE template SET name = $1 WHERE id = $2 AND user_id = $3 AND NOT EXISTS (SELECT 1 FROM template WHERE user_id = $3 AND name = $1 AND id <> $2)", [name, id, user.id]);
  if (!rowCount) return { error: "A session with this name already exists." };
  refresh();
  return null;
}

// Past workouts stay (stats): they keep the session name and lose the link to the template.
export async function deleteTemplate(form: FormData) {
  const { user } = await requireSession();
  const id = text(form, "id");
  const db = getPool();
  await db.query("UPDATE workout_session SET template_name = (SELECT name FROM template WHERE id = $1) WHERE template_id = $1 AND user_id = $2", [id, user.id]);
  await db.query("DELETE FROM template WHERE id = $1 AND user_id = $2", [id, user.id]);
  refresh();
}

// Creates a new exercise with default values at the end of the session, then opens it for editing.
export async function addExercise(form: FormData) {
  const { user } = await requireSession();
  const id = text(form, "id");
  const title = text(form, "title");
  if (!title) return;
  // One statement: nothing is created when the template is not the user's, and no exercise is left without a template.
  const { rows } = await getPool().query<{ exercise_id: string }>(
    `WITH t AS (SELECT id, user_id FROM template WHERE id = $1 AND user_id = $2),
     e AS (INSERT INTO exercise (user_id, title, rep_min, rep_max) SELECT t.user_id, $3, 8, 12 FROM t RETURNING id)
     INSERT INTO template_exercise (template_id, exercise_id, position, set_count)
     SELECT t.id, e.id, COALESCE((SELECT max(position) FROM template_exercise WHERE template_id = t.id), 0) + 1, 3 FROM t, e
     RETURNING exercise_id`,
    [id, user.id, title],
  );
  if (rows[0]) redirect(`/config?open=${id}&exercise=${rows[0].exercise_id}`);
}

export async function moveExercise(form: FormData) {
  const { user } = await requireSession();
  const id = text(form, "id");
  const exerciseId = text(form, "exercise_id");
  const delta = text(form, "direction") === "up" ? -1 : 1;
  const { rows } = await getPool().query<{ exercise_id: string }>(
    `SELECT te.exercise_id FROM template_exercise te JOIN template t ON t.id = te.template_id
     WHERE te.template_id = $1 AND t.user_id = $2 ORDER BY te.position, te.exercise_id`, [id, user.id]);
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
  const { user } = await requireSession();
  const { rows } = await getPool().query<{ exercise_id: string }>(
    `SELECT te.exercise_id FROM template_exercise te JOIN template t ON t.id = te.template_id
     WHERE te.template_id = $1 AND t.user_id = $2`, [templateId, user.id]);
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
