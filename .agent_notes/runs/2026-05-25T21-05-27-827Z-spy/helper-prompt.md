Scout-gemma mode for the spy workflow. Use /skill:docs-research. Gather context only; do not implement.

You are already inside the local-captain helper pane. Do not call spawn_local_captain_agent. Do not run /cap-code, /cap-spy, /cap-test, or /cap-rev. Only the captain pane may start helper panes. If a genuinely new helper is needed, write that request in your note or ask the captain/user instead of spawning it yourself.

Output: .agent_notes/docs_research.md
Run directory: .agent_notes/runs/2026-05-25T21-05-27-827Z-spy
Run manifest: .agent_notes/runs/2026-05-25T21-05-27-827Z-spy/manifest.json
Session log: .agent_notes/runs/2026-05-25T21-05-27-827Z-spy/helper-session.jsonl

Task: look into https://github.com/nicobailon/pi-subagents/tree/main and evaluate if it's better to create a more "deterministic" repo with .ts files for the local captain repo or keep the docs-based approach + 1 .ts extension

Proceed immediately with allowed read-only actions; do not ask for confirmation before reading repo files/docs/logs relevant to the task.

Before your final response, you MUST call the write tool to create or overwrite exactly this note file: .agent_notes/docs_research.md. Do not merely print a section titled ".agent_notes/docs_research.md" in chat. The captain follow-up is triggered only after that file is non-empty and stable for a polling interval. Keep the note concise, factual, and path-based. Stop and ask only if the task needs broader permissions than this helper role allows.