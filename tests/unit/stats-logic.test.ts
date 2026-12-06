import { describe, expect, it } from "vitest";
import { addDays, change, completedWeekWith, computeRange, computeStreak, parseRange, weekStart, type StatSession } from "../../src/features/stats/logic";

const TZ = "Europe/Paris";
const at = (day: string, hour = 10) => Date.parse(`${day}T${String(hour).padStart(2, "0")}:00:00+01:00`); // winter dates only
const session = (day: string, templateId = "A", over: Partial<StatSession> = {}): StatSession => ({
  templateId,
  status: "finished",
  startedAt: at(day),
  endedAt: at(day) + 3_600_000,
  ...over,
});
const NOW = at("2026-01-15", 20); // Thursday

describe("weekStart", () => {
  it("returns the Monday of the week", () => {
    expect(weekStart("2026-01-12")).toBe("2026-01-12"); // Monday
    expect(weekStart("2026-01-15")).toBe("2026-01-12"); // Thursday
    expect(weekStart("2026-01-18")).toBe("2026-01-12"); // Sunday
    expect(weekStart("2026-01-19")).toBe("2026-01-19");
  });
  it("addDays crosses months", () => {
    expect(addDays("2026-01-31", 1)).toBe("2026-02-01");
  });
});

describe("parseRange", () => {
  it("falls back to 30 days", () => {
    expect(parseRange("7d")).toBe("7d");
    expect(parseRange("nope")).toBe("30d");
    expect(parseRange(undefined)).toBe("30d");
  });
});

describe("computeRange", () => {
  it("splits sessions between the current and the previous period", () => {
    const stats = computeRange([session("2026-01-15"), session("2026-01-09"), session("2026-01-08"), session("2026-01-01")], "7d", NOW, TZ);
    // current = Jan 9..15, previous = Jan 2..8
    expect(stats.current.sessions).toBe(2);
    expect(stats.previous.sessions).toBe(1);
    expect(stats.buckets).toHaveLength(7);
    expect(stats.buckets[0]).toMatchObject({ start: "2026-01-09", prevStart: "2026-01-02", sessions: 1, prevSessions: 0 });
    expect(stats.buckets[6]).toMatchObject({ start: "2026-01-15", sessions: 1 });
    expect(stats.buckets[6].prevStart).toBe("2026-01-08");
    expect(stats.buckets[6].prevSessions).toBe(1);
  });
  it("counts time including warmup, for finished sessions only; auto-closed still count as sessions", () => {
    const stats = computeRange(
      [session("2026-01-15"), session("2026-01-14", "B", { status: "auto_closed", endedAt: at("2026-01-14") + 7_200_000 }), session("2026-01-13", "A", { status: "open", endedAt: null })],
      "7d",
      NOW,
      TZ,
    );
    expect(stats.current.sessions).toBe(2);
    expect(stats.current.ms).toBe(3_600_000);
    expect(stats.current.avgMs).toBe(3_600_000);
    expect(stats.previous.avgMs).toBeNull();
  });
  it("groups 3 months and 1 year by week", () => {
    const quarter = computeRange([session("2026-01-15"), session("2025-11-20")], "3m", NOW, TZ);
    expect(quarter.buckets).toHaveLength(13);
    expect(quarter.buckets[12].sessions).toBe(1);
    expect(computeRange([], "1y", NOW, TZ).buckets).toHaveLength(52);
  });
  it("ignores sessions older than both periods", () => {
    expect(computeRange([session("2025-01-01")], "30d", NOW, TZ).previous.sessions).toBe(0);
  });
  it("uses the local day, not UTC", () => {
    // 23:10 UTC on Jan 15 is 00:10 on Jan 16 in Paris: "today" when it is 00:30 there.
    const now = Date.parse("2026-01-15T23:30:00Z");
    const night = { ...session("2026-01-15"), startedAt: Date.parse("2026-01-15T23:10:00Z"), endedAt: null };
    const stats = computeRange([night], "7d", now, TZ);
    expect(stats.buckets[6]).toMatchObject({ start: "2026-01-16", sessions: 1 });
  });
});

describe("change", () => {
  it("formats the difference and the percentage", () => {
    expect(change(12, 9)).toEqual({ text: "+3 (+33%)", tone: "up" });
    expect(change(8, 10)).toEqual({ text: "−2 (−20%)", tone: "down" });
    expect(change(5, 5)).toEqual({ text: "=", tone: "same" });
  });
  it("is new without a previous value and empty with nothing at all", () => {
    expect(change(3, 0)).toEqual({ text: "new", tone: "new" });
    expect(change(0, 0)).toBeNull();
  });
  it("formats the absolute difference with a custom formatter", () => {
    expect(change(120, 60, (n) => `${n} min`)).toEqual({ text: "+60 min (+100%)", tone: "up" });
  });
});

describe("computeStreak", () => {
  const templates = ["A", "B"];
  it("counts consecutive complete weeks", () => {
    const sessions = [session("2026-01-06", "A"), session("2026-01-08", "B"), session("2025-12-30", "A"), session("2026-01-01", "B"), session("2026-01-13", "A"), session("2026-01-14", "B")];
    const { streak, weeks } = computeStreak(sessions, templates, NOW, TZ);
    expect(streak).toBe(3);
    expect(weeks).toHaveLength(12);
    expect(weeks[11]).toMatchObject({ start: "2026-01-12", done: 2, total: 2, complete: true, current: true });
  });
  it("does not break while the running week is incomplete", () => {
    const sessions = [session("2026-01-06", "A"), session("2026-01-08", "B"), session("2026-01-13", "A")];
    expect(computeStreak(sessions, templates, NOW, TZ).streak).toBe(1);
  });
  it("breaks on a missed past week", () => {
    const sessions = [session("2025-12-30", "A"), session("2025-12-31", "B"), session("2026-01-06", "A"), session("2026-01-13", "A"), session("2026-01-14", "B")];
    expect(computeStreak(sessions, templates, NOW, TZ).streak).toBe(1);
  });
  it("counts auto-closed sessions, ignores open ones and zero templates", () => {
    const sessions = [session("2026-01-13", "A", { status: "auto_closed" }), session("2026-01-14", "B", { status: "open", endedAt: null })];
    expect(computeStreak(sessions, templates, NOW, TZ).streak).toBe(0);
    expect(computeStreak(sessions, [], NOW, TZ).streak).toBe(0);
  });
});

describe("completedWeekWith", () => {
  const templates = ["A", "B"];
  it("is true when the session completes the running week", () => {
    const sessions = [session("2026-01-13", "A"), session("2026-01-15", "B")];
    expect(completedWeekWith(sessions, templates, sessions[1], NOW, TZ)).toBe(true);
  });
  it("is false when a template is still missing, or the week was already complete", () => {
    const partial = [session("2026-01-15", "A")];
    expect(completedWeekWith(partial, templates, partial[0], NOW, TZ)).toBe(false);
    const again = [session("2026-01-13", "A"), session("2026-01-14", "B"), session("2026-01-15", "B")];
    expect(completedWeekWith(again, templates, again[2], NOW, TZ)).toBe(false);
  });
  it("is false for a session from another week", () => {
    const sessions = [session("2026-01-06", "A"), session("2026-01-13", "B")];
    expect(completedWeekWith(sessions, templates, sessions[0], NOW, TZ)).toBe(false);
  });
});
