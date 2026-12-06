# 006 — Use mode: session lifecycle

Status: done

Purpose: start, time and finish a session.

Scope: home page (resume or choose template), Start (creates session, warmup stopwatch), Start workout (`warmup_ended_at`), Finish session (`ended_at`, `finished`), stopwatch from timestamps, lazy auto-close in the session loader (1 hour, `ended_at` = last set or `started_at`).

Acceptance:
- Stopwatch survives reload and shows warmup then workout time.
- Only one open session; home offers Resume.
- Unit test of the auto-close rule (with and without logged sets, boundary at 1 hour); integration test of the loader closing a stale session.
- Config remains reachable mid-session.

Dependencies: 003, 005 (seed is enough to start).

Validation: unit tests (auto-close boundary, stopwatch phases), integration test of the loader closing stale sessions, verify; e2e covers start, warmup, reload, start workout, finish, config mid-session.
