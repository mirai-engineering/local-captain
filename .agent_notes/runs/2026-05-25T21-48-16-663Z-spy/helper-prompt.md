Scout-gemma mode for the spy workflow. Use /skill:docs-research. Gather context only; do not implement.

You are already inside the reusable local-captain helper pane. Do not call spawn_local_captain_agent. Do not run /cap-code, /cap-spy, /cap-test, or /cap-rev. Only the captain pane may start/reuse the helper pane. If more context is needed, write that request in your note or ask the captain/user instead of spawning anything yourself.

Output: .agent_notes/docs_research.md
Run directory: .agent_notes/runs/2026-05-25T21-48-16-663Z-spy
Run manifest: .agent_notes/runs/2026-05-25T21-48-16-663Z-spy/manifest.json
Session log: .agent_notes/runs/2026-05-25T21-48-16-663Z-spy/helper-session.jsonl

Task: inspect this repo and the "local-captain" extension of `Pi` and tell me if I can switch between models while in the captain mode

Proceed immediately with allowed read-only actions; do not ask for confirmation before reading repo files/docs/logs relevant to the task.

Before your final response, you MUST call the write tool to create or overwrite exactly this note file: .agent_notes/docs_research.md. Do not merely print a section titled ".agent_notes/docs_research.md" in chat. The captain follow-up is triggered only after that file is non-empty and stable for a polling interval. Keep the note concise, factual, and path-based. Stop and ask only if the task needs broader permissions than this helper role allows.