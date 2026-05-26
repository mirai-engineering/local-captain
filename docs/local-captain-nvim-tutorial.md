# Local Captain + Neovim Mini-Tutorial

This setup is for a practical local-agent workflow:

- **Captain**: strong coding model, owns implementation and final decisions.
- **Role workflows**: code, spy/research, test, and review workflows exposed by `/cap-code`, `/cap-spy`, `/cap-test`, and `/cap-rev`.
- **Scout-gemma**: lightweight read-only model that gathers initial context and writes `.agent_notes/` files.
- **Neovim**: your editor.
- **tmux**: your cockpit for visible panes.

The point is not "many agents." The point is to keep the captain focused by giving it compact handoffs. See also `docs/professional-local-captain-workflow.md` and `docs/ollama-local-models.md`.

## 1. Basic tmux layout

From the project root:

```sh
tmux new -A -s local-captain
pi
```

Inside Pi, create the managed layout:

```text
/cap-start
```

The extension creates the preferred layout for you:

```text
┌──────────────────────────────┬──────────────────────────────┐
│ Shell / tests / git          │ Neovim                       │
│                              │ nvim .                       │
├──────────────────────────────┴──────────────────────────────┤
│ Captain Pi                                                   │
│ strong model + /cap-* commands                               │
└──────────────────────────────────────────────────────────────┘
```

When you run the first scout-first `/cap-code`, `/cap-spy`, `/cap-test`, or `/cap-rev`, a visible helper Pi pane is added to the bottom agent row. The normal running layout becomes:

```text
┌──────────────────────────────┬──────────────────────────────┐
│ Shell / tests / git          │ Neovim                       │
├──────────────────────────────┼──────────────────────────────┤
│ Captain Pi                   │ Helper Gemma                 │
└──────────────────────────────┴──────────────────────────────┘
```

The helper defaults to scout-gemma context gathering unless you use `--no-scout`. When the helper note is non-empty and stable for one polling interval, or when the helper exits, Local Captain sends a role-specific follow-up prompt back to the original captain pane exactly once. Default/yolo mode continues into the requested role objective automatically; add `-p` for Plannotator human-in-the-loop planning.

Keep the captain pane idle while a helper is running; otherwise the follow-up prompt may arrive in the middle of whatever you typed. Each run creates `.agent_notes/runs/<run-id>/`; see `docs/local-captain-lifecycle.md` for debugging failed handoffs.

Local Captain uses one reusable helper pane. If that pane is busy, wait for it, close/clear it if stale, or run with `--no-scout`; the extension should not create a fifth pane.

## 2. Start Neovim

In the editor pane:

```sh
nvim .
```

Beginner commands:

- `:e path/to/file` open a file.
- `:Ex` open the built-in file explorer.
- `:w` save.
- `:q` quit.
- `:wq` save and quit.
- `/text` search in the current file.
- `n` / `N` jump between search matches.

Useful habit: keep Neovim for human editing and let Pi explain proposed changes before they land.

## 3. Start the captain pane

The main pane is the captain pane. Start Pi normally:

```sh
pi
```

Then create the layout:

```text
/cap-start
```

The extension passes `.pi/AGENTS.md` and `.pi/skills` to helper panes automatically.

## 4. Start helper panes with `/cap-*`

You normally do not start scout panes by hand. Use role-captain commands:

```text
/cap-code Implement <feature/bug> after mapping the relevant files.
/cap-spy Inspect a new repo, URL, library/API, or unfamiliar area; summarize what matters and next steps.
/cap-test Inspect tests/logs/repo context; triage failures and focused verification.
/cap-rev Review the current diff/code for bugs, regressions, missing tests, and scope creep.
```

Use `/cap-spy` when you are starting in a new repo or evaluating external context and want understanding before action. Use `/cap-code` when you expect the captain to change files. Use `/cap-test` for failures/verification, and `/cap-rev` for code review before commit.

Default behavior uses scout-gemma for initial context gathering and then captain continuation. Use direct captain mode only when the plan is already known:

```text
/cap-code --no-scout -b cap Implement the approved plan from .agent_notes/handoff_to_captain.md.
```

Use Plannotator mode when you want a browser-reviewed plan before implementation:

```text
/cap-code -p Implement <feature/bug> after creating and submitting a plan.
```

## 5. Common workflows

### A. New repo or unfamiliar area discovery

```text
/cap-spy Inspect this repo/subsystem and summarize its structure, key workflows, risks, and recommended next steps.
```

Use this before deciding whether to implement anything. The captain pane reads `.agent_notes/docs_research.md` and produces a concise summary/next-step recommendation.

### B. Repo discovery before implementation

```text
/cap-code Map the files and flow related to <feature/bug>, then implement the smallest safe change.
```

Use this when you already know you want a change. The captain pane reads the note under `.agent_notes/` and continues automatically. Add `-p` if you want Plannotator approval before implementation.

### C. External docs or URL research

```text
/cap-spy Research official docs or this URL for <library/API/topic> and summarize only what matters to this repo.
```

Then ask the captain to use `.agent_notes/docs_research.md` for the implementation plan if a change is needed.

### D. Test failure triage

Shell pane:

```sh
<run your test command> 2>&1 | tee tmp/test_output.log
```

Pi pane:

```text
/cap-test Read tmp/test_output.log and identify the first meaningful failure and likely root cause.
```

Then ask the captain to use `.agent_notes/test_triage.md`.

### E. Diff review before commit

Shell pane:

```sh
git diff --stat
git diff
```

Pi pane:

```text
/cap-rev Review the current git diff. Look for bugs, broken imports, missing tests, duplicated logic, and scope creep.
```

Then ask the captain to address only valid must-fix items from `.agent_notes/review.md`.

### F. Handoff compression

If several helpers wrote notes, compress them:

```text
/cap-spy Combine .agent_notes/scout.md and .agent_notes/docs_research.md into a compact captain brief under .agent_notes/handoff_to_captain.md.
```

Then give only the handoff to the captain.

## 6. Git from Neovim: VS Code-like graph

The Neovim git graph setup is now installed in your user Neovim config. See:

```text
docs/neovim-git-graph.md
```

Main keymaps inside Neovim:

- `<space>gg` — open Git graph for all branches.
- `<space>gd` — open Diffview for current changes.
- `<space>gq` — close Diffview.

You can still use the shell pane for quick commands:

```sh
git status
git diff --stat
git log --oneline --graph --decorate --all -n 30
```

## 7. Safety checklist

Before asking the captain to implement:

- Is there a scout note if discovery was needed?
- Is the captain's scope narrow?
- Are scouts writing only under `.agent_notes/`?
- Is the shell pane ready for tests/git status?

Before commit:

- Run relevant tests.
- Ask a scout for `/skill:review-scout` if the diff is non-trivial.
- Have the captain address only valid review items.
