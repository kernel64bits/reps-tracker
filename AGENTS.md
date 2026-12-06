# Agent notes

Reps tracker: a single-user gym rep-tracking app. English UI and code.

- Stack: Next.js (App Router), plain `pg` (no ORM), PostgreSQL, Better Auth (email + password, sign-up disabled).
- Work in Docker: `docker compose run --rm tools npm run verify` must pass before a change is done.
- Migrations live in `db/migrations` (applied by `npm run db:migrate`); never edit an applied migration.
- Accounts are created only with `npm run user:create -- <email> <password>`.
- Never commit secrets, `.env*` files or real personal data. Use placeholders such as you@example.com.
