# Local Captain Starter

This folder bootstraps a local multi-agent coding workflow for Pi.

## Start here

1. Read `.pi/AGENTS.md` for the captain/scout rules.
2. Read `docs/local-captain-nvim-tutorial.md` for the tmux + Neovim workflow.
3. Read `docs/neovim-git-graph.md` for the installed Neovim Git graph keymaps.
4. Use `.agent_notes/` as the handoff folder between agents.

## Main idea

- Captain: strong coding model, owns implementation and final edits.
- Scout: lightweight model, does read-only discovery/research/review and writes notes.
- Coordination: markdown files under `.agent_notes/`, not free-form agent chatter.

Pi does not need a git repo to load context. It loads `AGENTS.md` from the current directory and parent directories. This project also keeps Pi-specific rules in `.pi/AGENTS.md`, which the tmux extension passes explicitly to spawned agents.

## Quick workflow

Start the first Pi yourself:

```sh
tmux new -s local-captain
pi
```

Inside Pi, create the workspace layout:

```text
/cap-start
```

This creates panes for:

- captain Pi: current pane
- Neovim: `nvim .`
- shell/tests/git

Spawn scouts with the short command:

```text
/cap scout Map the code path for X.
/cap docs Research official docs for X.
/cap test Read tmp/test_output.log and triage the first meaningful failure.
/cap review Review the current git diff.
/cap handoff Combine scout notes into a captain brief.
```

Optional flags:

```text
-b, --brain scout|cap|default   choose model preset
-n, --note <path>               write to a custom .agent_notes/ path
-v, --vertical                  vertical tmux split
-h, --horizontal                horizontal tmux split
-y, --yes                       skip confirmation for this command
-m, --model <model>             explicit model override
```

Examples:

```text
/cap scout -b scout Map the local captain extension flow.
/cap review -b cap Review this complex diff carefully.
/cap docs -n .agent_notes/mlflow_docs.md Research MLflow model aliases.
```

You can also start the layout and immediately spawn a repo scout:

```text
/cap-start -s Map this project and write .agent_notes/scout.md.
```

## Model presets

The global extension reads these optional environment variables:

```sh
export LOCAL_CAPTAIN_SCOUT_MODEL='gemma4:e4b-mlx'
export LOCAL_CAPTAIN_CAPTAIN_MODEL='openai-codex/<your-model>'
```

Brain resolution:

- `-b scout` uses `LOCAL_CAPTAIN_SCOUT_MODEL`.
- `-b cap` uses `LOCAL_CAPTAIN_CAPTAIN_MODEL`.
- `-b default` lets Pi use its default model.
- `-m <model>` overrides all of the above.

## Skills

Project-local Pi skills live in `.pi/skills/`:

- `repo-scout`
- `docs-research`
- `test-triage`
- `diff-review`
- `handoff-to-captain`

If Pi does not auto-load local skills, start it with:

```sh
pi --skill .pi/skills --append-system-prompt .pi/AGENTS.md
```
