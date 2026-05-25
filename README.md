# Local Captain Starter

This folder bootstraps a professional local coding-agent workflow for Pi.

## Start here

1. Read `.pi/AGENTS.md` for the role-captain and scout-gemma rules.
2. Read `docs/professional-local-captain-workflow.md` for the recommended workflow.
3. Read `docs/local-captain-nvim-tutorial.md` for the tmux + Neovim workflow.
4. Read `docs/neovim-git-graph.md` for the installed Neovim Git graph keymaps.
5. Read `docs/pi-subagents-influence.md` for notes on related subagent UI/orchestration ideas.
6. Use `.agent_notes/` as the handoff folder between agents.

## Essential tmux commands

Tmux commands start with the prefix `Ctrl-b`, then the next key:

| Action | Keys |
| --- | --- |
| Move/focus pane | `Ctrl-b` then arrow key |
| Move/focus next pane | `Ctrl-b` then `o` |
| Scroll up/down in a pane | `Ctrl-b` then `[`; use arrows/PageUp/PageDown; press `q` to exit scroll mode. Note: `Ctrl-b` then Up only moves pane focus. |
| Enable mouse scrolling for this session | `tmux set -g mouse on` |
| Enable mouse scrolling permanently | add `set -g mouse on` to `~/.tmux.conf`, then restart tmux |
| Close current pane | `Ctrl-b` then `x`, then confirm with `y` |
| Detach from tmux, leaving session running | `Ctrl-b` then `d` |
| Reattach later | `tmux new -A -s local-captain` |

## Main idea

Do **not** use this as an unattended multi-agent swarm.

Default professional loop:

```text
human intent -> role-captain request -> scout-gemma context -> human/captain plan -> implementation or verification -> tests -> independent review
```

Roles:

- `dev`: development captain for implementation planning/execution.
- `docs`: docs/research captain for API, docs, and web research.
- `test`: test captain for logs, failures, and verification strategy.
- `review`: code-review captain for independent diff review.
- `scout-gemma`: read-only context gatherer using the smaller Gemma model.

Coordination happens through markdown files under `.agent_notes/`, not free-form agent chatter.

## Quick workflow

Start tmux and Pi:

```sh
tmux new -A -s local-captain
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

Run role-captain workflows:

```text
/cap-code Implement X after mapping the relevant code paths.
/cap-spy Map the relevant code paths and write concise notes.
/cap-test Read tmp/test_output.log and triage the first meaningful failure.
/cap-rev Review the current git diff for bugs, tests, and docs gaps.
```

By default, role requests use scout-gemma first for low-cost read/search work, then the captain pane continues automatically. The scout is read-only and writes notes under `.agent_notes/`. The helper opens as a visible Pi pane; when the expected note is non-empty and stable for one polling interval, or when the helper exits, Local Captain sends a role-specific follow-up prompt back to the original captain pane exactly once. Keep the captain pane idle while the helper runs so the follow-up lands cleanly.

Default mode is **yolo**: after Gemma scouting, the captain executes the requested role objective automatically. Add `-p`/`--plannotator` for human-in-the-loop planning: Gemma scouts first, then the captain enters Plannotator mode, creates a plan under `plans/`, and submits it with `plannotator_submit_plan`. Run directories and failed handoff debugging are documented in `docs/local-captain-lifecycle.md`.

Only the captain Pi pane should start helper panes; helper/scout panes must do their assigned task directly and ask the captain/user if another helper is truly needed.

Use direct captain mode only when you already have context and want the strong model immediately. `--no-scout` stays in the current captain pane and does not spawn a helper:

```text
/cap-code --no-scout -b cap Implement the already-approved plan in .agent_notes/handoff_to_captain.md.
```

## Optional flags

```text
-b, --brain scout|cap|default   choose model preset
-n, --note <path>               write to a custom .agent_notes/ path
-v, --vertical                  split helper below the target pane
-h, --horizontal                split helper to the right of the target pane
-y, --yes                       skip confirmation for this command
-m, --model <model>             explicit model override
--no-scout                      skip scout-gemma and run direct captain mode in this pane
-p, --plannotator               after Gemma scout, enter Plannotator mode and submit a plan
```

Examples:

```text
/cap-code Map and implement a small README wording fix.
/cap-spy Map the Local Captain extension flow and write concise notes.
/cap-test Read tmp/test_output.log and fix the first meaningful failure.
/cap-rev Review this diff and apply minimal safe cleanup fixes.
/cap-code --no-scout -b cap Implement the plan from .agent_notes/handoff_to_captain.md.
/cap-code -p Research the relevant repo files, then create and submit a reviewed plan before implementation.
```

You can also start the layout and immediately spawn a repo scout:

```text
/cap-start -s Map this project and write .agent_notes/scout.md.
```

## Model presets

The global extension reads these optional environment variables:

```sh
export LOCAL_CAPTAIN_SCOUT_MODEL='ollama/gemma4:e4b-mlx'
export LOCAL_CAPTAIN_CAPTAIN_MODEL='ollama/qwen3.6:35b-a3b-coding-nvfp4'
```

Brain resolution:

- default role context gathering uses `LOCAL_CAPTAIN_SCOUT_MODEL`.
- `-b scout` forces `LOCAL_CAPTAIN_SCOUT_MODEL`.
- `-b cap` uses `LOCAL_CAPTAIN_CAPTAIN_MODEL`.
- `-b default` lets Pi use its default model.
- `-m <model>` overrides all of the above.

See `docs/ollama-local-models.md` for the recommended local model configuration.

Scout/captain routing is a higher-level Pi harness decision: `/cap-code`, `/cap-spy`, `/cap-test`, and `/cap-rev` choose the model ID plus the role prompt, skill, tool permissions, tmux pane, and `.agent_notes/` note path. Do not treat a smaller local model alone as "the scout"; the scout behavior comes from the local-captain harness.

Future local-inference option: Pi can also target a llama.cpp OpenAI-compatible server if we later want more runtime control. The shape is `llama-server -m /path/to/model.gguf --port 8080`, then a Pi provider with `baseUrl: "http://localhost:8080/v1"` and `api: "openai-completions"`. For local OpenAI-compatible servers, the likely compatibility flags are `supportsDeveloperRole: false` and `supportsReasoningEffort: false` when needed. llama.cpp speculative decoding is server-side acceleration for one endpoint, not the mechanism for deciding when to use Gemma as scout. This is only a note for later; the current setup uses Ollama model IDs and env vars.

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
