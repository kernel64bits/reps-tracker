# Requirements

reps-tracker is a personal gym rep tracker. A few accounts, each with its own data, about 3 sessions a week, used mostly on a phone between sets. UI and code are in English; seeded exercise content stays in French, verbatim from the user's notes.

## Scope

- A few accounts created by the admin; each sees only its own exercises, templates, sessions and stats. A new account starts empty (the first one gets the seed data). No sharing, no roles.
- Email + password login (Better Auth). Session cookie lasts 30 days, rolling. No sign-up page, no self-service password reset (change it with `scripts/admin.sh <local|prod> password <login>`). Passkeys later (see [ideas](ideas.md)).
- Two separate areas: **use mode** (`/`, `/session/...`, `/history`) never edits the plan; **config mode** (`/config/...`) edits exercises and templates. Config is reachable from the nav at any time, even mid-session.
- No offline mode, no images, no stats, no rest timer in v1.

## Vocabulary

- **Exercise**: title, description, rep range, weight step, bodyweight flag.
- **Template** (session type): A, B (seeded), C can be added in config. Ordered list of exercises, each with a set count.
- **Session**: one workout done from a template.
- **Set log**: reps and weight for one set of one exercise in a session.

## Config mode

1. Exercises: create, edit, archive/unarchive (never delete). Fields: `title`, `description`, `rep_min`, `rep_max`, `weight_step` (kg, default 2.5), `is_bodyweight`.
2. Templates: create (name A/B/C...), rename. Edit ordered exercise list: add an exercise, remove it, set its number of sets, reorder by pressing and holding an exercise box then dragging it (mouse: drag), or with the up/down buttons.
3. Changes apply immediately, including to an open session (it reads the template live). Logged sets are never deleted by a config change.

## Use mode

### Session flow

1. Home `/`: if a session is open, show "Resume"; otherwise one card per template, in order: its exercises with set counts, "Last done: today / yesterday / N days ago / never" (calendar days, from the latest finished session), and **Start**. The suggested next template (the one after the latest finished session's template, A, B, C, A...; the first one with no history) gets a "Suggested next" badge and the primary button.
2. Choose a template, press **Start**: the session is created and a stopwatch starts in the **warmup** phase.
3. Press **Start workout**: warmup ends (`warmup_ended_at`), the stopwatch now shows workout time.
4. Log sets exercise by exercise (below).
5. Press **Finish session**: `ended_at` set, status `finished`.

The stopwatch is computed from timestamps (`started_at`, `warmup_ended_at`), never from a client counter, so it survives reload.

**Lazy auto-close**: on each request that loads session state, if the open session's last logged set (or `started_at` if none) is more than 1 hour ago, it is closed with status `auto_closed` and `ended_at` = time of the last logged set (or `started_at`). No cron.

### Set logging screen

- Progress is always visible: "Exercise 3/5 · Set 2/4". The current exercise/set is highlighted, done sets are checked. Free order is allowed (tap any exercise/set); the default is the next unlogged set.
- One large **Validate set** button. There is no "add a set" button in use mode: set counts come from the template, read live (if the count changes mid-session, the new plan shows; already logged sets stay).
- Each set shows "last time: 10×20" (reps × kg of the same exercise and set number in the previous finished session that has it).
- **Prefill** of the inputs:
  - set N: last session's set N of this exercise;
  - later sets in the current session: the previous set of this session (a mid-exercise weight change carries forward);
  - first time ever: reps = `rep_min`, weight empty.
- **Inputs**: reps and weight each have large −/+ buttons (reps step 1, weight step = exercise `weight_step`) and the value is tappable to type it (`inputMode="decimal"`, kg with decimals like 2.5).
- **Progress feedback** (double progression: reach `rep_max` on every set, then add weight and go back to `rep_min`; nothing is auto-increased). Client-only, nothing stored:
  - delta chips next to reps and weight vs the same set last time ("+1", "−2.5 kg", "="; none without history);
  - "time to increase" banner when every set at last session's heaviest weight reached `rep_max`: "Last time: 12/12/12 at 20 kg → try 22.5 kg × 8" with **Apply** (sets weight + `rep_min`); never for exercises without weight;
  - when the last set of an exercise is validated, a toast (~3.5 s, tap to dismiss): reps per set with deltas and the total; if the heaviest weight beats last session's, a CSS-only confetti toast "New weight 22.5 kg (+2.5)" (~3 s). `prefers-reduced-motion`: text only.
- **Assisted** exercises (counterweight machines): the logged weight is the assistance, so less is better. Deltas flip colour, the suggestion lowers assistance by one step (never below 0), the recap shows "Less assistance", and no volume. Exclusive with bodyweight.
- **Per hand** exercises (dumbbells): the logger asks for one dumbbell and shows the total underneath; the stored weight (history, volume, stats) is always the total. The weight step is per dumbbell. Last-time and suggestions are shown per hand. Exclusive with bodyweight and assisted.
- **Bodyweight** exercises: reps only: the logger and history edit have no weight input, and sets are stored as 0 kg. Weight stays nullable in the database (older sets may be null; both mean no weight).
- **Per side** exercises (par main / par jambe) are one entry per set; the note lives in the exercise description.
- **Comment**: optional free text per exercise (stored on the set_log row), shown at the next session for that exercise (see [data model](data-model.md#comment-decision)).
- **Save failure**: the set stays in page state and shows "Not saved, retry". No offline queue.
- A logged set can be corrected in place during the session (tap it, change, validate again).

### History

- `/history`: list of sessions (date, template, duration, status), newest first.
- `/history/[id]`: read-only detail by exercise with sets, comments and timings. Past sets can be corrected there (edit reps/weight, comment). Nothing else is editable.
- A session (in progress included) can be deleted with its sets: swipe it left on `/history`, or use **Delete** at the bottom of `/history/[id]`. Both ask for confirmation.

## PWA

Web manifest + icons, `display: standalone`. No service worker.

## Seed data

Seeded by migration (French, verbatim titles). Weights are not seeded; no history is imported as logs. Set counts are derived from the notes' entries.

Séance A (template `A`):

| Exercise | Reps | Sets | Note |
|---|---|---|---|
| RDL | 10-12 | 4 | "par main" in description |
| Extension lombaire | 12-15 | 2 | |
| Tractions prise large (6-10) | 6-10 | 3 | |
| Traction prise neutre (6-10) | 6-10 | 3 | |
| Low row machine (8-12), position 7 | 8-12 | 3 | |

Séance B (template `B`):

| Exercise | Reps | Sets | Note |
|---|---|---|---|
| Presse à cuisses, pieds hauts et écartés, dos plaqué | 10-12 | 3 | |
| Hip thrust (machine ou barre) | 8-12 | 3 | |
| Leg curl | 8-12 | 3 | notes say "2 à 5 sets"; 3 chosen |
| Fentes ou split squat au poids du corps, puis avec haltères légers | 8-10 | 2 | par jambe; bodyweight, optional weight |
| Pompes | 8-12 | 3 | bodyweight |
| Extension triceps à la poulie | 10-12 | 2 | |
| Mollets debout | 12-15 | 3 | |

Assumptions: rep ranges not in the notes (RDL, Extension lombaire, Leg curl, Pompes) are guesses and are editable in config. The RDL set count (4) is a guess. Weight steps default to 2.5 kg.
