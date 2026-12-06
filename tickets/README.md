# Tickets

One stable numbered file per ticket in `items/`. Status: `todo`, `in-progress`, `blocked`, `done`. Files never move when status changes; `backlog.md` is the ordered index.

Each ticket has purpose, scope, acceptance, dependencies and (when done) validation. A ticket is done only when implemented and verified; note any verification limits. Tickets with visible behavior add or update a Playwright scenario for the main journey and the error path, plus a 375px check for layout.
