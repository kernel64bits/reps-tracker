# Data model

PostgreSQL, plain SQL migrations in `db/migrations`. Application tables in the `public` schema; ids are `uuid` (`gen_random_uuid()`), timestamps `timestamptz`. Single user, so app tables carry no `user_id`.

## Auth tables

Owned by Better Auth (`user`, `session`, `account`, `verification`), created by its migration, in the same way as danse-competition (`neon_auth` schema). Not documented here; never edited by hand.

## exercise

| Column | Type | Notes |
|---|---|---|
| id | uuid pk | |
| title | text not null | unique among non-archived is not enforced |
| description | text not null default '' | e.g. "par main" |
| rep_min | int not null | check `rep_min > 0` |
| rep_max | int not null | check `rep_max >= rep_min` |
| weight_step | numeric(5,2) not null default 2.5 | kg, check `> 0` |
| is_bodyweight | boolean not null default false | |
| archived | boolean not null default false | |

## template

| Column | Type | Notes |
|---|---|---|
| id | uuid pk | |
| name | text not null unique | "A", "B", "C" |
| position | int not null | display order |

## template_exercise

| Column | Type | Notes |
|---|---|---|
| template_id | uuid fk -> template, on delete cascade | |
| exercise_id | uuid fk -> exercise | |
| position | int not null | order in the template, 1..n |
| set_count | int not null | check `set_count > 0` |

Primary key `(template_id, exercise_id)` (an exercise appears once per template). Unique `(template_id, position)` deferrable, so up/down swaps work in one transaction.

## workout_session

| Column | Type | Notes |
|---|---|---|
| id | uuid pk | |
| template_id | uuid fk -> template | session reads the template live |
| status | text not null | `open`, `finished`, `auto_closed` |
| started_at | timestamptz not null | stopwatch start (warmup begins) |
| warmup_ended_at | timestamptz null | set by "Start workout" |
| ended_at | timestamptz null | set when closed |

Partial unique index on `(status) where status = 'open'`: at most one open session.

## set_log

| Column | Type | Notes |
|---|---|---|
| id | uuid pk | |
| session_id | uuid fk -> workout_session, on delete cascade | |
| exercise_id | uuid fk -> exercise | |
| set_number | int not null | check `> 0` |
| reps | int not null | check `>= 0` |
| weight_kg | numeric(6,2) null | null for bodyweight without added weight |
| logged_at | timestamptz not null default now() | used for auto-close |

Unique `(session_id, exercise_id, set_number)`; re-validating a set is an upsert on this key (correction). `logged_at` is updated on correction only during the open session.

## Comment decision

Comment on an exercise within a session: a separate table, not a column on `set_log`, because a comment exists even before any set is logged and one comment per exercise per session avoids repeating text on every set.

`session_exercise_comment(session_id uuid fk cascade, exercise_id uuid fk, comment text not null, primary key (session_id, exercise_id))`. Empty comment = delete the row. "Last comment" for an exercise = the row from the most recent session (by `started_at`) before the current one that has one.

## Queries worth knowing

- Last time for (exercise, set N): latest `set_log` joined to a session with `status <> 'open'` and `id <> current`, ordered by `started_at desc`. If that session has no set N, fall back to its last set.
- Auto-close: `update workout_session set status='auto_closed', ended_at = coalesce((select max(logged_at) ...), started_at) where status='open' and coalesce(max logged_at, started_at) < now() - interval '1 hour'`.

## Seed

Migration `002_seed.sql` (idempotent) inserts the exercises and templates A and B from [requirements](requirements.md#seed-data), no logs.
