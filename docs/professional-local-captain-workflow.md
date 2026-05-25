# Professional Local Captain Workflow

This workflow is intentionally conservative. It treats agents as tools in an engineering process, not as an autonomous team that should run unattended.

## Default loop

```text
human intent -> /cap-* request -> scout-gemma context -> captain yolo execution OR Plannotator HITL plan -> verification -> review
```

The human and main captain own design decisions. Helper panes gather context and verify work. For `/cap-code`, `/cap-spy`, `/cap-test`, and `/cap-rev`, Gemma scouts first in a visible tmux pane, then Local Captain sends a role-specific follow-up to the original captain pane after the scout note is stable or the helper exits. Default/yolo mode continues into the requested role objective automatically. Add `-p`/`--plannotator` when you want the captain to create and submit a Plannotator plan before implementation.

## Roles

### `scout-gemma`

Read-only context gatherer using the smaller Gemma model.

Use it for:

- repository mapping;
- docs/API/web research;
- reading test logs;
- summarizing options and uncertainties;
- preparing `.agent_notes/` handoffs.

Rules:

- may write only under `.agent_notes/`;
- must not edit source, configs, lockfiles, migrations, or docs outside `.agent_notes/`;
- should produce concise, path-based notes;
- should not invent architecture or implement changes.

### `dev` captain

Development role for implementation planning and execution. It should use the stronger captain model for synthesis and edits.

Recommended use:

```text
/cap-code Implement X after mapping the relevant files and risks.
```

Default behavior starts with scout-gemma context gathering. If the plan is already approved, use direct captain mode:

```text
/cap-code --no-scout -b cap Implement the approved plan from .agent_notes/handoff_to_captain.md.
```

### `docs` captain

Research role for external docs, APIs, dependencies, and web context.

Recommended use:

```text
/cap-spy Research official docs for X and summarize what applies to this repo.
```

For planning-heavy work, request Plannotator explicitly:

```text
/cap-code -p Research the linked API/docs and relevant repo files, then create a reviewed plan under plans/ before implementation.
```

The helper researches and writes its `.agent_notes/` note; after the note is stable or the helper exits, the captain pane enters Plannotator mode, creates a plan, and submits it with `plannotator_submit_plan`. Approval, feedback, denial, and execution follow the default Plannotator flow.

### `test` captain

Verification role for logs, failing tests, and test strategy.

Recommended use:

```text
/cap-test Read tmp/test_output.log and identify the first meaningful failure.
```

### `review` captain

Independent diff reviewer after implementation.

Recommended use:

```text
/cap-rev Review the current git diff for correctness, tests, security, and docs gaps.
```

## When multiple agents make sense

Use a helper pane when it creates separation of concerns:

1. **Before implementation:** scout-gemma maps code paths so the captain spends fewer tokens on discovery.
2. **During research-heavy work:** docs captain/scout gathers official docs while the captain keeps the design thread.
3. **During failing tests:** test captain/scout reads long logs and finds the first meaningful failure.
4. **After implementation:** review captain independently inspects the diff.

## Anti-patterns

Avoid:

- multiple autonomous implementers touching the same code;
- unattended architecture decisions;
- spawning panes just because the tool supports it;
- asking a scout to edit outside `.agent_notes/`;
- skipping human plan review for broad changes;
- using hidden model reasoning as a replacement for visible plans, diffs, tests, and review.

## Recommended pane usage

Normal setup:

- one main captain pane;
- one Neovim pane;
- one shell/test/git pane;
- optionally one visible helper pane for scout-gemma or review.

Multiple helper panes are allowed but should be rare and explicitly confirmed. The hard safety limit remains 3 helper panes. Keep the captain pane idle while a helper is running so the automatic follow-up prompt lands cleanly. Each run has a debug directory under `.agent_notes/runs/<run-id>/`; see `docs/local-captain-lifecycle.md`.

## Handoff note shape

Every helper note should include:

1. task scope;
2. files/docs/commands inspected;
3. findings;
4. uncertainty and risks;
5. recommended next action for the role captain.

Preferred note paths:

- `.agent_notes/scout.md`
- `.agent_notes/docs_research.md`
- `.agent_notes/test_triage.md`
- `.agent_notes/review.md`
- `.agent_notes/handoff_to_captain.md`
