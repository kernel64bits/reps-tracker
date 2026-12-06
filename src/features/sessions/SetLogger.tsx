"use client";

import { useState } from "react";
import { Button, Icon } from "@/components/ui";
import { logSet } from "./actions";
import { buildRecap, delta, formatRecap, formatSet, lastTimeFor, nextSet, parseSet, perHandOf, prefill, setKey, show, stepValue, suggestNextLoad, totalOfPerHand, weightDelta, type Delta, type Recap, type SetInputs, type SetValues } from "./logic";
import type { LoggedSet, PlanExercise } from "./queries";

type Entry = SetValues & { failed: boolean };
type Selection = { exercise: number; set: number };

export type SetLoggerProps = {
  sessionId: string;
  plan: PlanExercise[];
  logged: LoggedSet[];
  lastTime: Record<string, Record<number, SetValues>>;
  lastComments: Record<string, string>;
};

export function SetLogger({ sessionId, plan, logged, lastTime, lastComments }: SetLoggerProps) {
  const [entries, setEntries] = useState<Record<string, Entry>>(() =>
    Object.fromEntries(logged.map((l) => [setKey(l.exercise_id, l.set_number), { reps: l.reps, weight: l.weight, failed: false }])),
  );
  const [comments, setComments] = useState<Record<string, string>>(() =>
    Object.fromEntries(logged.filter((l) => l.comment).map((l) => [l.exercise_id, l.comment as string])),
  );
  const [selected, setSelected] = useState<Selection>(() => {
    const next = nextSet(plan, new Set(Object.keys(entries)));
    return next ?? { exercise: Math.max(0, plan.length - 1), set: 1 };
  });
  const [inputs, setInputs] = useState<SetInputs>(() => inputsFor(selected, entries));
  const [error, setError] = useState("");
  const [recap, setRecap] = useState<Recap | null>(null);

  const exercise = plan[selected.exercise];

  function currentSets(index: number, source = entries) {
    const result: Record<number, SetValues> = {};
    for (let n = 1; n <= plan[index].sets; n++) {
      const e = source[setKey(plan[index].id, n)];
      if (e) result[n] = e;
    }
    return result;
  }
  function inputsFor(sel: Selection, source: Record<string, Entry>) {
    const ex = plan[sel.exercise];
    if (!ex) return { reps: "", weight: "" };
    const filled = prefill(sel.set, currentSets(sel.exercise, source), lastTime[ex.id] ?? {}, ex.rep_min);
    // Dumbbell exercises: the input is one dumbbell, the stored value is the total.
    return ex.is_per_hand ? { ...filled, weight: show(perHandOf(parseSet(filled)?.weight ?? null)) } : filled;
  }
  function select(sel: Selection, source = entries) {
    setSelected(sel);
    setInputs(inputsFor(sel, source));
    setError("");
  }
  function selectExercise(index: number) {
    const firstOpen = Array.from({ length: plan[index].sets }, (_, i) => i + 1).find((n) => !entries[setKey(plan[index].id, n)]);
    select({ exercise: index, set: firstOpen ?? 1 });
  }

  async function send(exerciseId: string, set: number, values: SetValues, comment: string) {
    const key = setKey(exerciseId, set);
    try {
      await logSet({ sessionId, exerciseId, setNumber: set, reps: String(values.reps), weight: values.weight == null ? "" : String(values.weight), comment });
      setEntries((prev) => ({ ...prev, [key]: { ...values, failed: false } }));
    } catch {
      setEntries((prev) => ({ ...prev, [key]: { ...values, failed: true } }));
    }
  }

  function validate() {
    const parsedValues = parseSet(inputs);
    if (!parsedValues) return setError("Enter valid numbers.");
    // Bodyweight exercises have no weight input: they are stored as 0 kg, whatever was carried over from earlier sets.
    // Dumbbell exercises: what was typed is one dumbbell, the total is stored.
    const values = exercise.is_bodyweight ? { ...parsedValues, weight: 0 } : exercise.is_per_hand ? { ...parsedValues, weight: totalOfPerHand(parsedValues.weight) } : parsedValues;
    const next = { ...entries, [setKey(exercise.id, selected.set)]: { ...values, failed: false } };
    setEntries(next);
    void send(exercise.id, selected.set, values, comments[exercise.id] ?? "");
    const following = nextSet(plan, new Set(Object.keys(next)), selected);
    if (following) select(following, next);
    else select(selected, next);
    if (Array.from({ length: exercise.sets }, (_, i) => next[setKey(exercise.id, i + 1)]).every(Boolean) && selected.set === exercise.sets) {
      setRecap(buildRecap(currentSets(selected.exercise, next), lastTime[exercise.id] ?? {}, exercise.sets, exercise.is_assisted));
    }
  }

  function retryFailed() {
    for (const plannedExercise of plan) {
      for (let n = 1; n <= plannedExercise.sets; n++) {
        const e = entries[setKey(plannedExercise.id, n)];
        if (e?.failed) void send(plannedExercise.id, n, e, comments[plannedExercise.id] ?? "");
      }
    }
  }

  if (!exercise) return <p>This template has no exercises. Add some in Config.</p>;

  const failedCount = Object.values(entries).filter((e) => e.failed).length;
  const doneCount = (index: number) => Object.keys(currentSets(index)).length;
  const exercisesDone = plan.filter((ex, i) => doneCount(i) >= ex.sets).length;
  const setCount = exercise.sets;
  const last = lastTimeFor(lastTime[exercise.id] ?? {}, selected.set);
  const parsed = parseSet(inputs);
  const suggestion = exercise.is_bodyweight ? null : suggestNextLoad(lastTime[exercise.id] ?? {}, exercise.rep_min, exercise.rep_max, exercise.weight_step, exercise.is_assisted, exercise.is_per_hand);
  const suggestionInput = suggestion && { reps: suggestion.reps, weight: exercise.is_per_hand ? perHandOf(suggestion.weight) : suggestion.weight };
  const suggestionApplied = suggestionInput != null && parsed?.weight === suggestionInput.weight && parsed.reps === suggestionInput.reps;
  const step = (field: "reps" | "weight", direction: 1 | -1) =>
    setInputs((prev) => ({ ...prev, [field]: stepValue(prev[field], direction, field === "reps" ? 1 : exercise.weight_step) }));

  return (
    <div className="logger">
      {recap?.newWeight ? (
        <span className="confetti" aria-hidden="true">
          {Array.from({ length: 60 }, (_, i) => (
            <i
              key={i}
              style={{ "--x": `${(i * 37) % 100}%`, "--w": `${6 + (i % 3) * 3}px`, "--h": `${10 + (i % 4) * 3}px`, "--hue": `${i * 47}deg`, "--t": `${1.6 + (i % 5) * 0.2}s`, "--d": `${(i % 10) * 0.08}s` } as React.CSSProperties}
            />
          ))}
        </span>
      ) : null}
      {recap ? (
        <>
        <button type="button" className="recap-backdrop" aria-label="Close recap" onClick={() => setRecap(null)} />
        <div className={`recap${recap.newWeight ? " recap--new" : ""}`} role="status" aria-label={formatRecap(recap)}>
          {recap.newWeight ? (
            <strong>{recap.assisted ? `Less assistance ${recap.newWeight.weight} kg (−${recap.newWeight.gain})` : `New weight ${recap.newWeight.weight} kg (+${recap.newWeight.gain})`}</strong>
          ) : null}
          <span className="recap-total">
            {recap.total} <small>reps</small>
            {recap.totalDelta ? <em className={`recap-delta recap-delta--${recap.totalDelta.tone}`}>{recap.totalDelta.text}</em> : null}
          </span>
          <span className="recap-vs">vs last session</span>
          {recap.volume != null ? (
            <span className="recap-volume">
              Volume {recap.volume} kg
              {recap.volumeDelta ? <em className={`recap-delta--${recap.volumeDelta.tone}`}> {recap.volumeDelta.text}</em> : null}
            </span>
          ) : null}
          <span className="recap-sets">
            {recap.sets.map((set, i) => (
              <span key={i}>
                {set.reps}
                {set.delta ? <sub className={`recap-delta--${set.delta.tone}`}> {set.delta.text}</sub> : null}
              </span>
            ))}
          </span>
          <span className="recap-hint">Tap outside to close</span>
        </div>
        </>
      ) : null}
      <p className="logger-progress" aria-live="polite">
        Exercise {selected.exercise + 1}/{plan.length} · Set {selected.set}/{setCount} · {exercisesDone}/{plan.length} done
      </p>
      <div className="logger-overall" role="progressbar" aria-label="Exercises done" aria-valuemin={0} aria-valuemax={plan.length} aria-valuenow={exercisesDone}>
        <span style={{ width: `${(exercisesDone / plan.length) * 100}%` }} />
      </div>
      {failedCount ? (
        <div className="logger-failed" role="alert">
          <span>Not saved ({failedCount})</span>
          <Button variant="danger" onClick={retryFailed}>Not saved, retry</Button>
        </div>
      ) : null}

      {plan.map((ex, index) => {
        const active = index === selected.exercise;
        const done = doneCount(index);
        const state = done >= ex.sets ? "done" : done > 0 ? "progress" : "todo";
        return (
          <section key={ex.id} className={`logger-ex logger-ex--${state}${active ? " logger-ex--active" : ""}`}>
            <button type="button" className="logger-ex-head" onClick={() => selectExercise(index)} aria-expanded={active}>
              <strong>{index + 1}. {ex.title}</strong>
              <span className={`logger-status logger-status--${state}`}>
                {state === "done" ? <><Icon name="check" /> Done</> : `${done}/${ex.sets} sets`}
              </span>
            </button>
            <div className="logger-segments" aria-hidden="true">
              {Array.from({ length: ex.sets }, (_, i) => {
                const entry = entries[setKey(ex.id, i + 1)];
                return <i key={i} className={entry && !entry.failed ? "is-done" : undefined} />;
              })}
            </div>
            {active ? (
              <div className="logger-body">
                {ex.description ? <p className="field-hint">{ex.description}</p> : null}
                <p className="field-hint">Target {ex.rep_min}-{ex.rep_max} reps{ex.is_bodyweight ? " · bodyweight" : ""}{ex.is_assisted ? " · assisted, less is better" : ""}{ex.is_per_hand ? " · weight per hand" : ""}</p>
                {lastComments[ex.id] ? <p className="logger-note">Last note: {lastComments[ex.id]}</p> : null}
                <div className="logger-chips">
                  {Array.from({ length: setCount }, (_, i) => i + 1).map((n) => {
                    const entry = entries[setKey(ex.id, n)];
                    const cls = `logger-chip${n === selected.set ? " logger-chip--current" : ""}${entry ? " logger-chip--done" : ""}${entry?.failed ? " logger-chip--failed" : ""}`;
                    return (
                      <button key={n} type="button" className={cls} onClick={() => select({ exercise: index, set: n })} aria-label={`Set ${n}${entry ? entry.failed ? " not saved" : " done" : ""}`} aria-current={n === selected.set}>
                        {entry && !entry.failed ? <Icon name="check" /> : null}{n}
                      </button>
                    );
                  })}
                </div>
                {suggestion && !suggestionApplied ? (
                  <div className="logger-suggest">
                    <span>{suggestion.text}</span>
                    <Button variant="secondary" onClick={() => setInputs({ reps: String(suggestionInput?.reps), weight: String(suggestionInput?.weight) })}>Apply</Button>
                  </div>
                ) : null}
                <p className="logger-last">{last ? `Last time: ${formatSet(last, ex.is_per_hand)}` : "Last time: none"}</p>

                <Stepper chip={delta(parsed?.reps ?? null, last?.reps ?? null)} label="Reps" value={inputs.reps} mode="numeric" onChange={(v) => setInputs({ ...inputs, reps: v })} onStep={(d) => step("reps", d)} />
                {ex.is_bodyweight ? null : (
                  <Stepper chip={weightDelta(parsed?.weight ?? null, last && ex.is_per_hand ? { ...last, weight: perHandOf(last.weight) } : last, ex.is_assisted)} label={ex.is_assisted ? "Assistance (kg)" : ex.is_per_hand ? "Weight per hand (kg)" : "Weight (kg)"} value={inputs.weight} mode="decimal" onChange={(v) => setInputs({ ...inputs, weight: v })} onStep={(d) => step("weight", d)} />
                )}
                {ex.is_per_hand && parsed?.weight ? <p className="field-hint">2 × {parsed.weight} kg = {totalOfPerHand(parsed.weight)} kg total</p> : null}

                <div className="field">
                  <label htmlFor="comment">Note for this exercise (optional)</label>
                  <input id="comment" className="field-control" value={comments[ex.id] ?? ""} onChange={(e) => setComments({ ...comments, [ex.id]: e.target.value })} />
                </div>
                {error ? <p className="field-error">{error}</p> : null}
                <Button className="logger-validate button--large" onClick={validate}>
                  {entries[setKey(ex.id, selected.set)] ? "Update set" : "Validate set"}
                </Button>
              </div>
            ) : null}
          </section>
        );
      })}
    </div>
  );
}

function Stepper({ chip, label, value, mode, onChange, onStep }: { chip: Delta | null; label: string; value: string; mode: "numeric" | "decimal"; onChange: (v: string) => void; onStep: (d: 1 | -1) => void }) {
  return (
    <div className="stepper">
      <span className="stepper-label">{label}{chip ? <b key={chip.text} className={`delta delta--${chip.tone}`}>{chip.text}</b> : null}</span>
      <div className="stepper-row">
        <button type="button" className="stepper-btn" aria-label={`Decrease ${label}`} onClick={() => onStep(-1)}><Icon name="minus" width={24} height={24} /></button>
        <input className="stepper-input" inputMode={mode} value={value} onChange={(e) => onChange(e.target.value)} aria-label={label} placeholder="-" />
        <button type="button" className="stepper-btn" aria-label={`Increase ${label}`} onClick={() => onStep(1)}><Icon name="plus" width={24} height={24} /></button>
      </div>
    </div>
  );
}
