# 010 — Deploy to Vercel and Neon

Status: todo

Purpose: run the app in production.

Scope: Vercel project, Neon database (Marketplace), env vars (`DATABASE_URL`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`), migrations run during the Vercel build (as in danse-competition), create the account with `user:create` against production, short `docs/deployment.md`.

Acceptance:
- Production sign-in works and the cookie is `Secure`, 30 days.
- Seeded templates are present; a full session can be logged from the phone.
- No secrets in Git.

Dependencies: 002, 003, 009 (optional).

State on 2026-12-06: the Vercel project `reps-tracker` exists and the Neon Marketplace integration is connected. `DATABASE_URL` and `DATABASE_URL_UNPOOLED` are set for Production only; Preview and Development have none. Already done (2026-12-06): Production has `BETTER_AUTH_SECRET` (sensitive; the same value is in the keychain item `reps-prod-auth-secret`) and `BETTER_AUTH_URL`. The framework preset is Next.js and the repository `kernel64bits/reps-tracker` is connected. `vercel.json` (uncommitted) skips non-production builds, since a Preview build would fail in `db:migrate` with no `DATABASE_URL_UNPOOLED`; this replaces turning Preview off in the dashboard.

Still to do: commit `vercel.json`, push so Vercel deploys once and migrates the schema. Ticket 011's `setup` re-creates any of the above that is missing, so it is the way to redo this.
- Optional: the integration also added variables the app does not use (`NEON_AUTH_*`, `NEON_DATA_API_URL`, `NEON_AI_GATEWAY_*`, `AWS_*`, `PG*`, `POSTGRES_*`); they are harmless.

Account creation moves to ticket 011 (`scripts/admin.sh prod user`).
