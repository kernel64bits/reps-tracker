# 003 — Schema, migrations and seed

Status: todo

Purpose: create the tables in [data-model](../../docs/data-model.md) and the seed.

Scope: migration for `exercise`, `template`, `template_exercise`, `workout_session`, `set_log`, `session_exercise_comment` with the listed constraints; Better Auth tables; idempotent seed of templates A and B and their exercises per [requirements](../../docs/requirements.md#seed-data).

Acceptance:
- Migrations apply on an empty DB and reapplying is a no-op.
- Constraints reject: `rep_max < rep_min`, two open sessions, duplicate `(session, exercise, set_number)`.
- Seed gives A with 5 exercises and B with 7, French titles verbatim, no logs.
- Integration test covers the constraints and the seed counts.

Dependencies: 001.
