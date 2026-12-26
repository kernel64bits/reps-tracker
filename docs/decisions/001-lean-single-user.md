# ADR 001: Lean, single-user app

Status: accepted, single-user part replaced by [ADR 004](004-multi-user.md). Date: 2026-12-06.

Context: personal tool, one user, phone, simplicity over completeness.

Decision: one account, no roles, no `user_id` columns on app tables, no sign-up, no password reset (admin script). No ORM, no offline mode, no service worker, no cron, no images in v1. Parked items are in [ideas](../ideas.md).

Consequences: very few edge cases and small code. Going multi-user later needs a migration adding `user_id` everywhere.
