# Data model

PostgreSQL, plain SQL migrations in `db/migrations`. Application tables in the `public` schema; ids are `uuid` (`gen_random_uuid()`), timestamps `timestamptz`. Each account has its own data: `exercise`, `template` and `workout_session` carry a `user_id`; `template_exercise` and `set_log` belong to an account through their parent rows. Every query and action scopes by `user_id` (see [ADR 004](decisions/004-multi-user.md)).

## Auth tables

Owned by Better Auth (`user`, `session`, `account`, `verification`), created by its migration, in the same way as danse-competition (`neon_auth` schema). Not documented here; never edited by hand.

## exercise

| Column | Type | Notes |
|---|---|---|
| id | uuid pk | |
| user_id | uuid fk -> user, null | owner (see [Ownership](#ownership-migration-007)) |
| title | text not null | |
| description | text not null default '' | e.g. "par main" |
| rep_min | int not null | check `rep_min > 0` |
| rep_max | int not null | check `rep_max >= rep_min` |
| weight_step | numeric(5,2) not null default 2.5 | kg, check `> 0` |
| is_bodyweight | boolean not null default false | |
| is_per_hand | boolean not null default false | dumbbell exercise: the logger input is one dumbbell, the stored weight is the total (2 ×); exclusive with is_bodyweight and is_assisted |
| is_assisted | boolean not null default false | counterweight machine: logged weight is the assistance (less is better); exclusive with is_bodyweight |

## template

| Column | Type | Notes |
|---|---|---|
| id | uuid pk | |
| user_id | uuid fk -> user, null | owner |
| name | text not null | "A", "B", "C"; unique per `user_id` |
| position | int not null | display order |

## template_exercise

| Column | Type | Notes |
|---|---|---|
| template_id | uuid fk -> template, on delete cascade | |
| exercise_id | uuid fk -> exercise | |
| position | int not null | order in the template, 1..n |
| set_count | int not null | check `set_count > 0` |

Primary key `(template_id, exercise_id)` (an exercise appears once per template). No unique constraint on `(template_id, position)`: an up/down move is two plain updates (a duplicate position would only affect display order).

## workout_session

| Column | Type | Notes |
|---|---|---|
| id | uuid pk | |
| user_id | uuid fk -> user, null | owner |
| template_id | uuid fk -> template | session reads the template live |
| status | text not null | `open`, `finished`, `auto_closed` |
| started_at | timestamptz not null | stopwatch start (warmup begins) |
| warmup_ended_at | timestamptz null | set by "Start workout" |
| ended_at | timestamptz null | set when closed |

Partial unique index on `user_id` where `status = 'open'`: at most one open session per account.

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
| comment | text null | optional note for this exercise, shown next time (see below) |

Unique `(session_id, exercise_id, set_number)`; re-validating a set is an upsert on this key (correction). `logged_at` is updated on correction only during the open session.

## Comment decision

A nullable `comment` column on `set_log`: no extra table. The user writes the comment on any set of the exercise. "Last comment" for an exercise = the `comment` of the latest non-null `set_log` row of that exercise in a previous session (by `started_at`). A comment on an exercise with no logged sets is not supported (accepted trade-off).

## Queries worth knowing

- Last time for (exercise, set N): latest `set_log` joined to a session with `status <> 'open'` and `id <> current`, ordered by `started_at desc`. If that session has no set N, fall back to its last set.
- Auto-close: `update workout_session set status='auto_closed', ended_at = coalesce((select max(logged_at) ...), started_at) where status='open' and coalesce(max logged_at, started_at) < now() - interval '1 hour'`.

## Seed

Migration `003_seed.sql` (idempotent; `002_schema.sql` creates the tables) inserts the exercises and templates A and B from [requirements](requirements.md#seed-data), no logs.

## Ownership (migration 007)

`user_id` is nullable only for the seed: on a fresh database no account exists when the migrations run, so seed rows stay null until `createUser()` (`scripts/create-user.ts`) gives them to the first account. Every other account starts empty. On an existing database the migration gives all rows to the oldest account. Rows with a null `user_id` are visible to nobody, and app code always writes it.

## Deleting (migration 004)

Exercises and templates are deleted, not archived. Deleting an exercise cascades to its `set_log` rows and `template_exercise` rows. Deleting a template sets `workout_session.template_id` to null (the app copies the name into `workout_session.template_name` first), so past workouts stay in history, time and count stats; the weekly streak only counts sessions of existing templates.
