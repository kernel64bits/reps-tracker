# 012 — Admin database reset

Status: todo

Model: Sonnet. Destructive, so the confirmation and the schema handling must be right.

Purpose: wipe the database and start clean (re-run the migrations, then create the user again), locally or on prod.

Scope:
- `npm run db:reset`: new `scripts/reset.ts`, ported from `danse-competition/scripts/admin/reset.ts`. It uses `DATABASE_URL`, lists each schema with table and row counts, then (only with `--yes`) drops the schemas in one transaction under the migration advisory lock (831027), recreates `public`, and calls `migrate()`. It refuses when an extension lives in a dropped schema. Without `--yes` it is a dry run that only prints the counts.
- Drop the Better Auth drift check and the grants placeholder from the port; reps-tracker has neither.
- `scripts/admin.sh <local|prod> reset` (extends ticket 011): runs the dry run first and prints the host and database name. For `prod` it then asks the user to type the database name before running with `--yes`. `local` asks for a plain `y`.
- A reset removes the account too. The script prints a reminder to run `admin.sh prod user <login>` afterwards. No redeploy is needed because the script runs the migrations itself.

Acceptance:
- Local: after `reset` the schema is rebuilt from `db/migrations` and the tables are empty.
- Prod: a typed-name mismatch aborts without touching the database. A matching name wipes it, then `user` restores the account and sign-in works.
- The URL, the user and the password never appear in output.
- An integration test covers the reset against the local `*_test` database (drop, migrate, empty tables). `docker compose run --rm tools npm run verify` passes.

Dependencies: 011.
