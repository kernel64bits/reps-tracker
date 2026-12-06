"use client";

import { startTransition, useActionState, useId, useState, type FormEvent } from "react";
import { Button } from "@/components/ui";
import { saveExercise } from "./actions";
import type { Exercise } from "./queries";

// Edit form of one exercise inside its expanded config row (the set count belongs to the session).
export function ExerciseForm({ exercise, templateId, setCount }: { exercise: Exercise; templateId: string; setCount: number }) {
  const [state, action, pending] = useActionState(saveExercise, null);
  const uid = useId(); // several forms can be on one page (one per expanded row)
  const [bodyweight, setBodyweight] = useState(() => (state?.values ? state.values.is_bodyweight === "on" : exercise.is_bodyweight));
  const [assisted, setAssisted] = useState(() => (state?.values ? state.values.is_assisted === "on" : exercise.is_assisted));
  const [perHand, setPerHand] = useState(() => (state?.values ? state.values.is_per_hand === "on" : exercise.is_per_hand));
  const errors: Record<string, string | undefined> = state?.errors ?? {};
  // After a failed submit show what was typed; otherwise the saved values (or defaults for a new exercise).
  const v = (name: string, saved: unknown) => state?.values?.[name] ?? String(saved);

  const field = (name: "title" | "description" | "rep_min" | "rep_max" | "weight_step" | "set_count", label: string, extra: object = {}) => (
    // Hidden (not removed) for bodyweight exercises so the saved value is still submitted.
    <div className="field" hidden={name === "weight_step" && bodyweight}>
      <label htmlFor={`${uid}-${name}`}>{label}</label>
      <input
        id={`${uid}-${name}`}
        name={name}
        className="field-control"
        defaultValue={v(name, name === "set_count" ? setCount : exercise[name])}
        aria-invalid={name in errors}
        aria-describedby={name in errors ? `${uid}-${name}-error` : undefined}
        {...extra}
      />
      {name in errors ? <p id={`${uid}-${name}-error`} className="field-error">{errors[name]}</p> : null}
    </div>
  );

  // Submitted by hand instead of through `<form action>`: React resets such a form after the action, which un-ticked the controlled checkboxes.
  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    startTransition(() => action(data));
  };

  return (
    <form onSubmit={onSubmit} className="exercise-form" noValidate>
      <input type="hidden" name="id" value={exercise.id} />
      <input type="hidden" name="template_id" value={templateId} />
      {field("title", "Name")}
      {field("description", "Description (optional)", { placeholder: "e.g. par main" })}
      <div className="exercise-form-row">
        {field("rep_min", "Recommended min reps", { inputMode: "numeric" })}
        {field("rep_max", "Recommended max reps", { inputMode: "numeric" })}
      </div>
      {field("weight_step", perHand ? "Weight increment per hand (kg)" : "Weight increment (kg)", { inputMode: "decimal" })}
      {field("set_count", "Sets in this session", { inputMode: "numeric" })}
      <label className="check-label">
        <input type="checkbox" name="is_bodyweight" checked={bodyweight} disabled={assisted || perHand} onChange={(e) => setBodyweight(e.target.checked)} />
        Bodyweight exercise
      </label>
      <label className="check-label">
        <input type="checkbox" name="is_assisted" checked={assisted} disabled={bodyweight || perHand} onChange={(e) => setAssisted(e.target.checked)} />
        Assisted exercise (counterweight: less weight is harder)
      </label>
      <label className="check-label">
        <input type="checkbox" name="is_per_hand" checked={perHand} disabled={bodyweight || assisted} onChange={(e) => setPerHand(e.target.checked)} />
        Weight per hand (dumbbells: you type one dumbbell, the total is stored)
      </label>
      <div className="exercise-form-actions">
        <Button type="submit" disabled={pending}>{pending ? "Saving…" : "Save"}</Button>
      </div>
    </form>
  );
}
