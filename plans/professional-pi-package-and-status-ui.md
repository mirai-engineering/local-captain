# Plan: Professional Local Captain Pi Package and Status UI

## Goal
Make Local Captain feel reliable and professional enough to publish as a Pi package, without doing a risky large refactor before the MVP is stable.

## Scope
- Add package-ready structure around the existing Local Captain implementation.
- Improve user-facing mode/status language.
- Harden single-helper-pane reuse.
- Automatically keep Local Captain artifacts out of git.
- Preserve existing workflows: `/cap-code`, `/cap-spy`, `/cap-test`, `/cap-rev`, `/cap-start`.

## Non-goals
- Do not publish to npm yet.
- Do not remove the working home extension until the package layout is validated locally.
- Do not introduce new runtime dependencies unless clearly needed.
- Do not replace the docs/markdown handoff model with a purely deterministic TypeScript orchestration model.

## Phase 1 — MVP reliability fixes

### 1. Helper completion reliability
- Ensure helper prompts always use absolute note paths.
- Keep fallback recovery for misplaced helper notes such as `scout.md` at repo root.
- Ensure all four workflows trigger captain follow-up when the note is written or helper exits:
  - `/cap-code` → `.agent_notes/scout.md`
  - `/cap-spy` → `.agent_notes/docs_research.md`
  - `/cap-test` → `.agent_notes/test_triage.md`
  - `/cap-rev` → `.agent_notes/review.md`

### 2. Single helper pane reuse
- Keep maximum layout at four panes.
- Reuse the existing helper pane when idle.
- Refuse to create a new helper pane when the helper is busy.
- Keep run artifacts isolated under `.agent_notes/runs/<run-id>/` even when the same pane is reused.

### 3. Git hygiene
- Add a shared helper that ensures `.gitignore` includes:
  ```gitignore
  .agent_notes/
  .pi/
  ```
- Call it from `/cap-start` and any command path that creates `.agent_notes/`.
- If `.gitignore` does not exist, create it.
- Do not duplicate entries.

## Phase 2 — User-facing status UI

### 4. Natural mode names
Use human-readable labels instead of raw internal titles.

Suggested labels:
- `Local Captain — coding with Scout`
- `Local Captain — researching with Scout`
- `Local Captain — checking tests with Scout`
- `Local Captain — reviewing with Scout`
- `Local Captain — Scout idle`
- `Local Captain — direct captain mode`

Internally, keep stable machine-readable markers where needed, but do not expose awkward labels like `helper:busy:cap-spy` to the user.

### 5. Status display
Use Pi extension UI status/widgets where appropriate:
- show current workflow;
- show helper pane id;
- show expected note path;
- show run directory;
- show whether the helper is idle/running/delivered.

Add a lightweight `/cap-status` command that prints the same information on demand.

### 6. Pane title hardening
- Continue setting tmux pane titles, but do not rely on titles alone.
- Preserve focus when updating titles.
- Use state/run metadata as a fallback if titles drift.

## Phase 3 — Package-ready repo structure

### 7. Add package scaffolding
Create a publishable Pi package shape:

```text
local-captain/
  package.json
  README.md
  CHANGELOG.md
  extensions/
    local-captain-tmux.ts
  skills/
    dev-captain/
    repo-scout/
    docs-research/
    test-triage/
    diff-review/
    handoff-to-captain/
  docs/
  plans/
  examples/
  test/
```

### 8. Package manifest
Add `package.json` with a Pi manifest:

```json
{
  "name": "pi-local-captain",
  "type": "module",
  "keywords": ["pi-package"],
  "pi": {
    "extensions": ["./extensions"],
    "skills": ["./skills"]
  }
}
```

Use peer dependencies for Pi core packages if imports require them:
- `@earendil-works/pi-coding-agent`
- `typebox`

### 9. Local install validation
Before publishing, validate with:

```bash
pi install /Users/brunocopa/Public/Git/Mirai/Local_Captain
```

Then verify:
- extension commands load;
- skills load;
- `/reload` works;
- `/cap-start` works in a fresh repo;
- `.agent_notes/` and `.pi/` are ignored automatically.

## Phase 4 — Publish readiness

### 10. Documentation polish
README should include:
- quick install;
- tmux requirement;
- command overview;
- workflow diagrams;
- artifact locations;
- safety/limitations;
- troubleshooting for helper pane/token/context failures.

### 11. Release checklist
- Add `CHANGELOG.md`.
- Add examples.
- Run a smoke test in a fresh repo.
- Tag a GitHub release.
- Publish only after MVP behavior is stable.

## Acceptance criteria
- A new repo can run `/cap-start` and gets `.agent_notes/` and `.pi/` ignored automatically.
- The first scout creates/reuses one helper pane only.
- A completed scout always causes the captain continuation to appear.
- The user can see the active Local Captain mode without inspecting files.
- The repo can be installed locally as a Pi package.
- No more than four panes are created by Local Captain.
