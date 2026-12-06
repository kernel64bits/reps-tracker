// Pure stats rules: no database, no clock. Times are epoch milliseconds; days are local "YYYY-MM-DD" strings.
import { localDay } from "../sessions/logic";

export const RANGES = {
  "7d": { label: "7 days", days: 7, bucketDays: 1 },
  "30d": { label: "30 days", days: 30, bucketDays: 1 },
  "3m": { label: "3 months", days: 91, bucketDays: 7 },
  "1y": { label: "1 year", days: 364, bucketDays: 7 },
} as const;
export type RangeKey = keyof typeof RANGES;
export const DEFAULT_RANGE: RangeKey = "30d";

export const parseRange = (value: string | undefined): RangeKey => (value && value in RANGES ? (value as RangeKey) : DEFAULT_RANGE);

export type StatSession = { templateId: string; status: "open" | "finished" | "auto_closed"; startedAt: number; endedAt: number | null };

const DAY_MS = 86_400_000;
const dayMs = (day: string) => Date.parse(day);
const dayString = (ms: number) => new Date(ms).toISOString().slice(0, 10);
export const addDays = (day: string, n: number) => dayString(dayMs(day) + n * DAY_MS);
// Whole days between two local days (b - a), DST-safe because both are UTC midnights.
const daysBetween = (a: string, b: string) => Math.round((dayMs(b) - dayMs(a)) / DAY_MS);

export type Bucket = {
  start: string; // first local day of the bucket in the current period
  prevStart: string; // same position in the previous period
  sessions: number;
  prevSessions: number;
  ms: number;
  prevMs: number;
};
export type Totals = { sessions: number; ms: number; avgMs: number | null };
export type RangeStats = { buckets: Bucket[]; current: Totals; previous: Totals };

const emptyTotals = (): Totals => ({ sessions: 0, ms: 0, avgMs: null });

// Sessions count when closed (finished or auto-closed). Time counts for finished sessions only, warmup included:
// an auto-closed session's end is a guess and would skew the totals.
export function computeRange(sessions: StatSession[], range: RangeKey, now: number, timeZone: string): RangeStats {
  const { days, bucketDays } = RANGES[range];
  const today = localDay(now, timeZone);
  const currentStart = addDays(today, -(days - 1));
  const previousStart = addDays(currentStart, -days);
  const buckets: Bucket[] = Array.from({ length: days / bucketDays }, (_, i) => ({
    start: addDays(currentStart, i * bucketDays),
    prevStart: addDays(previousStart, i * bucketDays),
    sessions: 0,
    prevSessions: 0,
    ms: 0,
    prevMs: 0,
  }));
  const current = emptyTotals();
  const previous = emptyTotals();
  const timed = { current: 0, previous: 0 };

  for (const s of sessions) {
    if (s.status === "open") continue;
    const offset = daysBetween(previousStart, localDay(s.startedAt, timeZone)); // 0 .. 2*days-1 inside both periods
    if (offset < 0 || offset >= days * 2) continue;
    const isCurrent = offset >= days;
    const index = Math.floor((isCurrent ? offset - days : offset) / bucketDays);
    const totals = isCurrent ? current : previous;
    const bucket = buckets[index];
    const ms = s.status === "finished" && s.endedAt != null ? Math.max(0, s.endedAt - s.startedAt) : null;
    totals.sessions += 1;
    if (isCurrent) bucket.sessions += 1;
    else bucket.prevSessions += 1;
    if (ms != null) {
      totals.ms += ms;
      timed[isCurrent ? "current" : "previous"] += 1;
      if (isCurrent) bucket.ms += ms;
      else bucket.prevMs += ms;
    }
  }
  current.avgMs = timed.current ? current.ms / timed.current : null;
  previous.avgMs = timed.previous ? previous.ms / timed.previous : null;
  return { buckets, current, previous };
}

export type Change = { text: string; tone: "up" | "down" | "same" | "new" };

// Change versus the previous period: "+3 (+33%)", "−2 (−20%)", "=", or "new" when the previous period had nothing.
export function change(current: number, previous: number, format: (n: number) => string = String): Change | null {
  if (current === 0 && previous === 0) return null;
  if (previous === 0) return { text: "new", tone: "new" };
  const diff = current - previous;
  if (diff === 0) return { text: "=", tone: "same" };
  const pct = Math.round((diff / previous) * 100);
  const sign = diff > 0 ? "+" : "−";
  return { text: `${sign}${format(Math.abs(diff))} (${sign}${Math.abs(pct)}%)`, tone: diff > 0 ? "up" : "down" };
}

// ---- Weekly streak: each template done at least once per week (Monday to Sunday) ----

// Monday of the week containing a local day.
export function weekStart(day: string): string {
  const weekday = new Date(dayMs(day)).getUTCDay(); // 0 = Sunday
  return addDays(day, -((weekday + 6) % 7));
}

export type Week = { start: string; done: number; total: number; complete: boolean; current: boolean };
export type Streak = { streak: number; weeks: Week[] };

// Streak = consecutive complete weeks counting back from now. The running week only extends it once complete,
// but never breaks it while still in progress. `weeks` is the last `shownWeeks` weeks, oldest first, for the dots.
export function computeStreak(
  sessions: StatSession[],
  templateIds: string[],
  now: number,
  timeZone: string,
  shownWeeks = 12,
): Streak {
  const total = templateIds.length;
  const doneByWeek = new Map<string, Set<string>>();
  for (const s of sessions) {
    if (s.status === "open" || !templateIds.includes(s.templateId)) continue;
    const week = weekStart(localDay(s.startedAt, timeZone));
    (doneByWeek.get(week) ?? doneByWeek.set(week, new Set()).get(week)!).add(s.templateId);
  }
  const thisWeek = weekStart(localDay(now, timeZone));
  const weekAt = (start: string): Week => {
    const done = doneByWeek.get(start)?.size ?? 0;
    return { start, done, total, complete: total > 0 && done >= total, current: start === thisWeek };
  };
  let streak = 0;
  let cursor = weekAt(thisWeek).complete ? thisWeek : addDays(thisWeek, -7);
  while (weekAt(cursor).complete) {
    streak += 1;
    cursor = addDays(cursor, -7);
  }
  const weeks = Array.from({ length: shownWeeks }, (_, i) => weekAt(addDays(thisWeek, -7 * (shownWeeks - 1 - i))));
  return { streak, weeks };
}

// True when the session at `startedAt` just completed the running week: it is in this week and was the only one
// of its template this week, while every other template is already done.
export function completedWeekWith(sessions: StatSession[], templateIds: string[], session: { templateId: string; startedAt: number }, now: number, timeZone: string): boolean {
  const thisWeek = weekStart(localDay(now, timeZone));
  if (weekStart(localDay(session.startedAt, timeZone)) !== thisWeek) return false;
  const inWeek = sessions.filter((s) => s.status !== "open" && weekStart(localDay(s.startedAt, timeZone)) === thisWeek);
  const done = new Set(inWeek.map((s) => s.templateId));
  const sameTemplate = inWeek.filter((s) => s.templateId === session.templateId).length;
  return templateIds.length > 0 && templateIds.every((id) => done.has(id)) && sameTemplate === 1;
}
