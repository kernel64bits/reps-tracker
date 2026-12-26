-- Multi-user: exercises, templates and workout sessions belong to an account; set_log and template_exercise
-- inherit ownership from their parents.
ALTER TABLE exercise ADD COLUMN user_id uuid REFERENCES "user"(id) ON DELETE CASCADE;
ALTER TABLE template ADD COLUMN user_id uuid REFERENCES "user"(id) ON DELETE CASCADE;
ALTER TABLE workout_session ADD COLUMN user_id uuid REFERENCES "user"(id) ON DELETE CASCADE;

-- Existing data goes to the oldest account. Without any account (fresh database, seed rows) it stays NULL
-- until the first account claims it (scripts/create-user.ts).
UPDATE exercise SET user_id = (SELECT id FROM "user" ORDER BY "createdAt", id LIMIT 1);
UPDATE template SET user_id = (SELECT id FROM "user" ORDER BY "createdAt", id LIMIT 1);
UPDATE workout_session SET user_id = (SELECT id FROM "user" ORDER BY "createdAt", id LIMIT 1);

-- Template names are unique per account, and each account has at most one open session.
ALTER TABLE template DROP CONSTRAINT template_name_key,
  ADD CONSTRAINT template_user_id_name_key UNIQUE (user_id, name);
DROP INDEX workout_session_one_open;
CREATE UNIQUE INDEX workout_session_one_open ON workout_session (user_id) WHERE status = 'open';

CREATE INDEX exercise_user_id_idx ON exercise (user_id);
CREATE INDEX workout_session_user_id_idx ON workout_session (user_id);
