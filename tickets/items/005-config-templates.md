# 005 — Config: templates

Status: done

Purpose: define what each session type contains.

Scope: `/config/templates` list, create template (name), `/config/templates/[id]`: add/remove exercise, set count per exercise, move up/down buttons (swap positions in one transaction).

Acceptance:
- Order and set counts persist and drive use mode.
- Template name unique; set count at least 1.
- Changing the plan while a session is open does not delete logged sets.
- e2e: reorder and change set count.

Dependencies: 004.

Validation: verify and e2e pass (templates.spec.ts: create, add, reorder, set count, remove; 375px). Up/down is one atomic UPDATE of all positions.
