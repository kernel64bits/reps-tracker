# Architecture

One Next.js (App Router, TypeScript) application on Vercel, PostgreSQL on Neon (Docker Postgres locally). Same shape as danse-competition, reused and stripped of competition code.

```mermaid
flowchart TD
  Phone[Browser / PWA] --> App[Next.js on Vercel]
  App --> Auth[Better Auth, in-app]
  App --> DB[(PostgreSQL / Neon)]
  Auth --> DB
```

- Auth: Better Auth, email + password, sign-up closed, one account created by `npm run user:create`. Session cookie 30 days, rolling (`expiresIn` 30 d, `updateAge` 1 d). Every page and server action verifies the session.
- Data access: plain `pg`, hand-written SQL, no ORM. SQL migrations applied once by `scripts/migrate`.
- UI: danse-competition design system and app shell (mobile-first), trimmed. Software text in English.
- Time: all durations computed from stored timestamps. Lazy auto-close runs in the session loader (see [requirements](requirements.md#session-flow)).
- PWA: `app/manifest.ts` + icons only.

## Folder layout

```
src/app/                 routes, layouts, server actions entry points
src/features/exercises/  config: exercise CRUD (queries, actions, components)
src/features/templates/  config: templates and ordered exercises
src/features/sessions/   start, warmup, finish, auto-close, set logging, prefill
src/features/history/    list and detail, corrections
src/server/auth/         Better Auth setup, requireSession
src/server/db/           pg pool, query helpers
db/migrations/           numbered SQL files
scripts/                 migrate, user:create
docs/  tickets/
```

## Routes

| Route | Area | Purpose |
|---|---|---|
| `/login` | public | sign in |
| `/` | use | resume open session or pick a template |
| `/session/[id]` | use | stopwatch, warmup, exercises, set logging, finish |
| `/history` | use | sessions list |
| `/history/[id]` | use | detail, correct past sets |
| `/config` | config | links to exercises and templates |
| `/config/exercises`, `/config/exercises/new`, `/config/exercises/[id]` | config | exercise CRUD + archive |
| `/config/templates`, `/config/templates/[id]` | config | template list, exercise order and set counts |
| `/api/auth/*` | api | Better Auth |

Mutations are server actions (session checked in each). Use-mode features never import config mutations, which keeps the two areas separate.
