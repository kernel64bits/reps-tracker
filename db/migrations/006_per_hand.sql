-- Dumbbell exercises: while logging, the weight is typed per hand; the stored weight stays the total (2 x per hand).
-- Exclusive with bodyweight and assisted.
ALTER TABLE exercise ADD COLUMN is_per_hand boolean NOT NULL DEFAULT false,
  ADD CONSTRAINT exercise_per_hand_exclusive CHECK (NOT (is_per_hand AND (is_bodyweight OR is_assisted)));
