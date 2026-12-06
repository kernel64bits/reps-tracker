# Reps tracker

A single-user gym rep-tracking app. Next.js, plain `pg`, PostgreSQL, Better Auth (email and password, no public sign-up). Runs locally in Docker; Vercel and Neon later.

## Run locally

```sh
docker compose up --build        # http://localhost:3000
```

Create the one account (sign-up is disabled):

```sh
docker compose exec app npm run user:create -- you@example.com 'a-long-password'
```

## Verify

```sh
docker compose run --rm tools npm run verify   # types, lint, unit tests, build
```

Integration and e2e tests: `npm run test:integration`, `npm run test:e2e` (see `compose.yaml` profiles `tools` and `test`).
