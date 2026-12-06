# 002 — Single-user authentication

Status: done

Purpose: protect the app with one email + password account.

Scope: Better Auth email+password, sign-up disabled, `/login`, sign out, session check on every page and server action, `npm run user:create` (create or reset password), cookie lasts 30 days rolling (`expiresIn` 30 d, `updateAge` 1 d).

Acceptance:
- Anonymous visitors are redirected to `/login` on every page except `/login` and `/api/auth/*`.
- Wrong password shows a generic error.
- Session cookie expiry is 30 days and is extended by use (test the config values).
- `user:create` creates the user, or resets the password if it exists.

Out of scope: password reset by email, passkeys, rate limiting.

Dependencies: 001, 003 (auth tables in the baseline migration).

Validation: login, rolling session and user:create covered by the login e2e tests.
