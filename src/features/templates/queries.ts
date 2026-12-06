import type { Pool } from "pg";
import type { Exercise } from "../exercises/queries";

export type Template = { id: string; name: string };

export async function listTemplates(db: Pool) {
  const { rows } = await db.query<Template>("SELECT id, name FROM template ORDER BY position, name");
  return rows;
}

export type ConfigExercise = Exercise & { set_count: number };
export type ConfigSession = { id: string; name: string; exercises: ConfigExercise[] };

// Everything the config page shows: sessions in order, each with its exercises in order.
export async function listConfig(db: Pool): Promise<ConfigSession[]> {
  const [sessions, { rows: exercises }] = await Promise.all([
    listTemplates(db),
    db.query<ConfigExercise & { template_id: string }>(
      `SELECT te.template_id, te.set_count, e.id, e.title, e.description, e.rep_min, e.rep_max,
              e.weight_step::float8 AS weight_step, e.is_bodyweight, e.is_assisted, e.is_per_hand
       FROM template_exercise te JOIN exercise e ON e.id = te.exercise_id
       ORDER BY te.position, e.title`,
    ),
  ]);
  return sessions.map((s) => ({ ...s, exercises: exercises.filter((e) => e.template_id === s.id) }));
}
