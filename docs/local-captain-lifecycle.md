# Local Captain run lifecycle

Local Captain uses one reusable visible tmux helper pane plus file-based handoff.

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
3. tmux reuses the idle `local-captain:helper` pane, or creates it once if missing, with `LOCAL_CAPTAIN_CHILD=1`.
4. The helper performs read-only scout work and writes the expected note.
5. The wrapper waits until the note is non-empty and stable for one polling interval.
6. The wrapper atomically claims delivery and sends `@.agent_notes/runs/<run-id>/captain-followup.md` to the original captain pane.
7. If the helper exits before writing a note, the wrapper writes a fallback note with debug paths and still delivers the follow-up.
8. If the helper remains open but does not write the note before `LOCAL_CAPTAIN_NOTE_TIMEOUT_SECONDS` seconds, the wrapper writes a timeout note and still delivers the follow-up.

Delivery is exactly-once per run. Pane reuse does not reuse run artifacts: every `/cap-*` scout-first command gets a fresh `.agent_notes/runs/<run-id>/`. If `tmux send-keys` fails, the helper pane prints the exact follow-up path to paste manually.

If the helper pane is busy, Local Captain refuses to create another helper pane. Wait for the current helper to exit, close the pane if it is stale, or use `--no-scout` when you already have enough context.

Local Captain also writes `.agent_notes/local-captain-state.json` for `/cap-status`. This state file is only a UI/status aid; the authoritative per-run artifacts remain under `.agent_notes/runs/<run-id>/`.

## Edge cases

- **No tmux session:** `/cap-start` and scout-first `/cap-*` refuse with a message to start Pi inside tmux.
- **Helper pane busy:** Local Captain refuses to create a second helper pane; wait, close/clear the stale pane, or use `--no-scout`.
- **Helper pane closed manually:** the next scout-first run recreates the single helper pane.
- **Stale helper process/title:** close the helper pane with `Ctrl-b x` or clear it back to a shell before retrying.
- **Command from helper pane:** `LOCAL_CAPTAIN_CHILD=1` hides the recursive helper-spawn tool and makes `/cap-*` commands refuse; helpers should finish their assigned note instead.
- **Scout stops without note:** the timeout watcher writes a timeout note and triggers captain continuation. Configure the timeout with `LOCAL_CAPTAIN_NOTE_TIMEOUT_SECONDS`.
- **Pane title drift:** run `/cap-status`; Local Captain keeps state under `.agent_notes/local-captain-state.json` and does not rely only on visible tmux titles.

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
