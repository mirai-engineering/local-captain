# Local Captain Follow-up: cap-spy

The right-pane Gemma scout for the spy workflow has produced its note or exited. Continue automatically in this captain pane.

## Original task

look into https://github.com/nicobailon/pi-subagents/tree/main and evaluate if it's better to create a more "deterministic" repo with .ts files for the local captain repo or keep the docs-based approach + 1 .ts extension

## Helper artifacts

- Note: `.agent_notes/docs_research.md`
- Helper prompt: `.agent_notes/runs/2026-05-25T21-05-27-827Z-spy/helper-prompt.md`
- Run manifest: `.agent_notes/runs/2026-05-25T21-05-27-827Z-spy/manifest.json`
- Result/status: `.agent_notes/runs/2026-05-25T21-05-27-827Z-spy/result.json`

## Required first step

Read `.agent_notes/docs_research.md` before continuing. Do not spawn another helper unless the note shows a genuinely independent missing context task.

## Plannotator/HITL continuation

The harness should have entered Plannotator plan mode before loading this follow-up. Create a concrete implementation plan under `plans/` using the helper note and relevant repo context, then call the `plannotator_submit_plan` tool with the plan file path. Do not use a shell `plannotator` command. Do not ask the user whether to create the plan; create and submit it now. Do not implement before Plannotator approval. After approval, denial, or feedback, follow the default Plannotator flow.