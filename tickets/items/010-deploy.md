# 010 — Deploy to Vercel and Neon

Status: todo

Purpose: run the app in production.

Scope: Vercel project, Neon database (Marketplace), env vars (`DATABASE_URL`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`), migrations run during the Vercel build (as in danse-competition), create the account with `user:create` against production, short `docs/deployment.md`.

Acceptance:
- Production sign-in works and the cookie is `Secure`, 30 days.
- Seeded templates are present; a full session can be logged from the phone.
- No secrets in Git.

Dependencies: 002, 003, 009 (optional).
