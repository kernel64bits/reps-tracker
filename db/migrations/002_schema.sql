-- Application tables, see docs/data-model.md.

CREATE TABLE exercise (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text NOT NULL DEFAULT '',
  rep_min int NOT NULL CHECK (rep_min > 0),
  rep_max int NOT NULL,
  weight_step numeric(5,2) NOT NULL DEFAULT 2.5 CHECK (weight_step > 0),
  is_bodyweight boolean NOT NULL DEFAULT false,
  archived boolean NOT NULL DEFAULT false,
  CHECK (rep_max >= rep_min)
);

CREATE TABLE template (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  position int NOT NULL
);

CREATE TABLE template_exercise (
  template_id uuid NOT NULL REFERENCES template(id) ON DELETE CASCADE,
  exercise_id uuid NOT NULL REFERENCES exercise(id),
  position int NOT NULL,
  set_count int NOT NULL CHECK (set_count > 0),
  PRIMARY KEY (template_id, exercise_id)
);

CREATE TABLE workout_session (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  template_id uuid NOT NULL REFERENCES template(id),
  status text NOT NULL CHECK (status IN ('open', 'finished', 'auto_closed')),
  started_at timestamptz NOT NULL,
  warmup_ended_at timestamptz,
  ended_at timestamptz
);
CREATE UNIQUE INDEX workout_session_one_open ON workout_session (status) WHERE status = 'open';

CREATE TABLE set_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id uuid NOT NULL REFERENCES workout_session(id) ON DELETE CASCADE,
  exercise_id uuid NOT NULL REFERENCES exercise(id),
  set_number int NOT NULL CHECK (set_number > 0),
  reps int NOT NULL CHECK (reps >= 0),
  weight_kg numeric(6,2),
  logged_at timestamptz NOT NULL DEFAULT now(),
  comment text,
  UNIQUE (session_id, exercise_id, set_number)
);
