# Local Captain Follow-up: cap-code

The right-pane Gemma scout for the code workflow has produced its note or exited. Continue automatically in this captain pane.

## Original task

well in that case lets create a plan to make everything more efficient. I dont think we need an option to have more than 4 pannels. 4 after starting `/cap-start` where the first two on top are terminal + nvim. the bottom is first one big pannel for `Pi`, and the 4th comes after using a specific captain inside of it, getting the 2x2 grid. this is perfect. i think there is no need to allow more than "one sub-pannel once gemma is triggered" like if someone triggers any captain from a main tmux session. do you know what I mean?

## Helper artifacts

- Note: `.agent_notes/scout.md`
- Helper prompt: `.agent_notes/runs/2026-05-25T21-23-49-404Z-code/helper-prompt.md`
- Run manifest: `.agent_notes/runs/2026-05-25T21-23-49-404Z-code/manifest.json`
- Result/status: `.agent_notes/runs/2026-05-25T21-23-49-404Z-code/result.json`

## Required first step

Read `.agent_notes/scout.md` before continuing. Do not spawn another helper unless the note shows a genuinely independent missing context task.

## Plannotator/HITL continuation

The harness should have entered Plannotator plan mode before loading this follow-up. Create a concrete implementation plan under `plans/` using the helper note and relevant repo context, then call the `plannotator_submit_plan` tool with the plan file path. Do not use a shell `plannotator` command. Do not ask the user whether to create the plan; create and submit it now. Do not implement before Plannotator approval. After approval, denial, or feedback, follow the default Plannotator flow.