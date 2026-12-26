# ADR 004: Several accounts, separate data

Status: accepted. Date: 2026-12-26. Replaces the single-user part of [ADR 001](001-lean-single-user.md).

Context: a second person is going to use the app, with their own sessions and reps.

Decision: `user_id` on `exercise`, `template` and `workout_session`; the other app tables are reached through them. Every query and server action filters by the signed-in user, and each has a cross-account test (`tests/integration/isolation.test.ts`). Isolation is enforced in application SQL, not by PostgreSQL row-level security. New accounts start empty; accounts are still created by script only, with no sign-up, roles or sharing.

Consequences: template names and the single open session are per account. A forgotten filter leaks data, which is what the cross-account tests are for. The `user_id` columns stay nullable so that the seed can exist before the first account.
