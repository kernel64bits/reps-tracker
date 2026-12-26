# Deployment

Production runs on Vercel (app) and Neon (PostgreSQL), connected through the Vercel Marketplace Neon integration. Vercel deploys on every push to the production branch and runs the migrations during the build. Nothing else is deployed from this machine.

## How it fits together

| Piece | What it does |
|---|---|
| Vercel Git integration | Builds and deploys production on push. `vercel.json` skips every non-production build (no Preview deployments). |
| `vercel-build` script | Runs `db:migrate` with `DATABASE_URL_UNPOOLED` (direct URL), then `next build`. Keep the dashboard Build Command at its default so this script is used. |
| Neon integration | Created the Neon project and injects the database variables into Vercel Production. |
| `scripts/admin.sh` | Host wrapper (zsh, run on the Mac) for admin commands: account creation now, database reset in ticket 012. It reads two secrets from the macOS keychain. |

## Environment variables (Vercel, Production only)

| Variable | Source | Purpose |
|---|---|---|
| `DATABASE_URL` | Neon integration (pooled URL) | Application queries |
| `DATABASE_URL_UNPOOLED` | Neon integration (direct URL) | Migrations at build time |
| `BETTER_AUTH_SECRET` | Set by hand, sensitive | Signs and encrypts Better Auth data. Same value as the keychain item `reps-prod-auth-secret`. |
| `BETTER_AUTH_URL` | Set by hand | `https://reps-tracker-lilac.vercel.app`, the public production domain (change it if a custom domain is added). Not the `-kernel64bits` aliases: those sit behind Vercel's own login, and a wrong value makes every sign-in fail with `403 INVALID_ORIGIN`. |

The integration also adds variables the app does not use (`NEON_AUTH_*`, `NEON_DATA_API_URL`, `NEON_AI_GATEWAY_*`, `AWS_*`, `PG*`, `POSTGRES_*`). They are harmless. Never set `FEATURE_DESIGN_SYSTEM` on Vercel.

Preview and Development have no variables on purpose.

## One-time manual steps

Status on 2026-12-06: steps 1 to 4 are done; step 5 onwards is still to do.

1. **Vercel project**: import the GitHub repository `kernel64bits/reps-tracker` as a Next.js project (done: project `reps-tracker`). Keep the Build Command and Install Command at their defaults.
2. **Neon**: add it through Vercel Marketplace Storage and connect it to the project (done). Confirm that `DATABASE_URL` and `DATABASE_URL_UNPOOLED` exist for Production on the Environment Variables screen.
3. **Auth variables** (done): `BETTER_AUTH_SECRET` (sensitive) and `BETTER_AUTH_URL` for Production only. To redo them, generate a new secret and store it in the keychain first, because Vercel never shows a sensitive value again:
   ```sh
   secret="$(openssl rand -base64 32 | tr -d '\n')"
   printf 'add-generic-password -U -s reps-prod-auth-secret -a "%s" -w "%s"\n' "$USER" "$secret" | security -i >/dev/null
   printf %s "$secret" | vercel env add BETTER_AUTH_SECRET production --sensitive --yes
   unset secret
   ```
   A new secret signs everyone out. It does not change stored passwords.
4. **Local link** (done, optional): `vercel link --yes --project reps-tracker` in the repository. It creates `.vercel/`, which is gitignored. It also creates `.env.local` (a short-lived token); delete that file, nothing uses it.
5. **Keychain: the direct database URL** (to do). In the Neon console open the project, click Connect, turn **off** connection pooling, and copy the connection string. Its host must not contain `-pooler`. Then store it, typing or pasting the value at the prompt (never in the command line, a file, a chat or Git):
   ```sh
   security add-generic-password -s reps-prod-db-url -a "$USER" -w
   ```
   `DATABASE_URL_UNPOOLED` cannot be read back from Vercel (it is marked sensitive, and `vercel env pull` returns the placeholder `[SENSITIVE]`), so the Neon console is the source.
6. **Keychain: the auth secret** (done by step 3). To check without printing it: `security find-generic-password -s reps-prod-auth-secret >/dev/null && echo present`.
7. **First deploy** (to do): commit `vercel.json` and push to the production branch. In the Vercel build log confirm the migration lines (`Applied 001_...`) appear before `next build`, and that the build succeeds. A Preview build is skipped by design.
8. **Create the account** (to do), see below.

If the keychain is lost or the project is recreated, repeat steps 3 to 6.

## Create the account

After the first deploy has migrated the database:

```sh
./scripts/admin.sh prod user <login> ["Display name"]
```

- It asks for the password twice at a hidden prompt, then prints the target host and database name (never the credentials) and creates the account.
- A login without `@` is stored as `<login>@reps.local`. Sign in on the Vercel URL with the login you typed.
- It refuses a pooled URL (`-pooler` host) and any URL that is not `postgres://` or `postgresql://`.
- Secrets and the password reach the container by name (`-e NAME`), so they never appear in the process list. They live only in the script's process and are not written to disk.
- For the local database use `./scripts/admin.sh local user <login>`. `npm run user:create -- <login> <password>` still works for CI and the e2e setup.
- Override a keychain value for one run by exporting `BETTER_AUTH_SECRET` or `ADMIN_DATABASE_URL` in the shell first.

Run it again for each further account. Only the first account gets the seed templates; the others start empty.

## Adding a second account (first multi-user deploy)

Migration `007_multi_user.sql` gives all existing data to the oldest account. In this order:

1. In the Neon console, create a backup branch of the production branch.
2. Push to deploy: the build runs the migration. Check that `Applied 007_multi_user.sql` appears in the build log, then sign in and check your data.
3. Only then create the second account with `./scripts/admin.sh prod user <login>`.

## Change a password

```sh
./scripts/admin.sh prod password <login>
```

It asks for the new password twice, changes it and signs that account out on every device. Exercises, sessions and history are kept. Use `local` for the local database. No redeploy is needed.

## Reset the database

To start from a clean database (same Neon project, same URLs and variables):

```sh
./scripts/admin.sh prod reset
```

1. It prints a **dry run**: the target host and database name, then every schema with its tables and row counts. Nothing is written yet.
2. For prod you must type the database name to confirm. For `local` you answer `y`. Anything else aborts with nothing changed.
3. It drops the schemas in one transaction, recreates `public` and re-runs the migrations itself, so no redeploy is needed.
4. All accounts are removed too: run `./scripts/admin.sh prod user <login>` afterwards.

The Neon-owned schemas (`neon`, `neon_auth`) are never touched. The reset refuses to run if an extension is installed in a schema it would drop. It uses the same keychain item (`reps-prod-db-url`) and the same pooled-URL refusal as `user`. `npm run db:reset` (dry run) and `npm run db:reset -- --yes` do the same against whatever `DATABASE_URL` points to.

## Checks and troubleshooting

- **Build fails in `db:migrate` with a connection or empty-URL error**: `DATABASE_URL_UNPOOLED` is missing for Production. Re-link the Neon integration or add it, then redeploy.
- **Sign-in returns `403 INVALID_ORIGIN`** (check with `curl -s -X POST <url>/api/auth/sign-in/email -H 'Content-Type: application/json' -H 'Origin: <url>' -d '{"email":"x@reps.local","password":"wrong"}'`): `BETTER_AUTH_URL` does not match the URL you open. A wrong password on the right URL returns `401 INVALID_EMAIL_OR_PASSWORD`. Fix the variable, then redeploy (`vercel redeploy <deployment-url>`). Removing a variable needs a human approval: `vercel env rm <NAME> production --confirm-name <NAME>`.
- **The user is not listed in the Neon console's Auth page**: expected. That page shows Neon's managed Auth service. This app keeps its accounts in its own `user` and `account` tables (`neondb`, schema `public`); check them in the Neon SQL editor with `select email from "user";`.
- **Sign-in works locally but not on Vercel**: check `BETTER_AUTH_URL` matches the URL you open, and that `BETTER_AUTH_SECRET` is set for Production. Redeploy after changing a variable: a deployment keeps the variables it was built with.
- **`admin.sh prod user` says the host is pooled**: copy the direct string from the Neon console (pooling off) and update the keychain item with `security add-generic-password -U -s reps-prod-db-url -a "$USER" -w`.
- **The account was created but sign-in fails on prod**: confirm the printed host is the production host. The local database is the default when no prod URL is used, so check that you passed `prod`.
- **Neon rotates a password** (console reset): update the `reps-prod-db-url` keychain item and redeploy production, since Vercel syncs the integration variables but a deployment keeps the ones it was built with.
- Do not commit URLs, secrets or passwords. Use placeholders such as `you@example.com` in docs and tickets.
