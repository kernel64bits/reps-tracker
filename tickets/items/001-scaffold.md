# 001 — Scaffold from danse-competition

Status: done

Purpose: start from the reference project's stack, Docker setup and design system, without competition code.

Scope: Next.js + TypeScript, Docker Compose (app, postgres, tools, e2e), `pg` pool, migration runner, lint/test setup, design system and mobile app shell with nav (Home, History, Config, Sign out). Remove events, scoring, judges, admin area, email and rate-limit code. Rename to reps-tracker.

Acceptance:
- `docker compose up --build` serves the app; `check`, `test` pass.
- No competition-specific code, routes or docs remain.
- Nav works at 375px.

Dependencies: none.

Validation: scaffold runs in Docker; verify passes.
