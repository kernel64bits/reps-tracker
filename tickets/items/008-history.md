# 008 — History and corrections

Status: todo

Purpose: review and fix past sessions.

Scope: `/history` list (date, template, duration, status), `/history/[id]` detail by exercise with sets and comments, edit reps/weight/comment of past sets.

Acceptance:
- Sessions listed newest first; auto-closed ones are marked.
- Editing a past set updates last-time and prefill for the next session.
- Editing a finished session does not change its `ended_at`.
- e2e: open detail, correct a set.

Dependencies: 007.
