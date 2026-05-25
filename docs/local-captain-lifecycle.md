# Local Captain run lifecycle

Local Captain uses visible tmux helper panes plus file-based handoff.

## Run directory

Each scout-first command creates:

```text
.agent_notes/runs/<run-id>/
  manifest.json          run metadata and all important paths
  status.json            current coarse state
  result.json            final delivery/result summary when available
  delivery.claim/        atomic exactly-once delivery claim
  delivered.json         delivery timestamp and follow-up path
  helper-prompt.md       prompt loaded into the visible helper pane
  captain-followup.md    prompt sent back to the captain pane
  helper-session.jsonl   helper Pi session log
  run-helper.sh          wrapper script used by tmux
```

The main note still uses the workflow path, such as `.agent_notes/scout.md` or `.agent_notes/review.md`.

## Handoff sequence

1. Captain runs `/cap-code`, `/cap-spy`, `/cap-test`, or `/cap-rev`.
2. Local Captain writes the run directory and clears the expected note path.
3. tmux opens a visible helper Pi pane with `LOCAL_CAPTAIN_CHILD=1`.
4. The helper performs read-only scout work and writes the expected note.
5. The wrapper waits until the note is non-empty and stable for one polling interval.
6. The wrapper atomically claims delivery and sends `@.agent_notes/runs/<run-id>/captain-followup.md` to the original captain pane.
7. If the helper exits before writing a note, the wrapper writes a fallback note with debug paths and still delivers the follow-up.

Delivery is exactly-once per run. If `tmux send-keys` fails, the helper pane prints the exact follow-up path to paste manually.

## Debugging failed handoff

Open the newest run directory:

```sh
ls -td .agent_notes/runs/* | head
cat .agent_notes/runs/<run-id>/manifest.json
cat .agent_notes/runs/<run-id>/status.json
cat .agent_notes/runs/<run-id>/result.json 2>/dev/null || true
```

Then inspect:

- `helper-prompt.md` for what the scout was told.
- `helper-session.jsonl` for helper transcript.
- the workflow note path from `manifest.json`.
- `run-helper.sh` for the exact wrapper command.
- `captain-followup.md` if you need to paste it manually with `@...`.

If stale Plannotator widgets remain in the captain pane, run `/plannotator` to toggle Plannotator off, then `/clear` if you only need to clear display scrollback.
