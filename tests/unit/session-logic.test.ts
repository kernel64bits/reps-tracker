import { describe, expect, it } from "vitest";
import {
  AUTO_CLOSE_AFTER_MS, autoCloseAt, orderForStart, buildRecap, delta, formatRecap, suggestNextLoad, weightDelta, formatSet, perHandOf, totalOfPerHand, type SetValues, formatClock, lastDoneLabel, lastTimeFor, localDay, nextSet, parseSet, prefill, setKey, stepValue, stopwatch, suggestNextTemplate,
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

describe("delta", () => {
  it("formats reps and weight differences", () => {
    expect(delta(12, 11)).toEqual({ text: "+1", tone: "up" });
    expect(delta(10, 12)).toEqual({ text: "−2", tone: "down" });
    expect(delta(10, 10)).toEqual({ text: "=", tone: "same" });
    expect(delta(22.5, 20, " kg")).toEqual({ text: "+2.5 kg", tone: "up" });
    expect(delta(17.5, 20, " kg")?.text).toBe("−2.5 kg");
  });
  it("has no chip without data", () => {
    expect(delta(null, 10)).toBeNull();
    expect(delta(10, null)).toBeNull();
  });
});

describe("suggestNextLoad", () => {
  const sets = (...v: [number, number | null][]) => Object.fromEntries(v.map(([reps, weight], i) => [i + 1, { reps, weight }]));
  it("suggests more weight when every set reached rep max", () => {
    expect(suggestNextLoad(sets([12, 20], [12, 20], [12, 20]), 8, 12, 2.5)).toEqual({
      weight: 22.5, reps: 8, text: "Last time: 12/12/12 at 20 kg → try 22.5 kg × 8",
    });
  });
  it("suggests nothing when one set is below max", () => {
    expect(suggestNextLoad(sets([12, 20], [11, 20], [12, 20]), 8, 12, 2.5)).toBeNull();
  });
  it("uses the heaviest weight and ignores lighter sets", () => {
    expect(suggestNextLoad(sets([12, 20], [12, 20], [9, 17.5]), 8, 12, 2.5)?.weight).toBe(22.5);
    expect(suggestNextLoad(sets([12, 17.5], [9, 20]), 8, 12, 2.5)).toBeNull();
  });
  it("suggests nothing for bodyweight without weight, or without history", () => {
    expect(suggestNextLoad(sets([12, null], [12, null]), 8, 12, 2.5)).toBeNull();
    expect(suggestNextLoad({}, 8, 12, 2.5)).toBeNull();
  });
});

describe("buildRecap", () => {
  const v = (reps: number, weight: number | null = 20): SetValues => ({ reps, weight });
  it("compares each set and the total with last time", () => {
    const r = buildRecap({ 1: v(12), 2: v(12), 3: v(10) }, { 1: v(11), 2: v(12), 3: v(12) }, 3);
    expect(formatRecap(r)).toBe("12 (+1) · 12 (=) · 10 (−2) · Total 34 (−1)");
    expect(r.newWeight).toBeNull();
  });
  it("flags a heavier top weight", () => {
    const r = buildRecap({ 1: v(8, 22.5), 2: v(8, 22.5) }, { 1: v(12), 2: v(12) }, 2);
    expect(r.newWeight).toEqual({ weight: 22.5, gain: 2.5 });
  });
  it("compares volume (reps × kg) even when reps drop after a weight increase", () => {
    const r = buildRecap({ 1: v(8, 22.5), 2: v(8, 22.5) }, { 1: v(12, 20), 2: v(12, 20) }, 2);
    expect(r.totalDelta?.text).toBe("−8");
    expect(r.volume).toBe(360);
    expect(r.volumeDelta?.text).toBe("−120 kg (−25%)");
  });
  it("shows a volume gain with a percentage", () => {
    const r = buildRecap({ 1: v(12, 22.5) }, { 1: v(12, 20) }, 1);
    expect(r.volumeDelta?.text).toBe("+30 kg (+13%)");
  });
  it("has no volume for bodyweight without added weight", () => {
    const r = buildRecap({ 1: v(8, null) }, { 1: v(7, null) }, 1);
    expect(r.volume).toBeNull();
    expect(r.volumeDelta).toBeNull();
  });
  it("has no deltas or celebration without history", () => {
    const r = buildRecap({ 1: v(8), 2: v(8) }, {}, 2);
    expect(formatRecap(r)).toBe("8 · 8 · Total 16");
    expect(r.newWeight).toBeNull();
  });
});

describe("orderForStart", () => {
  const t = (id: string, lastDoneAt: number | null) => ({ id, lastDoneAt });
  it("puts the suggested first, then least recently done to most recent", () => {
    const out = orderForStart([t("A", 300), t("B", 100), t("C", 200)], "C");
    expect(out.map((x) => x.id)).toEqual(["C", "B", "A"]);
  });
  it("lists never-done templates before done ones and keeps template order on ties", () => {
    const out = orderForStart([t("A", 500), t("B", null), t("C", null)], "A");
    expect(out.map((x) => x.id)).toEqual(["A", "B", "C"]);
    expect(orderForStart([t("A", 500), t("B", null), t("C", null)], null).map((x) => x.id)).toEqual(["B", "C", "A"]);
  });
});

describe("weightDelta", () => {
  it("compares against last time's weight", () => {
    expect(weightDelta(22.5, { reps: 8, weight: 20 })).toEqual({ text: "+2.5 kg", tone: "up" });
    expect(weightDelta(20, { reps: 8, weight: 20 })).toEqual({ text: "=", tone: "same" });
  });
  it("counts no weight as 0 kg", () => {
    expect(weightDelta(5, { reps: 6, weight: null })).toEqual({ text: "+5 kg", tone: "up" });
    expect(weightDelta(null, { reps: 6, weight: 10 })).toEqual({ text: "−10 kg", tone: "down" });
  });
  it("shows nothing without history or when neither side used weight", () => {
    expect(weightDelta(5, null)).toBeNull();
    expect(weightDelta(null, { reps: 6, weight: null })).toBeNull();
  });
});

describe("assisted exercises (less assistance is better)", () => {
  const sets = (...v: [number, number | null][]) => Object.fromEntries(v.map(([reps, weight], i) => [i + 1, { reps, weight }]));
  it("flips the tone of the weight chip but keeps the sign", () => {
    expect(weightDelta(25, { reps: 8, weight: 30 }, true)).toEqual({ text: "−5 kg", tone: "up" });
    expect(weightDelta(35, { reps: 8, weight: 30 }, true)).toEqual({ text: "+5 kg", tone: "down" });
    expect(weightDelta(30, { reps: 8, weight: 30 }, true)).toEqual({ text: "=", tone: "same" });
  });
  it("suggests less assistance once every set at the least assistance reached rep max", () => {
    expect(suggestNextLoad(sets([12, 30], [12, 30], [12, 30]), 8, 12, 2.5, true)).toEqual({
      weight: 27.5, reps: 8, text: "Last time: 12/12/12 with 30 kg assistance → try 27.5 kg × 8",
    });
    expect(suggestNextLoad(sets([12, 30], [11, 30]), 8, 12, 2.5, true)).toBeNull();
    expect(suggestNextLoad(sets([12, 30], [9, 25]), 8, 12, 2.5, true)).toBeNull();
  });
  it("never suggests below 0 and stops at 0 assistance", () => {
    expect(suggestNextLoad(sets([12, 1]), 8, 12, 2.5, true)?.weight).toBe(0);
    expect(suggestNextLoad(sets([12, 0]), 8, 12, 2.5, true)).toBeNull();
    expect(suggestNextLoad({}, 8, 12, 2.5, true)).toBeNull();
  });
  it("recap flags lower assistance, without volume", () => {
    const v = (reps: number, weight: number): SetValues => ({ reps, weight });
    const r = buildRecap({ 1: v(8, 25), 2: v(8, 25) }, { 1: v(8, 30), 2: v(8, 30) }, 2, true);
    expect(r.newWeight).toEqual({ weight: 25, gain: 5 });
    expect(r.assisted).toBe(true);
    expect(r.volume).toBeNull();
    expect(r.volumeDelta).toBeNull();
    expect(buildRecap({ 1: v(8, 35) }, { 1: v(8, 30) }, 1, true).newWeight).toBeNull();
  });
});

describe("bodyweight sets stored as 0 kg", () => {
  it("shows reps only and has no volume", () => {
    expect(formatSet({ reps: 10, weight: 0 })).toBe("10");
    const r = buildRecap({ 1: { reps: 8, weight: 0 } }, { 1: { reps: 7, weight: 0 } }, 1);
    expect(r.volume).toBeNull();
    expect(r.newWeight).toBeNull();
  });
});

describe("per hand (dumbbells)", () => {
  it("converts between one dumbbell and the stored total", () => {
    expect(totalOfPerHand(12.5)).toBe(25);
    expect(perHandOf(25)).toBe(12.5);
    expect(perHandOf(null)).toBeNull();
    expect(totalOfPerHand(null)).toBeNull();
  });
  it("shows sets per hand", () => {
    expect(formatSet({ reps: 10, weight: 25 }, true)).toBe("10×12.5 kg/hand");
    expect(formatSet({ reps: 10, weight: 25 })).toBe("10×25 kg");
  });
  it("suggests a total that grows by twice the per-hand step, worded per hand", () => {
    const last = { 1: { reps: 12, weight: 25 }, 2: { reps: 12, weight: 25 } };
    expect(suggestNextLoad(last, 8, 12, 2.5, false, true)).toEqual({
      weight: 30,
      reps: 8,
      text: "Last time: 12/12 at 12.5 kg/hand → try 15 kg/hand × 8",
    });
  });
});
