# Agent notes

Reps tracker: a gym rep-tracking app; each account has its own data. English UI and code.

- Target device: the app is used mostly on an iPhone running the latest iOS (Safari). Design for touch and a phone-sized screen first, and check browser support for new CSS/JS features against current Safari, not just Chrome.
- Stack: Next.js (App Router), plain `pg` (no ORM), PostgreSQL, Better Auth (email + password, sign-up disabled).
- Work in Docker: `docker compose run --rm tools npm run verify` must pass before a change is done. E2E: `sh scripts/e2e.sh` (own app + `reps_e2e` database, dropped afterwards; never touches the dev `reps` database). Do not run `docker compose run --rm e2e` directly: it leaves `reps_e2e` and `web-e2e` behind.
- After each ticket commit, update this file in a follow-up commit if the work changed a command, a convention or a gotcha (keep it short; skip it when nothing changed).
- E2E gotcha: Playwright runs spec files in parallel workers and the app allows a single open session per user while all e2e tests share one account, so every e2e test that starts a session must live in `tests/e2e/session.spec.ts` (same worker, serial).
- Every new query and server action must scope by `user_id` (from `requireSession()`, never from the client), including ids received as arguments, and get a cross-account test in `tests/integration/isolation.test.ts`.
- Migrations live in `db/migrations` (applied by `npm run db:migrate`); never edit an applied migration.
- Change a password with `npm run user:password -- <login> <password>` (prod: `scripts/admin.sh prod password <login>`).
- Accounts are created only with `npm run user:create -- <login> <password>` (a login without "@" is stored as `<login>@reps.local`).
- Before implementing a ticket, choose the model for the work. Use the cheaper model (Haiku) for well-specified tickets that copy an existing pattern (CRUD pages, read-only views, config files). Use the stronger model (Sonnet) for tickets with real logic or UX feel (time handling, prefill rules, data correctness, core screens). State the choice and the reason in one line before starting; when delegating to a subagent, set its model explicitly.
- Never commit secrets, `.env*` files or real personal data. Use placeholders such as you@example.com.
