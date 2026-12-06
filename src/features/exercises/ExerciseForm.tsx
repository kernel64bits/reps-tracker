"use client";

import { useActionState } from "react";
import { Button, LinkButton } from "@/components/ui";
import { saveExercise } from "./actions";
import type { Exercise } from "./queries";

export function ExerciseForm({ exercise }: { exercise?: Exercise }) {
  const [state, action, pending] = useActionState(saveExercise, null);
  const errors = state?.errors ?? {};
  // After a failed submit show what was typed; otherwise the saved values (or defaults for a new exercise).
  const v = (name: keyof Exercise, fallback: string) => state?.values?.[name] ?? String(exercise?.[name] ?? fallback);

  const field = (name: "title" | "description" | "rep_min" | "rep_max" | "weight_step", label: string, extra: object = {}) => (
    <div className="field">
      <label htmlFor={name}>{label}</label>
      <input
        id={name}
        name={name}
        className="field-control"
        defaultValue={v(name, name === "weight_step" ? "2.5" : "")}
        aria-invalid={name in errors}
        aria-describedby={name in errors ? `${name}-error` : undefined}
        {...extra}
      />
      {name in errors ? <p id={`${name}-error`} className="field-error">{errors[name as keyof typeof errors]}</p> : null}
    </div>
  );

  return (
    <form action={action} className="exercise-form" noValidate>
      {exercise ? <input type="hidden" name="id" value={exercise.id} /> : null}
      {field("title", "Title")}
      {field("description", "Description (optional)", { placeholder: "e.g. par main" })}
      <div className="exercise-form-row">
        {field("rep_min", "Min reps", { inputMode: "numeric" })}
        {field("rep_max", "Max reps", { inputMode: "numeric" })}
      </div>
      {field("weight_step", "Weight step (kg)", { inputMode: "decimal" })}
      <label className="check-label">
        <input type="checkbox" name="is_bodyweight" defaultChecked={state?.values ? state.values.is_bodyweight === "on" : (exercise?.is_bodyweight ?? false)} />
        Bodyweight exercise
      </label>
      <div className="exercise-form-actions">
        <Button type="submit" disabled={pending}>{pending ? "Saving…" : "Save"}</Button>
        <LinkButton href="/config/exercises" variant="secondary">Cancel</LinkButton>
      </div>
    </form>
  );
}
