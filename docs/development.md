# Development

Containers only, mirroring danse-competition. Needs Docker with Compose.

```sh
docker compose up --build                       # app (port 3000), postgres, migrations
docker compose exec app npm run db:migrate
docker compose run --rm tools npm run check     # types + lint
docker compose run --rm tools npm test
docker compose run --rm tools npm run test:integration
docker compose run --rm e2e
```

- Compose creates `reps` and `reps_test` databases on first start. All local credentials are disposable.
- Source is mounted for live reload; after package changes run `docker compose run --rm tools npm ci`.
- Migrations: add a numbered SQL file in `db/migrations` (`001_...`, `002_...`). Applied once, in a transaction; never edit an applied file.
- Create the account: `docker compose exec app npm run user:create -- <login> '<password>' [name]`. A login without "@" is stored as `<login>@reps.local`. The script fails if the account already exists (no password reset; `docker compose down -v` starts over locally).
- The e2e tests need the account `e2e@example.test` with the password from `compose.yaml`, created the same way, and run against the local database.
- Icons: `npx tsx scripts/make-icons.ts` regenerates `public/icons/`.
- `docker compose down -v` deletes local data.
- Tickets: see [tickets/README](../tickets/README.md).
