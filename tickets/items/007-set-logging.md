# 007 — Use mode: set logging screen

Status: todo

Purpose: the main screen used between sets.

Scope: progress "Exercise 3/5 · Set 2/4", highlighted current set, checked done sets, free order with next as default, big "Validate set", last-time display, prefill rules, −/+ steppers with `weight_step` (reps step 1) plus tap-to-type (`inputMode="decimal"`), bodyweight (reps only, optional weight), per-exercise comment shown from the previous session, "Not saved, retry" state, correcting a logged set in the session. No "add a set".

Acceptance:
- Prefill: set N from last session's set N; later sets from the previous set in this session; first time reps = `rep_min`, weight empty.
- Set counts follow the template live; logged sets stay when the count shrinks.
- A failed save keeps the values and offers retry; validating twice is idempotent (upsert).
- Unit tests for prefill and stepper logic; e2e for logging a full exercise; 375px check, buttons at least 44px.

Dependencies: 006.
