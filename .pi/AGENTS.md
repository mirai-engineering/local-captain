# Local Captain Minimal Rules

Use the local-captain extension for role behavior:

- `/cap-code` — code/development workflow, scout-first by default.
- `/cap-spy` — scout/discovery workflow for read-only mapping notes.
- `/cap-test` — test/log triage.
- `/cap-rev` — independent diff review.

No compatibility aliases are available for the MVP: do not use generic `/cap <role>`, `/cap-dev`, `/cap docs`, or `/spawn-local-captain`.

Separation of concerns:

- The main captain/human owns design, implementation decisions, and commits.
- Scout-gemma helpers gather context and write notes under `.agent_notes/`.
- Only the main captain pane may start the reusable helper pane. Helper panes must not call `spawn_local_captain_agent` or `/cap-*`; they should complete their assigned note and ask the captain/user if more context is truly needed.
- Reviewer/test/docs helpers are scoped verification or research roles.

Safety defaults:

- Helpers must not edit outside `.agent_notes/` unless explicitly started in direct captain mode.
- Do not run destructive commands, expose secrets, commit, push, or rewrite git history unless explicitly asked.
- Prefer concise, path-based notes over broad summaries.
