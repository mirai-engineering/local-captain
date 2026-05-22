# Local Captain + Neovim Mini-Tutorial

This setup is for a practical local-agent workflow:

- **Captain**: strong coding model, owns implementation.
- **Scout**: lightweight model, explores/researches/reviews and writes `.agent_notes/` files.
- **Neovim**: your editor.
- **tmux**: your cockpit for multiple panes.

The point is not "many agents." The point is to keep the captain focused by giving it compact handoffs.

## 1. Basic tmux layout

From the project root:

```sh
tmux new -s local-captain
```

Create panes:

- `Ctrl-b %` for a vertical split.
- `Ctrl-b "` for a horizontal split.
- `Ctrl-b` + arrow keys to move.

Suggested default layout:

```text
┌──────────────────────────────┬──────────────────────────────┐
│ Neovim                       │ Captain Pi                   │
│ nvim .                       │ strong coding model          │
├──────────────────────────────┼──────────────────────────────┤
│ Scout Pi                     │ Shell / tests / git          │
│ lightweight model            │                              │
└──────────────────────────────┴──────────────────────────────┘
```

Use more scout panes only when the jobs are independent.

Good reasons for an extra scout pane:

- one scout maps repo code while another researches official docs;
- one scout triages test logs while the captain keeps implementation context;
- one scout reviews the git diff after the captain finishes.

Bad reason:

- spawning agents just because it looks cool.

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

In the captain pane, start Pi with the stronger coding model you normally use.

If your Pi config already chooses Qwen, this can be:

```sh
pi --append-system-prompt .pi/AGENTS.md
```

If you need to be explicit, adapt the provider/model names to your machine:

```sh
pi --model '<your-qwen-coding-model>' --skill .pi/skills --append-system-prompt .pi/AGENTS.md
```

Captain prompt pattern:

```text
You are the captain. Before editing, read any relevant notes in .agent_notes/.
State which scout findings you used. Keep the implementation scoped.
```

## 4. Start the scout pane

In the scout pane, start Pi with the lightweight model.

Example pattern:

```sh
pi --model '<your-gemma-scout-model>' --skill .pi/skills --append-system-prompt .pi/AGENTS.md
```

Scout prompt example:

```text
/skill:repo-scout
You are the repo scout. Do not edit source files.
Map the code paths related to <task>.
Write findings to .agent_notes/scout.md.
```

The scout should write a note, not implementation.

## 5. Common workflows

### A. Repo discovery before implementation

Scout pane:

```text
/skill:repo-scout
Map the files and flow related to <feature/bug>.
Do not edit code. Write .agent_notes/scout.md.
```

Captain pane:

```text
Read .agent_notes/scout.md.
Implement <feature/bug fix> using only the relevant findings.
Tell me which findings you used.
```

### B. External docs research

Scout pane:

```text
/skill:docs-research
Research official docs for <library/API/topic>.
Summarize only what matters to this repo in .agent_notes/docs_research.md.
Do not edit source files.
```

Captain pane:

```text
Read .agent_notes/docs_research.md and .agent_notes/scout.md if present.
Implement the smallest correct change.
```

### C. Test failure triage

Shell pane:

```sh
<run your test command> 2>&1 | tee tmp/test_output.log
```

Scout pane:

```text
/skill:test-triage
Read tmp/test_output.log.
Find the first meaningful failure and likely root cause.
Write .agent_notes/test_triage.md.
Do not edit code.
```

Captain pane:

```text
Read .agent_notes/test_triage.md.
Fix the smallest likely cause and tell me what test to rerun.
```

### D. Diff review before commit

Shell pane:

```sh
git diff --stat
git diff
```

Scout pane:

```text
/skill:diff-review
Review the current git diff.
Look for bugs, broken imports, missing tests, duplicated logic, and scope creep.
Write .agent_notes/review.md.
Do not edit files.
```

Captain pane:

```text
Read .agent_notes/review.md.
Address only valid must-fix items. Do not expand the scope.
```

### E. Handoff compression

If several scouts wrote notes, ask one scout to compress them:

```text
/skill:handoff-to-captain
Read .agent_notes/scout.md and .agent_notes/docs_research.md.
Create .agent_notes/handoff_to_captain.md with a compact implementation brief.
```

Then give only the handoff to the captain.

## 6. Git from Neovim: VS Code-like graph recommendation

This setup does **not** install or configure a Neovim git graph plugin for you. Treat this as your next manual Neovim improvement.

Recommended path when you are ready:

1. **Beginner-friendly graph/log UI:** install `lazygit` and use it from a Neovim terminal or through a plugin such as `lazygit.nvim`.
2. **Neovim-native diff/history:** add `diffview.nvim` for visual file history and diff review.
3. **Full Git UI inside Neovim:** consider `Neogit` if you want a Magit-like workflow.

For now, use the shell pane:

```sh
git status
git diff --stat
git log --oneline --graph --decorate --all -n 30
```

Later, make your Neovim git UI look closer to VS Code by adding one of the plugin paths above yourself.

## 7. Safety checklist

Before asking the captain to implement:

- Is there a scout note if discovery was needed?
- Is the captain's scope narrow?
- Are scouts writing only under `.agent_notes/`?
- Is the shell pane ready for tests/git status?

Before commit:

- Run relevant tests.
- Ask a scout for `/skill:diff-review` if the diff is non-trivial.
- Have the captain address only valid review items.
