# Local Captain Pi Setup Plan

## Context

This folder is intended to bootstrap a first-time "local captain" workflow: a strong Qwen/Pi implementer plus one or more lightweight Gemma/Pi scout agents using file-based handoffs. The goal is to create project-local Pi configuration, meaningful agent instructions, skills, note templates, and a short Neovim/tmux tutorial for using the setup safely.

The setup should be useful rather than flashy: spawn extra agents only when they have a distinct job, such as repo scouting, docs research, test-log triage, or diff review.

## Approach

Create a small project-local `.pi/` setup that makes the roles asymmetric:

- Qwen/Pi = captain / architect / implementer / final editor.
- Gemma/Pi scout(s) = explorer / researcher / reviewer, read-only except for `.agent_notes/`.

Use markdown handoff files instead of free agent-to-agent chatter. The tutorial will show the default two-agent setup and explain when a third temporary scout pane is meaningful.

## Files to modify

Files/directories to create in the implementation phase:

- `.pi/AGENTS.md` — Pi project/captain operating rules, located at the root of the `.pi` config folder per the user's convention.
- `.pi/settings.json` — minimal project settings, likely registering `.pi/skills`.
- `.pi/skills/repo-scout/SKILL.md`
- `.pi/skills/docs-research/SKILL.md`
- `.pi/skills/test-triage/SKILL.md`
- `.pi/skills/diff-review/SKILL.md`
- `.pi/skills/handoff-to-captain/SKILL.md`
- `.agent_notes/README.md` — explains note contracts and allowed scout outputs.
- `.agent_notes/templates/*.md` — reusable handoff templates.
- `docs/local-captain-nvim-tutorial.md` — beginner mini-tutorial for tmux + Neovim + Pi scout/captain panes.
- `README.md` — short entry point linking to the tutorial.

## Reuse

Discovered Pi conventions:

- Pi loads global context from `~/.pi/agent/AGENTS.md` and project context from `AGENTS.md` files in the project tree.
- The user wants the Pi-specific project instruction file at `.pi/AGENTS.md`, i.e. root of the `.pi` config folder.
- Pi project resources live under `.pi/skills`, `.pi/prompts`, `.pi/themes`, and `.pi/extensions`.
- A skill directory can contain `SKILL.md`.
- Skill files require frontmatter with a lowercase/hyphenated `name` and non-empty `description`.
- Pi supports `--append-system-prompt <file>` and `--skill <path>`, so the tutorial can show explicit startup commands if `.pi/AGENTS.md` needs to be loaded deliberately.

## Steps

- [ ] Create `.pi/AGENTS.md` with the local captain rules:
  - captain owns implementation and final edits;
  - scouts do discovery/research/review only;
  - scouts may write only under `.agent_notes/` unless explicitly reassigned;
  - all coordination happens through files.
- [ ] Create `.pi/settings.json` to register the local skills directory if required, likely:
  - `{"skills":[".pi/skills"]}`
- [ ] Create five focused skills:
  - `repo-scout`: map relevant files and flows before implementation.
  - `docs-research`: summarize external/official docs into a repo-relevant note.
  - `test-triage`: read logs and identify likely root cause + smallest files to inspect.
  - `diff-review`: review current git diff without editing code.
  - `handoff-to-captain`: compress scout findings into a captain-ready implementation brief.
- [ ] Create `.agent_notes/` README and templates for:
  - scout map;
  - docs research;
  - test triage;
  - diff review;
  - handoff to captain.
- [ ] Create a concise `README.md` that tells future-you where to start.
- [ ] Create `docs/local-captain-nvim-tutorial.md` covering:
  - suggested tmux layouts;
  - when to spawn one scout vs multiple scouts;
  - example Pi commands for captain/scout panes;
  - Neovim basics for this workflow;
  - Neovim git graph extension recommendation, but not installation/configuration.
- [ ] In the tutorial, recommend a VS Code-like git graph path for the user to implement manually, likely one of:
  - `Neogit` for a Magit-style Git UI inside Neovim;
  - `diffview.nvim` for visual diffs/history;
  - `lazygit.nvim` or opening `lazygit` in a Neovim terminal for the most beginner-friendly graph/log UI.

## Verification

- [ ] Start Pi in the project root and confirm the skills load.
- [ ] Confirm `/skill:repo-scout`, `/skill:docs-research`, `/skill:test-triage`, `/skill:diff-review`, and `/skill:handoff-to-captain` are visible or invokable.
- [ ] Run through the tutorial manually:
  - scout writes one note under `.agent_notes/`;
  - captain reads that note and states which findings it used;
  - shell pane runs tests/git commands;
  - optional review scout reads the git diff and writes a review note.
- [ ] Confirm the tutorial clearly marks the Neovim git graph plugin as a recommendation for the user to implement later, not part of this setup implementation.
