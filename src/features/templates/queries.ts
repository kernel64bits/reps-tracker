import type { Pool } from "pg";

export type Template = { id: string; name: string };
export type TemplateExercise = { exercise_id: string; title: string; archived: boolean; position: number; set_count: number };

export async function listTemplates(db: Pool) {
  const { rows } = await db.query<Template & { exercise_count: number }>(
    `SELECT t.id, t.name, count(te.exercise_id)::int AS exercise_count
     FROM template t LEFT JOIN template_exercise te ON te.template_id = t.id
     GROUP BY t.id ORDER BY t.position, t.name`,
  );
  return rows;
}

export async function getTemplate(db: Pool, id: string) {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const { rows } = await db.query<Template>("SELECT id, name FROM template WHERE id = $1", [id]);
  return rows[0] ?? null;
}

export async function listTemplateExercises(db: Pool, templateId: string) {
  const { rows } = await db.query<TemplateExercise>(
    `SELECT te.exercise_id, e.title, e.archived, te.position, te.set_count
     FROM template_exercise te JOIN exercise e ON e.id = te.exercise_id
     WHERE te.template_id = $1 ORDER BY te.position, e.title`,
    [templateId],
  );
  return rows;
}

// Non-archived exercises that are not yet in the template.
export async function listAddableExercises(db: Pool, templateId: string) {
  const { rows } = await db.query<{ id: string; title: string }>(
    `SELECT id, title FROM exercise
     WHERE NOT archived AND id NOT IN (SELECT exercise_id FROM template_exercise WHERE template_id = $1)
     ORDER BY lower(title)`,
    [templateId],
  );
  return rows;
}
