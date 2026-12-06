# 004 — Config: exercises

Status: todo

Purpose: manage the exercise catalog.

Scope: `/config/exercises` list (archived hidden behind a toggle), create/edit form (title, description, rep_min, rep_max, weight_step, is_bodyweight), archive/unarchive. No delete.

Acceptance:
- Validation errors shown for empty title, `rep_max < rep_min`, `weight_step <= 0`.
- Archived exercises disappear from the "add exercise" choice of templates but stay in history.
- Config link is in the nav on every page.
- e2e: create, edit, archive; layout check at 375px.

Dependencies: 002, 003.
