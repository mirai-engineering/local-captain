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

### `dev` captain: `/cap-code`

Development role for implementation planning and execution. Use this when the expected outcome is a code/docs/config change, not just a summary. It scouts relevant files and risks first, then the captain implements, verifies, and reports the diff.

Recommended use:

```text
/cap-code Implement X after mapping the relevant files and risks.
```

Good fits:

- implement a small feature or bug fix;
- update docs after inspecting the repo flow;
- apply an approved plan from `.agent_notes/`;
- refactor a narrow code path with focused verification.

Default behavior starts with scout-gemma context gathering. If the plan is already approved, use direct captain mode:

```text
/cap-code --no-scout -b cap Implement the approved plan from .agent_notes/handoff_to_captain.md.
```

### `spy` captain: `/cap-spy`

Discovery/research role for new repos, unfamiliar code areas, URLs, official docs, APIs, dependencies, and context compression. Use this when the main goal is to understand and summarize before deciding what to do next.

Recommended use:

```text
/cap-spy Inspect this new repo and summarize its structure, key workflows, risks, and recommended next steps.
/cap-spy Research official docs for X and summarize what applies to this repo.
```

Good fits:

- first pass on a new repository;
- evaluating a GitHub URL, library, API, or framework docs;
- mapping an unfamiliar subsystem before planning;
- turning scattered notes into a concise captain brief;
- comparing implementation approaches before choosing one.

The output should appear directly in the captain terminal as a concise summary plus next steps. The `.agent_notes/docs_research.md` file is the scout's backing note/debug artifact; the user should not have to open it to get the answer. Do not make a code change unless the original task explicitly asks for a docs/repo update.

For planning-heavy work, request Plannotator explicitly:

```text
/cap-code -p Research the linked API/docs and relevant repo files, then create a reviewed plan under plans/ before implementation.
```

The helper researches and writes its `.agent_notes/` note; after the note is stable or the helper exits, the captain pane enters Plannotator mode, creates a plan, and submits it with `plannotator_submit_plan`. Approval, feedback, denial, and execution follow the default Plannotator flow.

### `test` captain: `/cap-test`

Verification role for available tests, logs, failing commands, and test strategy. Use this when something is red, flaky, unclear, or needs a focused verification path.

Recommended use:

```text
/cap-test Read tmp/test_output.log and identify the first meaningful failure.
```

Good fits:

- triage a long test log without losing the first real failure;
- identify whether a failure is import/config, assertion, schema/type drift, environment, flaky, or unknown;
- propose the smallest fix or verification command;
- apply a focused fix when the task explicitly asks for it.

### `review` captain: `/cap-rev`

Code-review role for the current diff or a specific code path. Use this after implementation or before committing when you want a second set of eyes on correctness and maintainability.

Recommended use:

```text
/cap-rev Review the current git diff for correctness, tests, security, and docs gaps.
```

Good fits:

- review `git diff` for bugs, regressions, missing tests, broken imports, and edge cases;
- check for unnecessary complexity, duplicated logic, and scope creep;
- verify the implementation matches the requested plan;
- summarize prioritized findings or apply only requested safe cleanup fixes.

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

Normal setup after `/cap-start` and the first scout-first `/cap-*` run:

- one main captain pane;
- one reusable helper pane for scout-gemma/review/test/docs work;
- one Neovim pane;
- one shell/test/git pane.

Do not fan out arbitrary helper panes. Local Captain reuses the single helper pane when it is idle and refuses to create another helper pane while it is busy. Keep the captain pane idle while a helper is running so the automatic follow-up prompt lands cleanly. Each run still has its own debug directory under `.agent_notes/runs/<run-id>/`; see `docs/local-captain-lifecycle.md`.

Use `/cap-status` whenever the tmux title is unclear. It prints the saved Local Captain state, helper pane id, expected note, latest run status, latest result, and current panes. Pane titles are treated as helpful UI, not the only source of truth.

`/cap-start` and `/cap-*` also ensure `.agent_notes/` and `.pi/` are present in `.gitignore`, so local handoffs and project-local Pi settings do not accidentally enter commits.

## Package readiness

Local Captain is now structured to become a Pi package while keeping the current MVP workflow intact:

- `package.json` declares `pi.extensions` and `pi.skills`.
- `extensions/local-captain-tmux.ts` mirrors the working extension.
- `skills/` contains package-level skill copies.
- `examples/basic-repo/` and `test/` document local validation.

Validate locally before any npm/GitHub release:

```sh
pi install /Users/brunocopa/Public/Git/Mirai/Local_Captain
```

Then reload Pi, run `/cap-start`, run a scout-first workflow, and check `/cap-status`.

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
