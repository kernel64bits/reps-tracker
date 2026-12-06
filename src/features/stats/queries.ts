import type { Pool } from "pg";
import { closeStaleSession } from "../sessions/queries";
import { completedWeekWith, computeRange, computeStreak, type RangeKey, type StatSession } from "./logic";

const defaultTimeZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;

type Row = { template_id: string | null; status: StatSession["status"]; started_at: Date; ended_at: Date | null };

const toStat = (r: Row): StatSession => ({ templateId: r.template_id ?? "", status: r.status, startedAt: r.started_at.getTime(), endedAt: r.ended_at?.getTime() ?? null });

// Single-user data is tiny: load every closed session once and compute in TypeScript (see logic.ts).
async function loadSessions(db: Pool) {
  await closeStaleSession(db);
  const { rows } = await db.query<Row>("SELECT template_id, status, started_at, ended_at FROM workout_session WHERE status <> 'open'");
  const { rows: templates } = await db.query<{ id: string }>("SELECT id FROM template ORDER BY position, name");
  return { sessions: rows.map(toStat), templateIds: templates.map((t) => t.id) };
}

export async function getStats(db: Pool, range: RangeKey, now = new Date(), timeZone = defaultTimeZone()) {
  const { sessions, templateIds } = await loadSessions(db);
  return {
    range: computeRange(sessions, range, now.getTime(), timeZone),
    streak: computeStreak(sessions, templateIds, now.getTime(), timeZone),
  };
}

// Streak length to celebrate right after a session is finished, or null when it did not complete the week.
export async function streakCompletedBy(db: Pool, sessionId: string, now = new Date(), timeZone = defaultTimeZone()) {
  const { sessions, templateIds } = await loadSessions(db);
  const { rows } = await db.query<Row>("SELECT template_id, status, started_at, ended_at FROM workout_session WHERE id = $1", [sessionId]);
  if (!rows[0]) return null;
  const session = toStat(rows[0]);
  if (!completedWeekWith(sessions, templateIds, session, now.getTime(), timeZone)) return null;
  return computeStreak(sessions, templateIds, now.getTime(), timeZone).streak;
}
