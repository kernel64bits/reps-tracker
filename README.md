# Reps tracker

A gym rep-tracking app where each account has its own data. Next.js, plain `pg`, PostgreSQL, Better Auth (email and password, no public sign-up). Runs locally in Docker; Vercel and Neon later.

## Try it locally

Needs Docker with Compose.

```sh
docker compose up --build        # app on http://localhost:3000 (migrations and seed run automatically)
```

In a second terminal, create an account (sign-up is disabled; any non-empty password is accepted; the first account gets the seed sessions A and B, later ones start empty):

```sh
docker compose exec app npm run user:create -- you 'any-password'
```

Open http://localhost:3000, sign in, then use a phone-sized window (about 375px wide). Pick session A or B, press **Start**, then **Start workout**, log sets, and **Finish session**; the result is in **History**. Templates and exercises are edited under **Config**. Stop with `docker compose down` (data is kept in a volume; `docker compose down -v` deletes it).

Note: `npm run test:e2e` runs against the same local database and leaves a few test sessions and templates behind.

## Verify

```sh
docker compose run --rm tools npm run verify   # types, lint, unit tests, build
```

Integration and e2e tests: `npm run test:integration`, `npm run test:e2e` (see `compose.yaml` profiles `tools` and `test`).
