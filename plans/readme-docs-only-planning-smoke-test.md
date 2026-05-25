# Plan: README docs-only planning smoke test

## Context

The requested change is a harmless docs-only planning smoke test based on `README.md`. The current README already explains the Local Captain workflow, including human-supervised role-captain requests, read-only scout notes under `.agent_notes/`, Plannotator planning, and implementation only after approval. Existing research in `.agent_notes/docs_research_test.md` also identifies a safe documentation-only target: add a tiny README cross-reference to the workflow philosophy in `docs/reasoning-off-and-agent-harnesses.md`.

## Approach

Make one minimal README-only addition in the `## Main idea` section. Add a short paragraph immediately after `Do **not** use this as an unattended multi-agent swarm.` that says the workflow favors visible artifacts and human checkpoints over hidden model deliberation, with a link to `docs/reasoning-off-and-agent-harnesses.md` for the longer rationale.

## Files to modify

- `README.md` — add the single cross-reference paragraph.

## Reuse

- `README.md` — reuse the existing `## Main idea` section and its human-supervised workflow framing.
- `docs/reasoning-off-and-agent-harnesses.md` — reuse the existing rationale about visible artifacts, plan mode, constrained scouts, and human checkpoints; do not edit it.
- `.agent_notes/docs_research_test.md` — reuse prior concise research findings for the safe docs-only target.

## Steps

- [ ] Locate the `## Main idea` section in `README.md`.
- [ ] Insert one short paragraph after `Do **not** use this as an unattended multi-agent swarm.`:

  ```md
  This workflow favors visible artifacts and human checkpoints over hidden model deliberation; see `docs/reasoning-off-and-agent-harnesses.md` for the rationale behind plan mode and constrained scouts.
  ```

- [ ] Keep all commands, flags, examples, model configuration, and role definitions unchanged.
- [ ] Review the diff to confirm only the intended README paragraph changed.

## Verification

- Run `git diff -- README.md` and confirm the diff is README-only and limited to the new paragraph.
- No automated tests are required because the change is markdown-only and does not alter behavior.
