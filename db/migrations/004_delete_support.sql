-- Exercises and sessions (templates) can be deleted. Past workouts stay (they feed the stats):
-- they keep the session name and lose the link to the deleted template; sets of a deleted exercise go with it.
ALTER TABLE workout_session ADD COLUMN template_name text;
UPDATE workout_session s SET template_name = t.name FROM template t WHERE t.id = s.template_id;
ALTER TABLE workout_session ALTER COLUMN template_id DROP NOT NULL;
ALTER TABLE workout_session DROP CONSTRAINT workout_session_template_id_fkey,
  ADD CONSTRAINT workout_session_template_id_fkey FOREIGN KEY (template_id) REFERENCES template(id) ON DELETE SET NULL;
ALTER TABLE set_log DROP CONSTRAINT set_log_exercise_id_fkey,
  ADD CONSTRAINT set_log_exercise_id_fkey FOREIGN KEY (exercise_id) REFERENCES exercise(id) ON DELETE CASCADE;
ALTER TABLE template_exercise DROP CONSTRAINT template_exercise_exercise_id_fkey,
  ADD CONSTRAINT template_exercise_exercise_id_fkey FOREIGN KEY (exercise_id) REFERENCES exercise(id) ON DELETE CASCADE;
ALTER TABLE exercise DROP COLUMN archived;
