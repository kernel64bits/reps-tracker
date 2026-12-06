# ADR 003: Lazy auto-close and timestamp stopwatch

Status: accepted. Date: 2026-12-06.

Context: the user may forget to finish a session; Vercel has no always-on process and a cron is extra setup.

Decision: when session state is loaded, an open session with no activity for more than 1 hour is closed (`auto_closed`, `ended_at` = last logged set or `started_at`). The stopwatch is derived from `started_at` and `warmup_ended_at`.

Consequences: no cron and no client timers to keep in sync. A session can stay `open` in the database until the next request, which is invisible to the user. Cron is parked in ideas.
