# ADR 002: Separate use mode and config mode

Status: accepted. Date: 2026-12-06.

Context: editing the plan while training is error-prone, but the user sometimes needs to fix the plan mid-session.

Decision: use mode (`/`, `/session`, `/history`) never edits the plan; config mode (`/config/*`) does and is always reachable. An open session reads its template live; logged sets are kept. No "add a set" button in use mode.

Consequences: a session has no snapshot of the plan. Removing an exercise from a template hides its logged sets in the live session view but they stay in history (history groups by logged exercise).
