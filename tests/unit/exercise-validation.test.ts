import { describe, expect, it } from "vitest";
import { parseExercise } from "../../src/features/exercises/validation";

const form = (o: Record<string, string>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries({ title: "Pompes", rep_min: "8", rep_max: "12", weight_step: "2.5", ...o })) f.set(k, v);
  return f;
};

describe("parseExercise", () => {
  it("accepts valid input, trims and accepts a decimal comma", () => {
    const { values, errors } = parseExercise(form({ title: "  Pompes ", weight_step: "1,25", is_bodyweight: "on" }));
    expect(errors).toEqual({});
    expect(values).toMatchObject({ title: "Pompes", weight_step: 1.25, is_bodyweight: true });
  });
  it("rejects an empty title", () => expect(parseExercise(form({ title: " " })).errors.title).toBeDefined());
  it("rejects rep_max below rep_min", () => expect(parseExercise(form({ rep_min: "10", rep_max: "8" })).errors.rep_max).toBeDefined());
  it("rejects a non-positive weight step", () => {
    expect(parseExercise(form({ weight_step: "0" })).errors.weight_step).toBeDefined();
    expect(parseExercise(form({ weight_step: "" })).errors.weight_step).toBeDefined();
  });
  it("falls back to the default weight step for a bodyweight exercise", () => {
    const { values, errors } = parseExercise(form({ weight_step: "", is_bodyweight: "on" }));
    expect(errors).toEqual({});
    expect(values.weight_step).toBe(2.5);
    expect(parseExercise(form({ weight_step: "0", is_bodyweight: "on" })).values.weight_step).toBe(2.5);
    expect(parseExercise(form({ weight_step: "1.25", is_bodyweight: "on" })).values.weight_step).toBe(1.25);
  });
  it("rejects an exercise that is both bodyweight and assisted, but needs a step for assisted", () => {
    expect(parseExercise(form({ is_bodyweight: "on", is_assisted: "on" })).errors.is_assisted).toBeDefined();
    expect(parseExercise(form({ is_assisted: "on" })).values.is_assisted).toBe(true);
    expect(parseExercise(form({ is_assisted: "on", weight_step: "" })).errors.weight_step).toBeDefined();
  });
});
