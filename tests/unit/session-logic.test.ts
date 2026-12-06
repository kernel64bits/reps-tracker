import { describe, expect, it } from "vitest";
import {
  AUTO_CLOSE_AFTER_MS, autoCloseAt, formatClock, lastDoneLabel, lastTimeFor, localDay, nextSet, parseSet, prefill, setKey, stepValue, stopwatch, suggestNextTemplate,
} from "../../src/features/sessions/logic";

const H = AUTO_CLOSE_AFTER_MS;

describe("autoCloseAt", () => {
  it("closes at the last set time when idle for more than 1 hour", () => {
    expect(autoCloseAt(0, 1000, 1000 + H + 1)).toBe(1000);
  });
  it("closes at started_at when no set was logged", () => {
    expect(autoCloseAt(500, null, 500 + H + 1)).toBe(500);
  });
  it("keeps the session open at exactly 1 hour and when recent", () => {
    expect(autoCloseAt(0, null, H)).toBeNull();
    expect(autoCloseAt(0, 2 * H, 2 * H + 10)).toBeNull();
  });
});

describe("stopwatch", () => {
  it("counts warmup from started_at, then workout from warmup_ended_at", () => {
    expect(stopwatch({ startedAt: 1000, warmupEndedAt: null }, 61_000)).toEqual({ phase: "warmup", ms: 60_000 });
    expect(stopwatch({ startedAt: 1000, warmupEndedAt: 61_000 }, 91_000)).toEqual({ phase: "workout", ms: 30_000 });
  });
  it("never goes negative and formats mm:ss and h:mm:ss", () => {
    expect(stopwatch({ startedAt: 5000, warmupEndedAt: null }, 1000).ms).toBe(0);
    expect(formatClock(65_000)).toBe("01:05");
    expect(formatClock(3_725_000)).toBe("1:02:05");
  });
});

describe("prefill", () => {
  const last = { 1: { reps: 10, weight: 20 }, 2: { reps: 9, weight: 20 } };
  it("uses last session's set N", () => {
    expect(prefill(1, {}, last, 8)).toEqual({ reps: "10", weight: "20" });
    expect(prefill(2, {}, last, 8)).toEqual({ reps: "9", weight: "20" });
  });
  it("carries the previous set of this session forward", () => {
    expect(prefill(2, { 1: { reps: 8, weight: 25 } }, last, 8)).toEqual({ reps: "8", weight: "25" });
  });
  it("shows the logged values of a set being corrected", () => {
    expect(prefill(1, { 1: { reps: 7, weight: null } }, last, 8)).toEqual({ reps: "7", weight: "" });
  });
  it("falls back to rep_min and empty weight the first time", () => {
    expect(prefill(1, {}, {}, 8)).toEqual({ reps: "8", weight: "" });
  });
  it("uses the last set of a session that had fewer sets", () => {
    expect(lastTimeFor(last, 4)).toEqual({ reps: 9, weight: 20 });
    expect(prefill(4, {}, last, 8)).toEqual({ reps: "9", weight: "20" });
  });
});

describe("stepper and parsing", () => {
  it("steps without float noise and not below 0", () => {
    expect(stepValue("20", 1, 2.5)).toBe("22.5");
    expect(stepValue("0.1", 1, 0.2)).toBe("0.3");
    expect(stepValue("1", -1, 2.5)).toBe("0");
    expect(stepValue("", 1, 2.5)).toBe("2.5");
    expect(stepValue("12,5", -1, 2.5)).toBe("10");
  });
  it("parses reps and optional weight", () => {
    expect(parseSet({ reps: "10", weight: "22,5" })).toEqual({ reps: 10, weight: 22.5 });
    expect(parseSet({ reps: "10", weight: "" })).toEqual({ reps: 10, weight: null });
    expect(parseSet({ reps: "", weight: "" })).toBeNull();
    expect(parseSet({ reps: "1.5", weight: "" })).toBeNull();
    expect(parseSet({ reps: "5", weight: "abc" })).toBeNull();
  });
});

describe("nextSet", () => {
  const plan = [{ id: "a", sets: 2 }, { id: "b", sets: 2 }];
  it("defaults to the first unlogged set and moves forward from the current one", () => {
    expect(nextSet(plan, new Set([setKey("a", 1)]))).toMatchObject({ exercise: 0, set: 2 });
    expect(nextSet(plan, new Set(), { exercise: 0, set: 1 })).toMatchObject({ exercise: 0, set: 2 });
  });
  it("wraps to an earlier unlogged set (free order) and ends with null when all are done", () => {
    const done = new Set([setKey("a", 2), setKey("b", 1), setKey("b", 2)]);
    expect(nextSet(plan, done, { exercise: 1, set: 2 })).toMatchObject({ exercise: 0, set: 1 });
    expect(nextSet(plan, new Set([setKey("a", 1), setKey("a", 2), setKey("b", 1), setKey("b", 2)]))).toBeNull();
  });
});

describe("suggestNextTemplate", () => {
  const ids = ["a", "b", "c"];
  it("suggests the template after the last finished one", () => {
    expect(suggestNextTemplate(ids, "a")).toBe("b");
    expect(suggestNextTemplate(ids, "b")).toBe("c");
  });
  it("wraps around to the first template after the last one", () => {
    expect(suggestNextTemplate(ids, "c")).toBe("a");
  });
  it("suggests the first template without history", () => {
    expect(suggestNextTemplate(ids, null)).toBe("a");
  });
  it("suggests the first template when the last template is missing", () => {
    expect(suggestNextTemplate(ids, "deleted")).toBe("a");
  });
  it("suggests nothing when there are no templates", () => {
    expect(suggestNextTemplate([], "a")).toBeNull();
  });
});

describe("lastDoneLabel", () => {
  const NOON = Date.UTC(2026, 11, 6, 12);
  const DAY = 86_400_000;
  it("says never without a finished session", () => {
    expect(lastDoneLabel(null, NOON, "UTC")).toBe("Last done: never");
  });
  it("counts calendar days, not 24-hour periods", () => {
    expect(lastDoneLabel(NOON, NOON, "UTC")).toBe("Last done: today");
    expect(lastDoneLabel(Date.UTC(2026, 11, 6, 0, 5), NOON, "UTC")).toBe("Last done: today");
    expect(lastDoneLabel(Date.UTC(2026, 11, 5, 23, 55), NOON, "UTC")).toBe("Last done: yesterday");
    expect(lastDoneLabel(NOON - 7 * DAY, NOON, "UTC")).toBe("Last done: 7 days ago");
  });
  it("uses the given time zone for the calendar day", () => {
    // 23:30 UTC on Dec 5 is already Dec 6 in Paris (UTC+1).
    const lateUtc = Date.UTC(2026, 11, 5, 23, 30);
    expect(lastDoneLabel(lateUtc, NOON, "UTC")).toBe("Last done: yesterday");
    expect(lastDoneLabel(lateUtc, NOON, "Europe/Paris")).toBe("Last done: today");
  });
});

describe("localDay", () => {
  it("returns the calendar day in the time zone", () => {
    const instant = Date.UTC(2026, 11, 5, 23, 30);
    expect(localDay(instant, "UTC")).toBe("2026-12-05");
    expect(localDay(instant, "Asia/Tokyo")).toBe("2026-12-06");
  });
});
