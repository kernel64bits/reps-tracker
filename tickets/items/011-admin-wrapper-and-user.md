# 011 — Admin wrapper and user creation

Status: blocked (code done; the prod check waits on 010)

Model: Haiku. Ports an existing pattern (`danse-competition/scripts/admin.sh`) and wraps the existing `user:create`.

Purpose: create the account on prod (and local) without typing secrets or the password on a command line or keeping them in a file.

Scope:
- `scripts/admin.sh <local|prod> user <login> [name]`, run on the macOS host. Same shape as danse-competition's wrapper, trimmed: no `admin.ts` CLI, no `admin.config.json`. Ticket 012 adds `reset` to the same script.
- `local`: gathers nothing, runs in the `tools` container with the Compose defaults.
- `prod`: gathers `BETTER_AUTH_SECRET` and the direct (unpooled) Neon URL as `ADMIN_DATABASE_URL`. Each comes from the environment, else the macOS keychain (`reps-prod-auth-secret`, `reps-prod-db-url`), else a hidden prompt. A pooled URL (`-pooler` host) or a non-postgres URL is refused. The script prints the target host and database (never the credentials) before writing. Values go to the container by name (`-e NAME`), never in argv.
- The password is read with a hidden prompt (asked twice) and passed as `ADMIN_PASSWORD`. `scripts/create-user.ts` accepts the password from argv or from `ADMIN_PASSWORD`; `npm run user:create` and the e2e setup keep working as before.
- `docs/deployment.md` documents the one-time manual steps, the keychain items and how to use the script.

Acceptance:
- `./scripts/admin.sh local user you` creates a local account after a hidden prompt.
- `./scripts/admin.sh prod user you` creates the account on the Neon production database; sign-in works on the Vercel URL.
- No secret or password in argv, Git, logs or error messages. Unknown target or command exits 2 with usage.
- `zsh -n scripts/admin.sh` passes. `docker compose run --rm tools npm run verify` passes.

Dependencies: 010 for the prod check (the project must have been deployed once so the schema is migrated).

Validation (2026-12-06): the script is zsh (`#!/usr/bin/env zsh`). `zsh -n` passes and `verify` passes. Checked locally: bad target, bad command and missing arguments exit 2; mismatched and empty passwords are refused; a pooled URL and a non-postgres URL are refused before any container starts; `local user` created an account in the Compose database (removed afterwards); the prod path read `reps-prod-auth-secret` from the keychain. Not verified: `prod user` against the real Neon database, because the `reps-prod-db-url` keychain item and the first deploy (ticket 010) are still to do. shellcheck does not support zsh and is not used.
