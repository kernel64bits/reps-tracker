# 012 — Admin database reset

Status: done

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

Validation (2026-12-06): `scripts/reset.ts` and `npm run db:reset` added; `admin.sh <local|prod> reset` added to the zsh wrapper. The Neon-owned schemas `neon` and `neon_auth` are never dropped (the integration may have created `neon_auth`). `tests/integration/reset.test.ts` (3 tests) passes against `reps_test`: the dry run changes nothing, `--yes` wipes data and extra schemas and rebuilds from the migrations, and an extension in a dropped schema is refused with nothing dropped. The full integration suite passes (12 tests); I also fixed a stale expectation in `database.test.ts` (it listed three migrations, `004_delete_support.sql` exists). Wrapper checked: extra argument exits 2, pooled and non-postgres URLs are refused, the local dry run only reads, and answering `n` aborts with nothing changed. Not verified: the destructive path through `admin.sh` on the local dev database (deliberately not run, it holds real data), and any run of `reset` against the real Neon database (the prod path shares its URL handling with `user`, which works on prod, but the dry run and the wipe themselves were not run there).
