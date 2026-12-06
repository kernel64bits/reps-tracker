# 010 — Deploy to Vercel and Neon

Status: done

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

Validation (2026-12-06): first production deploy built and migrated Neon (`Applied 001` to `004` in the build log, before `next build`). The public production domain is `https://reps-tracker-lilac.vercel.app`; `BETTER_AUTH_URL` was first set to a stale `-shravanoronana` URL (sign-in returned `403 INVALID_ORIGIN`), corrected to the lilac domain and redeployed. The account was created with `admin.sh prod user` and sign-in works on production (confirmed by the owner). `docs/deployment.md` documents the setup, the variables and the troubleshooting. No secrets in Git (the auth secret and DB URL live in the keychain). Not verified: that the cookie is `Secure` with a 30-day lifetime, that the seeded templates show on the production site, and a full session logged from the phone.
