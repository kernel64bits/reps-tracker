# Development

Containers only, mirroring danse-competition. Needs Docker with Compose.

```sh
docker compose up --build                       # app (port 3000), postgres, migrations
docker compose exec app npm run db:migrate
docker compose run --rm tools npm run check     # types + lint
docker compose run --rm tools npm test
docker compose run --rm tools npm run test:integration
sh scripts/e2e.sh
```

- Compose creates `reps`, `reps_test` and `reps_e2e` databases on first start. All local credentials are disposable.
- Source is mounted for live reload; after package changes run `docker compose run --rm tools npm ci`.
- Migrations: add a numbered SQL file in `db/migrations` (`001_...`, `002_...`). Applied once, in a transaction; never edit an applied file.
- Create an account (the first one gets the seed templates, later ones start empty): `docker compose exec app npm run user:create -- <login> '<password>' [name]`. A login without "@" is stored as `<login>@reps.local`. The script fails if the account already exists; to change a password use `docker compose exec app npm run user:password -- <login> '<password>'`.
- `sh scripts/e2e.sh` (which wraps `docker compose run --rm e2e`) is isolated from the dev app: it starts its own app (`web-e2e`) on its own database `reps_e2e`, which `e2e-prepare` drops, recreates (idempotent, works on an existing postgres volume), migrates and seeds with the account `e2e@example.test` before every run. Your `reps` data and open session are never touched. Stop the leftovers with `docker compose --profile test stop web-e2e`.
- The script then stops `web-e2e` and drops `reps_e2e`, so nothing is left behind (the exit code is the test result). Running `docker compose run --rm e2e` alone skips that cleanup.
- Icons: `npx tsx scripts/make-icons.ts` regenerates `public/icons/`.
- `docker compose down -v` deletes local data.
- Tickets: see [tickets/README](../tickets/README.md).
