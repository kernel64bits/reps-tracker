import { getPool } from "@/server/db/client";

export type Exercise = {
  id: string;
  title: string;
  description: string;
  rep_min: number;
  rep_max: number;
  weight_step: number;
  is_bodyweight: boolean;
  archived: boolean;
};

const COLUMNS = "id, title, description, rep_min, rep_max, weight_step::float8 AS weight_step, is_bodyweight, archived";

export async function listExercises(includeArchived: boolean) {
  const { rows } = await getPool().query<Exercise>(
    `SELECT ${COLUMNS} FROM exercise ${includeArchived ? "" : "WHERE NOT archived"} ORDER BY archived, lower(title)`,
  );
  return rows;
}

export async function getExercise(id: string) {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const { rows } = await getPool().query<Exercise>(`SELECT ${COLUMNS} FROM exercise WHERE id = $1`, [id]);
  return rows[0] ?? null;
}
