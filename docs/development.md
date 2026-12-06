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
- Create the account: `CREATE_USER_PASSWORD=... docker compose run --rm -e CREATE_USER_PASSWORD tools npm run user:create -- <email> "<Name>"`. Re-run with a new password to reset (script updates if the user exists).
- `docker compose down -v` deletes local data.
- Tickets: see [tickets/README](../tickets/README.md).
