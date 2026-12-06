-- Templates A and B with their exercises (French titles verbatim from the user's notes), no logs. Idempotent.

INSERT INTO template (name, position) VALUES ('A', 1), ('B', 2) ON CONFLICT (name) DO NOTHING;

CREATE TEMP TABLE seed (tpl text, pos int, title text, description text, rep_min int, rep_max int, sets int, bw boolean) ON COMMIT DROP;
INSERT INTO seed VALUES
  ('A', 1, 'RDL', 'par main', 10, 12, 4, false),
  ('A', 2, 'Extension lombaire', '', 12, 15, 2, false),
  ('A', 3, 'Tractions prise large (6-10)', '', 6, 10, 3, false),
  ('A', 4, 'Traction prise neutre (6-10)', '', 6, 10, 3, false),
  ('A', 5, 'Low row machine (8-12), position 7', '', 8, 12, 3, false),
  ('B', 1, 'Presse à cuisses, pieds hauts et écartés, dos plaqué', '', 10, 12, 3, false),
  ('B', 2, 'Hip thrust (machine ou barre)', '', 8, 12, 3, false),
  ('B', 3, 'Leg curl', '', 8, 12, 3, false),
  ('B', 4, 'Fentes ou split squat au poids du corps, puis avec haltères légers', 'par jambe', 8, 10, 2, true),
  ('B', 5, 'Pompes', '', 8, 12, 3, true),
  ('B', 6, 'Extension triceps à la poulie', '', 10, 12, 2, false),
  ('B', 7, 'Mollets debout', '', 12, 15, 3, false);

INSERT INTO exercise (title, description, rep_min, rep_max, is_bodyweight)
SELECT s.title, s.description, s.rep_min, s.rep_max, s.bw FROM seed s
WHERE NOT EXISTS (SELECT 1 FROM exercise e WHERE e.title = s.title);

INSERT INTO template_exercise (template_id, exercise_id, position, set_count)
SELECT t.id, e.id, s.pos, s.sets FROM seed s
JOIN template t ON t.name = s.tpl
JOIN exercise e ON e.title = s.title
ON CONFLICT (template_id, exercise_id) DO NOTHING;
