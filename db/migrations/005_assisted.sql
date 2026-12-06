-- Assisted exercises (counterweight machines, e.g. assisted pull-ups): the logged number is the
-- assistance shown on the machine, so less is better. Exclusive with bodyweight.
ALTER TABLE exercise ADD COLUMN is_assisted boolean NOT NULL DEFAULT false,
  ADD CONSTRAINT exercise_bodyweight_xor_assisted CHECK (NOT (is_bodyweight AND is_assisted));
