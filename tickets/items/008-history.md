# 008 — History and corrections

Status: done

Purpose: review and fix past sessions.

Scope: `/history` list (date, template, duration, status), `/history/[id]` detail by exercise with sets and comments, edit reps/weight/comment of past sets.

Acceptance:
- Sessions listed newest first; auto-closed ones are marked.
- Editing a past set updates last-time and prefill for the next session.
- Editing a finished session does not change its `ended_at`.
- e2e: open detail, correct a set.

Dependencies: 007.

Validation: e2e: finish, open history detail (timings, sets, note), correct a set, list shows Finished; 375px. Editing keeps ended_at and logged_at; last-time/prefill read set_log live.
