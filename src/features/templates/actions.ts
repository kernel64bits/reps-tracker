"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireSession } from "@/server/auth/session";
import { getPool } from "@/server/db/client";

const text = (form: FormData, name: string) => String(form.get(name) ?? "").trim();
const refresh = (templateId: string) => revalidatePath(`/config/templates/${templateId}`);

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
  if (!rows[0]) return { error: "A template with this name already exists." };
  redirect(`/config/templates/${rows[0].id}`);
}

export async function renameTemplate(_prev: TemplateFormState, form: FormData): Promise<TemplateFormState> {
  await requireSession();
  const name = text(form, "name");
  if (!name) return { error: "Name is required." };
  const id = text(form, "id");
  const { rowCount } = await getPool().query("UPDATE template SET name = $1 WHERE id = $2 AND NOT EXISTS (SELECT 1 FROM template WHERE name = $1 AND id <> $2)", [name, id]);
  if (!rowCount) return { error: "A template with this name already exists." };
  revalidatePath("/config/templates");
  refresh(id);
  return null;
}

export async function addExercise(form: FormData) {
  await requireSession();
  const id = text(form, "id");
  await getPool().query(
    `INSERT INTO template_exercise (template_id, exercise_id, position, set_count)
     SELECT $1, e.id, COALESCE((SELECT max(position) FROM template_exercise WHERE template_id = $1), 0) + 1, 3
     FROM exercise e WHERE e.id = $2 AND NOT e.archived ON CONFLICT DO NOTHING`,
    [id, text(form, "exercise_id")],
  );
  refresh(id);
}

// Removing keeps positions 1..n. Logged sets stay (set_log has no link to the template).
export async function removeExercise(form: FormData) {
  await requireSession();
  const id = text(form, "id");
  await getPool().query("DELETE FROM template_exercise WHERE template_id = $1 AND exercise_id = $2", [id, text(form, "exercise_id")]);
  await renumber(id);
  refresh(id);
}

export async function setCount(form: FormData) {
  await requireSession();
  const id = text(form, "id");
  const count = Number(text(form, "set_count"));
  if (Number.isInteger(count) && count >= 1 && count <= 20) {
    await getPool().query("UPDATE template_exercise SET set_count = $3 WHERE template_id = $1 AND exercise_id = $2", [id, text(form, "exercise_id"), count]);
  }
  refresh(id);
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
    await writePositions(id, ids);
  }
  refresh(id);
}

async function renumber(templateId: string) {
  const { rows } = await getPool().query<{ exercise_id: string }>(
    "SELECT exercise_id FROM template_exercise WHERE template_id = $1 ORDER BY position, exercise_id", [templateId]);
  await writePositions(templateId, rows.map((r) => r.exercise_id));
}

// One statement, so the whole reorder is atomic.
async function writePositions(templateId: string, ids: string[]) {
  await getPool().query(
    `UPDATE template_exercise te SET position = v.pos
     FROM unnest($2::uuid[]) WITH ORDINALITY AS v(exercise_id, pos)
     WHERE te.template_id = $1 AND te.exercise_id = v.exercise_id`,
    [templateId, ids],
  );
}
